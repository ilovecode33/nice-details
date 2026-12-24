import Foundation
import SwiftUI

/// Selectable visual themes for Drink Tracker.
enum AppTheme: String, CaseIterable, Identifiable, Codable, Sendable {
    case system
    case pixel
    case christmas
    case nixie

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .system: return String(localized: "Default")
        case .pixel: return String(localized: "Pixel")
        case .christmas: return String(localized: "Christmas Tree")
        case .nixie: return String(localized: "Nixie Tube")
        }
    }

    var shortDescription: String {
        switch self {
        case .system: return String(localized: "Clean native iOS style")
        case .pixel: return String(localized: "8-bit arcade blocks & crisp mono type")
        case .christmas: return String(localized: "Festive pine tree lit by your progress")
        case .nixie: return String(localized: "Warm glowing amber vacuum tubes")
        }
    }

    var previewSymbol: String {
        switch self {
        case .system: return "drop.fill"
        case .pixel: return "square.grid.3x3.fill"
        case .christmas: return "tree.fill"
        case .nixie: return "lightbulb.fill"
        }
    }

    var accentColor: Color {
        switch self {
        case .system: return .accentColor
        case .pixel: return Color(red: 0.10, green: 0.68, blue: 0.50) // Crisp retro emerald
        case .christmas: return Color(red: 0.12, green: 0.48, blue: 0.26) // Evergreen Christmas pine
        case .nixie: return Color(red: 0.96, green: 0.48, blue: 0.08) // Warm amber neon
        }
    }

    var secondaryAccentColor: Color {
        switch self {
        case .system: return .blue
        case .pixel: return Color(red: 0.14, green: 0.22, blue: 0.36)
        case .christmas: return Color(red: 0.78, green: 0.16, blue: 0.20) // Festive crimson ornament
        case .nixie: return Color(red: 1.0, green: 0.72, blue: 0.22) // Soft filament gold
        }
    }

    var fontDesign: Font.Design {
        switch self {
        case .system: return .rounded
        case .pixel: return .monospaced
        case .christmas: return .serif
        case .nixie: return .monospaced
        }
    }
}
