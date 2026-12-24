import XCTest
@testable import DrinkTracker

final class DrinkSummarySnapshotTests: XCTestCase {
    private let suiteName = "com.ilovecode33.drinktracker.tests.summary"

    override func tearDown() {
        UserDefaults(suiteName: suiteName)?.removePersistentDomain(forName: suiteName)
        super.tearDown()
    }

    func testProgressAndRemaining() {
        let snapshot = DrinkSummarySnapshot(
            totalML: 450,
            goalML: 2000,
            entryCount: 1,
            updatedAt: Date()
        )

        XCTAssertEqual(snapshot.progress, 0.225, accuracy: 0.0001)
        XCTAssertEqual(snapshot.remainingML, 1550)
        XCTAssertEqual(snapshot.formattedTotal, "450 ml")
        XCTAssertEqual(snapshot.formattedGoal, "2 L")
        XCTAssertEqual(snapshot.formattedRemaining, "1.55 L")
    }

    func testProgressClampsWhenOverGoal() {
        let snapshot = DrinkSummarySnapshot(
            totalML: 2600,
            goalML: 2000,
            entryCount: 5,
            updatedAt: Date()
        )

        XCTAssertEqual(snapshot.progress, 1.0)
        XCTAssertEqual(snapshot.remainingML, 0)
    }

    func testStoreRoundTripsSameDayAndResetsNextDay() {
        let defaults = UserDefaults(suiteName: suiteName)!
        let store = DrinkSummaryStore(defaults: defaults)
        let now = Date()
        let saved = DrinkSummarySnapshot(
            totalML: 750,
            goalML: 2000,
            entryCount: 3,
            updatedAt: now
        )

        store.save(saved)
        XCTAssertEqual(store.load(now: now), saved)

        let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: now)!
        XCTAssertEqual(store.load(now: tomorrow).totalML, 0)
        XCTAssertEqual(store.load(now: tomorrow).entryCount, 0)
    }

    func testGoalPersistenceDefaultsAndOverrides() {
        let defaults = UserDefaults(suiteName: suiteName)!
        let store = DrinkSummaryStore(defaults: defaults)

        XCTAssertEqual(store.loadGoalML(), DrinkSummarySnapshot.defaultGoalML)

        store.saveGoalML(2500)
        XCTAssertEqual(store.loadGoalML(), 2500)
        XCTAssertEqual(store.load(now: Date()).goalML, 2500)
    }

    func testThemePersistenceDefaultsAndRoundTrips() {
        let defaults = UserDefaults(suiteName: suiteName)!
        let store = DrinkSummaryStore(defaults: defaults)

        XCTAssertEqual(store.loadTheme(), .system)

        for theme in AppTheme.allCases {
            store.saveTheme(theme)
            XCTAssertEqual(store.loadTheme(), theme)
        }
    }
}
