// swift mux.swift video.mp4 audio.wav out.mp4
// Re-encodes to stay under 10 MB, the limit for uploads through Claude in Chrome.
import AVFoundation

let a = CommandLine.arguments.dropFirst().map { URL(fileURLWithPath: $0) }
let video = AVURLAsset(url: a[0]), audio = AVURLAsset(url: a[1])
let seconds = try await video.load(.duration).seconds
let writer = try AVAssetWriter(outputURL: a[2], fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true

func pipe(_ asset: AVAsset, _ type: AVMediaType, _ decoded: [String: Any], _ encoded: [String: Any]) async throws
    -> (AVAssetReader, AVAssetReaderTrackOutput, AVAssetWriterInput) {
    let reader = try AVAssetReader(asset: asset)
    let output = AVAssetReaderTrackOutput(track: try await asset.loadTracks(withMediaType: type)[0], outputSettings: decoded)
    reader.add(output)
    let input = AVAssetWriterInput(mediaType: type, outputSettings: encoded)
    writer.add(input)
    return (reader, output, input)
}

let pipes = [
    try await pipe(video, .video, [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange],
        [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: 1080, AVVideoHeightKey: 1920,
         AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: min(1_500_000, 60_000_000 / seconds)]]),
    try await pipe(audio, .audio, [AVFormatIDKey: kAudioFormatLinearPCM],
        [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44100, AVNumberOfChannelsKey: 1, AVEncoderBitRateKey: 96000]),
]
writer.startWriting()
writer.startSession(atSourceTime: .zero)
let group = DispatchGroup()
for (i, (reader, output, input)) in pipes.enumerated() {
    reader.startReading()
    group.enter()
    input.requestMediaDataWhenReady(on: DispatchQueue(label: "pipe\(i)")) {
        while input.isReadyForMoreMediaData {
            guard let sample = output.copyNextSampleBuffer() else {
                input.markAsFinished()
                group.leave()
                return
            }
            input.append(sample)
        }
    }
}
await withCheckedContinuation { done in group.notify(queue: .global()) { done.resume() } }
await writer.finishWriting()
if writer.status != .completed { fatalError("\(String(describing: writer.error))") }
