import WidgetKit
import SwiftUI

struct DrinkTimelineEntry: TimelineEntry {
    let date: Date
    let snapshot: DrinkSummarySnapshot
    let theme: AppTheme
    let twinklePhase: Int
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
            ),
            theme: .system,
            twinklePhase: 0
        )
    }

    func getSnapshot(in context: Context, completion: @escaping (DrinkTimelineEntry) -> Void) {
        let now = Date()
        let theme = store.loadTheme()
        let snapshot = context.isPreview
            ? DrinkSummarySnapshot(
                totalML: 1250,
                goalML: DrinkSummarySnapshot.defaultGoalML,
                entryCount: 4,
                updatedAt: now
            )
            : store.load(now: now)
        completion(DrinkTimelineEntry(date: now, snapshot: snapshot, theme: theme, twinklePhase: 0))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DrinkTimelineEntry>) -> Void) {
        let now = Date()
        let snapshot = store.load(now: now)
        let theme = store.loadTheme()

        // For the Christmas tree theme, schedule alternating light-chain twinkle phases
        // across the next hour (iOS throttles widgets to static timeline snapshots).
        if theme == .christmas {
            let entries = (0..<12).compactMap { step -> DrinkTimelineEntry? in
                guard let entryDate = Calendar.current.date(byAdding: .minute, value: step * 5, to: now) else {
                    return nil
                }
                return DrinkTimelineEntry(
                    date: entryDate,
                    snapshot: snapshot,
                    theme: theme,
                    twinklePhase: step % 3
                )
            }
            let nextRefresh = Calendar.current.date(byAdding: .minute, value: 60, to: now) ?? now.addingTimeInterval(3600)
            completion(Timeline(entries: entries, policy: .after(nextRefresh)))
            return
        }

        let entry = DrinkTimelineEntry(date: now, snapshot: snapshot, theme: theme, twinklePhase: 0)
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
            DrinkTrackerWidgetView(
                snapshot: entry.snapshot,
                theme: entry.theme,
                twinklePhase: entry.twinklePhase
            )
            .containerBackground(for: .widget) {
                widgetBackground(for: entry.theme)
            }
        }
        .configurationDisplayName("Water Intake")
        .description("See how much water you have logged today.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }

    @ViewBuilder
    private func widgetBackground(for theme: AppTheme) -> some View {
        switch theme {
        case .pixel:
            Color(red: 0.87, green: 0.94, blue: 0.84)
        case .christmas:
            LinearGradient(
                colors: [
                    Color(red: 0.08, green: 0.25, blue: 0.17),
                    Color(red: 0.04, green: 0.15, blue: 0.11),
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        case .nixie:
            LinearGradient(
                colors: [
                    Color(red: 0.14, green: 0.12, blue: 0.11),
                    Color(red: 0.07, green: 0.06, blue: 0.05),
                ],
                startPoint: .top,
                endPoint: .bottom
            )
        case .system:
            Color(.systemBackground)
        }
    }
}
