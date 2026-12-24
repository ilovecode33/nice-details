import SwiftUI

struct TodaySummaryCard: View {
    let theme: AppTheme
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

    var body: some View {
        switch theme {
        case .pixel:
            PixelSummaryCard(
                dateTitle: dateTitle,
                formattedTotal: formattedTotal,
                formattedGoal: formattedGoal,
                formattedRemaining: formattedRemaining,
                progress: progress,
                entryCount: entryCount,
                caffeineMG: caffeineMG,
                isViewingToday: isViewingToday,
                onPreviousDay: onPreviousDay,
                onNextDay: onNextDay
            )
        case .christmas:
            ChristmasSummaryCard(
                dateTitle: dateTitle,
                formattedTotal: formattedTotal,
                formattedGoal: formattedGoal,
                formattedRemaining: formattedRemaining,
                progress: progress,
                entryCount: entryCount,
                caffeineMG: caffeineMG,
                isViewingToday: isViewingToday,
                onPreviousDay: onPreviousDay,
                onNextDay: onNextDay
            )
        case .nixie:
            NixieSummaryCard(
                dateTitle: dateTitle,
                formattedTotal: formattedTotal,
                formattedGoal: formattedGoal,
                formattedRemaining: formattedRemaining,
                progress: progress,
                entryCount: entryCount,
                caffeineMG: caffeineMG,
                isViewingToday: isViewingToday,
                onPreviousDay: onPreviousDay,
                onNextDay: onNextDay
            )
        case .system:
            defaultCard
        }
    }

    private var defaultCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 4) {
                Button(action: onPreviousDay) {
                    Image(systemName: "chevron.left")
                        .font(.subheadline.weight(.semibold))
                        .frame(width: 44, height: 44)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .foregroundStyle(.secondary)
                .accessibilityLabel("Previous Day")

                VStack(alignment: .leading, spacing: 1) {
                    Text(dateTitle)
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(.primary)
                    Text(
                        entryCount == 1
                            ? String(localized: "1 entry")
                            : String(localized: "\(entryCount) entries")
                    )
                    .font(.caption)
                    .foregroundStyle(.secondary)
                }

                Spacer()

                Button(action: onNextDay) {
                    Image(systemName: "chevron.right")
                        .font(.subheadline.weight(.semibold))
                        .frame(width: 44, height: 44)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .foregroundStyle(isViewingToday ? Color.secondary.opacity(0.35) : .secondary)
                .disabled(isViewingToday)
                .accessibilityLabel("Next Day")
            }
            .padding(.horizontal, -12)
            .padding(.vertical, -8)

            HStack(alignment: .firstTextBaseline, spacing: 12) {
                Text(formattedTotal)
                    .font(.system(.largeTitle, design: .rounded).bold())
                    .contentTransition(reduceMotion ? .identity : .numericText())
                    .animation(reduceMotion ? nil : .snappy, value: formattedTotal)

                Spacer()

                Text("\(Int((progress * 100).rounded()))%")
                    .font(.subheadline.monospacedDigit().weight(.semibold))
                    .foregroundStyle(.tint)
            }

            ProgressView(value: progress)
                .tint(.accentColor)
                .animation(reduceMotion ? nil : .snappy, value: progress)

            HStack {
                Text(
                    progress >= 1
                        ? String(localized: "Goal reached (\(formattedGoal))")
                        : String(localized: "\(formattedRemaining) left to \(formattedGoal)")
                )
                .font(.caption)
                .foregroundStyle(.secondary)

                Spacer()

                if caffeineMG > 0 {
                    HStack(spacing: 4) {
                        Image(systemName: "cup.and.saucer.fill")
                            .font(.system(size: 12, weight: .semibold))
                            .frame(width: 16, height: 16, alignment: .center)
                        Text(String(format: String(localized: "%.0f mg caffeine"), caffeineMG))
                    }
                    .font(.caption.weight(.medium))
                    .foregroundStyle(.secondary)
                }
            }
        }
        .padding(20)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .fill(Color(.secondarySystemGroupedBackground))
        )
        .padding(.vertical, 4)
        .accessibilityElement(children: .contain)
    }
}
