import SwiftUI

struct ContentView: View {
    @ObservedObject var viewModel: DrinkTrackerViewModel
    @State private var isShowingCustomSheet = false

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
                    mainList
                }
            }
            .navigationTitle("Drink Tracker")
            .toolbar {
                if viewModel.isAuthorized {
                    if !viewModel.isViewingToday {
                        ToolbarItem(placement: .topBarLeading) {
                            Button("Today") {
                                Task { await viewModel.goToToday() }
                            }
                            .frame(minHeight: 44)
                        }
                    }

                    ToolbarItem(placement: .topBarTrailing) {
                        Button {
                            isShowingCustomSheet = true
                        } label: {
                            Label("Add Custom Amount", systemImage: "plus")
                        }
                        .frame(minWidth: 44, minHeight: 44)
                    }
                }
            }
            .sheet(isPresented: $isShowingCustomSheet) {
                CustomAmountSheet { amountML, kind, caffeineMG, date in
                    Task {
                        await viewModel.logDrink(
                            amountML: amountML,
                            kind: kind,
                            caffeineMG: caffeineMG,
                            date: date
                        )
                    }
                }
            }
        }
    }

    private var mainList: some View {
        List {
            if let errorMessage = viewModel.errorMessage {
                Section {
                    Label(errorMessage, systemImage: "exclamationmark.triangle.fill")
                        .foregroundStyle(.red)
                        .accessibilityAddTraits(.isStaticText)
                }
            }

            Section {
                EmptyView()
            } header: {
                TodaySummaryCard(
                    theme: viewModel.selectedTheme,
                    dateTitle: viewModel.selectedDateTitle,
                    formattedTotal: viewModel.formattedTodayTotal,
                    formattedGoal: viewModel.formattedDailyGoal,
                    formattedRemaining: viewModel.formattedRemaining,
                    progress: viewModel.goalProgress,
                    entryCount: viewModel.entries.count,
                    caffeineMG: viewModel.todayCaffeineMG,
                    isViewingToday: viewModel.isViewingToday,
                    onPreviousDay: {
                        Task { await viewModel.goToPreviousDay() }
                    },
                    onNextDay: {
                        Task { await viewModel.goToNextDay() }
                    }
                )
                .textCase(nil)
                .listRowInsets(EdgeInsets(top: 4, leading: 0, bottom: 0, trailing: 0))
            }

            QuickLogSection(
                isSaving: viewModel.isSaving,
                onSelectPreset: { preset in
                    Task {
                        await viewModel.logDrink(
                            amountML: preset.amountML,
                            kind: preset.kind,
                            caffeineMG: preset.caffeineMG
                        )
                    }
                },
                onOpenCustom: {
                    isShowingCustomSheet = true
                }
            )

            DrinkHistorySection(
                dateTitle: viewModel.selectedDateTitle,
                entries: viewModel.entries,
                isLoading: viewModel.isLoading,
                onDelete: { entry in
                    Task { await viewModel.deleteEntry(entry) }
                }
            )
        }
        .refreshable {
            await viewModel.reloadSelectedDate()
        }
    }
}
