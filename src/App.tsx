import { createSignal, type JSX } from 'solid-js'
import { Input, BlobSource, MP4, QTFF, WEBM, CanvasSink, type WrappedCanvas } from 'mediabunny'

const SUPPORTED_MIME_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

function App() {
  let inputRef: HTMLInputElement | undefined
  const [videoFrames, setVideoFrames] = createSignal<Array<WrappedCanvas>>([])

  const upload: JSX.EventHandler<HTMLInputElement, Event> = async (e) => {
    const files = e.currentTarget.files
    if (!files) return
    const file = files[0]

    if (!SUPPORTED_MIME_TYPES.includes(file.type)) {
      alert('video format is unsupported')
      return
    }

    parse(file)
  }

  const parse = async (file: File) => {
    const videoTrack = await new Input({
      formats: [MP4, QTFF, WEBM],
      source: new BlobSource(file)
    }).getPrimaryVideoTrack()

    if (!videoTrack) {
      alert('unable to parse video')
      return
    }
    const packetStats = await videoTrack.computePacketStats()
    const numFrames = packetStats.packetCount


    const decodable = await videoTrack.canDecode();
    if (!decodable) {
      alert('unable to decode video')
      return
    }
		const sink = new CanvasSink(videoTrack);

		const startTimestamp = await videoTrack.getFirstTimestamp();
		const endTimestamp = await videoTrack.computeDuration();
    const increment = (endTimestamp - startTimestamp) / numFrames

    let timestamps = []
    let end = startTimestamp
    while (end < endTimestamp) {
      timestamps.push(end)
      end += increment
		}

		const frames: Array<WrappedCanvas> = []
    for await (const result of sink.canvasesAtTimestamps(timestamps)) {
      if (!result) continue
      frames.push(result)
    }
    setVideoFrames(frames)
  }

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', 'align-items': 'center', width: '100%', height: '100%', gap: '20px' }}>
      <input ref={inputRef} type="file" onChange={upload} multiple={false} accept='video/*' style={{ visibility: 'hidden' }} />
      <button onClick={() => inputRef?.click()}>Upload</button>
      <div style={{ display: 'flex', height: '100%', width: '100%', overflow: 'hidden' }}>
        {videoFrames().length === 0 ? null : (
          <div style={{ display: 'flex', 'flex-direction': 'row', height: "fit-content", width: '100%', gap: '10px', 'overflow-x': 'scroll' }}>
            {videoFrames().map(frame => {
              const canvas = frame.canvas as HTMLCanvasElement
              canvas.style.flex = '1'
              canvas.style.display = 'block'
              canvas.style.minWidth = '0'
              canvas.style.minHeight = '0'
              return (
                <div style={{ display: 'flex', 'flex-direction': 'column', width: '100%', height: '100%' }}>
                  <div style={{ display: 'flex', height: '100%', width: '100%' }}>
                  {canvas}
                  </div>
                  <span style={{ display: 'flex' }}>{`t=${frame.timestamp}`}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default App
