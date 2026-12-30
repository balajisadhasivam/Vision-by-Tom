import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowDown, ArrowUpRight, ChevronDown, Mail, MapPin, Moon, Phone, Share2, Sun, X } from 'lucide-react'
import { useReveals } from './useReveals'
import VideoGallery from './VideoGallery'
import photos from './photos.json'
import behanceProjects from './behance-projects.json'
import kNewPhotos from './k-new-photos.json'
import shutterSeries from './low-shutter.json'
import instagramAutomotive from './instagram-automotive.json'

const email = '01visionbytom@gmail.com'
const phone = '+91 93607 98986'
const telephone = 'tel:+919360798986'
const behance = 'https://www.behance.net/visionbvisionb'
const instagram = 'https://www.instagram.com/tomzjpg/'

const navigation = [
  ['Home', '#home'],
  ['Portfolio', '#portfolio'],
  ['Videos', '#videos'],
  ['About', '#about'],
  ['Contact', '#contact'],
]

const publishedProjects = [
  ['IRONMAN 70.3 Goa', 'https://www.behance.net/gallery/259032357/ironmangoa703'],
  ['Royal Enfield Himalayan 450', 'https://www.behance.net/gallery/221951001/Royal-Enfield-himalayan-450'],
  ['Kulasai Dasara 2024', 'https://www.behance.net/gallery/216329269/kulasai-Dasara-2024'],
  ['Saarai Bar & Kitchen', 'https://www.behance.net/gallery/211351087/Saarai-Bar-Kitchen'],
  ['City Dreams', 'https://www.behance.net/gallery/214964887/city-dreams'],
]

const sectionOrder = [
  'Automotive',
  'Editorial & Lifestyle',
  'Product Photography',
  'Sports & Outdoors',
  'Documentary',
  'Street & Architecture',
  'Creative Photography',
]
const projectSections = new Map(sectionOrder.map((name) => [name, []]))
const superbikes = {
  id: 'instagram-superbikes',
  title: 'Superbikes',
  category: 'Motorcycles',
  cover: instagramAutomotive['instagram-superbikes'][4],
  photos: instagramAutomotive['instagram-superbikes'],
}
const projects = [...behanceProjects, ...photos.projects, ...kNewPhotos.projects].map(project => {
  const additions = instagramAutomotive[project.id]
  return additions ? { ...project, photos: [...project.photos, ...additions] } : project
})

projects.push(superbikes)

for (const project of projects) {
  const isAutomotive = ['Cars', 'Motorcycles', 'Automotive Photography'].includes(project.category)
  const section = project.section ?? (isAutomotive ? 'Automotive' : project.category ?? 'Other work')
  if (!projectSections.has(section)) projectSections.set(section, [])
  projectSections.get(section).push(project)
}

const collections = [...projectSections.entries()].filter(([, entries]) => entries.length > 0)
const categories = collections.map(([title]) => title)
const hero = photos.hero ?? photos.projects.find(({ cover }) => cover.width > cover.height)?.cover
  ?? photos.projects[0]?.cover ?? behanceProjects[0]?.cover
const featuredProject = projects.find(({ id, cover }) => id === hero?.projectId || cover === hero)

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')

  function toggleTheme() {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    document.querySelector('meta[name="theme-color"]').content = dark ? '#ffffff' : '#151513'
    try {
      localStorage.setItem('vision-by-tom-theme', next)
    } catch {
      // The current page still uses the selected theme when storage is unavailable.
    }
    setDark(!dark)
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggleTheme}
    >
      {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </button>
  )
}

function Header() {
  const [active, setActive] = useState('#home')

  useEffect(() => {
    const sections = navigation.map(([, href]) => document.querySelector(href))
    const header = document.querySelector('.site-header')
    let pending = false
    let timer

    function update() {
      const top = header.getBoundingClientRect().bottom
      const marker = top + (window.innerHeight - top) * .25
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      const current = sections.findLast(section => section.getBoundingClientRect().top <= marker)
      // On tall screens, more than one anchor can land at the end of the page.
      const target = sections.find(section => '#' + section.id === window.location.hash)
      if (atEnd && target && target.getBoundingClientRect().top >= top - 2) {
        setActive(window.location.hash)
      } else {
        setActive(atEnd ? '#contact' : '#' + current.id)
      }
    }

    function settle() {
      pending = false
      update()
    }

    function onScroll() {
      if (!pending) return update()
      // Hold the clicked link through intermediate sections during smooth scrolling.
      clearTimeout(timer)
      timer = setTimeout(settle, 150)
    }

    function onClick(event) {
      const link = event.target.closest('a[href^="#"]')
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      if (!navigation.some(([, href]) => href === link.hash)) return
      setActive(link.hash)
      pending = true
      onScroll()
    }

    update()
    document.addEventListener('click', onClick)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('click', onClick)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <header className="site-header">
      <div className="shell header-inner flex items-center justify-between">
        <a className="wordmark" href="#home" aria-label="Vision by Tom">
          <img src={import.meta.env.BASE_URL + 'vision-logo.png'} width="1536" height="1024" alt="" />
          <span>Vision <i>by Tom</i></span>
        </a>
        <nav aria-label="Main navigation" className="main-nav flex items-center">
          {navigation.map(([label, href]) => (
            <a key={href} href={href} aria-current={active === href ? 'location' : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  )
}

function Photo({ photo, sizes, priority = false, alt = photo.alt }) {
  const url = (file) => import.meta.env.BASE_URL + file
  return (
    <img
      alt={alt}
      className="block h-auto w-full"
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      loading={priority ? 'eager' : 'lazy'}
      width={photo.width}
      height={photo.height}
      sizes={priority ? sizes : `auto, ${sizes}`}
      src={url(photo.sources.at(-1).file)}
      srcSet={photo.sources.map(({ file, width }) => `${url(file)} ${width}w`).join(', ')}
    />
  )
}

function Intro({ onOpen }) {
  return (
    <section className="intro shell" aria-labelledby="intro-title">
      <div className="intro-heading">
        <p className="eyebrow intro-label">Photography by Kali Raj</p>
        <h1 id="intro-title" className="intro-title">
          <span>Capturing Moments.</span>{' '}
          <em>Creating Stories.</em>
        </h1>
      </div>
      {hero && (
        <figure style={{ '--image-ratio': hero.width / hero.height }} className={`hero-frame${hero.width < hero.height ? ' hero-frame--portrait' : ''}`}>
          <Photo photo={hero} sizes="(min-width: 1500px) 900px, (min-width: 960px) 61vw, 94vw" priority />
          {featuredProject && (
            <figcaption className="hero-caption">
              <button type="button" aria-haspopup="dialog" onClick={() => onOpen(featuredProject)}>
                <span>{featuredProject.title}</span>
                <ArrowUpRight aria-hidden="true" />
              </button>
            </figcaption>
          )}
        </figure>
      )}
      <div className="intro-aside">
        <p>Bengaluru-based photography for people, places and life in motion.</p>
        <a className="intro-link" href="#portfolio">Explore the portfolio <ArrowDown aria-hidden="true" /></a>
      </div>
    </section>
  )
}

function ProjectDialog({ project, onClose }) {
  const dialog = useRef(null)
  const closeButton = useRef(null)
  const rows = []

  for (const photo of project.photos) {
    const previous = rows.at(-1)
    if (photo.width <= photo.height && previous?.length === 1 && previous[0].width <= previous[0].height) {
      previous.push(photo)
    } else {
      rows.push([photo])
    }
  }

  useReveals(dialog, '.dialog-photo-row > *')

  useEffect(() => {
    const modal = dialog.current
    if (!modal.open) modal.showModal()
    closeButton.current.focus()
    const bar = modal.querySelector('.dialog-bar')
    const observer = new ResizeObserver(() => {
      modal.style.setProperty('--bar-height', bar.offsetHeight + 'px')
    })
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])

  return (
    <dialog ref={dialog} className="project-dialog" aria-labelledby="project-title" onClose={onClose}>
      <div className="dialog-bar flex items-center justify-between">
        <div>
          <h2 id="project-title">{project.title}</h2>
          <p className="eyebrow dialog-meta">
            {project.category && <span>{project.category}</span>}
            <span>{project.photos.length} {project.photos.length === 1 ? 'photograph' : 'photographs'}</span>
          </p>
        </div>
        <div className="dialog-actions">
          {project.source && (
            <a href={project.source} target="_blank" rel="noreferrer" className="dialog-source">
              Behance <ArrowUpRight aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            aria-label="Close project"
            className="icon-button"
            ref={closeButton}
            onClick={() => dialog.current.close()}
          >
            <X aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="dialog-photos">
        {rows.map((row) => (
          <div key={row[0].sources[0].file} className="dialog-photo-row">
            {row.map((photo) => {
              const size = row.length === 1 ? '(min-width: 1000px) 900px, 92vw' : '(min-width: 640px) 45vw, 92vw'
              const image = <Photo photo={photo} sizes={size} />
              return photo.fullSize ? (
                <a
                  key={photo.sources[0].file}
                  href={photo.fullSize}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${photo.alt} (view at full size)`}
                  className="full-size-photo"
                >
                  {image}
                </a>
              ) : <div key={photo.sources[0].file}>{image}</div>
            })}
          </div>
        ))}
      </div>
    </dialog>
  )
}

function ProjectCard({ project, section, onOpen }) {
  return (
    <article className="project-card" style={{ '--image-ratio': project.cover.width / project.cover.height }}>
      <h4>
        <button type="button" className="project-button" aria-haspopup="dialog" onClick={() => onOpen(project)}>
          <span className={`project-image${project.cover.height > project.cover.width ? ' project-image--portrait' : ''}`}>
            <Photo
              photo={project.cover}
              sizes="(max-width: 639px) 90vw, (max-width: 959px) 47vw, (max-width: 1499px) 58vw, 815px"
              alt=""
            />
          </span>
          <span className="project-caption">
            <span>
              <span className="project-title">{project.title}</span>
              {project.category && project.category !== section && (
                <span className="eyebrow project-category">{project.category}</span>
              )}
            </span>
            <span className="project-arrow"><ArrowUpRight aria-hidden="true" /></span>
          </span>
        </button>
      </h4>
    </article>
  )
}

function PublishedProjectLinks({ projects }) {
  return (
    <ul className="published-list">
      {projects.map(([title, href]) => (
        <li key={href}>
          <a href={href}>
            <span className="published-title">{title}</span>
            <span className="published-action">
              View on Behance <ArrowUpRight aria-hidden="true" />
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function CategoryFilters({ category, onChange }) {
  return (
    <>
      <div className="filters" role="group" aria-label="Photography categories">
        {[null, ...categories].map((option) => (
          <button key={option ?? 'all'} type="button" aria-pressed={category === option} onClick={() => onChange(option)}>
            {option ?? 'All work'}
          </button>
        ))}
      </div>
      <label className="category-picker">
        <span className="category-picker-label">Category</span>
        <select value={category ?? ''} onChange={(event) => onChange(event.target.value || null)}>
          <option value="">All work</option>
          {categories.map((option) => <option key={option}>{option}</option>)}
        </select>
        <ChevronDown aria-hidden="true" />
      </label>
    </>
  )
}

function Portfolio({ onOpen }) {
  const [category, setCategory] = useState(null)
  const sections = category === null ? collections : collections.filter(([title]) => title === category)
  const visibleProjectCount = category === null ? projects.length : projectSections.get(category).length
  const grid = useRef(null)

  useReveals(grid, '.collection-heading, .project-card', category)

  return (
    <section id="portfolio" className="portfolio shell" aria-labelledby="portfolio-title">
      <div className="section-heading">
        <h2 id="portfolio-title">Selected <em>works.</em></h2>
        {categories.length > 0 && <CategoryFilters category={category} onChange={setCategory} />}
      </div>
      {projects.length ? (
        <>
          <p className="sr-only" role="status">{visibleProjectCount} {visibleProjectCount === 1 ? 'project' : 'projects'}</p>
          <div ref={grid} className="project-collections">
            {sections.map(([title, items]) => (
              <section key={title} className="project-collection" aria-label={title}>
                <div className="collection-heading">
                  <h3 className="collection-title">{title}</h3>
                  <p className="collection-count">{items.length} {items.length === 1 ? 'project' : 'projects'}</p>
                </div>
                <div className="project-grid">
                  {items.map((work) => <ProjectCard key={work.id} project={work} section={title} onOpen={onOpen} />)}
                </div>
              </section>
            ))}
          </div>
        </>
      ) : (
        <PublishedProjectLinks projects={publishedProjects} />
      )}
    </section>
  )
}

// One-based frame numbers in the original galleries. Reuse the local Night Ride
// exposure in place of the fourth Instagram slide, which is the same photograph.
function frames(id, ...numbers) {
  const project = projects.find(project => project.id === id)
  return numbers.map(number => project.photos[number - 1])
}

const lowShutter = [
  ...shutterSeries.slice(0, 3),
  ...frames('k-new-photos-8', 2),
  ...shutterSeries.slice(3),
  ...frames('k-new-photos-7', 1),
  ...frames('project-4', 1),
  ...frames('k-new-photos-8', 1, 4, 6),
  ...frames('k-new-photos-6', 2),
  ...frames('k-new-photos-5', 4),
  ...frames('project-1', 1, 2, 6),
  ...frames('k-new-photos-1', 1, 2, 3, 4),
  ...frames('k-new-photos-2', 4),
  ...frames('k-new-photos-4', 11, 13, 14, 15),
  ...frames('behance-ironman-goa', 4, 6, 10, 14, 15, 16),
]

function LowShutter({ onOpen }) {
  const strip = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  useReveals(strip, '.shutter-frame')

  useEffect(() => {
    const row = strip.current
    if (window.location.hash === '#low-shutter') {
      document.fonts.ready.then(() => {
        if (row.isConnected && window.location.hash === '#low-shutter') {
          row.closest('section').scrollIntoView({ behavior: 'instant' })
        }
      })
    }
    function update() {
      const start = row.scrollLeft <= 1
      const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1
      setEdge(old => old.start === start && old.end === end ? old : { start, end })
    }
    const observer = new ResizeObserver(update)
    observer.observe(row)
    row.addEventListener('scroll', update, { passive: true })
    return () => {
      observer.disconnect()
      row.removeEventListener('scroll', update)
    }
  }, [])

  function move(direction) {
    strip.current.scrollBy({ left: strip.current.clientWidth * .85 * direction })
  }

  return (
    <section id="low-shutter" className="shutter shell" aria-labelledby="shutter-title">
      <div className="shutter-heading">
        <h2 id="shutter-title">Low Shutter <em>Photography</em></h2>
        <div className="shutter-controls">
          <button type="button" disabled={edge.start} aria-label="Previous low shutter photos" onClick={() => move(-1)}>
            <ArrowLeft size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button type="button" disabled={edge.end} aria-label="Next low shutter photos" onClick={() => move(1)}>
            <ArrowRight size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="shutter-strip" ref={strip}>
        {lowShutter.map(photo => (
          <button
            key={photo.sources[0].file}
            type="button"
            className="shutter-frame"
            style={{ aspectRatio: photo.width / photo.height }}
            aria-haspopup="dialog"
            onClick={() => onOpen({ title: 'Low Shutter Photography', photos: [photo] })}
          >
            <Photo photo={photo} sizes="(max-width: 600px) 75vw, 480px" />
          </button>
        ))}
      </div>
    </section>
  )
}

function About() {
  const methods = [
    { label: 'Email', Icon: Mail, value: email, href: `mailto:${email}` },
    { label: 'Phone', Icon: Phone, value: phone, href: telephone },
    { label: 'Location', Icon: MapPin, value: 'Bengaluru, India' },
  ]

  return (
    <section id="about" className="about shell" aria-labelledby="about-title">
      <div className="about-grid">
        <div className="about-heading">
          <p className="eyebrow">About</p>
          <h2 id="about-title">Behind <em>the Lens</em></h2>
          <p className="about-intro">I’m Kaliraj, a Photographer based in Bangalore.</p>
        </div>
        <div className="about-image">
          <img
            src={import.meta.env.BASE_URL + 'kaliyaraj.jpg'}
            alt="Black-and-white portrait of Kaliyaraj"
            className="block h-auto w-full"
            width="1800"
            height="2700"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="about-copy">
          <p>I photograph motorcycles, products, interiors, sports and documentary stories.</p>
          <p>I’m drawn to the way light, texture and movement can give a photograph a sense of place.</p>
        </div>
      </div>
      <dl id="contact" className="contact-details" aria-label="Contact details">
        {methods.map(({ label, Icon, value, href }) => (
          <div className="contact-detail" key={label}>
            <dt><Icon aria-hidden="true" /> {label}</dt>
            <dd>{href ? <a href={href}>{value}</a> : value}</dd>
          </div>
        ))}
        <div className="contact-detail">
          <dt><Share2 aria-hidden="true" /> Social</dt>
          <dd className="contact-social">
            <a href={instagram}>Instagram <ArrowUpRight aria-hidden="true" /></a>
            <a href={behance}>Behance <ArrowUpRight aria-hidden="true" /></a>
          </dd>
        </div>
      </dl>
    </section>
  )
}

export default function App() {
  const [project, setProject] = useState(null)
  const page = useRef(null)
  useReveals(page)

  return (
    <div ref={page}>
      <div id="home" />
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Intro onOpen={setProject} />
        <Portfolio onOpen={setProject} />
        <LowShutter onOpen={setProject} />
        <VideoGallery />
        <About />
      </main>
      <footer className="footer shell flex flex-wrap items-center justify-between">
        <span>Vision by Tom</span>
        <ul aria-label="Social profiles" className="flex flex-wrap">
          <li><a href={instagram}>Instagram <ArrowUpRight aria-hidden="true" /></a></li>
          <li><a href={behance}>Behance <ArrowUpRight aria-hidden="true" /></a></li>
        </ul>
      </footer>
      {project && <ProjectDialog project={project} onClose={() => setProject(null)} />}
    </div>
  )
}
