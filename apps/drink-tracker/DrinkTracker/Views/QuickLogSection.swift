import SwiftUI

struct QuickLogSection: View {
    let isSaving: Bool
    let onSelectPreset: (DrinkPreset) -> Void
    let onOpenCustom: () -> Void

    private let columns = [
        GridItem(.flexible(), spacing: 12),
        GridItem(.flexible(), spacing: 12),
    ]

    var body: some View {
        Section("Quick Log") {
            LazyVGrid(columns: columns, spacing: 12) {
                ForEach(DrinkPreset.defaults) { preset in
                    Button {
                        onSelectPreset(preset)
                    } label: {
                        HStack(spacing: 10) {
                            Image(systemName: preset.systemImage)
                                .font(.system(size: 18, weight: .semibold))
                                .foregroundStyle(.tint)
                                .frame(width: 24, height: 24, alignment: .center)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(LocalizedStringKey(preset.title))
                                    .font(.subheadline.weight(.semibold))
                                    .foregroundStyle(.primary)
                                Text(subtitle(for: preset))
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                            Spacer(minLength: 0)
                        }
                        .padding(.horizontal, 12)
                        .frame(maxWidth: .infinity, minHeight: 52)
                        .background(
                            RoundedRectangle(cornerRadius: 12, style: .continuous)
                                .fill(Color(.tertiarySystemGroupedBackground))
                        )
                    }
                    .buttonStyle(.plain)
                    .disabled(isSaving)
                    .accessibilityLabel("Log \(preset.title), \(DrinkEntry.formatVolume(milliliters: preset.amountML))")
                }
            }
            .listRowInsets(EdgeInsets(top: 12, leading: 16, bottom: 12, trailing: 16))

            Button(action: onOpenCustom) {
                Label("Log Custom Amount", systemImage: "slider.horizontal.3")
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            .disabled(isSaving)
        }
    }

    private func subtitle(for preset: DrinkPreset) -> String {
        let volume = DrinkEntry.formatVolume(milliliters: preset.amountML)
        if let caffeine = preset.caffeineMG, caffeine > 0 {
            return "\(volume) · \(Int(caffeine)) mg"
        }
        return volume
    }
}
