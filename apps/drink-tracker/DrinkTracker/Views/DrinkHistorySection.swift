import SwiftUI

struct DrinkHistorySection: View {
    let dateTitle: String
    let entries: [DrinkEntry]
    let isLoading: Bool
    let onDelete: (DrinkEntry) -> Void

    var body: some View {
        Section(String(localized: "\(dateTitle)'s Log")) {
            if isLoading && entries.isEmpty {
                HStack {
                    ProgressView()
                    Text("Loading from Apple Health...")
                        .foregroundStyle(.secondary)
                }
                .frame(minHeight: 44)
            } else if entries.isEmpty {
                VStack(alignment: .leading, spacing: 4) {
                    Text("No drinks logged")
                        .font(.subheadline.weight(.medium))
                    Text("Tap a preset above to save your first entry to Apple Health.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                .padding(.vertical, 8)
            } else {
                ForEach(entries) { entry in
                    HStack(spacing: 12) {
                        Image(systemName: entry.kind.systemImage)
                            .font(.system(size: 18, weight: .semibold))
                            .foregroundStyle(.tint)
                            .frame(width: 24, height: 24, alignment: .center)
                            .accessibilityHidden(true)

                        VStack(alignment: .leading, spacing: 2) {
                            Text(entry.formattedAmount)
                                .font(.body.weight(.semibold))
                            Text("\(entry.kind.displayName) · \(entry.sourceName)")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }

                        Spacer()

                        Text(entry.date, style: .time)
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                    }
                    .frame(minHeight: 44)
                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                        if entry.isOwnedByApp {
                            Button(role: .destructive) {
                                onDelete(entry)
                            } label: {
                                Label("Delete", systemImage: "trash")
                            }
                        }
                    }
                    .accessibilityElement(children: .combine)
                }
            }
        }
    }
}
