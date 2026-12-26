// swift mux.swift video.mp4 audio.wav out.mp4
import AVFoundation

let a = CommandLine.arguments.dropFirst().map { URL(fileURLWithPath: $0) }
let mix = AVMutableComposition()
for (url, type) in [(a[0], AVMediaType.video), (a[1], AVMediaType.audio)] {
    let asset = AVURLAsset(url: url)
    let track = try await asset.loadTracks(withMediaType: type)[0]
    let range = CMTimeRange(start: .zero, duration: try await asset.load(.duration))
    try mix.addMutableTrack(withMediaType: type, preferredTrackID: kCMPersistentTrackID_Invalid)!
        .insertTimeRange(range, of: track, at: .zero)
}
let export = AVAssetExportSession(asset: mix, presetName: AVAssetExportPresetHighestQuality)!
export.shouldOptimizeForNetworkUse = true
try await export.export(to: a[2], as: .mp4)
