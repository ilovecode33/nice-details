import SwiftUI

/// Layered Christmas tree with a draped light chain whose bulbs alternate glow phases.
struct ChristmasTreeGraphic: View {
    let progress: Double
    var twinklePhase: Int = 0

    private let warmGold = Color(red: 0.99, green: 0.80, blue: 0.30)
    private let crimson = Color(red: 0.92, green: 0.25, blue: 0.28)
    private let iceCyan = Color(red: 0.56, green: 0.90, blue: 0.99)

    private var litCount: Int {
        Int((progress * 9.0).rounded(.toNearestOrAwayFromZero))
    }

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width
            let h = geo.size.height

            ZStack {
                // Soft starlight halo when goal reached.
                if progress >= 1 {
                    Circle()
                        .fill(warmGold.opacity(0.35))
                        .frame(width: w * 0.42, height: w * 0.42)
                        .offset(y: -h * 0.39)
                        .blur(radius: w * 0.06)
                }

                // Trunk.
                RoundedRectangle(cornerRadius: max(w * 0.025, 1.5))
                    .fill(Color(red: 0.42, green: 0.24, blue: 0.12))
                    .frame(width: w * 0.15, height: h * 0.16)
                    .offset(y: h * 0.39)

                // Three evergreen tiers.
                TreeTriangle()
                    .fill(Color(red: 0.11, green: 0.44, blue: 0.24))
                    .frame(width: w * 0.88, height: h * 0.36)
                    .offset(y: h * 0.14)
                TreeTriangle()
                    .fill(Color(red: 0.14, green: 0.52, blue: 0.28))
                    .frame(width: w * 0.69, height: h * 0.32)
                    .offset(y: -h * 0.05)
                TreeTriangle()
                    .fill(Color(red: 0.18, green: 0.60, blue: 0.33))
                    .frame(width: w * 0.50, height: h * 0.28)
                    .offset(y: -h * 0.23)

                // Subtle draped light-chain garland wire.
                Path { p in
                    p.move(to: CGPoint(x: w * 0.31, y: h * 0.38))
                    p.addQuadCurve(
                        to: CGPoint(x: w * 0.70, y: h * 0.34),
                        control: CGPoint(x: w * 0.50, y: h * 0.46)
                    )
                    p.move(to: CGPoint(x: w * 0.23, y: h * 0.58))
                    p.addQuadCurve(
                        to: CGPoint(x: w * 0.76, y: h * 0.54),
                        control: CGPoint(x: w * 0.49, y: h * 0.66)
                    )
                    p.move(to: CGPoint(x: w * 0.16, y: h * 0.75))
                    p.addQuadCurve(
                        to: CGPoint(x: w * 0.83, y: h * 0.72),
                        control: CGPoint(x: w * 0.50, y: h * 0.84)
                    )
                }
                .stroke(warmGold.opacity(0.45), lineWidth: max(w * 0.015, 0.8))

                // Star on top.
                Image(systemName: "star.fill")
                    .font(.system(size: w * 0.19, weight: .bold))
                    .foregroundStyle(progress >= 1 ? warmGold : warmGold.opacity(0.55))
                    .shadow(color: warmGold.opacity(progress >= 1 ? 0.9 : 0.35), radius: w * 0.06)
                    .offset(y: -h * 0.39)

                // 9 glowing bulbs lighting up bottom-to-top with alternating twinkle phases.
                let positions: [(CGFloat, CGFloat, Color)] = [
                    (-0.23, 0.24, crimson),
                    (0.0, 0.27, warmGold),
                    (0.23, 0.24, iceCyan),
                    (-0.17, 0.11, warmGold),
                    (0.16, 0.10, crimson),
                    (-0.12, -0.02, iceCyan),
                    (0.11, -0.03, warmGold),
                    (-0.06, -0.14, crimson),
                    (0.07, -0.16, iceCyan),
                ]
                ForEach(0..<positions.count, id: \.self) { idx in
                    let item = positions[idx]
                    let isProgressLit = idx < litCount
                    let isSparkle = (idx + twinklePhase) % 3 == 0
                    let bulbSize = max(w * (isSparkle && isProgressLit ? 0.095 : 0.078), 4.5)
                    Circle()
                        .fill(
                            isProgressLit
                                ? item.2.opacity(isSparkle ? 1.0 : 0.68)
                                : Color.white.opacity(isSparkle ? 0.30 : 0.15)
                        )
                        .frame(width: bulbSize, height: bulbSize)
                        .shadow(
                            color: isProgressLit && isSparkle ? item.2.opacity(0.95) : (isProgressLit ? item.2.opacity(0.45) : .clear),
                            radius: isSparkle ? w * 0.055 : w * 0.025
                        )
                        .offset(x: w * item.0, y: h * item.1)
                }
            }
            .frame(width: w, height: h)
        }
        .accessibilityHidden(true)
    }
}

private struct TreeTriangle: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: rect.midX, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
        path.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
        path.closeSubpath()
        return path
    }
}
