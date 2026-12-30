import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'

const videos = [
  { id: 3, title: 'Streets at sunset' },
  { id: 4, title: 'Pouring tea' },
  { id: 1, title: 'Riding through the forest' },
  { id: 2, title: 'The photographer' },
  { id: 5, title: 'Film photos from Kochi' },
]

export default function VideoGallery() {
  const [index, setIndex] = useState(0)
  const player = useRef(null)
  const gallery = useRef(null)

  useEffect(() => {
    const section = gallery.current
    const heading = section.querySelector('.section-heading')
    const observer = new ResizeObserver(() => {
      const spacing = parseFloat(getComputedStyle(heading).marginBottom)
      const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
      section.style.setProperty('--player-inset', heading.offsetHeight + spacing + inset + 'px')
    })
    observer.observe(heading, { box: 'border-box' })
    return () => observer.disconnect()
  }, [])
  const video = videos[index]
  const path = import.meta.env.BASE_URL + 'videos/' + video.id

  function move(step) {
    player.current.pause()
    setIndex(current => (current + step + videos.length) % videos.length)
  }

  return (
    <section ref={gallery} id="videos" className="video-gallery shell" aria-labelledby="videos-title" aria-roledescription="carousel">
      <div className="section-heading">
        <h2 id="videos-title">Video <em>gallery.</em></h2>
        <div className="video-controls">
          <button type="button" aria-label="Previous video" onClick={() => move(-1)}>
            <ArrowLeft size={19} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <span role="status" aria-atomic="true">
            <span className="sr-only">{video.title}, video </span>
            {String(index + 1).padStart(2, '0')} / {String(videos.length).padStart(2, '0')}
          </span>
          <button type="button" aria-label="Next video" onClick={() => move(1)}>
            <ArrowRight size={19} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="video-stage">
        <video
          key={video.id}
          ref={player}
          aria-label={video.title}
          controls
          playsInline
          preload="metadata"
          poster={path + '.jpg'}
          src={path + '.mp4'}
        />
      </div>
    </section>
  )
}
