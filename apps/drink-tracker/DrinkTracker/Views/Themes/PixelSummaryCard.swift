import SwiftUI

/// Retro 8-bit LCD summary card with chunky pixel blocks and hard arcade borders.
struct PixelSummaryCard: View {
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

    private let screenBackground = Color(red: 0.87, green: 0.94, blue: 0.84)
    private let pixelInk = Color(red: 0.11, green: 0.22, blue: 0.17)
    private let pixelAccent = Color(red: 0.10, green: 0.56, blue: 0.39)
    private let pixelEmpty = Color(red: 0.72, green: 0.82, blue: 0.69)
    private let totalBlocks = 10

    private var filledBlocks: Int {
        Int((progress * Double(totalBlocks)).rounded(.toNearestOrAwayFromZero))
    }

    var body: some View {
        ZStack {
            // Hard offset arcade drop shadow.
            RoundedRectangle(cornerRadius: 4, style: .continuous)
                .fill(pixelInk)
                .offset(x: 4, y: 4)

            VStack(alignment: .leading, spacing: 12) {
                headerRow

                HStack(alignment: .firstTextBaseline) {
                    Text(formattedTotal.uppercased())
                        .font(.system(.largeTitle, design: .monospaced).weight(.black))
                        .foregroundStyle(pixelInk)
                    Spacer()
                    Text("\(Int((progress * 100).rounded()))%")
                        .font(.system(.headline, design: .monospaced).weight(.bold))
                        .foregroundStyle(pixelAccent)
                }

                // Chunky 10-block pixel progress meter.
                HStack(spacing: 4) {
                    ForEach(0..<totalBlocks, id: \.self) { index in
                        Rectangle()
                            .fill(index < filledBlocks ? pixelAccent : pixelEmpty)
                            .frame(height: 18)
                            .overlay(
                                Rectangle()
                                    .stroke(pixelInk, lineWidth: 1.5)
                            )
                    }
                }
                .accessibilityHidden(true)

                HStack {
                    Text(
                        progress >= 1
                            ? String(localized: "Goal reached (\(formattedGoal))")
                            : String(localized: "\(formattedRemaining) left to \(formattedGoal)")
                    )
                    .font(.system(.caption, design: .monospaced).weight(.semibold))
                    .foregroundStyle(pixelInk.opacity(0.85))

                    Spacer()

                    if caffeineMG > 0 {
                        Text(String(format: String(localized: "%.0f mg caffeine"), caffeineMG))
                            .font(.system(.caption2, design: .monospaced).weight(.bold))
                            .foregroundStyle(pixelInk)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 3)
                            .background(pixelEmpty)
                            .overlay(Rectangle().stroke(pixelInk, lineWidth: 1))
                    }
                }
            }
            .padding(18)
            .background(screenBackground)
            .overlay(
                RoundedRectangle(cornerRadius: 4, style: .continuous)
                    .stroke(pixelInk, lineWidth: 3)
            )
            .clipShape(RoundedRectangle(cornerRadius: 4, style: .continuous))
        }
        .padding(.trailing, 4)
        .padding(.bottom, 4)
        .padding(.horizontal, 2)
        .padding(.vertical, 4)
        .accessibilityElement(children: .contain)
    }

    private var headerRow: some View {
        HStack(spacing: 4) {
            Button(action: onPreviousDay) {
                Image(systemName: "chevron.left")
                    .font(.system(size: 14, weight: .black))
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .foregroundStyle(pixelInk)
            .accessibilityLabel("Previous Day")

            VStack(alignment: .leading, spacing: 2) {
                Text(dateTitle.uppercased())
                    .font(.system(.subheadline, design: .monospaced).weight(.black))
                    .foregroundStyle(pixelInk)
                Text(
                    entryCount == 1
                        ? String(localized: "1 entry")
                        : String(localized: "\(entryCount) entries")
                )
                .font(.system(.caption2, design: .monospaced).weight(.semibold))
                .foregroundStyle(pixelInk.opacity(0.75))
            }

            Spacer()

            pixelDropletBadge

            Button(action: onNextDay) {
                Image(systemName: "chevron.right")
                    .font(.system(size: 14, weight: .black))
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .foregroundStyle(isViewingToday ? pixelInk.opacity(0.25) : pixelInk)
            .disabled(isViewingToday)
            .accessibilityLabel("Next Day")
        }
        .padding(.horizontal, -10)
        .padding(.vertical, -8)
    }

    private var pixelDropletBadge: some View {
        let pattern = [
            "00100",
            "01110",
            "11011",
            "11111",
            "01110",
        ]
        return VStack(spacing: 1.5) {
            ForEach(0..<pattern.count, id: \.self) { row in
                HStack(spacing: 1.5) {
                    ForEach(0..<5, id: \.self) { col in
                        let idx = pattern[row].index(pattern[row].startIndex, offsetBy: col)
                        Rectangle()
                            .fill(pattern[row][idx] == "1" ? pixelAccent : Color.clear)
                            .frame(width: 4, height: 4)
                    }
                }
            }
        }
        .accessibilityHidden(true)
    }
}
