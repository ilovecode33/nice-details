import XCTest
@testable import DrinkTracker

final class DrinkEntryTests: XCTestCase {
    func testFormatVolumeInMilliliters() {
        XCTAssertEqual(DrinkEntry.formatVolume(milliliters: 0), "0 ml")
        XCTAssertEqual(DrinkEntry.formatVolume(milliliters: 250), "250 ml")
        XCTAssertEqual(DrinkEntry.formatVolume(milliliters: 999), "999 ml")
    }

    func testFormatVolumeInLiters() {
        XCTAssertEqual(DrinkEntry.formatVolume(milliliters: 1000), "1 L")
        XCTAssertEqual(DrinkEntry.formatVolume(milliliters: 1250), "1.25 L")
        XCTAssertEqual(DrinkEntry.formatVolume(milliliters: 2000), "2 L")
    }

    func testCaffeineEstimateByDrinkKind() {
        XCTAssertNil(DrinkKind.water.estimatedCaffeineMG(for: 250))
        XCTAssertNil(DrinkKind.milk.estimatedCaffeineMG(for: 250))
        XCTAssertEqual(DrinkKind.coffee.estimatedCaffeineMG(for: 240), 95)
    }
}
