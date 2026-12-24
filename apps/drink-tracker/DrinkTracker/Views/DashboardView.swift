import SwiftUI
import Charts

struct DashboardView: View {
    @ObservedObject var viewModel: DrinkTrackerViewModel
    @State private var selectedRange: Int = 7

    private let ranges = [7, 30]

    private var stats: [DailyDrinkStat] {
        viewModel.dailyStats
    }

    private var averageML: Double {
        guard !stats.isEmpty else { return 0 }
        return stats.reduce(0) { $0 + $1.totalML } / Double(stats.count)
    }

    private var daysHitGoal: Int {
        stats.filter { $0.totalML >= viewModel.dailyGoalML }.count
    }

    private var hasCaffeine: Bool {
        stats.contains { $0.caffeineMG > 0 }
    }

    var body: some View {
        NavigationStack {
            Group {
                if !viewModel.isAuthorized {
                    AuthorizationView(
                        isHealthDataAvailable: viewModel.isHealthDataAvailable,
                        isLoading: viewModel.isLoading,
                        errorMessage: viewModel.errorMessage
                    ) {
                        Task { await viewModel.connectHealth() }
                    }
                } else {
                    dashboardContent
                }
            }
            .navigationTitle("Dashboard")
            .task(id: "\(viewModel.isAuthorized)-\(selectedRange)") {
                await viewModel.loadDashboard(days: selectedRange)
            }
        }
    }

    private var dashboardContent: some View {
        List {
            Section {
                Picker("Range", selection: $selectedRange) {
                    Text("7 Days").tag(7)
                    Text("30 Days").tag(30)
                }
                .pickerStyle(.segmented)
                .frame(minHeight: 44)
                .onChange(of: selectedRange) { _, _ in
                    Haptics.selectionChanged()
                }
            }
            .listRowInsets(EdgeInsets(top: 8, leading: 16, bottom: 8, trailing: 16))
            .listRowBackground(Color.clear)

            Section {
                HStack(spacing: 12) {
                    statCard(
                        title: "Daily Average",
                        value: DrinkEntry.formatVolume(milliliters: averageML),
                        systemImage: "drop.fill"
                    )
                    statCard(
                        title: "Goal Met",
                        value: String(localized: "\(daysHitGoal) / \(stats.count) days"),
                        systemImage: "checkmark.circle.fill"
                    )
                }
                .listRowInsets(EdgeInsets())
                .listRowBackground(Color.clear)
            }

            Section("Hydration") {
                Chart {
                    ForEach(stats) { stat in
                        BarMark(
                            x: .value("Date", stat.date, unit: .day),
                            y: .value("Volume", stat.totalML)
                        )
                        .foregroundStyle(
                            stat.totalML >= viewModel.dailyGoalML
                                ? Color.accentColor
                                : Color.accentColor.opacity(0.45)
                        )
                        .cornerRadius(4)
                    }

                    RuleMark(y: .value("Daily Goal", viewModel.dailyGoalML))
                        .foregroundStyle(.secondary)
                        .lineStyle(StrokeStyle(lineWidth: 1, dash: [4, 4]))
                        .annotation(position: .top, alignment: .trailing) {
                            Text(viewModel.formattedDailyGoal)
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                }
                .frame(height: 200)
                .chartXAxis {
                    if selectedRange == 7 {
                        AxisMarks(values: .stride(by: .day)) { _ in
                            AxisValueLabel(format: .dateTime.weekday(.abbreviated))
                        }
                    } else {
                        AxisMarks(values: .stride(by: .day, count: 7)) { _ in
                            AxisValueLabel(format: .dateTime.month(.defaultDigits).day())
                        }
                    }
                }
                .padding(.vertical, 8)
                .accessibilityLabel("Hydration chart for the last \(selectedRange) days")
            }

            Section("Caffeine") {
                if hasCaffeine {
                    Chart(stats) { stat in
                        BarMark(
                            x: .value("Date", stat.date, unit: .day),
                            y: .value("Caffeine", stat.caffeineMG)
                        )
                        .foregroundStyle(Color.brown.opacity(0.75))
                        .cornerRadius(4)
                    }
                    .frame(height: 150)
                    .chartXAxis {
                        if selectedRange == 7 {
                            AxisMarks(values: .stride(by: .day)) { _ in
                                AxisValueLabel(format: .dateTime.weekday(.abbreviated))
                            }
                        } else {
                            AxisMarks(values: .stride(by: .day, count: 7)) { _ in
                                AxisValueLabel(format: .dateTime.month(.defaultDigits).day())
                            }
                        }
                    }
                    .padding(.vertical, 8)
                    .accessibilityLabel("Caffeine chart for the last \(selectedRange) days")
                } else {
                    Text("No caffeine logged in this period")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .padding(.vertical, 8)
                }
            }
        }
        .refreshable {
            await viewModel.loadDashboard(days: selectedRange)
        }
    }

    private func statCard(title: LocalizedStringKey, value: String, systemImage: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 5) {
                Image(systemName: systemImage)
                    .font(.system(size: 12, weight: .semibold))
                    .frame(width: 16, height: 16, alignment: .center)
                Text(title)
            }
            .font(.caption.weight(.semibold))
            .foregroundStyle(.secondary)
            .lineLimit(1)

            Text(value)
                .font(.system(.title3, design: .rounded).bold())
                .minimumScaleFactor(0.75)
                .lineLimit(1)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .fill(Color(.secondarySystemGroupedBackground))
        )
    }
}
