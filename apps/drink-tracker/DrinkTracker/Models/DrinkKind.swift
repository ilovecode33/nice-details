import Foundation

/// Supported beverage categories logged by the app.
enum DrinkKind: String, CaseIterable, Identifiable, Codable, Sendable {
    case water
    case milk
    case coffee

    static let metadataKey = "com.ilovecode33.drinktracker.kind"
    static let entryGroupIDMetadataKey = "com.ilovecode33.drinktracker.entry_group_id"

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .water: return String(localized: "Water")
        case .milk: return String(localized: "Milk")
        case .coffee: return String(localized: "Coffee")
        }
    }

    var systemImage: String {
        switch self {
        case .water: return "drop.fill"
        case .milk: return "mug.fill"
        case .coffee: return "cup.and.saucer.fill"
        }
    }

    /// Rough caffeine estimate in milligrams per milliliter (only used for coffee).
    var estimatedCaffeineMGPerML: Double {
        switch self {
        case .coffee: return 95.0 / 240.0
        case .water, .milk: return 0
        }
    }

    func estimatedCaffeineMG(for amountML: Double) -> Double? {
        let estimate = (amountML * estimatedCaffeineMGPerML).rounded()
        return estimate > 0 ? estimate : nil
    }
}
