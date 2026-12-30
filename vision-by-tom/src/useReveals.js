import { useEffect } from 'react'

const pageItems = [
  '.intro-heading > *', '.intro-aside', '.hero-frame', '.section-heading > *',
  '.shutter-heading', '.video-stage', '.about-image', '.about-copy',
  '.contact-detail', '.footer',
].join(', ')

export function useReveals(root, selector = pageItems, revision) {
  useEffect(() => {
    const container = root.current
    if (!container || !('IntersectionObserver' in window)) return

    const about = selector === pageItems ? container.querySelector('.about-grid') : null
    about?.classList.add('reveal-ready')

    const observer = new IntersectionObserver(entries => {
      let order = 0
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        // A deep link to Contact can enter the stacked biography below the portrait.
        if (target.matches('.about-copy')) {
          const portrait = about.querySelector('.about-image')
          portrait.classList.add('is-revealed')
          observer.unobserve(portrait)
        }
        target.style.setProperty('--reveal-delay', Math.min(order++, 3) * 45 + 'ms')
        target.classList.add('is-revealed')
        observer.unobserve(target)
      }
    }, { rootMargin: '0px 0px -12px 0px' })

    for (const item of container.querySelectorAll(selector)) {
      if (!item.classList.contains('is-revealed')) observer.observe(item)
    }

    // Replay only the destination on deliberate navigation, never on ordinary backscroll.
    function onNavigate(event) {
      const link = event.target.closest('a[href^="#"]')
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const section = link.hash === '#home' ? container.querySelector('.intro') : document.getElementById(link.hash.slice(1))
      if (!section?.matches('main > section, #contact')) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      // Include the first project row on a return visit without replaying the entire archive.
      const items = section.id === 'portfolio'
        ? section.querySelectorAll('.section-heading > *, .project-collection:first-child .collection-heading, .project-collection:first-child .project-card:nth-child(-n+2)')
        : section.querySelectorAll(selector)
      for (const item of items) {
        item.classList.remove('is-revealed')
        observer.observe(item)
      }
    }

    if (selector === pageItems) container.addEventListener('click', onNavigate)
    return () => {
      about?.classList.remove('reveal-ready')
      observer.disconnect()
      container.removeEventListener('click', onNavigate)
    }
  }, [root, selector, revision])
}
