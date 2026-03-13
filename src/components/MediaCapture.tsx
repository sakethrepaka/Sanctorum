import { useRef, useEffect } from "react"
import { Mic, MicOff, Video, VideoOff, RefreshCw, Radio } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useMediaDevices } from "@/hooks/useMediaDevices"
import { cn } from "@/lib/utils"

export function MediaCapture() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const {
    videoDevices,
    audioDevices,
    devicesLoaded,
    refreshDevices,
    hasWebcam,
    hasMicrophone,
    isWebRTCSupported,
    activeVideoDeviceId,
    activeAudioDeviceId,
    detectionError,
    stream,
    isStreamActive,
    isCameraEnabled,
    isMicrophoneEnabled,
    startStream,
    stopStream,
    toggleCamera,
    toggleMicrophone,
    switchDevice,
  } = useMediaDevices()

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  if (!isWebRTCSupported) {
    return (
      <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6 text-center">
        <p className="text-destructive font-medium">WebRTC not supported</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Your browser does not support WebRTC. Try Chrome, Firefox, Safari, or Edge.
        </p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-2xl space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-lg font-semibold">Media capture</h2>

      {/* Camera preview */}
      <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
        {isStreamActive ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={cn(
              "h-full w-full object-cover",
              !isCameraEnabled && "scale-x-0 opacity-0"
            )}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <Video className="size-16 opacity-40" />
            <span className="ml-2 text-sm">Camera preview off</span>
          </div>
        )}
        {isStreamActive && !isCameraEnabled && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted">
            <VideoOff className="size-16 text-muted-foreground" />
          </div>
        )}
      </div>

      {/* Error state */}
      {detectionError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {detectionError}
        </div>
      )}

      {/* Device selection */}
      {devicesLoaded && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
              Camera
            </label>
            <select
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              value={activeVideoDeviceId ?? ""}
              onChange={(e) => {
                const id = e.target.value
                if (id) switchDevice("video", id)
              }}
              disabled={!isStreamActive || !hasWebcam}
            >
              <option value="">Select camera</option>
              {videoDevices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
              Microphone
            </label>
            <select
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              value={activeAudioDeviceId ?? ""}
              onChange={(e) => {
                const id = e.target.value
                if (id) switchDevice("audio", id)
              }}
              disabled={!isStreamActive || !hasMicrophone}
            >
              <option value="">Select microphone</option>
              {audioDevices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Detection status */}
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-md px-2 py-1",
            hasWebcam ? "bg-green-500/15 text-green-700 dark:text-green-400" : "bg-muted text-muted-foreground"
          )}
        >
          <Video className="size-3" />
          {hasWebcam ? "Webcam" : "No webcam"}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-md px-2 py-1",
            hasMicrophone ? "bg-green-500/15 text-green-700 dark:text-green-400" : "bg-muted text-muted-foreground"
          )}
        >
          <Mic className="size-3" />
          {hasMicrophone ? "Microphone" : "No mic"}
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {!isStreamActive ? (
          <Button onClick={() => startStream()} disabled={!hasWebcam && !hasMicrophone}>
            <Radio className="mr-2 size-4" />
            Start capture
          </Button>
        ) : (
          <>
            <Button
              variant={isCameraEnabled ? "default" : "outline"}
              size="icon"
              onClick={toggleCamera}
              disabled={!stream?.getVideoTracks().length}
              title={isCameraEnabled ? "Turn off camera" : "Turn on camera"}
            >
              {isCameraEnabled ? (
                <Video className="size-4" />
              ) : (
                <VideoOff className="size-4" />
              )}
            </Button>
            <Button
              variant={isMicrophoneEnabled ? "default" : "outline"}
              size="icon"
              onClick={toggleMicrophone}
              disabled={!stream?.getAudioTracks().length}
              title={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"}
            >
              {isMicrophoneEnabled ? (
                <Mic className="size-4" />
              ) : (
                <MicOff className="size-4" />
              )}
            </Button>
            <Button variant="destructive" onClick={stopStream}>
              Stop capture
            </Button>
          </>
        )}
        <Button variant="ghost" size="icon" onClick={refreshDevices} title="Refresh devices">
          <RefreshCw className="size-4" />
        </Button>
      </div>
    </div>
  )
}
