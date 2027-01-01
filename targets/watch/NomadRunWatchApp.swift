import SwiftUI

@main
struct NomadRunWatchApp: App {
  @StateObject private var recorder: Recorder
  @StateObject private var history: History

  init() {
    let recorder = Recorder()
    let history = History()
    #if DEBUG
    Demo.fill(recorder, history)
    #endif
    _recorder = StateObject(wrappedValue: recorder)
    _history = StateObject(wrappedValue: history)
  }

  var body: some Scene {
    WindowGroup {
      RootView().environmentObject(recorder).environmentObject(history).tint(Brand.lime)
    }
  }
}

struct RootView: View {
  @EnvironmentObject private var recorder: Recorder

  var body: some View {
    switch recorder.phase {
    case .idle, .asking:
      #if DEBUG
      switch Demo.screen {
      case "setup": NavigationStack { SetupView(activity: .outdoor) }
      case "history": NavigationStack { HistoryView() }
      case "rank": ScrollView { RankCard(km: 42.3) }
      default: HomeView()
      }
      #else
      HomeView()
      #endif
    case .countdown(let left): CountdownView(left: left)
    case .running, .paused, .ending: LiveView()
    case .review, .saving: ReviewView()
    }
  }
}
