import SwiftUI
import WidgetKit

struct DrinkTrackerWidgetView: View {
    let snapshot: DrinkSummarySnapshot
    let theme: AppTheme
    var twinklePhase: Int = 0

    @Environment(\.widgetFamily) private var family

    private var primaryColor: Color {
        switch theme {
        case .pixel: return Color(red: 0.11, green: 0.22, blue: 0.17)
        case .christmas, .nixie: return .white
        case .system: return .primary
        }
    }

    private var secondaryColor: Color {
        switch theme {
        case .pixel: return Color(red: 0.11, green: 0.22, blue: 0.17).opacity(0.75)
        case .christmas: return Color.white.opacity(0.8)
        case .nixie: return Color.white.opacity(0.65)
        case .system: return .secondary
        }
    }

    private var accent: Color {
        switch theme {
        case .christmas: return Color(red: 0.99, green: 0.80, blue: 0.30)
        default: return theme.accentColor
        }
    }

    var body: some View {
        switch family {
        case .systemMedium:
            mediumView
        case .accessoryCircular:
            circularAccessoryView
        default:
            smallView
        }
    }

    private var smallView: some View {
        DrinkWidgetFace(
            snapshot: snapshot,
            theme: theme,
            size: .small,
            showsChrome: false,
            twinklePhase: twinklePhase
        )
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Water today: \(snapshot.formattedTotal) of \(snapshot.formattedGoal)")
    }

    private var mediumView: some View {
        DrinkWidgetFace(
            snapshot: snapshot,
            theme: theme,
            size: .medium,
            showsChrome: false,
            twinklePhase: twinklePhase
        )
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
            "Water today: \(snapshot.formattedTotal) of \(snapshot.formattedGoal), \(snapshot.entryCount) entries"
        )
    }

    private var circularAccessoryView: some View {
        Gauge(value: snapshot.progress) {
            Image(systemName: theme.previewSymbol)
        } currentValueLabel: {
            Text(shortVolume)
                .font(.system(size: 10, weight: .semibold, design: theme.fontDesign))
        }
        .gaugeStyle(.accessoryCircular)
        .accessibilityLabel("Water today: \(snapshot.formattedTotal)")
    }

    private func pixelBar(blocks: Int) -> some View {
        let filled = Int((snapshot.progress * Double(blocks)).rounded(.toNearestOrAwayFromZero))
        let ink = Color(red: 0.11, green: 0.22, blue: 0.17)
        let empty = Color(red: 0.72, green: 0.82, blue: 0.69)
        return HStack(spacing: 2.5) {
            ForEach(0..<blocks, id: \.self) { idx in
                Rectangle()
                    .fill(idx < filled ? theme.accentColor : empty)
                    .frame(height: 10)
                    .overlay(Rectangle().stroke(ink, lineWidth: 1))
            }
        }
        .accessibilityHidden(true)
    }

    private var shortVolume: String {
        if snapshot.totalML >= 1000 {
            return String(format: "%.1fL", snapshot.totalML / 1000)
        }
        return String(format: "%.0f", snapshot.totalML)
    }

    private func progressRing(size: CGFloat, lineWidth: CGFloat) -> some View {
        ZStack {
            Circle()
                .stroke(accent.opacity(0.22), lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: snapshot.progress)
                .stroke(
                    accent,
                    style: StrokeStyle(lineWidth: lineWidth, lineCap: .round)
                )
                .rotationEffect(.degrees(-90))
            Image(systemName: theme.previewSymbol)
                .font(.system(size: size * 0.34, weight: .semibold))
                .foregroundStyle(accent)
                .widgetAccentable()
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}
