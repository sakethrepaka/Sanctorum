import { useRef, useEffect } from "react"
import { cn } from "@/lib/utils"

interface AudioVisualizerProps {
  stream: MediaStream | null
  enabled?: boolean
  className?: string
}

const BAR_COUNT = 24
const SMOOTHING = 0.7

export function AudioVisualizer({ stream, enabled = true, className }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>(0)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)

  useEffect(() => {
    if (!stream || !enabled) {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
      audioContextRef.current?.close()
      audioContextRef.current = null
      analyserRef.current = null
      sourceRef.current = null
      return
    }

    const audioTracks = stream.getAudioTracks()
    if (audioTracks.length === 0) return

    const audioContext = new AudioContext()
    const source = audioContext.createMediaStreamSource(stream)
    const analyser = audioContext.createAnalyser()

    analyser.fftSize = 256
    analyser.smoothingTimeConstant = SMOOTHING
    analyser.minDecibels = -60
    analyser.maxDecibels = -10

    source.connect(analyser)

    audioContextRef.current = audioContext
    analyserRef.current = analyser
    sourceRef.current = source

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const bufferLength = analyser.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)

    const resize = () => {
      const dpr = window.devicePixelRatio ?? 1
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.scale(dpr, dpr)
    }
    resize()
    window.addEventListener("resize", resize)

    const draw = () => {
      if (!analyserRef.current || !canvasRef.current) return

      const analyser = analyserRef.current
      const rect = canvas.getBoundingClientRect()
      const width = rect.width
      const height = rect.height

      analyser.getByteFrequencyData(dataArray)

      ctx.clearRect(0, 0, width, height)

      const barWidth = width / BAR_COUNT
      const gap = 2

      for (let i = 0; i < BAR_COUNT; i++) {
        const value = dataArray[Math.floor((i / BAR_COUNT) * bufferLength)] ?? 0
        const barHeight = Math.max(4, (value / 255) * height * 0.8)

        const x = i * barWidth + gap / 2
        const y = height - barHeight

        ctx.fillStyle = `hsl(${200 + (value / 255) * 60} 70% 50%)`
        ctx.beginPath()
        ctx.roundRect(x, y, barWidth - gap, barHeight, 4)
        ctx.fill()
      }

      animationRef.current = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      window.removeEventListener("resize", resize)
      cancelAnimationFrame(animationRef.current)
      source.disconnect()
      audioContext.close()
      audioContextRef.current = null
      analyserRef.current = null
      sourceRef.current = null
    }
  }, [stream, enabled])

  if (!stream?.getAudioTracks().length) return null

  return (
    <canvas
      ref={canvasRef}
      className={cn("h-16 w-full rounded-lg bg-muted/50", className)}
      style={{ height: 64 }}
    />
  )
}
