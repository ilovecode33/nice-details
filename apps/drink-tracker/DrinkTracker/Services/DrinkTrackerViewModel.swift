import Foundation
import Combine
import WidgetKit

/// Coordinates Apple Health authorization, date-scoped hydration totals, logging, haptics, and widget sync.
@MainActor
final class DrinkTrackerViewModel: ObservableObject {
    @Published private(set) var entries: [DrinkEntry] = []
    @Published private(set) var dailyStats: [DailyDrinkStat] = []
    @Published private(set) var todayCaffeineMG: Double = 0
    @Published private(set) var isAuthorized = false
    @Published private(set) var isLoading = false
    @Published private(set) var isSaving = false
    @Published private(set) var dailyGoalML: Double
    @Published private(set) var selectedTheme: AppTheme
    @Published private(set) var selectedDate: Date
    @Published var errorMessage: String?

    private let healthStore: HealthKitStoreProtocol
    private let summaryStore: DrinkSummaryStore
    private let now: () -> Date
    private let calendar: Calendar

    init(
        healthStore: HealthKitStoreProtocol,
        summaryStore: DrinkSummaryStore = DrinkSummaryStore(),
        calendar: Calendar = .current,
        now: @escaping () -> Date = Date.init
    ) {
        self.healthStore = healthStore
        self.summaryStore = summaryStore
        self.calendar = calendar
        self.now = now
        self.selectedDate = calendar.startOfDay(for: now())
        self.dailyGoalML = summaryStore.loadGoalML()
        self.selectedTheme = summaryStore.loadTheme()
    }

    var isHealthDataAvailable: Bool {
        healthStore.isHealthDataAvailable
    }

    var isViewingToday: Bool {
        calendar.isDate(selectedDate, inSameDayAs: now())
    }

    var selectedDateTitle: String {
        if isViewingToday {
            return String(localized: "Today")
        }
        if let yesterday = calendar.date(byAdding: .day, value: -1, to: now()),
           calendar.isDate(selectedDate, inSameDayAs: yesterday) {
            return String(localized: "Yesterday")
        }
        return selectedDate.formatted(.dateTime.month(.abbreviated).day().weekday(.abbreviated))
    }

    var todayTotalML: Double {
        entries.reduce(0) { $0 + $1.amountML }
    }

    var formattedTodayTotal: String {
        DrinkEntry.formatVolume(milliliters: todayTotalML)
    }

    var formattedDailyGoal: String {
        DrinkEntry.formatVolume(milliliters: dailyGoalML)
    }

    var remainingML: Double {
        max(dailyGoalML - todayTotalML, 0)
    }

    var formattedRemaining: String {
        DrinkEntry.formatVolume(milliliters: remainingML)
    }

    var formattedTodayCaffeine: String {
        String(format: "%.0f mg caffeine", todayCaffeineMG)
    }

    var goalProgress: Double {
        guard dailyGoalML > 0 else { return 0 }
        return min(max(todayTotalML / dailyGoalML, 0), 1)
    }

    func goToPreviousDay() async {
        guard let previous = calendar.date(byAdding: .day, value: -1, to: selectedDate) else { return }
        selectedDate = previous
        Haptics.selectionChanged()
        await reloadSelectedDate()
    }

    func goToNextDay() async {
        guard !isViewingToday,
              let next = calendar.date(byAdding: .day, value: 1, to: selectedDate) else { return }
        selectedDate = next
        Haptics.selectionChanged()
        await reloadSelectedDate()
    }

    func goToToday() async {
        guard !isViewingToday else { return }
        selectedDate = calendar.startOfDay(for: now())
        Haptics.selectionChanged()
        await reloadSelectedDate()
    }

    func updateDailyGoal(milliliters: Double) {
        guard milliliters > 0, milliliters.isFinite else { return }
        dailyGoalML = milliliters
        summaryStore.saveGoalML(milliliters)
        Haptics.selectionChanged()
        if isViewingToday {
            syncWidgetSummary()
        } else {
            WidgetCenter.shared.reloadAllTimelines()
        }
    }

    func updateTheme(_ theme: AppTheme) {
        selectedTheme = theme
        summaryStore.saveTheme(theme)
        Haptics.selectionChanged()
        WidgetCenter.shared.reloadAllTimelines()
    }

    func refreshWidget() {
        Haptics.selectionChanged()
        if isViewingToday {
            syncWidgetSummary()
        } else {
            WidgetCenter.shared.reloadAllTimelines()
        }
    }

    func restoreSessionIfNeeded() async {
        guard !isAuthorized else { return }
        if await healthStore.hasRequestedAuthorization() {
            isAuthorized = true
            await reloadSelectedDate()
        }
    }

    func connectHealth() async {
        errorMessage = nil
        isLoading = true
        defer { isLoading = false }

        do {
            try await healthStore.requestAuthorization()
            isAuthorized = true
            Haptics.selectionChanged()
            await reloadSelectedDate()
        } catch {
            isAuthorized = false
            errorMessage = error.localizedDescription
            Haptics.errorOccurred()
        }
    }

    func reloadToday() async {
        await reloadSelectedDate()
    }

    func loadDashboard(days: Int) async {
        guard isAuthorized else { return }
        do {
            dailyStats = try await healthStore.fetchDailyStats(days: days, endingOn: now())
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func reloadSelectedDate() async {
        guard isAuthorized else { return }
        errorMessage = nil
        isLoading = true
        defer { isLoading = false }

        do {
            entries = try await healthStore.fetchEntries(for: selectedDate)
            todayCaffeineMG = (try? await healthStore.fetchTodayCaffeineMG(for: selectedDate)) ?? 0
            if isViewingToday {
                syncWidgetSummary()
            }
        } catch {
            errorMessage = error.localizedDescription
            Haptics.errorOccurred()
        }
    }

    func logDrink(
        amountML: Double,
        kind: DrinkKind = .water,
        caffeineMG: Double? = nil,
        date: Date? = nil
    ) async {
        guard amountML > 0, amountML.isFinite else {
            errorMessage = HealthKitStoreError.invalidAmount.errorDescription
            Haptics.errorOccurred()
            return
        }

        let previousTotal = todayTotalML
        errorMessage = nil
        isSaving = true
        defer { isSaving = false }

        do {
            let logDate = date ?? (isViewingToday ? now() : selectedDate)
            try await healthStore.saveDrink(
                amountML: amountML,
                kind: kind,
                caffeineMG: caffeineMG,
                date: logDate
            )
            await reloadSelectedDate()
            let reachedGoal = previousTotal < dailyGoalML && todayTotalML >= dailyGoalML
            Haptics.loggedDrink(reachedGoal: reachedGoal)
        } catch {
            errorMessage = error.localizedDescription
            Haptics.errorOccurred()
        }
    }

    func deleteEntry(_ entry: DrinkEntry) async {
        errorMessage = nil
        isSaving = true
        defer { isSaving = false }

        do {
            try await healthStore.deleteEntry(id: entry.id)
            entries.removeAll { $0.id == entry.id }
            todayCaffeineMG = (try? await healthStore.fetchTodayCaffeineMG(for: selectedDate)) ?? 0
            if isViewingToday {
                syncWidgetSummary()
            }
            Haptics.deletedEntry()
        } catch {
            errorMessage = error.localizedDescription
            Haptics.errorOccurred()
        }
    }

    private func syncWidgetSummary() {
        let snapshot = DrinkSummarySnapshot(
            totalML: todayTotalML,
            goalML: dailyGoalML,
            entryCount: entries.count,
            updatedAt: now()
        )
        summaryStore.save(snapshot)
        WidgetCenter.shared.reloadAllTimelines()
    }
}
