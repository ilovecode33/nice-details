#if DEBUG
import Foundation

/// In-memory HealthKit mock used exclusively when launching with `-ui-testing`.
final class UITestingHealthKitStore: HealthKitStoreProtocol, @unchecked Sendable {
    var isHealthDataAvailable: Bool = true
    private var entries: [DrinkEntry]

    init(seededEntries: [DrinkEntry]? = nil) {
        self.entries = seededEntries ?? [
            DrinkEntry(
                id: UUID(),
                amountML: 450,
                date: Date().addingTimeInterval(-300),
                sourceName: "Apple Health",
                isOwnedByApp: true,
                kind: .water
            ),
        ]
    }

    func hasRequestedAuthorization() async -> Bool { false }

    func requestAuthorization() async throws {}

    func fetchEntries(for date: Date) async throws -> [DrinkEntry] {
        let calendar = Calendar.current
        return entries
            .filter { calendar.isDate($0.date, inSameDayAs: date) }
            .sorted { $0.date > $1.date }
    }

    func fetchTodayCaffeineMG(for date: Date) async throws -> Double {
        let calendar = Calendar.current
        return entries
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
            let dayEntries = entries.filter { calendar.isDate($0.date, inSameDayAs: day) }
            let total = dayEntries.reduce(0) { $0 + $1.amountML }
            let caffeine = dayEntries.reduce(0) { $0 + ($1.caffeineMG ?? 0) }
            return DailyDrinkStat(date: day, totalML: total, caffeineMG: caffeine)
        }
    }

    func saveDrink(
        amountML: Double,
        kind: DrinkKind,
        caffeineMG: Double?,
        date: Date
    ) async throws {
        entries.append(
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
    }

    func deleteEntry(id: UUID) async throws {
        entries.removeAll { $0.id == id }
    }
}
#endif
