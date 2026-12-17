// Makes a web clip: H.264, no sound, longest side 1280, plus a first-frame poster.
// usage: video <in> <out.mp4> <poster.png>   prints "width height seconds"
import AVFoundation
import AppKit
let A=CommandLine.arguments, a=AVURLAsset(url:URL(fileURLWithPath:A[1]))
guard let t=a.tracks(withMediaType:.video).first else { print("no video in that file"); exit(2) }
let box=CGRect(origin:.zero,size:t.naturalSize).applying(t.preferredTransform)
let k=min(1,1280/max(box.width,box.height)), W=Int(box.width*k/2)*2, H=Int(box.height*k/2)*2
let vc=AVMutableVideoComposition();vc.renderSize=CGSize(width:W,height:H);vc.frameDuration=CMTime(value:1,timescale:30)
let i=AVMutableVideoCompositionInstruction();i.timeRange=CMTimeRange(start:.zero,duration:a.duration)
let l=AVMutableVideoCompositionLayerInstruction(assetTrack:t)
l.setTransform(t.preferredTransform.concatenating(CGAffineTransform(translationX:-box.minX,y:-box.minY)).concatenating(CGAffineTransform(scaleX:k,y:k)),at:.zero)
i.layerInstructions=[l];vc.instructions=[i]
let r=try! AVAssetReader(asset:a), o=AVAssetReaderVideoCompositionOutput(videoTracks:[t],videoSettings:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange]);o.videoComposition=vc;r.add(o)
let w=try! AVAssetWriter(outputURL:URL(fileURLWithPath:A[2]),fileType:.mp4);w.shouldOptimizeForNetworkUse=true
let p=AVAssetWriterInput(mediaType:.video,outputSettings:[AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:W,AVVideoHeightKey:H,AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:2_600_000,AVVideoProfileLevelKey:AVVideoProfileLevelH264HighAutoLevel,AVVideoMaxKeyFrameIntervalKey:90]])
w.add(p);r.startReading();w.startWriting();w.startSession(atSourceTime:.zero)
let s=DispatchSemaphore(value:0)
p.requestMediaDataWhenReady(on:DispatchQueue(label:"q")){while p.isReadyForMoreMediaData{if let b=o.copyNextSampleBuffer(){p.append(b)}else{p.markAsFinished();w.finishWriting{s.signal()};return}}}
s.wait()
guard w.status == .completed, r.status == .completed else { print("could not convert that video"); exit(3) }
let g=AVAssetImageGenerator(asset:AVURLAsset(url:URL(fileURLWithPath:A[2])));g.requestedTimeToleranceAfter = .zero
try! NSBitmapImageRep(cgImage:g.copyCGImage(at:.zero,actualTime:nil)).representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:A[3]))
print(W,H,Int(a.duration.seconds))
