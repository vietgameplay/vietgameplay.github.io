// swift mux.swift video.mp4 audio.wav out.mp4 [picture quality 0 to 1]
// Re-encodes to stay under 10 MB, the limit for uploads through Claude in Chrome.
import AVFoundation

let quality = CommandLine.arguments.count > 4 ? Double(CommandLine.arguments[4])! : 0.5
let a = CommandLine.arguments[1...3].map { URL(fileURLWithPath: $0) }
let video = AVURLAsset(url: a[a.startIndex]), audio = AVURLAsset(url: a[a.startIndex + 1])
let writer = try AVAssetWriter(outputURL: a[a.startIndex + 2], fileType: .mp4)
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
        [AVVideoCodecKey: AVVideoCodecType.hevc, AVVideoWidthKey: 1920, AVVideoHeightKey: 1080,
         AVVideoCompressionPropertiesKey: [AVVideoQualityKey: quality, AVVideoMaxKeyFrameIntervalKey: 300]]),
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
