import SwiftUI

/// Shared visual face rendered by both `DrinkTrackerWidget` and the in-app Widget Preview.
struct DrinkWidgetFace: View {
    enum Size {
        case small
        case medium
    }

    let snapshot: DrinkSummarySnapshot
    let theme: AppTheme
    let size: Size
    var showsChrome: Bool = true
    var twinklePhase: Int = 0

    private var backgroundStyle: AnyShapeStyle {
        switch theme {
        case .pixel:
            return AnyShapeStyle(Color(red: 0.87, green: 0.94, blue: 0.84))
        case .christmas:
            return AnyShapeStyle(
                LinearGradient(
                    colors: [
                        Color(red: 0.08, green: 0.25, blue: 0.17),
                        Color(red: 0.04, green: 0.15, blue: 0.11),
                    ],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )
        case .nixie:
            return AnyShapeStyle(
                LinearGradient(
                    colors: [
                        Color(red: 0.14, green: 0.12, blue: 0.11),
                        Color(red: 0.07, green: 0.06, blue: 0.05),
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                )
            )
        case .system:
            return AnyShapeStyle(Color(.secondarySystemGroupedBackground))
        }
    }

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
        let content = Group {
            switch size {
            case .small: smallContent
            case .medium: mediumContent
            }
        }
        if showsChrome {
            content
                .padding(14)
                .background(backgroundStyle)
                .clipShape(RoundedRectangle(cornerRadius: theme == .pixel ? 6 : 20, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: theme == .pixel ? 6 : 20, style: .continuous)
                        .stroke(
                            theme == .pixel
                                ? Color(red: 0.11, green: 0.22, blue: 0.17)
                                : (theme == .christmas ? accent.opacity(0.45) : (theme == .nixie ? accent.opacity(0.32) : Color.secondary.opacity(0.15))),
                            lineWidth: theme == .pixel ? 2.5 : 1
                        )
                )
        } else {
            content
        }
    }

    private var smallContent: some View {
        VStack(alignment: .leading, spacing: 6) {
            if theme == .christmas {
                HStack(alignment: .top, spacing: 4) {
                    ChristmasTreeGraphic(progress: snapshot.progress, twinklePhase: twinklePhase)
                        .frame(width: 72, height: 84)
                    Spacer(minLength: 0)
                    VStack(alignment: .trailing, spacing: 2) {
                        Text("\(Int((snapshot.progress * 100).rounded()))%")
                            .font(.system(.subheadline, design: theme.fontDesign).monospacedDigit().weight(.bold))
                            .foregroundStyle(accent)
                        Text(snapshot.entryCount == 1 ? "1 entry" : "\(snapshot.entryCount) entries")
                            .font(.system(size: 10, design: theme.fontDesign))
                            .foregroundStyle(secondaryColor)
                            .lineLimit(1)
                    }
                    .padding(.top, 4)
                }

                Spacer(minLength: 0)

                Text(snapshot.formattedTotal)
                    .font(.system(.title2, design: theme.fontDesign).bold())
                    .foregroundStyle(primaryColor)
                    .minimumScaleFactor(0.75)
                    .lineLimit(1)

                ProgressView(value: snapshot.progress)
                    .tint(accent)

                Text("of \(snapshot.formattedGoal)")
                    .font(.system(.caption2, design: theme.fontDesign))
                    .foregroundStyle(secondaryColor)
                    .lineLimit(1)
            } else {
                HStack(alignment: .top) {
                    progressRing(size: 46, lineWidth: 5.5)
                    Spacer(minLength: 0)
                    VStack(alignment: .trailing, spacing: 2) {
                        Text("\(Int((snapshot.progress * 100).rounded()))%")
                            .font(.system(.subheadline, design: theme.fontDesign).monospacedDigit().weight(.bold))
                            .foregroundStyle(secondaryColor)
                        Text(snapshot.entryCount == 1 ? "1 entry" : "\(snapshot.entryCount) entries")
                            .font(.system(size: 10, design: theme.fontDesign))
                            .foregroundStyle(secondaryColor.opacity(0.85))
                            .lineLimit(1)
                    }
                }

                Spacer(minLength: 0)

                Text(snapshot.formattedTotal)
                    .font(.system(.title2, design: theme.fontDesign).bold())
                    .foregroundStyle(theme == .nixie ? Color(red: 1.0, green: 0.86, blue: 0.52) : primaryColor)
                    .shadow(color: theme == .nixie ? accent.opacity(0.8) : .clear, radius: 4)
                    .minimumScaleFactor(0.7)
                    .lineLimit(1)

                if theme == .pixel {
                    pixelBar(blocks: 8)
                } else {
                    ProgressView(value: snapshot.progress)
                        .tint(accent)
                }

                Text("of \(snapshot.formattedGoal)")
                    .font(.system(.caption2, design: theme.fontDesign))
                    .foregroundStyle(secondaryColor)
                    .lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private var mediumContent: some View {
        HStack(spacing: 14) {
            if theme == .christmas {
                ChristmasTreeGraphic(progress: snapshot.progress, twinklePhase: twinklePhase)
                    .frame(width: 78, height: 92)
            } else {
                progressRing(size: 68, lineWidth: 7)
            }

            VStack(alignment: .leading, spacing: 5) {
                HStack {
                    Label("Water Today", systemImage: theme.previewSymbol)
                        .font(.system(.caption, design: theme.fontDesign).weight(.semibold))
                        .foregroundStyle(accent)
                        .lineLimit(1)
                    Spacer()
                    Text(snapshot.entryCount == 1 ? "1 entry" : "\(snapshot.entryCount) entries")
                        .font(.system(.caption2, design: theme.fontDesign))
                        .foregroundStyle(secondaryColor)
                        .lineLimit(1)
                }

                Text(snapshot.formattedTotal)
                    .font(.system(.title2, design: theme.fontDesign).bold())
                    .foregroundStyle(theme == .nixie ? Color(red: 1.0, green: 0.86, blue: 0.52) : primaryColor)
                    .shadow(color: theme == .nixie ? accent.opacity(0.8) : .clear, radius: 5)
                    .minimumScaleFactor(0.75)
                    .lineLimit(1)

                if theme == .pixel {
                    pixelBar(blocks: 10)
                } else {
                    ProgressView(value: snapshot.progress)
                        .tint(accent)
                }

                Text(
                    snapshot.remainingML > 0
                        ? "\(snapshot.formattedRemaining) left to \(snapshot.formattedGoal)"
                        : "Goal reached (\(snapshot.formattedGoal))"
                )
                .font(.system(.caption2, design: theme.fontDesign))
                .foregroundStyle(secondaryColor)
                .lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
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
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}
