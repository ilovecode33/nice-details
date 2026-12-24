import SwiftUI

struct CustomAmountSheet: View {
    let onLog: (Double, DrinkKind, Double?, Date) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var selectedKind: DrinkKind = .water
    @State private var amountText = "300"
    @State private var caffeineText = "95"
    @State private var selectedDate = Date()

    private var parsedAmountML: Double? {
        guard let value = Double(amountText.trimmingCharacters(in: .whitespaces)),
              value > 0,
              value.isFinite else {
            return nil
        }
        return value
    }

    private var parsedCaffeineMG: Double? {
        guard selectedKind == .coffee else { return nil }
        guard let value = Double(caffeineText.trimmingCharacters(in: .whitespaces)),
              value > 0,
              value.isFinite else {
            return nil
        }
        return value
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Drink Type") {
                    Picker("Drink Type", selection: $selectedKind) {
                        ForEach(DrinkKind.allCases) { kind in
                            Text(kind.displayName).tag(kind)
                        }
                    }
                    .pickerStyle(.segmented)
                    .frame(minHeight: 44)
                    .onChange(of: selectedKind) { _, newKind in
                        Haptics.selectionChanged()
                        if newKind == .coffee, let amount = parsedAmountML,
                           let estimate = newKind.estimatedCaffeineMG(for: amount) {
                            caffeineText = String(format: "%.0f", estimate)
                        }
                    }
                }

                Section("Amount") {
                    HStack {
                        TextField("Milliliters", text: $amountText)
                            .keyboardType(.decimalPad)
                            .accessibilityLabel("Water amount in milliliters")
                        Text("ml")
                            .foregroundStyle(.secondary)
                    }
                    .frame(minHeight: 44)

                    if selectedKind == .coffee {
                        HStack {
                            TextField("Caffeine (optional)", text: $caffeineText)
                                .keyboardType(.decimalPad)
                                .accessibilityLabel("Caffeine in milligrams")
                            Text("mg caffeine")
                                .foregroundStyle(.secondary)
                        }
                        .frame(minHeight: 44)
                    }
                }

                Section("Time") {
                    DatePicker(
                        "Logged at",
                        selection: $selectedDate,
                        in: ...Date(),
                        displayedComponents: [.date, .hourAndMinute]
                    )
                    .frame(minHeight: 44)
                }
            }
            .navigationTitle("Log Drink")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") {
                        dismiss()
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Log") {
                        guard let amountML = parsedAmountML else { return }
                        onLog(amountML, selectedKind, parsedCaffeineMG, selectedDate)
                        dismiss()
                    }
                    .disabled(parsedAmountML == nil)
                }
            }
        }
        .presentationDetents([.medium, .large])
    }
}
