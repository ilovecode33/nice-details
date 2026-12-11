import XCTest
@testable import UISwift

final class ContractsTests: XCTestCase {
    func testToggleReduceTogglesAndSets() {
        XCTAssertTrue(toggleReduce(ToggleState(), .toggle).checked)
        XCTAssertFalse(toggleReduce(ToggleState(checked: true), .toggle).checked)
        XCTAssertTrue(toggleReduce(ToggleState(), .set(true)).checked)
        XCTAssertFalse(toggleReduce(ToggleState(checked: true), .set(false)).checked)
    }

    func testDisclosureAndSheetReduce() {
        XCTAssertTrue(disclosureReduce(DisclosureState(), .toggle).open)
        XCTAssertTrue(disclosureReduce(DisclosureState(), .set(true)).open)
        XCTAssertTrue(sheetReduce(SheetState(), .open).presented)
        XCTAssertFalse(sheetReduce(SheetState(presented: true), .dismiss).presented)
    }

    func testSelectionReduceSkipsDisabledOptions() {
        let state = SelectionState(
            options: [
                SelectionOption(value: "a"),
                SelectionOption(value: "b", disabled: true),
                SelectionOption(value: "c"),
            ]
        )
        let opened = selectionReduce(state, .open)
        XCTAssertTrue(opened.open)
        XCTAssertEqual(opened.activeIndex, 0)
        let moved = selectionReduce(opened, .move(delta: 1))
        XCTAssertEqual(moved.activeIndex, 2)
        let selected = selectionReduce(moved, .select("c"))
        XCTAssertEqual(selected.value, "c")
        XCTAssertFalse(selected.open)
        // Selecting a disabled option is a no-op.
        let blocked = selectionReduce(selected, .select("b"))
        XCTAssertEqual(blocked.value, "c")
    }

    func testSelectionMoveWrapsAround() {
        let state = SelectionState(
            options: [SelectionOption(value: 0), SelectionOption(value: 1)],
            activeIndex: 0
        )
        XCTAssertEqual(selectionReduce(state, .move(delta: -1)).activeIndex, 1)
    }

    func testFloatingReduce() {
        XCTAssertTrue(floatingReduce(FloatingState(), .collapse).collapsed)
        XCTAssertFalse(floatingReduce(FloatingState(collapsed: true), .expand).collapsed)
        XCTAssertTrue(floatingReduce(FloatingState(), .toggleCollapse).collapsed)
        XCTAssertTrue(floatingReduce(FloatingState(), .hide).hidden)
        XCTAssertFalse(floatingReduce(FloatingState(hidden: true), .show).hidden)
    }

    func testDeformReduceResistBounds() {
        XCTAssertEqual(resist(50, max: 100), resist(50, max: 100), accuracy: 0.0001)
        XCTAssertEqual(resist(10, max: 0), 0, accuracy: 0.0001)
        let moved = deformReduce(DeformState(), .move(dx: 500, dy: 0, max: 100))
        XCTAssertTrue(moved.active)
        XCTAssertLessThan(abs(moved.dx), 100)
        XCTAssertEqual(moved.rawX, 500)
        XCTAssertEqual(deformReduce(moved, .end).dx, 0)
    }

    func testPortableContractsAreDocumented() {
        XCTAssertFalse(portableContracts.isEmpty)
        XCTAssertTrue(portableContracts.contains { $0.name == "Switch" })
        XCTAssertTrue(portableContracts.contains { $0.name == "Deformable" })
        XCTAssertEqual(ToggleContract().name, "Switch")
        XCTAssertEqual(SheetContract().swiftUI, ".sheet with detents")
    }
}
