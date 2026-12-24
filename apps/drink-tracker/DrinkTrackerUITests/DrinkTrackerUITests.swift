import XCTest

@MainActor
final class DrinkTrackerUITests: XCTestCase {
    private var app: XCUIApplication!

    override func setUpWithError() throws {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchArguments = ["-ui-testing"]
        app.launch()
    }

    func testFullDrinkKindsDateNavAndSettingsFlow() {
        // 1. Authorization screen is visible.
        let connectButton = app.buttons["Connect Apple Health"]
        XCTAssertTrue(connectButton.waitForExistence(timeout: 5))
        attachScreenshot(named: "01-connect-screen")

        // 2. Connect to Health and verify seeded 450 ml entry loads with goal progress.
        connectButton.tap()
        XCTAssertTrue(app.staticTexts["450 ml"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["1.55 L left to 2 L"].waitForExistence(timeout: 5))
        attachScreenshot(named: "02-connected-today")

        // 3. Log Milk (250 ml) -> total becomes 700 ml.
        let milkButton = app.buttons["Log Milk, 250 ml"]
        XCTAssertTrue(milkButton.waitForExistence(timeout: 5))
        milkButton.tap()
        XCTAssertTrue(app.staticTexts["700 ml"].waitForExistence(timeout: 5))
        attachScreenshot(named: "03-after-milk")

        // 4. Log Coffee (240 ml, 95 mg caffeine) -> total becomes 940 ml and caffeine shows.
        let coffeeButton = app.buttons["Log Coffee, 240 ml"]
        XCTAssertTrue(coffeeButton.waitForExistence(timeout: 5))
        coffeeButton.tap()
        XCTAssertTrue(app.staticTexts["940 ml"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["95 mg caffeine"].waitForExistence(timeout: 5))
        attachScreenshot(named: "04-after-coffee")

        // 5. Swipe to delete the Coffee (240 ml) entry -> total returns to 700 ml and caffeine clears.
        let coffeeRow = app.staticTexts["240 ml"].firstMatch
        XCTAssertTrue(coffeeRow.waitForExistence(timeout: 5))
        coffeeRow.swipeLeft()

        let deleteButton = app.buttons["Delete"]
        XCTAssertTrue(deleteButton.waitForExistence(timeout: 5))
        deleteButton.tap()

        XCTAssertTrue(app.staticTexts["700 ml"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.staticTexts["95 mg caffeine"].exists)
        attachScreenshot(named: "05-after-delete-coffee")

        // 6. Navigate to Yesterday and back to Today.
        let previousDay = app.buttons["Previous Day"]
        XCTAssertTrue(previousDay.waitForExistence(timeout: 5))
        previousDay.tap()
        XCTAssertTrue(app.staticTexts["Yesterday"].waitForExistence(timeout: 5))
        attachScreenshot(named: "06-yesterday")

        let nextDay = app.buttons["Next Day"]
        nextDay.tap()
        XCTAssertTrue(app.staticTexts["Today"].waitForExistence(timeout: 5))

        // 7. Switch to About tab and open Settings to change daily goal.
        let aboutTab = app.tabBars.buttons["About"]
        XCTAssertTrue(aboutTab.waitForExistence(timeout: 5))
        aboutTab.tap()
        let settingsButton = app.buttons["Settings"]
        if !settingsButton.waitForExistence(timeout: 5) {
            aboutTab.tap()
        }
        XCTAssertTrue(settingsButton.waitForExistence(timeout: 10))
        attachScreenshot(named: "07-about-page")

        settingsButton.tap()
        let goalStepper = app.steppers["daily-goal-stepper"]
        XCTAssertTrue(goalStepper.waitForExistence(timeout: 10))

        let presetButton = app.buttons["2.50 L"]
        XCTAssertTrue(presetButton.waitForExistence(timeout: 5))
        presetButton.tap()
        XCTAssertEqual(goalStepper.value as? String, "2.50 L")
        XCTAssertTrue(presetButton.isSelected)
        attachScreenshot(named: "08-settings-page")

        // 8. Verify switching to Pixel, Christmas Tree, and Nixie Tube themes (UI + Widget Preview).
        let waterTab = app.tabBars.buttons["Water"]
        for themeID in ["pixel", "christmas", "nixie"] {
            let option = app.buttons["theme-option-\(themeID)"]
            XCTAssertTrue(option.waitForExistence(timeout: 5))
            option.tap()
            app.swipeUp()
            attachScreenshot(named: "widget-\(themeID)")
            app.swipeDown()
            waterTab.tap()
            XCTAssertTrue(app.buttons["Log Milk, 250 ml"].waitForExistence(timeout: 5))
            attachScreenshot(named: "theme-\(themeID)")
            aboutTab.tap()
            if !option.waitForExistence(timeout: 3) {
                let settingsBtn = app.buttons["Settings"]
                if settingsBtn.waitForExistence(timeout: 3) {
                    settingsBtn.tap()
                }
            }
        }
    }

    private func attachScreenshot(named name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
