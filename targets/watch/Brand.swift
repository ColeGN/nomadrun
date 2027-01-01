import SwiftUI

/// Colors and fonts of the phone app (constants/theme.ts, components/brand.tsx).
enum Brand {
  static let lime = Color(hex: 0x7CFF4F)
  static let orange = Color(hex: 0xFF7A29)
  static let gold = Color(hex: 0xF2B632)
  static let cream = Color(hex: 0xFBF5E8)
  static let muted = Color(hex: 0x9A9DAA)
  static let card = Color(hex: 0x1C1D26)
  static let red = Color(hex: 0xFF4D6A)

  static func accent(_ rank: Rank) -> Color {
    switch rank.id {
    case "aravt": Color(hex: 0xF3B27C)
    case "zuut": Color(hex: 0x9CC3FF)
    case "myangat": Color(hex: 0xFFD978)
    default: gold
    }
  }
}

extension Color {
  init(hex: UInt32) {
    self.init(red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255)
  }
}

extension Activity {
  var color: Color {
    switch self {
    case .outdoor: Brand.lime
    case .treadmill: Brand.orange
    case .hike: Brand.gold
    }
  }
}

extension Font {
  /// Has no Cyrillic letters, so numbers only.
  static func number(_ size: CGFloat) -> Font { .custom("Anton-Regular", size: size) }
  static func bold(_ size: CGFloat) -> Font { .custom("Onest-Bold", size: size) }
  static func black(_ size: CGFloat) -> Font { .custom("Onest-Black", size: size) }
  static func wordmark(_ size: CGFloat) -> Font { .custom("Unbounded-ExtraBold", size: size) }
}

/// Reads the M, L, C and Z commands the artwork uses.
struct Horse: Shape {
  func path(in rect: CGRect) -> Path {
    var path = Path()
    let scan = Scanner(string: horsePath)
    scan.charactersToBeSkipped = CharacterSet(charactersIn: " ,\n")
    func point() -> CGPoint? {
      guard let x = scan.scanDouble(), let y = scan.scanDouble() else { return nil }
      return CGPoint(x: rect.minX + x / 120 * rect.width, y: rect.minY + y / 96 * rect.height)
    }
    while let command = scan.scanCharacter() {
      switch command {
      case "M": if let p = point() { path.move(to: p) }
      case "L": while let p = point() { path.addLine(to: p) }
      case "C":
        while let a = point(), let b = point(), let end = point() {
          path.addCurve(to: end, control1: a, control2: b)
        }
      case "Z": path.closeSubpath()
      default: assertionFailure("Unknown path command \(command)")
      }
    }
    return path
  }
}

struct Wordmark: View {
  var body: some View {
    HStack(spacing: 6) {
      Horse().fill(Brand.cream, style: FillStyle(eoFill: true)).frame(width: 30, height: 24)
      Text("NomadRun").font(.wordmark(13)).foregroundStyle(Brand.cream)
    }
    .accessibilityElement().accessibilityLabel("NomadRun")
  }
}

struct Badge: View {
  let rank: Rank
  var locked = false
  var body: some View {
    Image(uiImage: UIImage(named: rank.id) ?? UIImage())
      .resizable().scaledToFit().saturation(locked ? 0 : 1).opacity(locked ? 0.45 : 1)
      .accessibilityLabel(rank.title)
  }
}

struct Stat: View {
  let label: String
  let value: String
  var color = Color.white
  var size: CGFloat = 24

  var body: some View {
    VStack(alignment: .leading, spacing: -2) {
      Text(value).font(.number(size)).foregroundStyle(color).lineLimit(1).minimumScaleFactor(0.6)
      Text(label).font(.bold(11)).foregroundStyle(Brand.muted).lineLimit(1).minimumScaleFactor(0.7)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .accessibilityElement(children: .combine)
  }
}

struct BigButton: ButtonStyle {
  var color = Brand.lime
  func makeBody(configuration: Configuration) -> some View {
    configuration.label.font(.black(16)).foregroundStyle(.black)
      .frame(maxWidth: .infinity, minHeight: 44)
      .background(color, in: Capsule()).opacity(configuration.isPressed ? 0.7 : 1)
  }
}

extension View {
  func card() -> some View {
    padding(10).frame(maxWidth: .infinity, alignment: .leading)
      .background(Brand.card, in: RoundedRectangle(cornerRadius: 18))
  }
}
