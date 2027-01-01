import SwiftUI

struct LiveView: View {
  @EnvironmentObject private var recorder: Recorder
  @State private var page = Demo.page

  var body: some View {
    TabView(selection: $page) {
      controls.tag(0)
      main.tag(1)
      details.tag(2)
      SplitList(splits: recorder.splits.splits, color: recorder.activity.color).tag(3)
    }
    .tabViewStyle(.page)
    .onChange(of: recorder.phase) { _, phase in
      if phase == .running { page = 1 }
    }
  }

  private var paused: Bool { recorder.phase == .paused }

  private var controls: some View {
    VStack(spacing: 10) {
      Text(paused ? t("Paused", "Түр зогссон") : recorder.activity.title).font(.black(15))
        .foregroundStyle(recorder.activity.color)
      HStack(spacing: 14) {
        round(t("End", "Дуусгах"), "xmark", Brand.red) { recorder.stop() }
        if paused {
          round(t("Resume", "Үргэлжлүүлэх"), "play.fill", Brand.lime) { recorder.resume() }
        } else {
          round(t("Pause", "Зогсоох"), "pause.fill", Brand.gold) { recorder.pause() }
        }
      }
    }
    .disabled(recorder.phase == .ending)
  }

  private func round(_ label: String, _ symbol: String, _ color: Color, action: @escaping () -> Void) -> some View {
    Button(action: action) {
      VStack(spacing: 4) {
        Image(systemName: symbol).font(.system(size: 26, weight: .black)).foregroundStyle(color)
          .frame(width: 66, height: 66).background(color.opacity(0.22), in: Circle())
        Text(label).font(.bold(12)).lineLimit(1).minimumScaleFactor(0.6)
      }
    }
    .buttonStyle(.plain)
  }

  private var main: some View {
    TimelineView(.periodic(from: .now, by: 1)) { context in
      let seconds = recorder.seconds(at: context.date)
      VStack(alignment: .leading, spacing: 0) {
        HStack(spacing: 5) {
          Image(systemName: paused ? "pause.fill" : recorder.activity.symbol)
          Text(clock(seconds)).font(.number(24))
        }
        .foregroundStyle(paused ? Brand.gold : Brand.cream)
        HStack(alignment: .firstTextBaseline, spacing: 5) {
          Text(km(recorder.meters)).font(.number(62)).lineLimit(1).minimumScaleFactor(0.6)
          Text("KM").font(.number(20))
        }
        .foregroundStyle(recorder.activity.color).frame(height: 70)
        HStack {
          if recorder.activity == .hike {
            Stat(label: t("climb, m", "өгсөлт, м"), value: recorder.climb.meters.map { "\(Int($0))" } ?? "–")
          } else {
            Stat(label: t("pace, /km", "хурд, /км"), value: paceOf(meters: recorder.meters, seconds: seconds).map(clock) ?? "–")
          }
          Stat(label: t("heart rate", "зүрхний цохилт"), value: recorder.heartRate.map { "\(Int($0))" } ?? "–", color: Brand.red)
        }
        .padding(.top, 4)
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).padding(.horizontal, 6)
    }
  }

  private var details: some View {
    Grid(horizontalSpacing: 8, verticalSpacing: 10) {
      GridRow {
        Stat(label: t("steps", "алхам"), value: "\(Int(recorder.steps))", size: 30)
        Stat(label: t("calories", "ккал"), value: "\(Int(recorder.calories))", color: Brand.orange, size: 30)
      }
      GridRow {
        Stat(label: t("avg heart", "дундаж цохилт"), value: recorder.averageHeartRate.map { "\(Int($0))" } ?? "–", color: Brand.red, size: 30)
        if recorder.activity.usesGPS {
          Stat(label: "GPS", value: recorder.route.isEmpty ? "…" : "OK", color: recorder.route.isEmpty ? Brand.gold : Brand.lime, size: 30)
        } else {
          Stat(label: t("last km", "сүүлийн км"), value: recorder.splits.splits.last.map { clock($0.seconds) } ?? "–", size: 30)
        }
      }
    }
    .padding(.horizontal, 6)
  }
}

struct SplitList: View {
  let splits: [Split]
  let color: Color

  var body: some View {
    ScrollView { SplitRows(splits: splits, color: color) }
  }
}

struct SplitRows: View {
  let splits: [Split]
  let color: Color

  var body: some View {
    let fastest = splits.map(\.seconds).min() ?? 0
    VStack(alignment: .leading, spacing: 5) {
      Text(t("Splits", "Км бүрийн хурд")).font(.black(15)).foregroundStyle(color)
      if splits.isEmpty {
        Text(t("Your first km will show here.", "Эхний км энд харагдана.")).font(.bold(13)).foregroundStyle(Brand.muted)
      }
      ForEach(splits, id: \.km) { split in
        HStack(spacing: 6) {
          Text("\(split.km)").font(.number(15)).foregroundStyle(Brand.muted).frame(width: 20, alignment: .leading)
          // The longer the bar, the faster the kilometre.
          GeometryReader { space in
            Capsule().fill(color.opacity(split.seconds == fastest ? 1 : 0.45))
              .frame(width: space.size.width * min(1, fastest / max(split.seconds, 1)))
          }
          .frame(height: 10)
          Text(clock(split.seconds)).font(.number(16)).frame(width: 44, alignment: .trailing)
        }
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}
