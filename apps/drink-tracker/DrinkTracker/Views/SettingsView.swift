import SwiftUI
import UIKit

struct SettingsView: View {
    @ObservedObject var viewModel: DrinkTrackerViewModel
    @State private var didRefreshWidget = false

    private let goalPresets: [Double] = [1500, 2000, 2500, 3000]

    var body: some View {
        Form {
            ThemePickerSection(
                selectedTheme: viewModel.selectedTheme,
                onSelect: { viewModel.updateTheme($0) }
            )

            Section("Daily Water Goal") {
                Stepper(
                    value: Binding(
                        get: { viewModel.dailyGoalML },
                        set: { viewModel.updateDailyGoal(milliliters: $0) }
                    ),
                    in: 500...6000,
                    step: 100
                ) {
                    LabeledContent("Goal", value: viewModel.formattedDailyGoal)
                }
                .frame(minHeight: 44)
                .accessibilityIdentifier("daily-goal-stepper")
                .accessibilityValue(viewModel.formattedDailyGoal)

                HStack(spacing: 8) {
                    ForEach(goalPresets, id: \.self) { preset in
                        let isSelected = viewModel.dailyGoalML == preset
                        Button {
                            viewModel.updateDailyGoal(milliliters: preset)
                        } label: {
                            Text(DrinkEntry.formatVolume(milliliters: preset))
                                .font(.caption.weight(.semibold))
                                .frame(maxWidth: .infinity, minHeight: 44)
                        }
                        .buttonStyle(.borderedProminent)
                        .tint(isSelected ? .accentColor : Color(.secondarySystemFill))
                        .foregroundStyle(isSelected ? .white : .primary)
                        .accessibilityAddTraits(isSelected ? .isSelected : [])
                    }
                }
                .listRowInsets(EdgeInsets(top: 8, leading: 16, bottom: 8, trailing: 16))
            }

            Section("Widget Preview") {
                let previewSnapshot = DrinkSummarySnapshot(
                    totalML: max(viewModel.todayTotalML, 700),
                    goalML: viewModel.dailyGoalML,
                    entryCount: max(viewModel.entries.count, 2),
                    updatedAt: Date()
                )
                VStack(spacing: 12) {
                    DrinkWidgetFace(snapshot: previewSnapshot, theme: viewModel.selectedTheme, size: .medium)
                        .frame(height: 136)
                    HStack {
                        DrinkWidgetFace(snapshot: previewSnapshot, theme: viewModel.selectedTheme, size: .small)
                            .frame(width: 146, height: 146)
                        Spacer()
                    }
                }
                .listRowInsets(EdgeInsets(top: 12, leading: 16, bottom: 12, trailing: 16))
                .listRowBackground(Color.clear)
            }

            Section("Widget") {
                Button {
                    viewModel.refreshWidget()
                    didRefreshWidget = true
                } label: {
                    HStack {
                        Label("Refresh Widget", systemImage: "arrow.clockwise")
                        Spacer()
                        if didRefreshWidget {
                            Image(systemName: "checkmark")
                                .foregroundStyle(.tint)
                        }
                    }
                    .frame(minHeight: 44)
                }
            }

            Section("Permissions") {
                Button {
                    guard let url = URL(string: UIApplication.openSettingsURLString) else { return }
                    UIApplication.shared.open(url)
                } label: {
                    Label("Open iOS Settings", systemImage: "arrow.up.right.square")
                        .frame(minHeight: 44, alignment: .leading)
                }
            }
        }
        .navigationTitle("Settings")
        .navigationBarTitleDisplayMode(.inline)
    }
}
