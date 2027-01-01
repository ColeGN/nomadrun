import SwiftUI

struct HomeView: View {
  @EnvironmentObject private var recorder: Recorder
  @EnvironmentObject private var history: History

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 8) {
          Wordmark().frame(maxWidth: .infinity, alignment: .leading)
          ForEach(Activity.allCases) { activity in
            NavigationLink { SetupView(activity: activity) } label: { row(activity) }
              .buttonStyle(.plain)
          }
          RankCard(km: history.rankKm)
          HStack {
            Stat(label: t("km run this week", "км энэ долоо хоногт"), value: String(format: "%.1f", history.weekKm), color: Brand.lime)
            Stat(label: t("activities", "дасгал"), value: "\(history.runs.count)")
          }
          .card()
          NavigationLink { HistoryView() } label: {
            Label(t("History", "Түүх"), systemImage: "clock.arrow.circlepath").font(.bold(15))
          }
        }
      }
    }
  }

  private func row(_ activity: Activity) -> some View {
    HStack(spacing: 10) {
      Image(systemName: activity.symbol).font(.system(size: 20, weight: .bold)).foregroundStyle(.black)
        .frame(width: 40, height: 40).background(activity.color, in: Circle())
      VStack(alignment: .leading, spacing: 1) {
        Text(activity.title).font(.black(16)).lineLimit(1).minimumScaleFactor(0.7)
        Text(activity.hint).font(.bold(11)).foregroundStyle(Brand.muted).lineLimit(1).minimumScaleFactor(0.7)
      }
    }
    .card()
  }
}

struct RankCard: View {
  let km: Double

  var body: some View {
    let reached = Rank.reached(km)
    let next = Rank.next(km)
    let shown = reached ?? Rank.all[0]
    VStack(alignment: .leading, spacing: 6) {
      HStack(spacing: 8) {
        Badge(rank: shown, locked: reached == nil).frame(width: 56, height: 56)
        VStack(alignment: .leading, spacing: 0) {
          Text(t("Watch rank", "Цагны цол")).font(.bold(11)).foregroundStyle(Brand.accent(shown))
          Text(reached?.title ?? t("No rank yet", "Цол алга")).font(.black(16)).lineLimit(1).minimumScaleFactor(0.7)
          // Rounded down, so it never shows 10 km before the badge is earned.
          Text(String(format: "%.1f ", (km * 10).rounded(.down) / 10) + t("km", "км")).font(.bold(12)).foregroundStyle(Brand.muted)
        }
      }
      ProgressView(value: Rank.progress(km)).tint(Brand.accent(shown))
      if let next {
        Text(t("Next: \(next.title), \(Int(next.minKm)) km", "Дараагийн: \(next.title), \(Int(next.minKm)) км"))
          .font(.bold(11)).foregroundStyle(Brand.muted)
      }
    }
    .card()
  }
}

struct SetupView: View {
  let activity: Activity
  @EnvironmentObject private var recorder: Recorder
  @State private var type = RunType.easy

  var body: some View {
    ScrollView {
      VStack(spacing: 8) {
        if activity.isRun {
          LazyVGrid(columns: [GridItem(spacing: 6), GridItem()], spacing: 6) {
            ForEach(RunType.allCases) { option in
              Button { type = option } label: {
                Text(option.title).font(.bold(14)).lineLimit(1).minimumScaleFactor(0.7)
                  .foregroundStyle(option == type ? .black : .white)
                  .frame(maxWidth: .infinity, minHeight: 36)
                  .background(option == type ? activity.color : Brand.card, in: Capsule())
              }
              .buttonStyle(.plain)
              .accessibilityAddTraits(option == type ? .isSelected : [])
            }
          }
        } else {
          Image(systemName: activity.symbol).font(.system(size: 40, weight: .bold)).foregroundStyle(activity.color)
          Text(activity.hint).font(.bold(13)).foregroundStyle(Brand.muted)
        }
        Button(t("START", "ЭХЛЭХ")) { Task { await recorder.start(activity, type: type) } }
          .buttonStyle(BigButton(color: activity.color)).disabled(recorder.phase != .idle)
        if let issue = recorder.issue {
          Text(issue).font(.bold(12)).foregroundStyle(Brand.red)
        }
      }
    }
    .navigationTitle(activity.title)
  }
}

struct CountdownView: View {
  let left: Int
  @EnvironmentObject private var recorder: Recorder

  var body: some View {
    ZStack {
      Circle().stroke(Brand.card, lineWidth: 10)
      Circle().trim(from: 0, to: Double(left) / 3).stroke(recorder.activity.color, style: StrokeStyle(lineWidth: 10, lineCap: .round))
        .rotationEffect(.degrees(-90)).animation(.linear(duration: 1), value: left)
      Text("\(left)").font(.number(80)).foregroundStyle(recorder.activity.color)
    }
    .padding(12)
    .contentShape(Rectangle())
    .onTapGesture { recorder.cancelCountdown() }
    .accessibilityHint(t("Tap to cancel", "Болих бол дарна уу"))
  }
}
