import XCTest
@testable import DrinkTracker

private final class MockHealthKitStore: HealthKitStoreProtocol, @unchecked Sendable {
    var isHealthDataAvailable = true
    var alreadyRequestedAuthorization = false
    var storedEntries: [DrinkEntry] = []
    var storedCaffeineMG: Double = 0
    var shouldThrowOnAuthorize = false
    var shouldThrowOnSave = false
    var lastSavedAmountML: Double?
    var lastSavedKind: DrinkKind?
    var lastSavedCaffeineMG: Double?
    var lastDeletedID: UUID?

    func hasRequestedAuthorization() async -> Bool {
        alreadyRequestedAuthorization
    }

    func requestAuthorization() async throws {
        if !isHealthDataAvailable {
            throw HealthKitStoreError.unavailable
        }
        if shouldThrowOnAuthorize {
            throw HealthKitStoreError.authorizationFailed("Denied")
        }
    }

    func fetchEntries(for date: Date) async throws -> [DrinkEntry] {
        let calendar = Calendar.current
        return storedEntries
            .filter { calendar.isDate($0.date, inSameDayAs: date) }
            .sorted { $0.date > $1.date }
    }

    func fetchTodayCaffeineMG(for date: Date) async throws -> Double {
        let calendar = Calendar.current
        return storedEntries
            .filter { calendar.isDate($0.date, inSameDayAs: date) }
            .reduce(0) { $0 + ($1.caffeineMG ?? 0) }
    }

    func fetchDailyStats(days: Int, endingOn endDate: Date) async throws -> [DailyDrinkStat] {
        let calendar = Calendar.current
        let endStart = calendar.startOfDay(for: endDate)
        return (0..<days).reversed().compactMap { offset in
            guard let day = calendar.date(byAdding: .day, value: -offset, to: endStart) else {
                return nil
            }
            let dayEntries = storedEntries.filter { calendar.isDate($0.date, inSameDayAs: day) }
            return DailyDrinkStat(
                date: day,
                totalML: dayEntries.reduce(0) { $0 + $1.amountML },
                caffeineMG: dayEntries.reduce(0) { $0 + ($1.caffeineMG ?? 0) }
            )
        }
    }

    func saveDrink(
        amountML: Double,
        kind: DrinkKind,
        caffeineMG: Double?,
        date: Date
    ) async throws {
        if shouldThrowOnSave {
            throw HealthKitStoreError.saveFailed("Write failed")
        }
        lastSavedAmountML = amountML
        lastSavedKind = kind
        lastSavedCaffeineMG = caffeineMG
        storedEntries.append(
            DrinkEntry(
                id: UUID(),
                amountML: amountML,
                date: date,
                sourceName: "Drink Tracker",
                isOwnedByApp: true,
                kind: kind,
                caffeineMG: caffeineMG
            )
        )
        if let caffeineMG, caffeineMG > 0 {
            storedCaffeineMG += caffeineMG
        }
    }

    func deleteEntry(id: UUID) async throws {
        lastDeletedID = id
        storedEntries.removeAll { $0.id == id }
    }
}

@MainActor
final class DrinkTrackerViewModelTests: XCTestCase {
    func testConnectAndLoadTodayEntries() async {
        let store = MockHealthKitStore()
        store.storedEntries = [
            DrinkEntry(
                id: UUID(),
                amountML: 250,
                date: Date(),
                sourceName: "Drink Tracker",
                isOwnedByApp: true,
                kind: .water
            ),
            DrinkEntry(
                id: UUID(),
                amountML: 500,
                date: Date().addingTimeInterval(-60),
                sourceName: "Apple Health",
                isOwnedByApp: false,
                kind: .water
            ),
        ]

        let viewModel = DrinkTrackerViewModel(healthStore: store)
        await viewModel.connectHealth()

        XCTAssertTrue(viewModel.isAuthorized)
        XCTAssertEqual(viewModel.entries.count, 2)
        XCTAssertEqual(viewModel.todayTotalML, 750)
        XCTAssertEqual(viewModel.formattedTodayTotal, "750 ml")
        XCTAssertNil(viewModel.errorMessage)
    }

    func testLogMilkUpdatesTotalAndKind() async {
        let store = MockHealthKitStore()
        let viewModel = DrinkTrackerViewModel(healthStore: store)
        await viewModel.connectHealth()

        await viewModel.logDrink(amountML: 250, kind: .milk)

        XCTAssertEqual(store.lastSavedAmountML, 250)
        XCTAssertEqual(store.lastSavedKind, .milk)
        XCTAssertNil(store.lastSavedCaffeineMG)
        XCTAssertEqual(viewModel.todayTotalML, 250)
        XCTAssertEqual(viewModel.entries.first?.kind, .milk)
    }

    func testLogCoffeeTracksHydrationAndCaffeine() async {
        let store = MockHealthKitStore()
        let viewModel = DrinkTrackerViewModel(healthStore: store)
        await viewModel.connectHealth()

        await viewModel.logDrink(amountML: 240, kind: .coffee, caffeineMG: 95)

        XCTAssertEqual(store.lastSavedKind, .coffee)
        XCTAssertEqual(store.lastSavedCaffeineMG, 95)
        XCTAssertEqual(viewModel.todayTotalML, 240)
        XCTAssertEqual(viewModel.todayCaffeineMG, 95)
        XCTAssertEqual(viewModel.formattedTodayCaffeine, "95 mg caffeine")
    }

    func testLogInvalidAmountSetsError() async {
        let store = MockHealthKitStore()
        let viewModel = DrinkTrackerViewModel(healthStore: store)

        await viewModel.logDrink(amountML: 0)

        XCTAssertEqual(viewModel.errorMessage, HealthKitStoreError.invalidAmount.errorDescription)
        XCTAssertNil(store.lastSavedAmountML)
    }

    func testDeleteEntryRemovesFromStoreAndState() async {
        let store = MockHealthKitStore()
        let entry = DrinkEntry(
            id: UUID(),
            amountML: 300,
            date: Date(),
            sourceName: "Drink Tracker",
            isOwnedByApp: true
        )
        store.storedEntries = [entry]

        let viewModel = DrinkTrackerViewModel(healthStore: store)
        await viewModel.connectHealth()
        await viewModel.deleteEntry(entry)

        XCTAssertEqual(store.lastDeletedID, entry.id)
        XCTAssertTrue(viewModel.entries.isEmpty)
        XCTAssertEqual(viewModel.todayTotalML, 0)
    }

    func testAuthorizationFailureShowsError() async {
        let store = MockHealthKitStore()
        store.shouldThrowOnAuthorize = true

        let viewModel = DrinkTrackerViewModel(healthStore: store)
        await viewModel.connectHealth()

        XCTAssertFalse(viewModel.isAuthorized)
        XCTAssertNotNil(viewModel.errorMessage)
    }

    func testRestoreSessionLoadsWhenAlreadyRequested() async {
        let store = MockHealthKitStore()
        store.alreadyRequestedAuthorization = true
        store.storedEntries = [
            DrinkEntry(
                id: UUID(),
                amountML: 450,
                date: Date(),
                sourceName: "Apple Health",
                isOwnedByApp: false
            ),
        ]

        let viewModel = DrinkTrackerViewModel(healthStore: store)
        await viewModel.restoreSessionIfNeeded()

        XCTAssertTrue(viewModel.isAuthorized)
        XCTAssertEqual(viewModel.todayTotalML, 450)
    }

    func testDeleteCoffeeRemovesLinkedCaffeine() async {
        let store = MockHealthKitStore()
        let viewModel = DrinkTrackerViewModel(healthStore: store)
        await viewModel.connectHealth()

        await viewModel.logDrink(amountML: 240, kind: .coffee, caffeineMG: 95)
        XCTAssertEqual(viewModel.todayCaffeineMG, 95)

        let coffeeEntry = viewModel.entries.first!
        await viewModel.deleteEntry(coffeeEntry)

        XCTAssertEqual(viewModel.todayTotalML, 0)
        XCTAssertEqual(viewModel.todayCaffeineMG, 0)
    }

    func testDateNavigationFiltersEntriesAndUpdatesTitle() async {
        let store = MockHealthKitStore()
        let now = Date()
        let yesterday = Calendar.current.date(byAdding: .day, value: -1, to: now)!
        store.storedEntries = [
            DrinkEntry(id: UUID(), amountML: 250, date: now, sourceName: "Drink Tracker", isOwnedByApp: true),
            DrinkEntry(id: UUID(), amountML: 500, date: yesterday, sourceName: "Drink Tracker", isOwnedByApp: true),
        ]

        let viewModel = DrinkTrackerViewModel(healthStore: store, now: { now })
        await viewModel.connectHealth()
        XCTAssertEqual(viewModel.selectedDateTitle, "Today")
        XCTAssertEqual(viewModel.todayTotalML, 250)

        await viewModel.goToPreviousDay()
        XCTAssertEqual(viewModel.selectedDateTitle, "Yesterday")
        XCTAssertEqual(viewModel.todayTotalML, 500)

        await viewModel.goToNextDay()
        XCTAssertEqual(viewModel.selectedDateTitle, "Today")
        XCTAssertEqual(viewModel.todayTotalML, 250)
    }

    func testLoadDashboardAggregatesDailyStats() async {
        let store = MockHealthKitStore()
        let now = Date()
        let yesterday = Calendar.current.date(byAdding: .day, value: -1, to: now)!
        store.storedEntries = [
            DrinkEntry(id: UUID(), amountML: 240, date: now, sourceName: "Drink Tracker", isOwnedByApp: true, kind: .coffee, caffeineMG: 95),
            DrinkEntry(id: UUID(), amountML: 500, date: yesterday, sourceName: "Drink Tracker", isOwnedByApp: true, kind: .water),
        ]

        let viewModel = DrinkTrackerViewModel(healthStore: store, now: { now })
        await viewModel.connectHealth()
        await viewModel.loadDashboard(days: 7)

        XCTAssertEqual(viewModel.dailyStats.count, 7)
        XCTAssertEqual(viewModel.dailyStats.last?.totalML, 240)
        XCTAssertEqual(viewModel.dailyStats.last?.caffeineMG, 95)
        XCTAssertEqual(viewModel.dailyStats[5].totalML, 500)
    }
}
