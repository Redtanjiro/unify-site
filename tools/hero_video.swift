// Hero film tool (no ffmpeg needed; AVFoundation ships with macOS).
// Build:  swiftc -O tools/hero_video.swift -o /tmp/hv
// Find cuts:  /tmp/hv scan SRC FROM TO STEP        (prints "time diff"; a spike is a hard cut)
// Encode:     /tmp/hv encode SRC START END WIDTH BITRATE OUT.mp4   (muted H.264, 30 fps, faststart)
// Poster:     /tmp/hv still SRC TIME WIDTH OUT.jpg QUALITY
// v16 used: royal = ../videos.mp4 0.6–12.0, coast = ../videos.mp4 26.6–34.3, ghats = "../Untitled design.mp4" 0–10.1;
// 1600px at 2.2–2.6 Mbps, 720px at 0.42 Mbps, posters at quality 0.5.
import AVFoundation
import CoreImage
import ImageIO
import UniformTypeIdentifiers

let a = CommandLine.arguments
func cm(_ s: Double) -> CMTime { CMTime(seconds: s, preferredTimescale: 600) }

func gen(_ asset: AVAsset, _ w: Int) -> AVAssetImageGenerator {
  let g = AVAssetImageGenerator(asset: asset)
  g.requestedTimeToleranceBefore = .zero; g.requestedTimeToleranceAfter = .zero
  g.maximumSize = CGSize(width: w, height: w); g.appliesPreferredTrackTransform = true
  return g
}
func gray(_ img: CGImage) -> [UInt8] {
  let w = 64, h = 36; var buf = [UInt8](repeating: 0, count: w*h)
  let ctx = CGContext(data: &buf, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)!
  ctx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h)); return buf
}

if a[1] == "scan" {   // scan SRC from to step
  let asset = AVURLAsset(url: URL(fileURLWithPath: a[2])); let g = gen(asset, 160)
  var t = Double(a[3])!; let end = Double(a[4])!; let step = Double(a[5])!; var prev: [UInt8]? = nil
  while t <= end {
    let img = try! g.copyCGImage(at: cm(t), actualTime: nil); let cur = gray(img)
    if let p = prev { var d = 0; for i in 0..<cur.count { d += abs(Int(cur[i]) - Int(p[i])) }
      print(String(format: "%.2f %.1f", t, Double(d)/Double(cur.count))) }
    prev = cur; t += step
  }
} else if a[1] == "still" {  // still SRC t width out.jpg quality
  let asset = AVURLAsset(url: URL(fileURLWithPath: a[2])); let g = gen(asset, Int(a[4])!)
  let img = try! g.copyCGImage(at: cm(Double(a[3])!), actualTime: nil)
  let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[5]) as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(d, img, [kCGImageDestinationLossyCompressionQuality: Double(a[6])!] as CFDictionary)
  CGImageDestinationFinalize(d)
} else if a[1] == "encode" {  // encode SRC start end width bitrate out
  let asset = AVURLAsset(url: URL(fileURLWithPath: a[2]))
  let start = Double(a[3])!, end = Double(a[4])!, W = Double(a[5])!, br = Int(a[6])!
  let out = URL(fileURLWithPath: a[7]); try? FileManager.default.removeItem(at: out)
  let track = asset.tracks(withMediaType: .video)[0]
  let nat = track.naturalSize; let scale = W / nat.width
  let H = (nat.height * scale / 2).rounded() * 2
  let comp = AVMutableVideoComposition(asset: asset) { req in
    let f = CIFilter(name: "CILanczosScaleTransform")!
    f.setValue(req.sourceImage, forKey: kCIInputImageKey); f.setValue(scale, forKey: kCIInputScaleKey); f.setValue(1.0, forKey: kCIInputAspectRatioKey)
    req.finish(with: f.outputImage!.cropped(to: CGRect(x: 0, y: 0, width: W, height: H)), context: nil)
  }
  comp.renderSize = CGSize(width: W, height: H); comp.frameDuration = CMTime(value: 1, timescale: 30)
  let reader = try! AVAssetReader(asset: asset)
  reader.timeRange = CMTimeRange(start: cm(start), end: cm(end))
  let ro = AVAssetReaderVideoCompositionOutput(videoTracks: [track], videoSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
  ro.videoComposition = comp; reader.add(ro)
  let writer = try! AVAssetWriter(outputURL: out, fileType: .mp4); writer.shouldOptimizeForNetworkUse = true
  let wi = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: br, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
      AVVideoMaxKeyFrameIntervalKey: 60, AVVideoExpectedSourceFrameRateKey: 30]])
  wi.expectsMediaDataInRealTime = false; writer.add(wi)
  reader.startReading(); writer.startWriting(); var started = false; var n = 0
  while let sb = ro.copyNextSampleBuffer() {
    let pts = CMSampleBufferGetPresentationTimeStamp(sb)
    if !started { writer.startSession(atSourceTime: pts); started = true }
    while !wi.isReadyForMoreMediaData { usleep(2000) }
    wi.append(sb); n += 1
  }
  wi.markAsFinished(); let sem = DispatchSemaphore(value: 0)
  writer.finishWriting { sem.signal() }; sem.wait()
  if writer.status != .completed { print("ERR", writer.error as Any, reader.error as Any); exit(1) }
  let sz = (try! FileManager.default.attributesOfItem(atPath: out.path)[.size] as! Int)
  print("\(out.lastPathComponent) \(Int(W))x\(Int(H)) frames=\(n) \(String(format: "%.2f", Double(sz)/1e6)) MB")
}
