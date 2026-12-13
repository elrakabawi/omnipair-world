// Offline terminal QR using Core Image on the Mac. Input stays on stdin.
import Foundation
import CoreImage
guard let url = readLine(), let filter = CIFilter(name: "CIQRCodeGenerator") else { exit(1) }
filter.setValue(Data(url.utf8), forKey: "inputMessage")
filter.setValue("L", forKey: "inputCorrectionLevel")
guard let code = filter.outputImage else { exit(1) }
let n = Int(code.extent.width)
var pixels = [UInt8](repeating: 0, count: n * n)
let context = CIContext(options: [.useSoftwareRenderer:true])
context.render(code, toBitmap: &pixels, rowBytes:n, bounds: code.extent, format:.L8, colorSpace:nil)
func black(_ x:Int, _ y:Int) -> Bool {
  return x >= 0 && x < n && y >= 0 && y < n && pixels[y * n + x] < 128
}
// Square modules on a 2:1 terminal grid. Preserve the four-module margin.
for y in stride(from:-4, through:n+3, by:2) {
  var row = "\u{1B}[30;107m"
  for x in -4..<(n+4) {
    let top = black(x,y), bottom = black(x,y+1)
    row += top ? (bottom ? "█" : "▀") : (bottom ? "▄" : " ")
  }
  print(row + "\u{1B}[0m")
}
