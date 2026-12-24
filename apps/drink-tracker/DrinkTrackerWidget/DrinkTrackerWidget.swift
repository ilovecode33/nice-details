import WidgetKit
import SwiftUI

struct DrinkTimelineEntry: TimelineEntry {
    let date: Date
    let snapshot: DrinkSummarySnapshot
}

struct DrinkTimelineProvider: TimelineProvider {
    private let store = DrinkSummaryStore()

    func placeholder(in context: Context) -> DrinkTimelineEntry {
        DrinkTimelineEntry(
            date: Date(),
            snapshot: DrinkSummarySnapshot(
                totalML: 1250,
                goalML: DrinkSummarySnapshot.defaultGoalML,
                entryCount: 4,
                updatedAt: Date()
            )
        )
    }

    func getSnapshot(in context: Context, completion: @escaping (DrinkTimelineEntry) -> Void) {
        let now = Date()
        let snapshot = context.isPreview
            ? DrinkSummarySnapshot(
                totalML: 1250,
                goalML: DrinkSummarySnapshot.defaultGoalML,
                entryCount: 4,
                updatedAt: now
            )
            : store.load(now: now)
        completion(DrinkTimelineEntry(date: now, snapshot: snapshot))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DrinkTimelineEntry>) -> Void) {
        let now = Date()
        let snapshot = store.load(now: now)
        let entry = DrinkTimelineEntry(date: now, snapshot: snapshot)

        // Refresh at start of next day so yesterday's total resets automatically.
        let nextDay = Calendar.current.startOfDay(
            for: Calendar.current.date(byAdding: .day, value: 1, to: now) ?? now.addingTimeInterval(3600)
        )
        completion(Timeline(entries: [entry], policy: .after(nextDay)))
    }
}

struct DrinkTrackerWidget: Widget {
    let kind: String = "DrinkTrackerWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: DrinkTimelineProvider()) { entry in
            DrinkTrackerWidgetView(snapshot: entry.snapshot)
                .containerBackground(.fill.tertiary, for: .widget)
        }
        .configurationDisplayName("Water Intake")
        .description("See how much water you have logged today.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }
}
