import Foundation
import HealthKit

/// Live HealthKit implementation reading and writing `.dietaryWater` (with drink-kind metadata)
/// and linked `.dietaryCaffeine` samples.
final class HealthKitService: HealthKitStoreProtocol, @unchecked Sendable {
    private let store = HKHealthStore()
    private let milliliterUnit = HKUnit.literUnit(with: .milli)
    private let milligramUnit = HKUnit.gramUnit(with: .milli)

    private var waterType: HKQuantityType {
        HKQuantityType(.dietaryWater)
    }

    private var caffeineType: HKQuantityType {
        HKQuantityType(.dietaryCaffeine)
    }

    private var managedTypes: Set<HKQuantityType> {
        [waterType, caffeineType]
    }

    var isHealthDataAvailable: Bool {
        HKHealthStore.isHealthDataAvailable()
    }

    func hasRequestedAuthorization() async -> Bool {
        guard isHealthDataAvailable else { return false }
        do {
            let status = try await store.statusForAuthorizationRequest(
                toShare: managedTypes,
                read: managedTypes
            )
            return status == .unnecessary
        } catch {
            return false
        }
    }

    func requestAuthorization() async throws {
        guard isHealthDataAvailable else {
            throw HealthKitStoreError.unavailable
        }

        do {
            try await store.requestAuthorization(
                toShare: managedTypes,
                read: managedTypes
            )
        } catch {
            throw HealthKitStoreError.authorizationFailed(error.localizedDescription)
        }
    }

    func fetchEntries(for date: Date) async throws -> [DrinkEntry] {
        guard isHealthDataAvailable else {
            throw HealthKitStoreError.unavailable
        }

        let predicate = dayPredicate(for: date)
        let sortDescriptor = NSSortDescriptor(
            key: HKSampleSortIdentifierStartDate,
            ascending: false
        )
        let bundleID = Bundle.main.bundleIdentifier

        return try await withCheckedThrowingContinuation { continuation in
            let query = HKSampleQuery(
                sampleType: waterType,
                predicate: predicate,
                limit: HKObjectQueryNoLimit,
                sortDescriptors: [sortDescriptor]
            ) { [milliliterUnit] _, samples, error in
                if let error {
                    continuation.resume(
                        throwing: HealthKitStoreError.readFailed(error.localizedDescription)
                    )
                    return
                }

                let entries = (samples as? [HKQuantitySample] ?? []).map { sample in
                    let rawKind = sample.metadata?[DrinkKind.metadataKey] as? String
                    let kind = rawKind.flatMap(DrinkKind.init(rawValue:)) ?? .water
                    return DrinkEntry(
                        id: sample.uuid,
                        amountML: sample.quantity.doubleValue(for: milliliterUnit),
                        date: sample.startDate,
                        sourceName: sample.sourceRevision.source.name,
                        isOwnedByApp: sample.sourceRevision.source.bundleIdentifier == bundleID,
                        kind: kind
                    )
                }
                continuation.resume(returning: entries)
            }

            store.execute(query)
        }
    }

    func fetchTodayCaffeineMG(for date: Date) async throws -> Double {
        guard isHealthDataAvailable else {
            throw HealthKitStoreError.unavailable
        }

        let predicate = dayPredicate(for: date)

        return try await withCheckedThrowingContinuation { continuation in
            let query = HKStatisticsQuery(
                quantityType: caffeineType,
                quantitySamplePredicate: predicate,
                options: .cumulativeSum
            ) { [milligramUnit] _, statistics, error in
                if let error {
                    continuation.resume(
                        throwing: HealthKitStoreError.readFailed(error.localizedDescription)
                    )
                    return
                }
                let totalMG = statistics?.sumQuantity()?.doubleValue(for: milligramUnit) ?? 0
                continuation.resume(returning: totalMG)
            }

            store.execute(query)
        }
    }

    func fetchDailyStats(days: Int, endingOn endDate: Date) async throws -> [DailyDrinkStat] {
        guard isHealthDataAvailable else {
            throw HealthKitStoreError.unavailable
        }
        guard days > 0 else { return [] }

        let calendar = Calendar.current
        let endStart = calendar.startOfDay(for: endDate)
        guard let startDate = calendar.date(byAdding: .day, value: -(days - 1), to: endStart),
              let endExclusive = calendar.date(byAdding: .day, value: 1, to: endStart) else {
            return []
        }

        async let waterByDay = fetchCumulativeByDay(
            type: waterType,
            unit: milliliterUnit,
            startDate: startDate,
            endDate: endExclusive
        )
        async let caffeineByDay = fetchCumulativeByDay(
            type: caffeineType,
            unit: milligramUnit,
            startDate: startDate,
            endDate: endExclusive
        )

        let waterMap = try await waterByDay
        let caffeineMap = (try? await caffeineByDay) ?? [:]

        return (0..<days).compactMap { offset in
            guard let day = calendar.date(byAdding: .day, value: offset, to: startDate) else {
                return nil
            }
            return DailyDrinkStat(
                date: day,
                totalML: waterMap[day] ?? 0,
                caffeineMG: caffeineMap[day] ?? 0
            )
        }
    }

    func saveDrink(
        amountML: Double,
        kind: DrinkKind,
        caffeineMG: Double?,
        date: Date
    ) async throws {
        guard isHealthDataAvailable else {
            throw HealthKitStoreError.unavailable
        }
        guard amountML > 0, amountML.isFinite else {
            throw HealthKitStoreError.invalidAmount
        }

        let groupID = UUID().uuidString
        let metadata: [String: Any] = [
            DrinkKind.metadataKey: kind.rawValue,
            DrinkKind.entryGroupIDMetadataKey: groupID,
            HKMetadataKeyFoodType: kind.displayName,
        ]
        let waterQuantity = HKQuantity(unit: milliliterUnit, doubleValue: amountML)
        let waterSample = HKQuantitySample(
            type: waterType,
            quantity: waterQuantity,
            start: date,
            end: date,
            metadata: metadata
        )

        var objectsToSave: [HKSample] = [waterSample]

        if let caffeineMG, caffeineMG > 0, caffeineMG.isFinite {
            let caffeineQuantity = HKQuantity(unit: milligramUnit, doubleValue: caffeineMG)
            let caffeineSample = HKQuantitySample(
                type: caffeineType,
                quantity: caffeineQuantity,
                start: date,
                end: date,
                metadata: metadata
            )
            objectsToSave.append(caffeineSample)
        }

        do {
            try await store.save(objectsToSave)
        } catch {
            throw HealthKitStoreError.saveFailed(error.localizedDescription)
        }
    }

    func deleteEntry(id: UUID) async throws {
        guard isHealthDataAvailable else {
            throw HealthKitStoreError.unavailable
        }

        let waterPredicate = HKQuery.predicateForObject(with: id)
        guard let waterSample = try await fetchSamples(type: waterType, matching: waterPredicate, limit: 1).first else {
            return
        }

        var samplesToDelete: [HKSample] = [waterSample]

        // Delete any linked caffeine sample written together with this drink entry.
        if let groupID = waterSample.metadata?[DrinkKind.entryGroupIDMetadataKey] as? String {
            let groupPredicate = HKQuery.predicateForObjects(
                withMetadataKey: DrinkKind.entryGroupIDMetadataKey,
                allowedValues: [groupID]
            )
            let linkedCaffeine = try await fetchSamples(
                type: caffeineType,
                matching: groupPredicate,
                limit: HKObjectQueryNoLimit
            )
            samplesToDelete.append(contentsOf: linkedCaffeine)
        }

        do {
            try await store.delete(samplesToDelete)
        } catch {
            throw HealthKitStoreError.deleteFailed(error.localizedDescription)
        }
    }

    private func fetchCumulativeByDay(
        type: HKQuantityType,
        unit: HKUnit,
        startDate: Date,
        endDate: Date
    ) async throws -> [Date: Double] {
        let calendar = Calendar.current
        let predicate = HKQuery.predicateForSamples(
            withStart: startDate,
            end: endDate,
            options: .strictStartDate
        )
        let interval = DateComponents(day: 1)

        return try await withCheckedThrowingContinuation { continuation in
            let query = HKStatisticsCollectionQuery(
                quantityType: type,
                quantitySamplePredicate: predicate,
                options: .cumulativeSum,
                anchorDate: startDate,
                intervalComponents: interval
            )
            query.initialResultsHandler = { _, collection, error in
                if let error {
                    continuation.resume(
                        throwing: HealthKitStoreError.readFailed(error.localizedDescription)
                    )
                    return
                }

                var result: [Date: Double] = [:]
                collection?.enumerateStatistics(from: startDate, to: endDate.addingTimeInterval(-1)) { statistics, _ in
                    let day = calendar.startOfDay(for: statistics.startDate)
                    let value = statistics.sumQuantity()?.doubleValue(for: unit) ?? 0
                    result[day] = value
                }
                continuation.resume(returning: result)
            }
            store.execute(query)
        }
    }

    private func dayPredicate(for date: Date) -> NSPredicate {
        let calendar = Calendar.current
        let startOfDay = calendar.startOfDay(for: date)
        let endOfDay = calendar.date(byAdding: .day, value: 1, to: startOfDay) ?? startOfDay.addingTimeInterval(86400)
        return HKQuery.predicateForSamples(
            withStart: startOfDay,
            end: endOfDay,
            options: .strictStartDate
        )
    }

    private func fetchSamples(
        type: HKSampleType,
        matching predicate: NSPredicate,
        limit: Int
    ) async throws -> [HKSample] {
        try await withCheckedThrowingContinuation { continuation in
            let query = HKSampleQuery(
                sampleType: type,
                predicate: predicate,
                limit: limit,
                sortDescriptors: nil
            ) { _, samples, error in
                if let error {
                    continuation.resume(
                        throwing: HealthKitStoreError.deleteFailed(error.localizedDescription)
                    )
                    return
                }
                continuation.resume(returning: samples ?? [])
            }
            store.execute(query)
        }
    }
}
