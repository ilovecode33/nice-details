import Foundation

/// Common drink serving presets for one-tap logging.
struct DrinkPreset: Identifiable, Equatable, Sendable {
    let id: String
    let title: String
    let kind: DrinkKind
    let amountML: Double
    let caffeineMG: Double?
    let systemImage: String

    init(
        id: String,
        title: String,
        kind: DrinkKind = .water,
        amountML: Double,
        caffeineMG: Double? = nil,
        systemImage: String
    ) {
        self.id = id
        self.title = title
        self.kind = kind
        self.amountML = amountML
        self.caffeineMG = caffeineMG
        self.systemImage = systemImage
    }

    static let defaults: [DrinkPreset] = [
        DrinkPreset(id: "water-glass", title: "Water", kind: .water, amountML: 250, systemImage: "drop.fill"),
        DrinkPreset(id: "water-bottle", title: "Bottle", kind: .water, amountML: 500, systemImage: "waterbottle.fill"),
        DrinkPreset(id: "milk-cup", title: "Milk", kind: .milk, amountML: 250, systemImage: "mug.fill"),
        DrinkPreset(
            id: "coffee-cup",
            title: "Coffee",
            kind: .coffee,
            amountML: 240,
            caffeineMG: 95,
            systemImage: "cup.and.saucer.fill"
        ),
    ]
}
