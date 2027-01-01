import Foundation

/// English or Mongolian, following the watch's language.
func t(_ english: String, _ mongolian: String) -> String {
  Locale.preferredLanguages.first?.hasPrefix("mn") == true ? mongolian : english
}

enum Activity: String, Codable, CaseIterable, Identifiable {
  case outdoor, treadmill, hike
  var id: String { rawValue }

  var title: String {
    switch self {
    case .outdoor: t("Outdoor run", "Гадаа гүйлт")
    case .treadmill: t("Treadmill", "Гүйлтийн зам")
    case .hike: t("Hike", "Явган аялал")
    }
  }
  var hint: String {
    switch self {
    case .outdoor: t("GPS route and splits", "GPS маршрут, км бүрийн хурд")
    case .treadmill: t("No GPS needed", "GPS хэрэггүй")
    case .hike: t("Route and climb", "Маршрут, өгсөлт")
    }
  }
  var symbol: String {
    switch self {
    case .outdoor: "figure.run"
    case .treadmill: "figure.run.treadmill"
    case .hike: "figure.hiking"
    }
  }
  var usesGPS: Bool { self != .treadmill }
  var isRun: Bool { self != .hike }
}

/// The same run types as the phone app.
enum RunType: String, Codable, CaseIterable, Identifiable {
  case easy, tempo, long, race
  var id: String { rawValue }
  var title: String {
    switch self {
    case .easy: t("Easy", "Хөнгөн")
    case .tempo: t("Tempo", "Темпо")
    case .long: t("Long", "Урт")
    case .race: t("Race", "Уралдаан")
    }
  }
}

struct Split: Codable, Equatable { let km: Int; let seconds: Double }
struct Place: Codable, Equatable { let latitude: Double; let longitude: Double }

struct SavedRun: Codable, Identifiable {
  var id = UUID()
  let activity: Activity
  let type: RunType?
  let startedAt: Date
  let seconds: Double
  let meters: Double
  let steps: Int
  let calories: Int
  let averageHeartRate: Int?
  let climb: Double?
  let splits: [Split]
  let route: [Place]

  var pace: Double? { paceOf(meters: meters, seconds: seconds) }

  /// Ranks are for running. The limits are the ones the phone app uses to accept a run.
  var countsForRank: Bool {
    guard activity.isRun, meters >= 200, seconds > 0 else { return false }
    let speed = meters / seconds
    return speed <= 6.5 && (speed >= 1.2 || meters <= 1000)
  }
}

/// Seconds per kilometre, or nil until there is enough distance to tell.
func paceOf(meters: Double, seconds: Double) -> Double? {
  meters < 20 || seconds <= 0 ? nil : seconds / (meters / 1000)
}

func clock(_ seconds: Double) -> String {
  let s = Int(max(0, seconds))
  return s >= 3600
    ? String(format: "%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60)
    : String(format: "%d:%02d", s / 60, s % 60)
}

func km(_ meters: Double) -> String { String(format: "%.2f", meters / 1000) }

/// Finds each whole kilometre, estimating the moment it was passed between two readings.
struct SplitTracker {
  private(set) var splits: [Split] = []
  private var last = (meters: 0.0, seconds: 0.0)
  private var splitStart = 0.0

  /// Returns true when a kilometre was just finished.
  mutating func add(meters: Double, seconds: Double) -> Bool {
    guard meters > last.meters else { return false }
    let before = splits.count
    while meters >= Double(splits.count + 1) * 1000 {
      let target = Double(splits.count + 1) * 1000
      let ratio = (target - last.meters) / (meters - last.meters)
      let passed = last.seconds + ratio * (seconds - last.seconds)
      splits.append(Split(km: splits.count + 1, seconds: passed - splitStart))
      splitStart = passed
    }
    last = (meters, seconds)
    return splits.count > before
  }
}

/// Total metres climbed. Changes under 3 m are treated as noise.
struct ClimbTracker {
  private var total = 0.0
  private var low: Double?
  private var high = 0.0
  private let noise = 3.0

  var meters: Double? {
    guard let low else { return nil }
    return high - low >= noise ? total + high - low : total
  }

  mutating func add(_ height: Double) {
    guard let low else {
      self.low = height
      high = height
      return
    }
    if height > high {
      high = height
    } else if high - height >= noise {
      if high - low >= noise { total += high - low }
      self.low = height
      high = height
    } else if height < low {
      self.low = height
      high = height
    }
  }
}

/// Same ranks as lib/ranks.ts.
struct Rank: Equatable {
  let id: String
  let title: String
  let minKm: Double

  static let all = [
    Rank(id: "aravt", title: t("Aravt", "Аравт"), minKm: 10),
    Rank(id: "zuut", title: t("Zuut", "Зуут"), minKm: 100),
    Rank(id: "myangat", title: t("Myangat", "Мянгат"), minKm: 1000),
    Rank(id: "tumen", title: t("Tümen", "Түмэн"), minKm: 10000),
  ]
  static func reached(_ km: Double) -> Rank? { all.last { km >= $0.minKm } }
  static func next(_ km: Double) -> Rank? { all.first { km < $0.minKm } }
  static func progress(_ km: Double) -> Double {
    guard let next = next(km) else { return 1 }
    let from = reached(km)?.minKm ?? 0
    return (km - from) / (next.minKm - from)
  }
}
