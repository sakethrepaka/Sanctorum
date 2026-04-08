import { useState, useEffect, useCallback } from "react"
import DetectRTC from "detectrtc"

export interface MediaDevice {
  deviceId: string
  groupId: string
  kind: string
  label: string
}

export interface UseMediaDevicesReturn {
  // Devices (from DetectRTC)
  videoDevices: MediaDevice[]
  audioDevices: MediaDevice[]
  devicesLoaded: boolean
  refreshDevices: () => void

  // Active device IDs (for controlled selects)
  activeVideoDeviceId: string | null
  activeAudioDeviceId: string | null

  // Detection state
  hasWebcam: boolean
  hasMicrophone: boolean
  isWebRTCSupported: boolean
  detectionError: string | null

  // Stream state
  stream: MediaStream | null
  isStreamActive: boolean
  isCameraEnabled: boolean
  isMicrophoneEnabled: boolean

  // Actions
  startStream: (constraints?: {
    videoDeviceId?: string
    audioDeviceId?: string
    video?: boolean
    audio?: boolean
  }) => Promise<void>
  stopStream: () => void
  toggleCamera: () => void
  toggleMicrophone: () => void
  switchDevice: (type: "video" | "audio", deviceId: string) => Promise<void>
}

export function useMediaDevices(): UseMediaDevicesReturn {
  const [devicesLoaded, setDevicesLoaded] = useState(false)
  const [videoDevices, setVideoDevices] = useState<MediaDevice[]>([])
  const [audioDevices, setAudioDevices] = useState<MediaDevice[]>([])
  const [mediaError, setMediaError] = useState<string | null>(null)

  const [stream, setStream] = useState<MediaStream | null>(null)
  const [isCameraEnabled, setIsCameraEnabled] = useState(true)
  const [isMicrophoneEnabled, setIsMicrophoneEnabled] = useState(true)
  const [activeVideoDeviceId, setActiveVideoDeviceId] = useState<string | null>(null)
  const [activeAudioDeviceId, setActiveAudioDeviceId] = useState<string | null>(null)

  const loadDevices = useCallback(() => {
    setMediaError(null)
    DetectRTC.load(() => {
      setVideoDevices(
        (DetectRTC.videoInputDevices || []).map((d) => ({
          deviceId: d.deviceId,
          groupId: d.groupId,
          kind: d.kind,
          label: d.label || `Camera ${d.deviceId.slice(0, 8)}`,
        }))
      )
      setAudioDevices(
        (DetectRTC.audioInputDevices || []).map((d) => ({
          deviceId: d.deviceId,
          groupId: d.groupId,
          kind: d.kind,
          label: d.label || `Microphone ${d.deviceId.slice(0, 8)}`,
        }))
      )
      setDevicesLoaded(true)
    })
  }, [])

  useEffect(() => {
    if (!DetectRTC.isWebRTCSupported) return
    queueMicrotask(() => loadDevices())
  }, [loadDevices])

  const startStream = useCallback(
    async (constraints?: {
      videoDeviceId?: string
      audioDeviceId?: string
      video?: boolean
      audio?: boolean
    }) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaError("getUserMedia is not supported")
        return
      }

      const video = constraints?.video ?? true
      const audio = constraints?.audio ?? true

      const mediaConstraints: MediaStreamConstraints = {
        video: video
          ? constraints?.videoDeviceId
            ? { deviceId: { exact: constraints.videoDeviceId } }
            : true
          : false,
        audio: audio
          ? constraints?.audioDeviceId
            ? { deviceId: { exact: constraints.audioDeviceId } }
            : true
          : false,
      }

      try {
        const newStream = await navigator.mediaDevices.getUserMedia(mediaConstraints)
        setStream(newStream)
        setIsCameraEnabled(video)
        setIsMicrophoneEnabled(audio)
        const vTrack = newStream.getVideoTracks()[0]
        const aTrack = newStream.getAudioTracks()[0]
        setActiveVideoDeviceId(vTrack?.getSettings().deviceId ?? null)
        setActiveAudioDeviceId(aTrack?.getSettings().deviceId ?? null)
        setMediaError(null)
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to access media devices"
        setMediaError(message)
        setStream(null)
      }
    },
    []
  )

  const stopStream = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      setStream(null)
    }
    setIsCameraEnabled(true)
    setIsMicrophoneEnabled(true)
    setActiveVideoDeviceId(null)
    setActiveAudioDeviceId(null)
  }, [stream])

  console.log(stream?.getVideoTracks().forEach((track) => console.log(track)))

  const toggleCamera = useCallback(() => {
    if (!stream) return
    const videoTrack = stream.getVideoTracks()[0]
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled
      setIsCameraEnabled(videoTrack.enabled)
    }
  }, [stream])

  const toggleMicrophone = useCallback(() => {
    if (!stream) return
    const audioTrack = stream.getAudioTracks()[0]
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled
      setIsMicrophoneEnabled(audioTrack.enabled)
    }
  }, [stream])

  const switchDevice = useCallback(
    async (type: "video" | "audio", deviceId: string) => {
      if (!stream) return

      if (type === "video") {
        const oldTrack = stream.getVideoTracks()[0]
        if (oldTrack) {
          oldTrack.stop()
          const newStream = await navigator.mediaDevices.getUserMedia({
            video: { deviceId: { exact: deviceId } },
          })
          const newTrack = newStream.getVideoTracks()[0]
          stream.removeTrack(oldTrack)
          stream.addTrack(newTrack)
          setActiveVideoDeviceId(deviceId)
          newStream.getTracks().filter((t) => t !== newTrack).forEach((t) => t.stop())
        }
      } else {
        const oldTrack = stream.getAudioTracks()[0]
        if (oldTrack) {
          const wasEnabled = oldTrack.enabled
          oldTrack.stop()
          const newStream = await navigator.mediaDevices.getUserMedia({
            audio: { deviceId: { exact: deviceId } },
          })
          const newTrack = newStream.getAudioTracks()[0]
          newTrack.enabled = wasEnabled
          stream.removeTrack(oldTrack)
          stream.addTrack(newTrack)
          setActiveAudioDeviceId(deviceId)
          newStream.getTracks().filter((t) => t !== newTrack).forEach((t) => t.stop())
        }
      }
    },
    [stream]
  )
  

  return {
    videoDevices,
    audioDevices,
    devicesLoaded,
    refreshDevices: loadDevices,
    activeVideoDeviceId,
    activeAudioDeviceId,
    hasWebcam: DetectRTC.hasWebcam ?? false,
    hasMicrophone: DetectRTC.hasMicrophone ?? false,
    isWebRTCSupported: DetectRTC.isWebRTCSupported ?? false,
    detectionError:
      !DetectRTC.isWebRTCSupported
        ? "WebRTC is not supported in this browser"
        : mediaError,
    stream,
    isStreamActive: !!stream,
    isCameraEnabled,
    isMicrophoneEnabled,
    startStream,
    stopStream,
    toggleCamera,
    toggleMicrophone,
    switchDevice,
  }
}
