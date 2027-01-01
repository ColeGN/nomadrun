import Foundation

/// Runs recorded on this watch, kept in one small file.
@MainActor
final class History: ObservableObject {
  @Published private(set) var runs: [SavedRun] = []

  private static let file = URL.applicationSupportDirectory.appending(path: "runs.json")

  init() {
    guard FileManager.default.fileExists(atPath: Self.file.path) else { return }
    do {
      runs = try JSONDecoder().decode([SavedRun].self, from: Data(contentsOf: Self.file))
    } catch {
      // Keep the unreadable file, so the next save does not overwrite it.
      print("NomadRun could not read the history", error)
      try? FileManager.default.moveItem(
        at: Self.file, to: Self.file.appendingPathExtension("\(Int(Date().timeIntervalSince1970)).bad"))
    }
  }

  var rankKm: Double { runs.filter(\.countsForRank).reduce(0) { $0 + $1.meters } / 1000 }

  var weekKm: Double {
    guard let week = Calendar.current.dateInterval(of: .weekOfYear, for: .now) else { return 0 }
    return runs.filter { $0.activity.isRun && week.contains($0.startedAt) }.reduce(0) { $0 + $1.meters } / 1000
  }

  func add(_ run: SavedRun) throws {
    let next = [run] + runs
    #if DEBUG
    if isDemo { return runs = next }
    #endif
    try FileManager.default.createDirectory(
      at: .applicationSupportDirectory, withIntermediateDirectories: true)
    try JSONEncoder().encode(next).write(to: Self.file, options: .atomic)
    runs = next
  }

  #if DEBUG
  private var isDemo = false
  func show(_ demo: [SavedRun]) {
    isDemo = true
    runs = demo
  }
  #endif
}
