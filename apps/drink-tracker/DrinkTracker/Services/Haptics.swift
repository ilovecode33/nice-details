import UIKit

/// Subtle native haptic cues for logging, deletion, navigation, and goal milestones.
@MainActor
enum Haptics {
    private static let lightImpact = UIImpactFeedbackGenerator(style: .light)
    private static let mediumImpact = UIImpactFeedbackGenerator(style: .medium)
    private static let selectionGenerator = UISelectionFeedbackGenerator()
    private static let notificationGenerator = UINotificationFeedbackGenerator()

    static func loggedDrink(reachedGoal: Bool) {
        if reachedGoal {
            notificationGenerator.prepare()
            notificationGenerator.notificationOccurred(.success)
        } else {
            mediumImpact.prepare()
            mediumImpact.impactOccurred(intensity: 0.75)
        }
    }

    static func deletedEntry() {
        lightImpact.prepare()
        lightImpact.impactOccurred(intensity: 0.85)
    }

    static func selectionChanged() {
        selectionGenerator.prepare()
        selectionGenerator.selectionChanged()
    }

    static func errorOccurred() {
        notificationGenerator.prepare()
        notificationGenerator.notificationOccurred(.error)
    }
}
