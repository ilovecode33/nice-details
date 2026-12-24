import SwiftUI

/// Cozy Christmas Eve pine tree card whose light-chain bulbs twinkle gently inside the app.
struct ChristmasSummaryCard: View {
    let dateTitle: String
    let formattedTotal: String
    let formattedGoal: String
    let formattedRemaining: String
    let progress: Double
    let entryCount: Int
    let caffeineMG: Double
    let isViewingToday: Bool
    let onPreviousDay: () -> Void
    let onNextDay: () -> Void

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private let pineTop = Color(red: 0.08, green: 0.25, blue: 0.17)
    private let pineBottom = Color(red: 0.04, green: 0.15, blue: 0.11)
    private let warmGold = Color(red: 0.99, green: 0.80, blue: 0.30)

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [pineTop, pineBottom],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )

            snowOverlay

            VStack(alignment: .leading, spacing: 12) {
                headerRow

                HStack(alignment: .center, spacing: 16) {
                    TimelineView(.periodic(from: .now, by: reduceMotion ? 3600 : 1.1)) { context in
                        let phase = reduceMotion ? 0 : Int(context.date.timeIntervalSinceReferenceDate) % 3
                        ChristmasTreeGraphic(progress: progress, twinklePhase: phase)
                            .animation(reduceMotion ? nil : .easeInOut(duration: 0.6), value: phase)
                    }
                    .frame(width: 96, height: 112)

                    VStack(alignment: .leading, spacing: 6) {
                        Text(formattedTotal)
                            .font(.system(.largeTitle, design: .serif).bold())
                            .foregroundStyle(.white)
                            .minimumScaleFactor(0.75)
                            .lineLimit(1)

                        Text("\(Int((progress * 100).rounded()))% · \(formattedGoal)")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(warmGold)

                        ProgressView(value: progress)
                            .tint(warmGold)

                        Text(
                            progress >= 1
                                ? String(localized: "Goal reached (\(formattedGoal))")
                                : String(localized: "\(formattedRemaining) left to \(formattedGoal)")
                        )
                        .font(.caption)
                        .foregroundStyle(.white.opacity(0.85))
                        .lineLimit(1)

                        if caffeineMG > 0 {
                            HStack(spacing: 4) {
                                Image(systemName: "cup.and.saucer.fill")
                                    .font(.system(size: 11, weight: .semibold))
                                Text(String(format: String(localized: "%.0f mg caffeine"), caffeineMG))
                            }
                            .font(.caption2.weight(.medium))
                            .foregroundStyle(.white.opacity(0.85))
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            .padding(18)
        }
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .stroke(warmGold.opacity(0.4), lineWidth: 1.5)
        )
        .padding(.vertical, 4)
        .accessibilityElement(children: .contain)
    }

    private var headerRow: some View {
        HStack(spacing: 4) {
            Button(action: onPreviousDay) {
                Image(systemName: "chevron.left")
                    .font(.subheadline.weight(.semibold))
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .foregroundStyle(.white.opacity(0.85))
            .accessibilityLabel("Previous Day")

            VStack(alignment: .leading, spacing: 1) {
                Text(dateTitle)
                    .font(.system(.subheadline, design: .serif).weight(.bold))
                    .foregroundStyle(.white)
                Text(
                    entryCount == 1
                        ? String(localized: "1 entry")
                        : String(localized: "\(entryCount) entries")
                )
                .font(.caption)
                .foregroundStyle(.white.opacity(0.72))
            }

            Spacer()

            Button(action: onNextDay) {
                Image(systemName: "chevron.right")
                    .font(.subheadline.weight(.semibold))
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .foregroundStyle(isViewingToday ? .white.opacity(0.28) : .white.opacity(0.85))
            .disabled(isViewingToday)
            .accessibilityLabel("Next Day")
        }
        .padding(.horizontal, -12)
        .padding(.vertical, -8)
    }

    private var snowOverlay: some View {
        GeometryReader { geo in
            let flakes: [(CGFloat, CGFloat, CGFloat)] = [
                (0.12, 0.18, 3),
                (0.86, 0.14, 4),
                (0.72, 0.28, 2.5),
                (0.28, 0.44, 2),
                (0.92, 0.62, 3),
                (0.46, 0.16, 2.5),
                (0.62, 0.86, 2),
            ]
            ForEach(0..<flakes.count, id: \.self) { i in
                Circle()
                    .fill(Color.white.opacity(0.28))
                    .frame(width: flakes[i].2, height: flakes[i].2)
                    .position(x: geo.size.width * flakes[i].0, y: geo.size.height * flakes[i].1)
            }
        }
        .accessibilityHidden(true)
    }
}
