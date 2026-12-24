import SwiftUI

@main
struct DrinkTrackerApp: App {
    @StateObject private var viewModel: DrinkTrackerViewModel

    init() {
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-ui-testing") {
            let suiteName = "com.ilovecode33.drinktracker.uitesting"
            let defaults = UserDefaults(suiteName: suiteName)
            defaults?.removePersistentDomain(forName: suiteName)
            _viewModel = StateObject(
                wrappedValue: DrinkTrackerViewModel(
                    healthStore: UITestingHealthKitStore(),
                    summaryStore: DrinkSummaryStore(defaults: defaults)
                )
            )
            return
        }
        #endif

        _viewModel = StateObject(
            wrappedValue: DrinkTrackerViewModel(
                healthStore: HealthKitService()
            )
        )
    }

    var body: some Scene {
        WindowGroup {
            MainTabView(viewModel: viewModel)
        }
    }
}
