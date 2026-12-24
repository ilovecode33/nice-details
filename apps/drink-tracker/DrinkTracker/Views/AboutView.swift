import SwiftUI

struct AboutView: View {
    @ObservedObject var viewModel: DrinkTrackerViewModel

    private var appVersion: String {
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0.0"
        let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "1"
        return "\(version) (\(build))"
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    HStack(spacing: 16) {
                        Image("AppIconPreview")
                            .resizable()
                            .scaledToFill()
                            .frame(width: 60, height: 60)
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                            .accessibilityHidden(true)

                        VStack(alignment: .leading, spacing: 4) {
                            Text("Drink Tracker")
                                .font(.title3.bold())
                            Text("Version \(appVersion)")
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .padding(.vertical, 6)
                }

                Section {
                    NavigationLink {
                        SettingsView(viewModel: viewModel)
                    } label: {
                        Label("Settings", systemImage: "gearshape")
                            .frame(minHeight: 44, alignment: .leading)
                    }
                }

                Section("Apple Health") {
                    HStack {
                        Text("Status")
                        Spacer()
                        HStack(spacing: 6) {
                            Image(
                                systemName: viewModel.isAuthorized
                                    ? "checkmark.circle.fill"
                                    : "circle.dashed"
                            )
                            Text(viewModel.isAuthorized ? "Connected" : "Not connected")
                        }
                        .foregroundStyle(viewModel.isAuthorized ? .green : .secondary)
                        .fixedSize()
                    }
                    .frame(minHeight: 44)

                    HStack {
                        Text("Daily Goal")
                        Spacer()
                        Text(viewModel.formattedDailyGoal)
                            .foregroundStyle(.secondary)
                    }
                    .frame(minHeight: 44)
                }

                Section("Privacy") {
                    Text(
                        "Your water entries are stored directly in Apple Health. The Home Screen widget reads only today's summary from your device's shared App Group container."
                    )
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .padding(.vertical, 4)
                }
            }
            .navigationTitle("About")
        }
    }
}
