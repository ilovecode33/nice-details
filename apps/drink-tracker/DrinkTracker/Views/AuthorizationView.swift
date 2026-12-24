import SwiftUI

struct AuthorizationView: View {
    let isHealthDataAvailable: Bool
    let isLoading: Bool
    let errorMessage: String?
    let onConnect: () -> Void

    var body: some View {
        VStack(spacing: 24) {
            Spacer()

            Image(systemName: "drop.circle.fill")
                .font(.system(size: 72))
                .foregroundStyle(.tint)
                .accessibilityHidden(true)

            VStack(spacing: 8) {
                Text("Connect Apple Health")
                    .font(.title2.bold())
                    .multilineTextAlignment(.center)

                Text("Read your daily water intake and save new drinks directly to Apple Health.")
                    .font(.body)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal)
            }

            if !isHealthDataAvailable {
                Label(
                    "Apple Health is not available on this device.",
                    systemImage: "exclamationmark.triangle.fill"
                )
                .font(.footnote)
                .foregroundStyle(.red)
                .multilineTextAlignment(.center)
                .padding(.horizontal)
            } else if let errorMessage {
                Label(errorMessage, systemImage: "exclamationmark.triangle.fill")
                    .font(.footnote)
                    .foregroundStyle(.red)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal)
            }

            Spacer()

            Button(action: onConnect) {
                if isLoading {
                    ProgressView()
                        .frame(maxWidth: .infinity, minHeight: 44)
                } else {
                    Text("Connect Apple Health")
                        .font(.headline)
                        .frame(maxWidth: .infinity, minHeight: 44)
                }
            }
            .buttonStyle(.borderedProminent)
            .disabled(!isHealthDataAvailable || isLoading)
            .padding(.horizontal, 24)
            .padding(.bottom, 24)
        }
    }
}
