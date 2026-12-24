import SwiftUI

/// Vintage warm amber Nixie vacuum tube display card.
struct NixieSummaryCard: View {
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

    private let housingTop = Color(red: 0.14, green: 0.12, blue: 0.11)
    private let housingBottom = Color(red: 0.08, green: 0.07, blue: 0.06)
    private let amber = Color(red: 1.0, green: 0.56, blue: 0.14)
    private let amberCore = Color(red: 1.0, green: 0.86, blue: 0.52)

    private var tubeCharacters: [String] {
        // Strip spaces so digits and unit stay crisp inside vacuum tubes.
        let parts = formattedTotal.split(separator: " ")
        let numeric = parts.first.map(String.init) ?? "0"
        return numeric.map { String($0) }
    }

    private var unitLabel: String {
        let parts = formattedTotal.split(separator: " ")
        return parts.count > 1 ? String(parts[1]) : "ml"
    }

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [housingTop, housingBottom],
                startPoint: .top,
                endPoint: .bottom
            )

            VStack(alignment: .leading, spacing: 14) {
                headerRow

                HStack(alignment: .bottom, spacing: 8) {
                    ForEach(Array(tubeCharacters.enumerated()), id: \.offset) { _, ch in
                        NixieTubeCell(character: ch, amber: amber, amberCore: amberCore)
                    }

                    Text(unitLabel)
                        .font(.system(.headline, design: .monospaced).weight(.semibold))
                        .foregroundStyle(amber.opacity(0.85))
                        .padding(.bottom, 10)

                    Spacer(minLength: 0)

                    Text("\(Int((progress * 100).rounded()))%")
                        .font(.system(.subheadline, design: .monospaced).weight(.bold))
                        .foregroundStyle(amberCore)
                        .shadow(color: amber.opacity(0.65), radius: 4)
                        .padding(.bottom, 10)
                }

                // Glowing filament progress meter.
                GeometryReader { geo in
                    ZStack(alignment: .leading) {
                        Capsule()
                            .fill(Color.white.opacity(0.08))
                        Capsule()
                            .fill(
                                LinearGradient(
                                    colors: [amber, amberCore],
                                    startPoint: .leading,
                                    endPoint: .trailing
                                )
                            )
                            .frame(width: max(geo.size.width * progress, 4))
                            .shadow(color: amber.opacity(0.75), radius: 5)
                    }
                }
                .frame(height: 6)
                .accessibilityHidden(true)

                HStack {
                    Text(
                        progress >= 1
                            ? String(localized: "Goal reached (\(formattedGoal))")
                            : String(localized: "\(formattedRemaining) left to \(formattedGoal)")
                    )
                    .font(.system(.caption, design: .monospaced))
                    .foregroundStyle(Color.white.opacity(0.7))

                    Spacer()

                    if caffeineMG > 0 {
                        Text(String(format: String(localized: "%.0f mg caffeine"), caffeineMG))
                            .font(.system(.caption2, design: .monospaced).weight(.semibold))
                            .foregroundStyle(amber)
                    }
                }
            }
            .padding(18)
        }
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .stroke(amber.opacity(0.3), lineWidth: 1.5)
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
            .foregroundStyle(amber.opacity(0.85))
            .accessibilityLabel("Previous Day")

            VStack(alignment: .leading, spacing: 1) {
                Text(dateTitle)
                    .font(.system(.subheadline, design: .monospaced).weight(.bold))
                    .foregroundStyle(Color.white.opacity(0.92))
                Text(
                    entryCount == 1
                        ? String(localized: "1 entry")
                        : String(localized: "\(entryCount) entries")
                )
                .font(.system(.caption2, design: .monospaced))
                .foregroundStyle(Color.white.opacity(0.55))
            }

            Spacer()

            Button(action: onNextDay) {
                Image(systemName: "chevron.right")
                    .font(.subheadline.weight(.semibold))
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .foregroundStyle(isViewingToday ? amber.opacity(0.2) : amber.opacity(0.85))
            .disabled(isViewingToday)
            .accessibilityLabel("Next Day")
        }
        .padding(.horizontal, -12)
        .padding(.vertical, -8)
    }
}

private struct NixieTubeCell: View {
    let character: String
    let amber: Color
    let amberCore: Color

    var body: some View {
        ZStack {
            // Cylindrical dark glass envelope.
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [
                            Color.white.opacity(0.08),
                            Color.black.opacity(0.45),
                            Color.black.opacity(0.62),
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )

            // Faint inactive filament mesh lines.
            VStack(spacing: 6) {
                ForEach(0..<7, id: \.self) { _ in
                    Rectangle()
                        .fill(Color.white.opacity(0.045))
                        .frame(height: 1)
                }
            }
            .padding(.horizontal, 4)

            // Subtle amber halo.
            Circle()
                .fill(amber.opacity(0.22))
                .frame(width: 34, height: 34)
                .blur(radius: 8)

            // Glowing filament glyph.
            Text(character)
                .font(.system(size: 32, weight: .medium, design: .monospaced))
                .foregroundStyle(amberCore)
                .shadow(color: amber, radius: 3)
                .shadow(color: amber.opacity(0.85), radius: 8)

            // Top glass specular glint.
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .stroke(
                    LinearGradient(
                        colors: [Color.white.opacity(0.26), amber.opacity(0.22), Color.white.opacity(0.06)],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    ),
                    lineWidth: 1.2
                )
        }
        .frame(width: 40, height: 60)
        .accessibilityLabel(character)
    }
}
