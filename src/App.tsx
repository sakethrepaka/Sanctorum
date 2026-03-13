import { MediaCapture } from "@/components/MediaCapture"

function App() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-background p-8">
      <h1 className="text-3xl font-bold">Sanctorum</h1>
      <p className="text-muted-foreground">Capture and control local media</p>
      <MediaCapture />
    </div>
  )
}

export default App
