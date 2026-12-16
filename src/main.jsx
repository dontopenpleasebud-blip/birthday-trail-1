import React, { lazy, Suspense, useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { Print } from './memories'
import { chime } from './sound'
import { Cake, Camera, Gift, Wishes } from './scenes'
import { Atmosphere } from './Atmosphere'
import FlowerCurtain from './FlowerCurtain'
import { trailChapter } from './journey'
import './fonts.css'
import './style.css'
import './scenes.css'

history.scrollRestoration = 'manual'
const Garden = lazy(() => import('./Garden'))
const chapters = ['The beginning', 'Little wishes', 'Make a wish', 'A keepsake', 'With love']
const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
const subscribe = fn => {
  preference.addEventListener('change', fn)
  return () => preference.removeEventListener('change', fn)
}

class GardenBoundary extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailed() }
  render() { return this.state.failed ? null : this.props.children }
}

function Opening() {
  const name='Bhargav'
  return <div className="layout opening">
    <div className="letter">
      <Chapter index={0} />
      <h1 aria-label={`Happy Birthday, ${name}`}>
        <span className="greeting">Happy Birthday,</span>
        <em className="name" aria-hidden="true">{[...name].map((letter,index)=>
          <span key={index} style={{'--letter':index}}>{letter}</span>)}</em>
      </h1>
      <p>May this year give you a thousand reasons to smile. I’ll do my best to be one of them.</p>
    </div>
    <div className="portrait"><Print name="starlight" priority /></div>
  </div>
}

function Interlude() {
  return <div className="interlude">
    <p>
      {['In every lifetime,', 'I’d choose you.'].map(line=>
        <span className="verse" key={line}>
          <span aria-hidden="true">{line}</span>
          <span>{line}</span>
          <span aria-hidden="true">{line}</span>
        </span>)}
    </p>
  </div>
}

function Chapter({ index }) {
  return <div className="chapter">
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C13.3 10 14 10.7 24 12C14 13.3 13.3 14 12 24C10.7 14 10 13.3 0 12C10 10.7 10.7 10 12 0Z"/>
    </svg>
    <span/>Chapter 0{index + 1}
  </div>
}

function Sound({ enabled, toggle }) {
  return <button className="sound" onClick={toggle} aria-pressed={enabled} aria-label="Sound effects">
    <svg width="21" height="20" viewBox="0 0 21 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      {(enabled ? [5, 11, 17, 8, 13, 5] : [1, 4, 2, 1, 4, 1]).map((v, i) =>
        <path key={i} d={`M${1.5 + i * 3.6} ${10 - v/2}v${v}`} />)}
    </svg>
    Sound {enabled ? 'on' : 'off'}
  </button>
}

function App() {
  const [current, setCurrent] = useState(0)
  const [sound, setSound] = useState(true)
  const [opened, setOpened] = useState(false)
  const [rendering, setRendering] = useState(false)
  const reduced = useSyncExternalStore(subscribe, () => preference.matches)
  const [curtain, setCurtain] = useState(() => reduced ? null : 'intro')
  const finishCurtain = useCallback(() => setCurtain(null), [])
  const position = useRef(0)
  const story = useRef(null)
  const play = name => { if (sound) chime(name) }

  const stops = useRef([])
  const scrollProgress = useRef(0)
  const travelFrame = useRef(null)
  const cancelTravel = useCallback(() => {
    cancelAnimationFrame(travelFrame.current)
    travelFrame.current = null
  }, [])

  function goTo(index) {
    cancelTravel()
    if (index === 0 && !reduced && window.scrollY > 0) {
      setCurtain('return')
      return
    }
    const top = stops.current[index]
    if (top == null) return
    // Allow time to read the crossing lines and see the dive on a deliberate
    // Continue press. Direct scrolling never starts a timed animation.
    const distance=index-scrollProgress.current
    if (reduced || (index!==2 && index!==4) || distance<=.35 || distance>1.05) {
      window.scrollTo({ top, behavior: reduced ? 'instant' : 'smooth' })
      return
    }
    const from=window.scrollY
    const duration=distance*(index===4 ? 3150 : 2650)
    let start
    function advance(now) {
      start ??= now
      const t=Math.min(1,(now-start)/duration)
      const offset=t+.34*Math.sin(t*2*Math.PI)/(2*Math.PI)
      window.scrollTo({top:from+(top-from)*offset,behavior:'instant'})
      travelFrame.current=t<1 ? requestAnimationFrame(advance) : null
    }
    travelFrame.current=requestAnimationFrame(advance)
  }

  useLayoutEffect(() => {
    if (reduced && curtain) {
      if (curtain === 'return') {
        scrollProgress.current = 0
        window.scrollTo({top:0,behavior:'instant'})
      }
      finishCurtain()
    }
  }, [curtain,reduced,finishCurtain])

  useLayoutEffect(() => {
    const main = story.current
    const stage = main.querySelector('.stage')
    const sections = Array.from(stage.querySelectorAll('section'))
    const interlude = stage.querySelector('.interlude')
    const dedication = stage.querySelector('.dedication')
    let pinned = false

    // The 3D track uses continuous scroll progress. Ease the foreground
    // separately, keeping each letter readable for a little longer.
    function update() {
      const y = Math.max(0, window.scrollY)
      const start = stops.current.findLastIndex(top => top <= y)
      const i = Math.max(0, Math.min(start, sections.length - 2))
      const distance = stops.current[i+1] - stops.current[i]
      const t = Math.min(1, (y - stops.current[i]) / distance)
      scrollProgress.current = i + t
      const cinematic = i===1 || i===3
      const eased = t*t*t*(10 - 15*t + 6*t*t)
      position.current = i + (pinned && !cinematic ? .55*t + .45*eased : t)
      position.chapter = trailChapter(position.current)
      setCurrent(Math.round(position.current))
      if (!pinned) return
      // The wind and the dive need room between the two foreground scenes.
      // Keep all motion a function of the scroll offset, including on rewind.
      const progress = i + (cinematic ? t : .18*t + .82*eased)
      const beat = Math.min(1,Math.max(-1,(scrollProgress.current-1.5)/.26))
      interlude.style.setProperty('--beat', beat)
      interlude.style.opacity = Math.min(1, (1-Math.abs(beat))*3.4)
      const close=Math.min(1,Math.max(0,(scrollProgress.current-3.30)/.19))
      dedication.style.opacity=Math.min(1,close*4,(1-close)*4)
      dedication.style.transform=`translateY(${(1-close)**3 * 14}svh) scale(${.72+.42*close+1.88*close**6})`
      const edge = Math.max(0, Math.min(1, (Math.abs(t - .5) - .16) * 8))
      stage.classList.toggle('passing', edge < 1)
      stage.style.setProperty('--edge', edge)
      sections.forEach((section, index) => {
        const offset = Math.max(-1, Math.min(1, index - progress))
        const amount = Math.abs(offset)
        section.style.setProperty('--shift', offset)
        section.style.setProperty('--scale', 1 - amount * .17)
        // Leave a brief unobstructed view of the bloom between chapters.
        const fade = Math.max(0,Math.min(1,cinematic ? (.28-amount)/.18 : (.415-amount)/.30))
        const visibility = fade*fade*(3-2*fade)
        section.style.setProperty('--visibility', visibility)
        if (position.chapter===index) position.chapter=trailChapter(position.current,visibility)
        // Hide inactive controls from focus and hit testing during the gap.
        section.style.visibility = fade===0 ? 'hidden' : ''
      })
    }

    function measure() {
      // Native flow also keeps all the text reachable at high browser zoom.
      pinned = !reduced && sections.every(section =>
        section.firstElementChild.offsetHeight <= window.innerHeight + 1)
      main.classList.toggle('pinned', pinned)
      if (!pinned) sections.forEach(section=>section.style.visibility='')
      const travel = main.offsetHeight - stage.offsetHeight
      const next = sections.map((section, i) =>
        pinned ? Math.round(travel * i / (sections.length - 1)) : section.offsetTop)
      // Preserve the same point in the journey across rotation and changes
      // to the motion preference, without interfering with ordinary scrolling.
      if (stops.current.length && next.some((top, i) => top !== stops.current[i])) {
        cancelTravel()
        const p = scrollProgress.current
        const i = Math.min(sections.length - 2, Math.floor(p))
        window.scrollTo({top: next[i] + (p-i)*(next[i+1]-next[i]), behavior:'instant'})
      }
      stops.current = next
      update()
    }

    function key(event) {
      if (event.altKey || event.metaKey || event.ctrlKey || document.querySelector('dialog[open]')) return
      if (document.querySelector('.flower-curtain')) return
      if (event.key === 'Home') {
        event.preventDefault()
        goTo(0)
        return
      }
      const i = Math.round(position.current)
      if (sections[i].offsetHeight > window.innerHeight + 2) return
      if (event.key !== 'PageDown' && event.key !== 'PageUp') return
      event.preventDefault()
      goTo(i + (event.key === 'PageDown' ? 1 : -1))
    }

    measure()
    const observer = new ResizeObserver(measure)
    sections.forEach(el => observer.observe(el.firstElementChild))
    const interrupts=['wheel','touchstart','pointerdown','keydown']
    interrupts.forEach(name=>window.addEventListener(name,cancelTravel,{passive:true}))
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('keydown', key)
    return () => {
      cancelTravel()
      interrupts.forEach(name=>window.removeEventListener(name,cancelTravel))
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', update)
      window.removeEventListener('keydown', key)
    }
  }, [reduced,cancelTravel])

  const common = { play, Chapter, reduced }
  return <>
    <div className="sky" aria-hidden="true">
      <Atmosphere position={position} fallback={!rendering} paused={reduced || !!curtain}/>
      <GardenBoundary onFailed={() => setRendering(false)}>
        <Suspense fallback={null}>
          <Garden position={position} reduced={reduced} covered={!!curtain} opened={opened} onReady={setRendering}/>
        </Suspense>
      </GardenBoundary>
    </div>
    <header>
      <button className="wordmark mono" onClick={() => goTo(0)} aria-label="A Birthday Story, back to the beginning">
        <img src="/bloom.svg" alt="" width="35" height="35"/>A Birthday Story
      </button>
      <Sound enabled={sound} toggle={() => {
        if (!sound) chime('on')
        setSound(!sound)
      }}/>
    </header>
    <nav aria-label="Chapters">
      {chapters.map((title, i) =>
        <button key={title} aria-label={`Chapter ${i + 1}, ${title}`} aria-current={i===current ? 'step' : undefined}
          onClick={() => goTo(i)}>
          <span className="tip">{title}</span><i/>
        </button>
      )}
    </nav>
    <main ref={story} style={{'--intervals':chapters.length-1}}>
      <div className="stage">
        {[
          <Opening/>,
          <Wishes {...common}/>,
          <Cake {...common} active={current===2}/>,
          <Camera {...common}/>,
          <Gift {...common} active={current===4} opened={opened} open={() => setOpened(true)}/>,
        ].map((scene, i) => <React.Fragment key={i}>
          <section aria-label={chapters[i]} inert={current !== i}>
            <div className="scene">{scene}</div>
          </section>
          {i===1 && <Interlude/>}
        </React.Fragment>)}
        <div className="dedication" aria-hidden="true">For <em>you.</em></div>
      </div>
    </main>
    <footer>
      <button className={'next mono' + (current===4 ? ' restart' : '')} onClick={() => goTo((current+1)%5)}>
        <span className="arrow"><svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d="M10 2v15M4 11l6 6 6-6"/></svg></span>
        {current === 0 ? 'Scroll to begin' : current === 4 ? 'Back to start' : 'Continue'}
      </button>
    </footer>
    {curtain && <FlowerCurtain key={curtain} returning={curtain === 'return'} onFinish={finishCurtain}/>}
  </>
}

createRoot(document.getElementById('root')).render(<App/>)
