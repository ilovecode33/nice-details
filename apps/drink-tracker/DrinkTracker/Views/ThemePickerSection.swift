import SwiftUI

struct ThemePickerSection: View {
    let selectedTheme: AppTheme
    let onSelect: (AppTheme) -> Void

    var body: some View {
        Section("Theme") {
            ForEach(AppTheme.allCases) { theme in
                let isSelected = theme == selectedTheme
                Button {
                    onSelect(theme)
                } label: {
                    HStack(spacing: 12) {
                        themeSwatch(for: theme)

                        VStack(alignment: .leading, spacing: 2) {
                            Text(theme.displayName)
                                .font(.body.weight(.semibold))
                                .foregroundStyle(.primary)
                            Text(theme.shortDescription)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }

                        Spacer()

                        if isSelected {
                            Image(systemName: "checkmark.circle.fill")
                                .font(.system(size: 18, weight: .semibold))
                                .foregroundStyle(theme.accentColor)
                        }
                    }
                    .frame(minHeight: 48)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(isSelected ? .isSelected : [])
                .accessibilityIdentifier("theme-option-\(theme.rawValue)")
            }
        }
    }

    @ViewBuilder
    private func themeSwatch(for theme: AppTheme) -> some View {
        ZStack {
            switch theme {
            case .system:
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(Color.accentColor.opacity(0.18))
            case .pixel:
                RoundedRectangle(cornerRadius: 3, style: .continuous)
                    .fill(Color(red: 0.87, green: 0.94, blue: 0.84))
                    .overlay(
                        RoundedRectangle(cornerRadius: 3, style: .continuous)
                            .stroke(Color(red: 0.11, green: 0.22, blue: 0.17), lineWidth: 2)
                    )
            case .christmas:
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(Color(red: 0.06, green: 0.22, blue: 0.15))
            case .nixie:
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(Color(red: 0.11, green: 0.09, blue: 0.08))
            }

            Image(systemName: theme.previewSymbol)
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(
                    theme == .christmas
                        ? Color(red: 0.99, green: 0.80, blue: 0.30)
                        : theme.accentColor
                )
        }
        .frame(width: 36, height: 36)
        .accessibilityHidden(true)
    }
}
