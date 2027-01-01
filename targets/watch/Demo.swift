import Foundation

/// Sample screens for checking the design: launch with `-screen live`, `review` and so on.
/// Nothing here is saved, and release builds only keep the normal first page.
enum Demo {
  #if DEBUG
  static let screen = UserDefaults.standard.string(forKey: "screen")
  static var page: Int { ["controls": 0, "details": 2, "splits": 3][screen ?? ""] ?? 1 }

  private static func sample(_ activity: Activity, days: Double = 0) -> SavedRun {
    let hike = activity == .hike
    let route = (0...60).map { i -> Place in
      let a = Double(i) / 60 * 2 * .pi
      return Place(latitude: 47.905 + 0.006 * sin(a) + 0.0015 * sin(3 * a), longitude: 106.93 + 0.011 * cos(a))
    }
    return SavedRun(
      activity: activity, type: hike ? nil : .easy, startedAt: .now.addingTimeInterval(-days * 86400),
      seconds: hike ? 5025 : 1694, meters: hike ? 6240 : 5240, steps: hike ? 8930 : 5310,
      calories: hike ? 512 : 388, averageHeartRate: hike ? 121 : 152, climb: activity.usesGPS ? (hike ? 342 : 48) : nil,
      splits: [331, 322, 318, 325, 309].enumerated().map { Split(km: $0.offset + 1, seconds: hike ? $0.element * 2.5 : $0.element) },
      route: activity.usesGPS ? route : [])
  }

  @MainActor static func fill(_ recorder: Recorder, _ history: History) {
    guard let screen else { return }
    let activity = Activity(rawValue: UserDefaults.standard.string(forKey: "activity") ?? "") ?? .outdoor
    history.show([sample(.outdoor), sample(.hike, days: 2), sample(.treadmill, days: 4), sample(.outdoor, days: 9)])
    switch screen {
    case "countdown": recorder.show(.countdown(3), sample(activity), heartRate: 90)
    case "live", "controls", "details", "splits": recorder.show(.running, sample(activity), heartRate: 156)
    case "review": recorder.show(.review, sample(activity), heartRate: 140)
    default: break
    }
  }
  #else
  static let page = 1
  #endif
}
