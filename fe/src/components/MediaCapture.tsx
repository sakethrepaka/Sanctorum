import { useRef, useEffect, useState } from "react"
import { Mic, MicOff, Video, VideoOff, RefreshCw, Phone, PhoneOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useMediaDevices } from "@/hooks/useMediaDevices"
import { useWebRTC } from "@/hooks/useWebRTC"
import { AudioVisualizer } from "@/components/AudioVisualizer"
import { cn } from "@/lib/utils"

// A small component to render each remote video
function RemoteVideo({ stream, socketId }: { stream: MediaStream | null; socketId: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  return (
    <div className="relative aspect-video overflow-hidden rounded-lg bg-muted border border-border">
      <span className="absolute left-2 top-2 z-10 rounded bg-black/50 px-2 py-0.5 text-[10px] text-white">
        Participant {socketId.slice(0, 4)}
      </span>
      {stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center text-muted-foreground">
          <Video className="size-8 opacity-20" />
          <span className="mt-2 text-[10px]">Connecting...</span>
        </div>
      )}
    </div>
  )
}

export function MediaCapture() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [roomId, setRoomId] = useState("test-room")
  const [isInCall, setIsInCall] = useState(false)

  const {
    videoDevices,
    audioDevices,
    devicesLoaded,
    refreshDevices,
    isWebRTCSupported,
    activeVideoDeviceId,
    activeAudioDeviceId,
    stream,
    isStreamActive,
    isCameraEnabled,
    isMicrophoneEnabled,
    startStream,
    toggleCamera,
    toggleMicrophone,
    switchDevice,
  } = useMediaDevices()

  const { remoteParticipants, joinRoom, leaveRoom, isConnected } = useWebRTC(stream)

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  const handleJoinCall = () => {
    if (!isStreamActive) {
      startStream().then(() => {
        joinRoom(roomId)
        setIsInCall(true)
      })
    } else {
      joinRoom(roomId)
      setIsInCall(true)
    }
  }

  const handleLeaveCall = () => {
    leaveRoom()
    setIsInCall(false)
  }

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
    <div className="w-full max-w-4xl space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Video Call</h2>
        <div className="flex items-center gap-2 text-xs">
          <div className={cn("size-2 rounded-full", isConnected ? "bg-green-500" : "bg-red-500")} />
          <span className="text-muted-foreground">
            {isConnected ? "Connected" : "Disconnected"}
          </span>
        </div>
      </div>

      {/* Video Grid */}
      <div className={cn(
        "grid gap-4",
        isInCall ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
      )}>
        {/* Local preview */}
        <div className={cn(
          "relative aspect-video overflow-hidden rounded-lg bg-muted",
          !isInCall && "max-w-2xl mx-auto w-full"
        )}>
          <span className="absolute left-2 top-2 z-10 rounded bg-black/50 px-2 py-0.5 text-[10px] text-white">
            You
          </span>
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
              <span className="ml-2 text-sm">Camera off</span>
            </div>
          )}
          {isStreamActive && !isCameraEnabled && (
            <div className="absolute inset-0 flex items-center justify-center bg-muted">
              <VideoOff className="size-16 text-muted-foreground" />
            </div>
          )}
        </div>

        {/* Remote participants */}
        {isInCall && remoteParticipants.map((participant) => (
          <RemoteVideo 
            key={participant.socketId} 
            stream={participant.stream} 
            socketId={participant.socketId} 
          />
        ))}

        {/* Empty state for remote */}
        {isInCall && remoteParticipants.length === 0 && (
          <div className="relative aspect-video overflow-hidden rounded-lg bg-muted border-2 border-dashed border-border flex flex-col items-center justify-center text-muted-foreground">
            <Video className="size-12 opacity-20" />
            <span className="mt-2 text-xs">Waiting for others to join...</span>
          </div>
        )}
      </div>

      {/* Room Selection & Call Controls */}
      <div className="flex flex-col gap-4 pt-4 border-t border-border">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            placeholder="Enter room ID"
            disabled={isInCall}
            className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          {!isInCall ? (
            <Button onClick={handleJoinCall} disabled={!isConnected}>
              <Phone className="mr-2 size-4" />
              Join Call
            </Button>
          ) : (
            <Button variant="destructive" onClick={handleLeaveCall}>
              <PhoneOff className="mr-2 size-4" />
              Leave Call
            </Button>
          )}
        </div>

        {/* Media Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {isStreamActive && (
              <>
                <Button
                  variant={isCameraEnabled ? "default" : "outline"}
                  size="icon"
                  onClick={toggleCamera}
                  disabled={!stream?.getVideoTracks().length}
                  title={isCameraEnabled ? "Turn off camera" : "Turn on camera"}
                >
                  {isCameraEnabled ? <Video className="size-4" /> : <VideoOff className="size-4" />}
                </Button>
                <Button
                  variant={isMicrophoneEnabled ? "default" : "outline"}
                  size="icon"
                  onClick={toggleMicrophone}
                  disabled={!stream?.getAudioTracks().length}
                  title={isMicrophoneEnabled ? "Mute" : "Unmute"}
                >
                  {isMicrophoneEnabled ? <Mic className="size-4" /> : <MicOff className="size-4" />}
                </Button>
              </>
            )}
            <Button variant="ghost" size="icon" onClick={refreshDevices} title="Refresh devices">
              <RefreshCw className="size-4" />
            </Button>
          </div>

          {/* Device Selection (only show when not in call to keep UI clean) */}
          {!isInCall && devicesLoaded && (
            <div className="flex gap-2">
              <select
                className="rounded-lg border border-input bg-background px-2 py-1 text-xs outline-none"
                value={activeVideoDeviceId ?? ""}
                onChange={(e) => switchDevice("video", e.target.value)}
                disabled={!isStreamActive}
              >
                <option value="">Camera</option>
                {videoDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>{d.label}</option>
                ))}
              </select>
              <select
                className="rounded-lg border border-input bg-background px-2 py-1 text-xs outline-none"
                value={activeAudioDeviceId ?? ""}
                onChange={(e) => switchDevice("audio", e.target.value)}
                disabled={!isStreamActive}
              >
                <option value="">Mic</option>
                {audioDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>{d.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Audio Visualizer */}
      {isStreamActive && (
        <div className="space-y-1">
          <AudioVisualizer
            stream={stream}
            enabled={isMicrophoneEnabled}
            className="h-8 w-full rounded bg-muted/30"
          />
        </div>
      )}
    </div>
  )
}
