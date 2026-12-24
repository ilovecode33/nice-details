import Foundation

/// Persisted hydration summary shared between the main app and the Home Screen widget.
struct DrinkSummarySnapshot: Codable, Equatable, Sendable {
    let totalML: Double
    let goalML: Double
    let entryCount: Int
    let updatedAt: Date

    static let defaultGoalML: Double = 2000

    static func empty(now: Date = Date(), goalML: Double = defaultGoalML) -> DrinkSummarySnapshot {
        DrinkSummarySnapshot(totalML: 0, goalML: goalML, entryCount: 0, updatedAt: now)
    }

    var progress: Double {
        guard goalML > 0 else { return 0 }
        return min(max(totalML / goalML, 0), 1)
    }

    var remainingML: Double {
        max(goalML - totalML, 0)
    }

    var formattedTotal: String {
        Self.formatVolume(milliliters: totalML)
    }

    var formattedGoal: String {
        Self.formatVolume(milliliters: goalML)
    }

    var formattedRemaining: String {
        Self.formatVolume(milliliters: remainingML)
    }

    func isSameDay(as date: Date, calendar: Calendar = .current) -> Bool {
        calendar.isDate(updatedAt, inSameDayAs: date)
    }

    static func formatVolume(milliliters: Double) -> String {
        if milliliters >= 1000 {
            let liters = milliliters / 1000
            return liters.truncatingRemainder(dividingBy: 1) == 0
                ? String(format: "%.0f L", liters)
                : String(format: "%.2f L", liters)
        }
        return String(format: "%.0f ml", milliliters)
    }
}

/// Reads and writes hydration summary and preferences via the shared App Group container.
struct DrinkSummaryStore: @unchecked Sendable {
    static let appGroupIdentifier = "group.com.ilovecode33.drinktracker"
    static let storageKey = "drink_tracker.today_summary"
    static let goalKey = "drink_tracker.daily_goal_ml"
    static let themeKey = "drink_tracker.app_theme"

    private let defaults: UserDefaults?

    init(defaults: UserDefaults? = UserDefaults(suiteName: appGroupIdentifier)) {
        self.defaults = defaults
    }

    func saveGoalML(_ goalML: Double) {
        guard let defaults, goalML > 0, goalML.isFinite else { return }
        defaults.set(goalML, forKey: Self.goalKey)
    }

    func loadGoalML() -> Double {
        guard let defaults else { return DrinkSummarySnapshot.defaultGoalML }
        let value = defaults.double(forKey: Self.goalKey)
        return value > 0 ? value : DrinkSummarySnapshot.defaultGoalML
    }

    func saveTheme(_ theme: AppTheme) {
        defaults?.set(theme.rawValue, forKey: Self.themeKey)
    }

    func loadTheme() -> AppTheme {
        guard let defaults,
              let raw = defaults.string(forKey: Self.themeKey),
              let theme = AppTheme(rawValue: raw) else {
            return .system
        }
        return theme
    }

    func save(_ snapshot: DrinkSummarySnapshot) {
        guard let defaults,
              let data = try? JSONEncoder().encode(snapshot) else {
            return
        }
        defaults.set(data, forKey: Self.storageKey)
    }

    func load(now: Date = Date(), calendar: Calendar = .current) -> DrinkSummarySnapshot {
        let goalML = loadGoalML()
        guard let defaults,
              let data = defaults.data(forKey: Self.storageKey),
              let snapshot = try? JSONDecoder().decode(DrinkSummarySnapshot.self, from: data),
              snapshot.isSameDay(as: now, calendar: calendar) else {
            return .empty(now: now, goalML: goalML)
        }
        return snapshot
    }
}
