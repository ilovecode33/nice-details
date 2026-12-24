import Foundation

/// A single drink intake record displayed by the app.
struct DrinkEntry: Identifiable, Equatable, Sendable {
    let id: UUID
    let amountML: Double
    let date: Date
    let sourceName: String
    let isOwnedByApp: Bool
    let kind: DrinkKind
    let caffeineMG: Double?

    init(
        id: UUID,
        amountML: Double,
        date: Date,
        sourceName: String,
        isOwnedByApp: Bool,
        kind: DrinkKind = .water,
        caffeineMG: Double? = nil
    ) {
        self.id = id
        self.amountML = amountML
        self.date = date
        self.sourceName = sourceName
        self.isOwnedByApp = isOwnedByApp
        self.kind = kind
        self.caffeineMG = caffeineMG
    }

    var formattedAmount: String {
        Self.formatVolume(milliliters: amountML)
    }

    static func formatVolume(milliliters: Double) -> String {
        DrinkSummarySnapshot.formatVolume(milliliters: milliliters)
    }
}
