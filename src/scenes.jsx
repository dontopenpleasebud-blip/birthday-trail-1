import React, { useRef, useState, useEffect, useLayoutEffect } from 'react'
import { Print, memories } from './memories'
import { BirthdayCake, InstantCamera, Present } from './illustrations'

const wishes = [
  'May you laugh so hard you forget what started it. I hope I’m there, laughing right beside you.',
  'May the dream you talk about late at night be the one you wake up to this year.',
  'May you always have a hand to hold on the hard days. You’ll always have mine.',
]

export function Wishes({ Chapter, play }) {
  const [seen, setSeen] = useState([])
  const [selection, setSelection] = useState(null)
  const wish = selection?.index
  function reveal(i) {
    const fresh = !seen.includes(i)
    if (fresh) {
      play('pop')
      setSeen(previous => [...previous,i])
    }
    setSelection(wish===i ? null : {index:i,fresh})
  }
  return <div className="layout wishes">
    <div className="balloons" data-wish={wish}>
      {wishes.map((message,i) => {
        const popped = seen.includes(i)
        return <button key={i} className={'balloon b'+i+(popped?' popped':'')} onClick={() => reveal(i)}
          aria-label={(popped ? 'Read wish ' : 'Pop balloon ')+(i+1)} aria-pressed={wish===i}>
          <span className="silk" aria-hidden="true">
            <svg viewBox="0 0 40 180"><path d="M20 1C-28 63 69 85 9 179" stroke="currentColor" fill="none"/></svg>
          </span>
          {popped && <span className="burst" aria-hidden="true">
            {Array.from({length:14},(_,k)=><i key={k} style={{'--turn':k*360/14+'deg','--reach':(k%2 ? 57 : 80)+'%'}}/>)}
          </span>}
          {wish===i ? <span className="wish-note" data-new={selection.fresh}>
            <svg viewBox="0 0 80 20" width="80" height="20" aria-hidden="true">
              <path d="M1 9h23m32 0h23" stroke="currentColor" opacity=".55"/>
              <path d="M40 18C16 3 37-4 40 6C43-4 64 3 40 18Z" fill="currentColor"/>
            </svg>
            {message}
          </span> : popped && <span className="star" aria-hidden="true">✦</span>}
        </button>
      })}
      <span className="announced-wish" role="status">{wishes[wish]}</span>
    </div>
    <div className="letter">
      <Chapter index={1}/>
      <h2>Three wishes<br/><em>for you.</em></h2>
      <p className="wish-copy">{seen.length===3 ? 'You found all three. Choose a star to read its wish again.' :
        'I tucked a wish inside each balloon. Pop one to see what I’m wishing for you.'}</p>
      <div className="wish-count mono">{seen.length} of 3 revealed</div>
    </div>
  </div>
}

// Restrict touch capture to the cake while it is ready to be cut. Measure
// gestures in local units so a finger stroke works at any rendered size.
function CutSurface({ onCut, keyboard }) {
  const stroke = useRef(null)
  const trace = useRef(null)
  const guide = useRef(null)
  const surface = useRef(null)

  useEffect(() => {
    if (keyboard) surface.current.focus({preventScroll:true})
  }, [keyboard])

  function start(event) {
    if (!event.isPrimary || event.button !== 0 || stroke.current) return
    const target = event.currentTarget
    const rect = target.getBoundingClientRect()
    target.setPointerCapture(event.pointerId)
    stroke.current = {
      id: event.pointerId, rect, x: event.clientX, y: event.clientY, farthest: 0,
    }
    guide.current.style.opacity = 0
    trace.current.setAttribute('d', '')
    draw(event)
  }

  function draw(event) {
    const drag = stroke.current
    if (!drag || event.pointerId !== drag.id) return
    const {rect} = drag
    const x = Math.max(0, Math.min(1,(event.clientX-rect.left)/rect.width))
    const y = Math.max(0, Math.min(1,(event.clientY-rect.top)/rect.height))
    const d = trace.current.getAttribute('d')
    trace.current.setAttribute('d', d + (d ? ' L' : 'M') + (x*400) + ' ' + (y*300))
    drag.farthest = Math.max(drag.farthest, Math.hypot(rect.left + x*rect.width - drag.x, rect.top + y*rect.height - drag.y))
  }

  function clear(event) {
    if (stroke.current?.id !== event.pointerId) return
    stroke.current = null
    trace.current.setAttribute('d','')
    guide.current.style.opacity = 1
  }

  function end(event) {
    const drag = stroke.current
    if (drag?.id !== event.pointerId) return
    draw(event)
    clear(event)
    if (drag.farthest >= drag.rect.width * .27) onCut()
  }

  return <button ref={surface} className="cut-surface" aria-label="Cut the cake"
    aria-describedby="cut-instruction" onPointerDown={start} onPointerMove={draw}
    onPointerUp={end} onPointerCancel={clear} onLostPointerCapture={clear}
    onClick={event => { if (event.detail === 0) onCut() }}>
    <svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true" fill="none" strokeLinecap="round">
      <g className="guide" ref={guide}>
        <path d="M175 82L248 258" stroke="#75203c" strokeWidth="5" strokeDasharray="7 11"/>
        <path d="M175 82L248 258" stroke="#fff9d9" strokeWidth="2" strokeDasharray="7 11"/>
        <g className="cut-point">
          <circle cx="175" cy="82" r="14" fill="#942c48" strokeWidth="3" stroke="#fff9d9"/>
          <path d="M175 73 Q175 82 184 82 Q175 82 175 91 Q175 82 166 82 Q175 82 175 73" fill="#fff7dc"/>
        </g>
      </g>
      <path className="cut-trace" ref={trace} strokeWidth="6" stroke="#fff7ce" strokeLinejoin="round"/>
    </svg>
  </button>
}

export function Cake({ Chapter, play, active, reduced }) {
  const [phase, setPhase] = useState('lit')
  const keyboard = useRef(false)
  const blowing = phase === 'blowing'
  const ready = phase === 'ready'
  const cut = phase === 'cut'

  useEffect(() => {
    if (!blowing) return
    const timer = setTimeout(() => setPhase('ready'), reduced ? 0 : 1320)
    return () => clearTimeout(timer)
  }, [blowing,reduced])

  function blow(event) {
    keyboard.current = event.detail === 0
    setPhase(reduced ? 'ready' : 'blowing')
  }

  function slice() {
    play('cake')
    setPhase('cut')
  }

  return <div className={'layout cake'+(cut?' served':'')}>
    <div className="letter">
      <Chapter index={2}/>
      <div aria-live="polite">
        {cut ? <div className="birthday-wish">
          <h2>Happy birthday,<br/><em>Bhargav.</em></h2>
          <p>The first slice is yours, my love. May this year give you as much joy as you give me.</p>
        </div> : ready ? <>
          <h2>The first slice<br/><em>is yours.</em></h2>
          <p>Keep that wish a secret. Now for the sweetest part.</p>
        </> : <>
          <h2>Make a<br/><em>wish.</em></h2>
          <p>Close your eyes for a second. What’s the one thing you want most?</p>
        </>}
      </div>
      {ready ? <div className="cut-instruction" id="cut-instruction">
        <svg viewBox="0 0 26 26" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <circle cx="6" cy="6" r="3"/><path d="M10 10l12 12m-8 0h8v-8"/>
        </svg>
        <span>Swipe across the cake to cut it</span>
        <span>Press Enter to cut the cake</span>
      </div> :
        <button className="action" disabled={blowing} onClick={cut ? () => setPhase('lit') : blow}>
          {cut ? 'Light the candles again' : blowing ? 'Blowing out the candles…' : 'Blow out the candles'}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d={cut ? 'M4 10a8 8 0 1 1 1 7M4 4v6h6' : 'M3 8h10a3 3 0 1 0-3-3M1 12h18a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3'}/>
          </svg>
        </button>}
    </div>
    <div className="cake-art">
      <BirthdayCake lit={active && !cut && !ready} blowing={blowing} cut={cut} reduced={reduced}/>
      {cut && !reduced && <div className="crumbs" aria-hidden="true">
        {Array.from({length:25},(_,i)=><i key={i} style={{'--turn':i*14.4+'deg','--out':(-3-i*13%18)+'%'}}/>)}
      </div>}
      {ready && <CutSurface keyboard={keyboard.current} onCut={slice}/>}
    </div>
  </div>
}

// The camera and the five orbiting prints share one zoom interaction.
// Measure again on the way back, including after a screen rotation.
function PhotoViewer({ source, name, reduced, onClose }) {
  const viewer = useRef(null)
  const enlarged = useRef(null)
  const camera = source.closest('.camera-body')

  useLayoutEffect(() => { zoom(true) }, [])

  function zoom(opening) {
    const dialog = viewer.current
    const photo = enlarged.current
    if (opening) dialog.showModal()
    if (reduced || !photo.animate) {
      if (!opening) dialog.close()
      return
    }

    const small = source.getBoundingClientRect()
    const angle = new DOMMatrix(getComputedStyle(camera || source).transform)
    const rotation = Math.atan2(angle.b, angle.a)
    const scale = small.width / (photo.offsetWidth * Math.cos(rotation) + photo.offsetHeight * Math.abs(Math.sin(rotation)))
    const x = small.left + small.width/2 - dialog.clientWidth/2
    const y = small.top + small.height/2 - dialog.clientHeight/2
    const dock = `translate(${x}px,${y}px) rotate(${rotation}rad) scale(${scale})`
    const timing = { duration: opening ? 510 : 430, easing: 'cubic-bezier(.3,0,.16,1)' }
    const current = getComputedStyle(photo).transform
    const dim = getComputedStyle(dialog).backgroundColor
    for (const animation of dialog.getAnimations({subtree:true})) animation.cancel()
    dialog.animate({ backgroundColor: opening ? ['transparent',dim] : [dim,'transparent'] },timing)
    const motion = photo.animate({ transform: opening ? [dock,'none'] : [current,dock] },timing)
    if (!opening) motion.onfinish = () => dialog.close()
  }

  return <dialog ref={viewer} aria-label={memories[name][1]} onClose={onClose}
    onClick={() => zoom(false)} onCancel={event => {event.preventDefault(); zoom(false)}}>
    <button className="zoom-print" ref={enlarged}
      aria-label={camera ? 'Return photo to camera' : 'Return photo to orbit'}>
      <Print name={name} priority/>
    </button>
    <button className="close" aria-label="Close photo">
      <svg viewBox="0 0 20 20" width="20" height="20" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 3l14 14M17 3L3 17"/></svg>
    </button>
  </dialog>
}

export function Camera({ Chapter, play, reduced }) {
  const [state, setState] = useState('idle')
  const [zoomed, setZoomed] = useState(false)
  const attached = useRef(null)
  const keyboard = useRef(false)
  const printing = state === 'printing'
  const printed = state === 'printed'

  useEffect(() => {
    if (!printing) return
    const timer = setTimeout(() => setState('printed'), reduced ? 0 : 1350)
    return () => clearTimeout(timer)
  }, [printing, reduced])

  useEffect(() => {
    if (printed && keyboard.current) attached.current.focus({preventScroll: true})
  }, [printed])

  function shoot(event) {
    if (state !== 'idle') return
    keyboard.current = event.detail === 0
    play('print')
    setState(reduced ? 'printed' : 'printing')
  }

  return <div className="layout camera">
    <div className={'camera-body '+state}>
      <div className="camera-unit">
        <button className="shutter" disabled={state!=='idle'} onClick={shoot} aria-label="Take a photo">
          <InstantCamera/>
        </button>
        {state !== 'idle' && <button ref={attached} className="picture" disabled={printing}
          onClick={() => setZoomed(true)} aria-label="Enlarge the attached print">
          <Print name="shore"/>
        </button>}
      </div>
    </div>
    <div className="letter">
      <Chapter index={3}/>
      <h2>A moment<br/><em>to keep.</em></h2>
      <p>Even an ordinary walk feels worth remembering when it’s with you.</p>
      <button className="action" disabled={printing} onClick={printed ? () => setZoomed(true) : shoot}>
        {printed ? 'Enlarge the print' : printing ? 'Printing…' : 'Print our photo'}
        <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" fill="none" aria-hidden="true">
          {printed ? <path d="M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6"/> :
            <><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></>}
        </svg>
      </button>
    </div>
    {zoomed && <PhotoViewer source={attached.current} name="shore" reduced={reduced} onClose={()=>setZoomed(false)}/>}
  </div>
}

export function Gift({ Chapter, opened, open, active, reduced, play }) {
  const [selected, setSelected] = useState(null)
  const [moving, setMoving] = useState(null)
  useEffect(() => {
    if (reduced) setMoving(false)
  }, [reduced])
  const playing = moving ?? !reduced
  function reveal() {
    play('gift')
    open()
  }
  return <div className={'finale'+(opened?' open':'')}>
    <div className="final-copy">
      <Chapter index={4}/>
      <div aria-live="polite">
        {opened ? <>
          <h2>I love you,<br/><em>Bhargav.</em></h2>
          <p>In every year ahead, I hope it’s still us,<br/> watching the sky change colors.</p>
        </> : <h2>One last<br/><em>gift.</em></h2>}
      </div>
      {!opened ? <button className="action" onClick={reveal}>Open your gift</button> :
        <button className="pause" autoFocus onClick={()=>setMoving(!playing)}>
          <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path d={playing?'M3 2h3v12H3zM10 2h3v12h-3z':'M3 1v14l11-7z'}/>
          </svg>{playing?'Pause':'Play'} photos
        </button>}
    </div>
    <div className="souvenir">
      <button disabled={opened} aria-hidden={opened} aria-label="Unwrap the gift" className="gift" onClick={reveal}><Present/></button>
      {opened && <div className="photos">
        <div className="orbit" style={{animationPlayState: playing && active && !selected ? 'running' : 'paused'}}>
          {Object.keys(memories).map((name,i) =>
            <div key={name} className="satellite" style={{'--angle':(i*72-90)+'deg'}}>
              <div className="level">
                <button className="orbit-photo" aria-label={`Enlarge photo ${i+1}, ${memories[name][1]}`}
                  aria-haspopup="dialog" data-selected={selected?.name===name}
                  onClick={event=>setSelected({name,source:event.currentTarget})}>
                  <Print name={name}/>
                </button>
              </div>
            </div>)}
        </div>
      </div>}
    </div>
    {selected && <PhotoViewer {...selected} reduced={reduced} onClose={()=>setSelected(null)}/>}
  </div>
}
