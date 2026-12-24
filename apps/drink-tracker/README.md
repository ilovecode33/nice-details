# Drink Tracker (iOS)

Native SwiftUI iOS app (iOS 17+) that connects to Apple HealthKit to log and display daily water
intake (`HKQuantityType.dietaryWater`).

## Features

- Request Apple Health read/write permission for water intake (`dietaryWater`).
- Display today's total hydration volume (formatted in `ml` or `L`) and logged entry count.
- One-tap quick logging presets (Cup 200 ml, Glass 250 ml, Bottle 500 ml, Large 750 ml).
- Custom amount sheet with date/time picker.
- Today's entry history with pull-to-refresh and swipe-to-delete for entries created by this app.
- Home Screen and Lock Screen **Water Intake** widget (`systemSmall`, `systemMedium`,
  `accessoryCircular`) synced via App Group `group.com.ilovecode33.drinktracker`.

## Project structure

- `Shared/` — `DrinkSummarySnapshot` and `DrinkSummaryStore` shared by the app and widget.
- `DrinkTracker/App/` — SwiftUI app entry point (`DrinkTrackerApp.swift`).
- `DrinkTracker/Models/` — `DrinkEntry` and `DrinkPreset` value types.
- `DrinkTracker/Services/` — `HealthKitStoreProtocol`, live `HealthKitService`, and
  `DrinkTrackerViewModel`.
- `DrinkTracker/Views/` — focused SwiftUI views for authorization, summary, quick logging, custom
  entry sheet, and history.
- `DrinkTracker/Resources/` — assets catalog and HealthKit entitlements.
- `DrinkTrackerWidget/` — WidgetKit extension displaying today's total and progress toward the daily
  2 L goal.
- `DrinkTrackerTests/` — unit tests using a mock HealthKit store and summary store.

## Open and run

1. Open `apps/drink-tracker/DrinkTracker.xcodeproj` in Xcode.
2. Select your Apple Developer signing team under **Signing & Capabilities** (required to deploy to
   a physical iPhone with HealthKit).
3. Run the `DrinkTracker` scheme on an iOS simulator or device.

## CLI build and test

```bash
xcodebuild test \
  -project apps/drink-tracker/DrinkTracker.xcodeproj \
  -scheme DrinkTracker \
  -destination 'platform=iOS Simulator,name=iPhone 17'
```

## GitHub Actions CI

- [drink-tracker-ios.yml](../../.github/workflows/drink-tracker-ios.yml) runs on `macos-15` whenever
  `apps/drink-tracker/**` changes (or via manual `workflow_dispatch`).
- Builds `DrinkTracker`, `DrinkTrackerWidget`, `DrinkTrackerTests`, and `DrinkTrackerUITests` using
  simulator ad-hoc signing (no Apple signing secrets required in CI).
- Automatically picks an available iPhone simulator, executes all UT and E2E UI tests, and uploads
  the `.xcresult` bundle (with E2E screenshots) as a workflow artifact.
