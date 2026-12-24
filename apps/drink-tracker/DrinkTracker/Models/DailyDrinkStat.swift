import Foundation

/// Aggregated hydration and caffeine totals for a single calendar day.
struct DailyDrinkStat: Identifiable, Equatable, Sendable {
    let date: Date
    let totalML: Double
    let caffeineMG: Double

    var id: Date { date }

    var formattedTotal: String {
        DrinkSummarySnapshot.formatVolume(milliliters: totalML)
    }
}
