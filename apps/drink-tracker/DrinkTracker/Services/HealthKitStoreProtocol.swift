import Foundation

/// Errors surfaced by the HealthKit drink store abstraction.
enum HealthKitStoreError: LocalizedError, Equatable {
    case unavailable
    case invalidAmount
    case authorizationFailed(String)
    case readFailed(String)
    case saveFailed(String)
    case deleteFailed(String)

    var errorDescription: String? {
        switch self {
        case .unavailable:
            return "Apple Health is not available on this device."
        case .invalidAmount:
            return "Enter a drink amount greater than 0 ml."
        case .authorizationFailed(let detail):
            return "Could not connect to Apple Health: \(detail)"
        case .readFailed(let detail):
            return "Could not load drink entries: \(detail)"
        case .saveFailed(let detail):
            return "Could not save drink entry: \(detail)"
        case .deleteFailed(let detail):
            return "Could not delete drink entry: \(detail)"
        }
    }
}

/// Abstraction over HealthKit operations so the view model can be tested cleanly.
protocol HealthKitStoreProtocol: Sendable {
    var isHealthDataAvailable: Bool { get }
    func hasRequestedAuthorization() async -> Bool
    func requestAuthorization() async throws
    func fetchEntries(for date: Date) async throws -> [DrinkEntry]
    func fetchTodayCaffeineMG(for date: Date) async throws -> Double
    func fetchDailyStats(days: Int, endingOn endDate: Date) async throws -> [DailyDrinkStat]
    func saveDrink(
        amountML: Double,
        kind: DrinkKind,
        caffeineMG: Double?,
        date: Date
    ) async throws
    func deleteEntry(id: UUID) async throws
}
