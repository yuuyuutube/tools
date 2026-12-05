// Run from invoice-gen: swift tools/generate-social-assets.swift
// Pass --home-only to regenerate only the editor sharing preview.
import AppKit
import CryptoKit
import Foundation

let canvasWidth = 1200
let canvasHeight = 630
let blue = NSColor(srgbRed: 36/255, green: 70/255, blue: 1, alpha: 1)
let orange = NSColor(srgbRed: 1, green: 107/255, blue: 55/255, alpha: 1)
let ink = NSColor(srgbRed: 28/255, green: 37/255, blue: 35/255, alpha: 1)
let homeOnly = CommandLine.arguments.contains("--home-only")

func rectangle(_ x: CGFloat, _ top: CGFloat, _ width: CGFloat, _ height: CGFloat) -> NSRect {
    NSRect(x: x, y: CGFloat(canvasHeight) - top - height, width: width, height: height)
}

func fill(_ rect: NSRect, color: NSColor, radius: CGFloat = 0) {
    color.setFill()
    NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius).fill()
}

func text(_ value: String, x: CGFloat, top: CGFloat, size: CGFloat, color: NSColor, weight: NSFont.Weight = .regular) {
    let font = NSFont.systemFont(ofSize: size, weight: weight)
    let paragraph = NSMutableParagraphStyle()
    paragraph.lineBreakMode = .byClipping
    (value as NSString).draw(at: NSPoint(x: x, y: CGFloat(canvasHeight) - top - size * 1.15),
                             withAttributes: [.font: font, .foregroundColor: color, .paragraphStyle: paragraph])
}

func mark(x: CGFloat, y: CGFloat, size: CGFloat) {
    guard let context = NSGraphicsContext.current?.cgContext else { return }
    context.saveGState()
    context.translateBy(x: x, y: y)
    context.scaleBy(x: size / 64, y: size / 64)
    fill(NSRect(x: 0, y: 0, width: 64, height: 64), color: blue, radius: 16)
    orange.setFill()
    NSBezierPath(ovalIn: NSRect(x: 15, y: 34, width: 16, height: 16)).fill()
    NSColor(srgbRed: 1, green: 253/255, blue: 242/255, alpha: 1).setStroke()
    let bars: [(CGFloat, CGFloat)] = [(13, 25), (20, 29), (26, 25), (33, 29), (39, 25), (46, 29), (51, 25)]
    let path = NSBezierPath()
    path.lineWidth = 4.5
    for (x, top) in bars {
        path.move(to: NSPoint(x: x, y: 12))
        path.line(to: NSPoint(x: x, y: top))
    }
    path.stroke()
    context.restoreGState()
}

func color(_ hex: String) -> NSColor {
    guard let value = Int(hex.dropFirst(), radix: 16) else { fatalError("Invalid color: \(hex)") }
    return NSColor(srgbRed: CGFloat((value >> 16) & 255) / 255,
                   green: CGFloat((value >> 8) & 255) / 255,
                   blue: CGFloat(value & 255) / 255, alpha: 1)
}

func png(_ name: String, width: Int, height: Int, draw: () -> Void) {
    guard let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height,
                                        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
                                        isPlanar: false, colorSpaceName: .deviceRGB,
                                        bytesPerRow: 0, bitsPerPixel: 0),
          let context = NSGraphicsContext(bitmapImageRep: bitmap) else { fatalError("Cannot create bitmap") }
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = context
    context.imageInterpolation = .high
    draw()
    context.flushGraphics()
    NSGraphicsContext.restoreGraphicsState()
    guard let data = bitmap.representation(using: .png, properties: [:]) else { fatalError("Cannot create PNG") }
    try! data.write(to: URL(fileURLWithPath: name))
}

if !homeOnly {
    png("favicon-32.png", width: 32, height: 32) {
        guard let context = NSGraphicsContext.current?.cgContext else { return }
        context.scaleBy(x: 0.5, y: 0.5)
        mark(x: 0, y: 0, size: 64)
    }
    png("apple-touch-icon.png", width: 180, height: 180) {
        mark(x: 0, y: 0, size: 180)
    }
}

// 沿用工作台的 SVG，讓分享圖和頁面上的載具與印章保持一致。
func workbenchProps() -> NSImage {
    let source = try! String(contentsOfFile: "art.js", encoding: .utf8)
    guard let start = source.range(of: "export const propsArt = `"),
          let end = source[start.upperBound...].firstIndex(of: "`") else {
        fatalError("Cannot find workbench props in art.js")
    }
    let svg = String(source[start.upperBound..<end]).replacingOccurrences(
        of: "<svg ", with: "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"122\" height=\"110\" "
    )
    guard let image = NSImage(data: Data(svg.utf8)) else {
        fatalError("Cannot decode the workbench props SVG")
    }
    return image
}

png("og-home.png", width: canvasWidth, height: canvasHeight) {
    let paper = color("#fbfaf6")
    let blue = color("#0078bf")
    fill(rectangle(0, 0, 1200, 630), color: color("#e8e4dc"))
    fill(rectangle(0, 476, 1200, 5), color: paper)
    for x in stride(from: 0, to: 1200, by: 34) {
        fill(rectangle(CGFloat(x), 481, 34, 149), color: (x / 34).isMultiple(of: 2) ? blue : color("#0a6aa6"))
    }
    let props = workbenchProps()
    let scale: CGFloat = 5.1
    let width = props.size.width * scale
    let height = props.size.height * scale
    let bounds = rectangle((CGFloat(canvasWidth) - width) / 2, 475 - 105 * scale, width, height)
    props.draw(in: bounds, from: .zero, operation: .sourceOver, fraction: 1)
}

if !homeOnly {
    png("og-wizard.png", width: canvasWidth, height: canvasHeight) {
        fill(rectangle(0, 0, 1200, 630), color: .white)
        orange.setStroke()
        for row in -2...8 {
            let y = CGFloat(row) * 104 + 10
            let path = NSBezierPath()
            path.lineWidth = 44
            path.move(to: NSPoint(x: -210, y: y))
            for segment in 0..<8 {
                let start = CGFloat(segment) * 210 - 210
                let bend: CGFloat = segment.isMultiple(of: 2) ? 59 : -59
                path.curve(to: NSPoint(x: start + 210, y: y),
                           controlPoint1: NSPoint(x: start + 58, y: y + bend),
                           controlPoint2: NSPoint(x: start + 152, y: y + bend))
            }
            path.stroke()
        }
        fill(rectangle(218, 116, 764, 398), color: blue)
        text("隨身一張  /  簡易製作", x: 272, top: 163, size: 25, color: .white, weight: .medium)
        text("三步，做一張。", x: 267, top: 262, size: 78, color: .white, weight: .bold)
        text("你的發票載具卡面", x: 272, top: 384, size: 31, color: .white, weight: .medium)
    }
}

func updateOGHash(page: String, image: String) {
    let bytes = try! Data(contentsOf: URL(fileURLWithPath: image))
    let hash = SHA256.hash(data: bytes).prefix(6).map { String(format: "%02x", $0) }.joined()
    let imageURL = "https://ml-yoyohuang.github.io/tools/invoice-gen/\(image)"
    let regex = try! NSRegularExpression(pattern: NSRegularExpression.escapedPattern(for: imageURL) + "(?:\\?v=[a-f0-9]+)?")
    let pageURL = URL(fileURLWithPath: page)
    let html = try! String(contentsOf: pageURL, encoding: .utf8)
    let range = NSRange(html.startIndex..<html.endIndex, in: html)
    let updated = regex.stringByReplacingMatches(in: html, range: range, withTemplate: imageURL + "?v=" + hash)
    precondition(regex.numberOfMatches(in: html, range: range) == 2, "Expected OG and Twitter image URLs in \(page)")
    try! updated.write(to: pageURL, atomically: true, encoding: .utf8)
}

updateOGHash(page: "index.html", image: "og-home.png")
if !homeOnly {
    updateOGHash(page: "wizard.html", image: "og-wizard.png")
}
