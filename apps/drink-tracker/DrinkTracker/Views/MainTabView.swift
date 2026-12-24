import SwiftUI

struct MainTabView: View {
    @ObservedObject var viewModel: DrinkTrackerViewModel

    var body: some View {
        TabView {
            ContentView(viewModel: viewModel)
                .tabItem {
                    Label("Water", systemImage: "drop.fill")
                }

            DashboardView(viewModel: viewModel)
                .tabItem {
                    Label("Dashboard", systemImage: "chart.bar.fill")
                }

            AboutView(viewModel: viewModel)
                .tabItem {
                    Label("About", systemImage: "info.circle.fill")
                }
        }
        .tint(viewModel.selectedTheme.accentColor)
        .task {
            await viewModel.restoreSessionIfNeeded()
        }
    }
}
