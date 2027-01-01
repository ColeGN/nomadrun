import MapKit
import SwiftUI

struct ReviewView: View {
  @EnvironmentObject private var recorder: Recorder
  @EnvironmentObject private var history: History
  @State private var confirmDiscard = false

  var body: some View {
    let run = recorder.result(seconds: recorder.seconds(at: .now))
    ScrollView {
      VStack(spacing: 8) {
        Text(t("Nice work!", "Сайн байна!")).font(.black(18)).foregroundStyle(run.activity.color)
          .frame(maxWidth: .infinity, alignment: .leading)
        RunDetails(run: run)
        if run.activity == .treadmill { correction }
        if let issue = recorder.issue { Text(issue).font(.bold(12)).foregroundStyle(Brand.red) }
        Button(t("SAVE", "ХАДГАЛАХ")) { Task { await recorder.save(to: history) } }
          .buttonStyle(BigButton(color: run.activity.color))
        Button(t("Discard", "Хаях"), role: .destructive) { confirmDiscard = true }.font(.bold(14))
      }
      .disabled(recorder.phase == .saving)
    }
    .confirmationDialog(t("Throw this away?", "Устгах уу?"), isPresented: $confirmDiscard) {
      Button(t("Discard", "Хаях"), role: .destructive) { recorder.discard() }
    }
  }

  /// The machine's own distance is better than the watch's estimate.
  private var correction: some View {
    VStack(spacing: 4) {
      Text(t("Treadmill says (km)", "Гүйлтийн замын заалт (км)")).font(.bold(12)).foregroundStyle(Brand.muted)
      HStack {
        step("minus", -50)
        Text(km(recorder.finalMeters)).font(.number(24)).frame(maxWidth: .infinity)
        step("plus", 50)
      }
    }
    .card()
  }

  private func step(_ symbol: String, _ change: Double) -> some View {
    Button {
      let rounded = (recorder.finalMeters / 50).rounded() * 50
      recorder.correctedMeters = max(0, rounded + change)
    } label: {
      Image(systemName: symbol).font(.system(size: 16, weight: .black)).frame(width: 38, height: 38)
        .background(.white.opacity(0.14), in: Circle())
    }
    .buttonStyle(.plain).buttonRepeatBehavior(.enabled)
    .accessibilityLabel(change > 0 ? t("More", "Нэмэх") : t("Less", "Хасах"))
  }
}

struct RunDetails: View {
  let run: SavedRun

  var body: some View {
    VStack(spacing: 8) {
      HStack(alignment: .firstTextBaseline, spacing: 5) {
        Text(km(run.meters)).font(.number(50)).lineLimit(1).minimumScaleFactor(0.6)
        Text("KM").font(.number(18))
        Spacer()
      }
      .foregroundStyle(run.activity.color).frame(height: 56)
      if run.route.count > 1 { RouteMap(route: run.route, color: run.activity.color) }
      Grid(horizontalSpacing: 8, verticalSpacing: 8) {
        GridRow {
          Stat(label: t("time", "хугацаа"), value: clock(run.seconds))
          Stat(label: t("pace, /km", "хурд, /км"), value: run.pace.map(clock) ?? "–")
        }
        GridRow {
          Stat(label: t("avg heart", "дундаж цохилт"), value: run.averageHeartRate.map(String.init) ?? "–", color: Brand.red)
          Stat(label: t("calories", "ккал"), value: "\(run.calories)", color: Brand.orange)
        }
        GridRow {
          Stat(label: t("steps", "алхам"), value: "\(run.steps)")
          if run.activity.usesGPS {
            Stat(label: t("climb, m", "өгсөлт, м"), value: run.climb.map { "\(Int($0))" } ?? "–", color: Brand.gold)
          }
        }
      }
      .card()
      if !run.splits.isEmpty { SplitRows(splits: run.splits, color: run.activity.color).card() }
    }
  }
}

struct RouteMap: View {
  let route: [Place]
  let color: Color

  var body: some View {
    let line = route.map { CLLocationCoordinate2D(latitude: $0.latitude, longitude: $0.longitude) }
    Map(interactionModes: []) {
      MapPolyline(coordinates: line).stroke(color, lineWidth: 4)
    }
    .frame(height: 110).clipShape(RoundedRectangle(cornerRadius: 18)).allowsHitTesting(false)
  }
}

struct HistoryView: View {
  @EnvironmentObject private var history: History

  var body: some View {
    ScrollView {
      VStack(spacing: 6) {
        if history.runs.isEmpty {
          Horse().fill(Brand.muted, style: FillStyle(eoFill: true)).frame(width: 60, height: 48)
          Text(t("No runs on this watch yet", "Энэ цаганд гүйлт алга")).font(.bold(13)).multilineTextAlignment(.center)
        }
        ForEach(history.runs) { run in
          NavigationLink {
            ScrollView { RunDetails(run: run) }.navigationTitle(run.activity.title)
          } label: {
            HStack(spacing: 8) {
              Image(systemName: run.activity.symbol).font(.system(size: 18, weight: .bold)).foregroundStyle(run.activity.color).frame(width: 26)
              VStack(alignment: .leading, spacing: 0) {
                Text("\(km(run.meters)) " + t("km", "км")).font(.black(15))
                Text("\(run.startedAt.formatted(.dateTime.month(.defaultDigits).day())) · \(clock(run.seconds))")
                  .font(.bold(11)).foregroundStyle(Brand.muted)
              }
            }
            .card()
          }
          .buttonStyle(.plain)
        }
      }
    }
    .navigationTitle(t("History", "Түүх"))
  }
}
