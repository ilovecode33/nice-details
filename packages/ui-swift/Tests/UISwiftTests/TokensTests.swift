import XCTest
@testable import UISwift

final class TokensTests: XCTestCase {
    func testSpacingScaleIsPresentAndOrdered() {
        XCTAssertEqual(UITokens.Spacing.s1, 4)
        XCTAssertEqual(UITokens.Spacing.s2, 8)
        XCTAssertEqual(UITokens.Spacing.s3, 12)
        XCTAssertEqual(UITokens.Spacing.s4, 16)
        XCTAssertEqual(UITokens.Spacing.s5, 20)
        XCTAssertEqual(UITokens.Spacing.s6, 24)
        XCTAssertEqual(UITokens.Spacing.s8, 32)
        XCTAssertLessThan(UITokens.Spacing.s1, UITokens.Spacing.s8)
    }

    func testRadiusScaleIncludesXsAndPill() {
        // `xs` and `morphDuration` were missing from the stale copy; they
        // guard against future drift from packages/ui-tokens/generated.
        XCTAssertEqual(UITokens.Radius.xs, 6)
        XCTAssertEqual(UITokens.Radius.sm, 10)
        XCTAssertEqual(UITokens.Radius.md, 14)
        XCTAssertEqual(UITokens.Radius.lg, 20)
        XCTAssertEqual(UITokens.Radius.pill, 999)
    }

    func testTypographyMotionAndTouchAreNonEmpty() {
        XCTAssertGreaterThan(UITokens.Typography.small, 0)
        XCTAssertGreaterThan(UITokens.Typography.body, UITokens.Typography.small)
        XCTAssertGreaterThan(UITokens.Typography.largeTitle, UITokens.Typography.title)
        XCTAssertEqual(UITokens.Motion.duration, 0.2, accuracy: 0.0001)
        XCTAssertEqual(UITokens.Motion.morphDuration, 0.26, accuracy: 0.0001)
        XCTAssertEqual(UITokens.touch, 44)
        XCTAssertEqual(UITokens.Material.blur, 20)
    }

    func testDerivedRecipesContainIconSegThumbAndBtnGlow() {
        let values = UITokens.Derived.values
        XCTAssertFalse(values.isEmpty)
        XCTAssertEqual(values["--icon-sm"], "16px")
        XCTAssertEqual(values["--icon-md"], "20px")
        XCTAssertEqual(values["--icon-lg"], "24px")
        XCTAssertNotNil(values["--seg-thumb-fill"])
        XCTAssertNotNil(values["--seg-thumb-solid"])
        XCTAssertNotNil(values["--seg-thumb-stroke"])
        XCTAssertNotNil(values["--btn-glow"])
        XCTAssertNotNil(values["--btn-glow-soft"])
        XCTAssertNotNil(values["--glass-backdrop"])
    }

    func testSurfacesAndAccentsArePopulated() {
        XCTAssertFalse(UITokens.Surface.light.shadowSm.isEmpty)
        XCTAssertFalse(UITokens.Surface.dark.shadowMd.isEmpty)
        XCTAssertFalse(UITokens.Material.light.shadow.isEmpty)
        // Every accent palette must exist in both modes.
        _ = UITokens.Accent.warmthLight
        _ = UITokens.Accent.warmthDark
        _ = UITokens.Accent.serenityLight
        _ = UITokens.Accent.serenityDark
        _ = UITokens.Accent.growthLight
        _ = UITokens.Accent.growthDark
        _ = UITokens.Accent.gentleLight
        _ = UITokens.Accent.gentleDark
        _ = UITokens.Accent.vitalityLight
        _ = UITokens.Accent.vitalityDark
    }
}
