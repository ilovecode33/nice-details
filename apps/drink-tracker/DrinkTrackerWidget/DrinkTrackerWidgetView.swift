import SwiftUI
import WidgetKit

struct DrinkTrackerWidgetView: View {
    let snapshot: DrinkSummarySnapshot

    @Environment(\.widgetFamily) private var family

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
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .top) {
                progressRing(size: 40, lineWidth: 5)
                Spacer()
                Text("\(Int((snapshot.progress * 100).rounded()))%")
                    .font(.caption.monospacedDigit().weight(.semibold))
                    .foregroundStyle(.secondary)
            }

            Spacer(minLength: 0)

            Text(snapshot.formattedTotal)
                .font(.system(.title2, design: .rounded).bold())
                .minimumScaleFactor(0.7)
                .lineLimit(1)

            Text("of \(snapshot.formattedGoal)")
                .font(.caption)
                .foregroundStyle(.secondary)
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
            "Water today: \(snapshot.formattedTotal) of \(snapshot.formattedGoal)"
        )
    }

    private var mediumView: some View {
        HStack(spacing: 16) {
            progressRing(size: 76, lineWidth: 8)

            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Label("Water Today", systemImage: "drop.fill")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.tint)
                    Spacer()
                    Text(snapshot.entryCount == 1 ? "1 entry" : "\(snapshot.entryCount) entries")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }

                Text(snapshot.formattedTotal)
                    .font(.system(.title, design: .rounded).bold())
                    .minimumScaleFactor(0.75)
                    .lineLimit(1)

                ProgressView(value: snapshot.progress)
                    .tint(.accentColor)

                Text(
                    snapshot.remainingML > 0
                        ? "\(snapshot.formattedRemaining) left to \(snapshot.formattedGoal)"
                        : "Goal reached (\(snapshot.formattedGoal))"
                )
                .font(.caption)
                .foregroundStyle(.secondary)
                .lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
            "Water today: \(snapshot.formattedTotal) of \(snapshot.formattedGoal), \(snapshot.entryCount) entries"
        )
    }

    private var circularAccessoryView: some View {
        Gauge(value: snapshot.progress) {
            Image(systemName: "drop.fill")
        } currentValueLabel: {
            Text(shortVolume)
                .font(.system(size: 10, weight: .semibold, design: .rounded))
        }
        .gaugeStyle(.accessoryCircular)
        .accessibilityLabel("Water today: \(snapshot.formattedTotal)")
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
                .stroke(Color.accentColor.opacity(0.2), lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: snapshot.progress)
                .stroke(
                    Color.accentColor,
                    style: StrokeStyle(lineWidth: lineWidth, lineCap: .round)
                )
                .rotationEffect(.degrees(-90))
            Image(systemName: "drop.fill")
                .font(.system(size: size * 0.34, weight: .semibold))
                .foregroundStyle(.tint)
                .widgetAccentable()
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}
