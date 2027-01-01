import Foundation

func check(_ ok: Bool, _ name: String) {
  print(ok ? "ok   \(name)" : "FAIL \(name)")
  if !ok { exit(1) }
}
func run(_ activity: Activity, _ meters: Double, _ seconds: Double) -> SavedRun {
  SavedRun(activity: activity, type: nil, startedAt: .now, seconds: seconds, meters: meters, steps: 0,
           calories: 0, averageHeartRate: nil, climb: nil, splits: [], route: [])
}

var s = SplitTracker()
check(!s.add(meters: 900, seconds: 270), "no split before 1 km")
check(s.add(meters: 1100, seconds: 330), "split at 1 km")
check(abs(s.splits[0].seconds - 300) < 0.01, "split time is interpolated")
check(!s.add(meters: 1050, seconds: 340), "distance never goes back")
check(s.add(meters: 3100, seconds: 930) && s.splits.count == 3, "a jump fills every km")
check(abs(s.splits.map(\.seconds).reduce(0, +) - 900) < 0.01, "splits add up")

func climb(_ heights: [Double]) -> Double? {
  var c = ClimbTracker()
  heights.forEach { c.add($0) }
  return c.meters
}
check(climb([]) == nil, "no height is unknown, not zero")
check(climb([10, 12, 10, 11, 10]) == 0, "noise is ignored")
check(climb([0, 10, 20, 5, 15]) == 30, "climbs add up")

check(Rank.reached(9.99) == nil && Rank.reached(10)?.id == "aravt", "first rank at 10 km")
check(Rank.progress(55) == 0.5 && Rank.next(10000) == nil, "rank progress")
check(run(.outdoor, 5000, 1500).countsForRank, "run counts")
check(!run(.hike, 5000, 5400).countsForRank, "hike does not count for running rank")
check(!run(.treadmill, 5000, 300).countsForRank, "impossible speed does not count")
check(clock(3725) == "1:02:05" && clock(65) == "1:05", "clock")
