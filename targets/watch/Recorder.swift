import CoreLocation
import CoreMotion
import HealthKit
import WatchKit

/// Records one run or hike. Health measures distance, steps and heart rate; GPS draws the route.
@MainActor
final class Recorder: NSObject, ObservableObject {
  enum Phase: Equatable { case idle, asking, countdown(Int), running, paused, ending, review, saving }

  @Published private(set) var phase = Phase.idle
  @Published private(set) var activity = Activity.outdoor
  @Published private(set) var type: RunType?
  @Published private(set) var meters = 0.0
  @Published private(set) var steps = 0.0
  @Published private(set) var calories = 0.0
  @Published private(set) var heartRate: Double?
  @Published private(set) var averageHeartRate: Double?
  @Published private(set) var climb = ClimbTracker()
  @Published private(set) var splits = SplitTracker()
  @Published private(set) var route: [CLLocation] = []
  @Published private(set) var issue: String?
  /// Distance typed in from the treadmill display.
  @Published var correctedMeters: Double?

  private let store = HKHealthStore()
  private let location = CLLocationManager()
  private let altimeter = CMAltimeter()
  private var session: HKWorkoutSession?
  private var builder: HKLiveWorkoutBuilder?
  private var routeBuilder: HKWorkoutRouteBuilder?
  private var countdown: Task<Void, Never>?
  private var startedAt = Date()
  #if DEBUG
  private var demoSeconds: Double?
  #endif

  private static let distance = HKQuantityType(.distanceWalkingRunning)
  private static let stepCount = HKQuantityType(.stepCount)
  private static let pulse = HKQuantityType(.heartRate)
  private static let energy = HKQuantityType(.activeEnergyBurned)

  override init() {
    super.init()
    location.delegate = self
    location.activityType = .fitness
    location.desiredAccuracy = kCLLocationAccuracyBest
  }

  var finalMeters: Double { correctedMeters ?? meters }

  /// Active seconds, without pauses.
  func seconds(at date: Date) -> Double {
    #if DEBUG
    if let demoSeconds { return demoSeconds }
    #endif
    return builder?.elapsedTime(at: date) ?? 0
  }

  // MARK: Starting

  func start(_ activity: Activity, type: RunType?) async {
    guard phase == .idle else { return }
    phase = .asking
    issue = nil
    self.activity = activity
    self.type = activity.isRun ? type : nil
    do {
      var share: Set<HKSampleType> = [HKQuantityType.workoutType()]
      if activity.usesGPS { share.insert(HKSeriesType.workoutRoute()) }
      try await store.requestAuthorization(
        toShare: share, read: [Self.distance, Self.stepCount, Self.pulse, Self.energy])
      if activity.usesGPS, location.authorizationStatus == .notDetermined {
        location.requestWhenInUseAuthorization()
      }

      let configuration = HKWorkoutConfiguration()
      configuration.activityType = activity == .hike ? .hiking : .running
      configuration.locationType = activity.usesGPS ? .outdoor : .indoor
      let session = try HKWorkoutSession(healthStore: store, configuration: configuration)
      let builder = session.associatedWorkoutBuilder()
      let source = HKLiveWorkoutDataSource(healthStore: store, workoutConfiguration: configuration)
      source.enableCollection(for: Self.stepCount, predicate: nil)
      source.enableCollection(for: Self.distance, predicate: nil)
      builder.dataSource = source
      session.delegate = self
      builder.delegate = self
      self.session = session
      self.builder = builder
      session.prepare()
      runCountdown()
    } catch {
      fail(error)
    }
  }

  private func runCountdown() {
    countdown = Task {
      for left in [3, 2, 1] {
        phase = .countdown(left)
        WKInterfaceDevice.current().play(.click)
        try? await Task.sleep(for: .seconds(1))
        if Task.isCancelled { return }
      }
      await begin()
    }
  }

  func cancelCountdown() {
    guard case .countdown = phase else { return }
    countdown?.cancel()
    session?.end()
    builder?.discardWorkout()
    clear()
  }

  private func begin() async {
    guard let session, let builder else { return }
    startedAt = Date()
    phase = .running
    session.startActivity(with: startedAt)
    do {
      try await builder.beginCollection(at: startedAt)
    } catch {
      session.end()
      fail(error)
      return
    }
    WKInterfaceDevice.current().play(.start)
    if activity.usesGPS {
      routeBuilder = HKWorkoutRouteBuilder(healthStore: store, device: nil)
      location.startUpdatingLocation()
    }
    if activity.usesGPS, CMAltimeter.isRelativeAltitudeAvailable() {
      altimeter.startRelativeAltitudeUpdates(to: .main) { [weak self] data, _ in
        guard let height = data?.relativeAltitude.doubleValue else { return }
        MainActor.assumeIsolated {
          guard let self, self.phase == .running else { return }
          self.climb.add(height)
        }
      }
    }
  }

  private func fail(_ error: Error) {
    clear()
    issue = t("Could not start. Check Health access in Settings.",
              "Эхэлж чадсангүй. Тохиргооноос Health зөвшөөрлөө шалгана уу.")
    print("NomadRun could not start", error)
  }

  // MARK: During and after

  func pause() { session?.pause() }
  func resume() { session?.resume() }
  func stop() {
    guard phase == .running || phase == .paused else { return }
    phase = .ending
    session?.stopActivity(with: Date())
  }

  func save(to history: History) async {
    guard phase == .review else { return }
    phase = .saving
    let seconds = seconds(at: .now)
    do {
      let workout = try await builder?.finishWorkout()
      if let workout, !route.isEmpty {
        // The workout itself is already safe, so a missing map must not block saving.
        do { try await routeBuilder?.finishRoute(with: workout, metadata: nil) } catch {
          print("NomadRun could not save the route", error)
        }
      }
      // After this a retry must not finish the same workout twice.
      builder = nil
      savedSeconds = seconds
      try history.add(result(seconds: seconds))
      WKInterfaceDevice.current().play(.success)
      clear()
    } catch {
      issue = t("Could not save. Try again.", "Хадгалж чадсангүй. Дахин оролдоно уу.")
      print("NomadRun could not save", error)
      phase = .review
    }
  }

  func discard() {
    guard phase == .review else { return }
    builder?.discardWorkout()
    clear()
  }

  private var savedSeconds: Double?

  func result(seconds: Double) -> SavedRun {
    let every = max(1, route.count / 200)
    return SavedRun(
      activity: activity, type: type, startedAt: startedAt, seconds: savedSeconds ?? seconds,
      meters: finalMeters, steps: Int(steps), calories: Int(calories),
      averageHeartRate: averageHeartRate.map { Int($0) }, climb: climb.meters, splits: splits.splits,
      route: route.enumerated().filter { $0.offset % every == 0 || $0.offset == route.count - 1 }
        .map { Place(latitude: $0.element.coordinate.latitude, longitude: $0.element.coordinate.longitude) })
  }

  private func clear() {
    stopSensors()
    session = nil
    builder = nil
    routeBuilder = nil
    countdown = nil
    savedSeconds = nil
    correctedMeters = nil
    meters = 0
    steps = 0
    calories = 0
    heartRate = nil
    averageHeartRate = nil
    climb = ClimbTracker()
    splits = SplitTracker()
    route = []
    issue = nil
    phase = .idle
  }

  private func stopSensors() {
    location.stopUpdatingLocation()
    altimeter.stopRelativeAltitudeUpdates()
  }

  private func sessionChanged(to state: HKWorkoutSessionState, at date: Date) async {
    switch state {
    case .running where phase == .paused: phase = .running
    case .paused: phase = .paused
    case .stopped:
      phase = .ending
      stopSensors()
      do { try await builder?.endCollection(at: date) } catch {
        print("NomadRun could not end collection", error)
      }
      readTotals()
      session?.end()
      phase = .review
    default: break
    }
  }

  private func readTotals() {
    guard let builder else { return }
    func sum(_ type: HKQuantityType, _ unit: HKUnit) -> Double {
      builder.statistics(for: type)?.sumQuantity()?.doubleValue(for: unit) ?? 0
    }
    let perMinute = HKUnit.count().unitDivided(by: .minute())
    meters = sum(Self.distance, .meter())
    steps = sum(Self.stepCount, .count())
    calories = sum(Self.energy, .kilocalorie())
    heartRate = builder.statistics(for: Self.pulse)?.mostRecentQuantity()?.doubleValue(for: perMinute)
    averageHeartRate = builder.statistics(for: Self.pulse)?.averageQuantity()?.doubleValue(for: perMinute)
    if splits.add(meters: meters, seconds: seconds(at: .now)), phase == .running {
      WKInterfaceDevice.current().play(.notification)
    }
  }

  #if DEBUG
  func show(_ phase: Phase, _ run: SavedRun, heartRate: Double) {
    self.phase = phase
    activity = run.activity
    type = run.type
    meters = run.meters
    steps = Double(run.steps)
    calories = Double(run.calories)
    self.heartRate = heartRate
    averageHeartRate = run.averageHeartRate.map(Double.init)
    demoSeconds = run.seconds
    var total = (meters: 0.0, seconds: 0.0)
    for split in run.splits {
      total = (total.meters + 1000, total.seconds + split.seconds)
      _ = splits.add(meters: total.meters, seconds: total.seconds)
    }
    if let height = run.climb { [0, height].forEach { climb.add($0) } }
    route = run.route.map { CLLocation(latitude: $0.latitude, longitude: $0.longitude) }
  }
  #endif
}

extension Recorder: HKWorkoutSessionDelegate, HKLiveWorkoutBuilderDelegate, CLLocationManagerDelegate {
  nonisolated func workoutSession(
    _ session: HKWorkoutSession, didChangeTo state: HKWorkoutSessionState,
    from _: HKWorkoutSessionState, date: Date
  ) {
    Task { @MainActor in
      guard session === self.session else { return }
      await self.sessionChanged(to: state, at: date)
    }
  }

  nonisolated func workoutSession(_ session: HKWorkoutSession, didFailWithError error: Error) {
    Task { @MainActor in
      guard session === self.session else { return }
      print("NomadRun workout session failed", error)
      guard self.phase == .running || self.phase == .paused || self.phase == .ending else { return }
      // Keep what was recorded and let the runner save it.
      await self.sessionChanged(to: .stopped, at: Date())
    }
  }

  nonisolated func workoutBuilder(_ builder: HKLiveWorkoutBuilder, didCollectDataOf _: Set<HKSampleType>) {
    Task { @MainActor in
      guard builder === self.builder else { return }
      self.readTotals()
    }
  }

  nonisolated func workoutBuilderDidCollectEvent(_: HKLiveWorkoutBuilder) {}

  nonisolated func locationManager(_: CLLocationManager, didUpdateLocations all: [CLLocation]) {
    let good = all.filter { $0.horizontalAccuracy >= 0 && $0.horizontalAccuracy <= 50 }
    Task { @MainActor in
      guard self.phase == .running, !good.isEmpty else { return }
      self.route += good
      do { try await self.routeBuilder?.insertRouteData(good) } catch {
        print("NomadRun could not add to the route", error)
      }
    }
  }

  nonisolated func locationManager(_: CLLocationManager, didFailWithError error: Error) {
    print("NomadRun location error", error)
  }
}
