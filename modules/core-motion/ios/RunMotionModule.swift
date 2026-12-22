import CoreMotion
import ExpoModulesCore

private let updateEvent = "onUpdate"

public final class RunMotionModule: Module {
  private let pedometer = CMPedometer()

  public func definition() -> ModuleDefinition {
    Name("RunMotion")

    Events(updateEvent)

    Function("isAvailable") { () -> Bool in
      return CMPedometer.isStepCountingAvailable()
    }

    /// Totals in every update are cumulative from `from` (milliseconds since 1970).
    AsyncFunction("startUpdates") { (from: Double) in
      self.pedometer.stopUpdates()
      self.pedometer.startUpdates(from: Self.date(from)) { [weak self] data, error in
        if let data {
          self?.sendEvent(updateEvent, Self.payload(data, from: from))
        } else if let error {
          self?.sendEvent(updateEvent, ["from": from, "error": error.localizedDescription])
        }
      }
    }

    AsyncFunction("stopUpdates") {
      self.pedometer.stopUpdates()
    }

    /// iOS records steps by itself, even while the app is suspended, and keeps them for 7 days.
    AsyncFunction("query") { (from: Double, to: Double, promise: Promise) in
      self.pedometer.queryPedometerData(from: Self.date(from), to: Self.date(to)) { data, error in
        if let data {
          promise.resolve(Self.payload(data, from: from))
        } else {
          promise.reject("ERR_PEDOMETER_QUERY", error?.localizedDescription ?? "No pedometer data")
        }
      }
    }

    OnDestroy {
      self.pedometer.stopUpdates()
    }
  }

  private static func date(_ ms: Double) -> Date {
    return Date(timeIntervalSince1970: ms / 1000)
  }

  private static func payload(_ data: CMPedometerData, from: Double) -> [String: Any] {
    var result: [String: Any] = [
      "from": from,
      "timestamp": data.endDate.timeIntervalSince1970 * 1000,
      "steps": data.numberOfSteps.doubleValue
    ]
    if let distance = data.distance {
      result["distanceMeters"] = distance.doubleValue
    }
    if let cadence = data.currentCadence {
      result["cadenceSpm"] = cadence.doubleValue * 60
    }
    return result
  }
}
