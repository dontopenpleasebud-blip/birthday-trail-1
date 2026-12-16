import React, { useLayoutEffect, useRef } from 'react'
import { randomSequence } from './journey'

const tau = 2 * Math.PI
const clamp = x => Math.max(0, Math.min(1, x))
const palettes = [
  ['#400d27', '#a21e47', '#e15174', '#ffaca6'],
  ['#560f35', '#b93459', '#fa8294', '#ffd1be'],
  ['#310924', '#750e3e', '#bf2f62', '#f87595'],
  ['#79223d', '#d65067', '#ff9a91', '#ffe0b6'],
  ['#410b2e', '#93234d', '#dc4d78', '#ffa7be'],
]

// Paint a few variations once. Each petal has its own position and curl
// during the gust, but they all share these small textures.
function petal([base, middle, tip, rim], random) {
  const canvas = document.createElement('canvas')
  canvas.width = 214
  canvas.height = 236
  const ctx = canvas.getContext('2d')
  const shape = new Path2D(
    'M108 216 C82 190 18 140 16 78 Q7 21 63 21 Q83 11 103 25 ' +
    'Q111 33 118 20 Q152 4 178 34 C228 94 141 184 108 216Z'
  )
  const color = ctx.createRadialGradient(107,216,0,107,216,208)
  color.addColorStop(0,base)
  color.addColorStop(.32,base)
  color.addColorStop(.57,middle)
  color.addColorStop(.9,tip)
  color.addColorStop(1,rim)
  ctx.shadowColor='#27041e8c'
  ctx.shadowBlur=12
  ctx.shadowOffsetY=6
  ctx.fillStyle=color
  ctx.fill(shape)
  ctx.shadowColor='transparent'
  ctx.clip(shape)
  const fold = ctx.createLinearGradient(6,100,192,72)
  fold.addColorStop(0,'#4a032b75')
  fold.addColorStop(.25,'#ffe3c63a')
  fold.addColorStop(.54,'#60032721')
  fold.addColorStop(.83,'#ffcda233')
  fold.addColorStop(1,'#44032278')
  ctx.fillStyle=fold
  ctx.fillRect(0,0,214,228)
  for (let i=0;i<85;i++) {
    const x = random()*252-19
    ctx.beginPath()
    ctx.moveTo(108,208)
    ctx.quadraticCurveTo(x*.83+22,120+random()*46,x,0)
    ctx.strokeStyle=i%3 ? '#ffe1c919' : '#620a2824'
    ctx.lineWidth=.3+random()*1.3
    ctx.stroke()
  }
  ctx.strokeStyle='#ffdbb473'
  ctx.lineWidth=2
  ctx.stroke(shape)
  return canvas
}

function stamens(random) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=144
  const ctx=canvas.getContext('2d')
  ctx.translate(72,72)
  const core=ctx.createRadialGradient(0,0,0,0,0,70)
  core.addColorStop(0,'#ffb457')
  core.addColorStop(.42,'#8d282b')
  core.addColorStop(1,'#4f0e2c00')
  ctx.fillStyle=core
  ctx.fillRect(-72,-72,144,144)
  for(let i=0;i<86;i++){
    ctx.rotate(2.4)
    const r=9+random()*49
    ctx.strokeStyle='#ffc27294'
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.quadraticCurveTo(5,r*.7,0,r)
    ctx.stroke()
    ctx.fillStyle=i%3 ? '#ffcd78' : '#fff7c5'
    ctx.beginPath()
    ctx.ellipse(0,r,1.5+random(),2+random()*2,1,0,tau)
    ctx.fill()
  }
  return canvas
}

function makeField(canvas) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const ratio = Math.min(devicePixelRatio, 1.4, Math.sqrt(1800000/(innerWidth*innerHeight)))
  const w = canvas.width = Math.round(innerWidth * ratio)
  const h = canvas.height = Math.round(innerHeight * ratio)
  const random = randomSequence(184)
  const colors = palettes.map(p => petal(p, random))
  const center = stamens(random)
  const blooms = []
  const spacing = Math.sqrt(w*h / (w<h ? 18 : 23))
  for (let row=0;row<=Math.ceil(h/spacing);row++) {
    for (let col=0;col<=Math.ceil(w/spacing);col++) {
      const x = (col + (row%2 ? .42 : -.08) + random()*.27)*spacing
      const y = (row + random()*.3-.1)*spacing
      const size = spacing * (.74 + random()*.35)
      const color = colors[Math.floor(random()*colors.length)]
      const angle = random()*tau
      const petals = []
      for (const count of [8,5]) {
        for (let i=0;i<count;i++) {
          petals.push({
            angle: angle + i*tau/count + random()*.17,
            radius: size*(count===8 ? 1 : .69)*(.89+random()*.17),
            phase: random()*tau,
            delay: random()*.14,
            spin: (random()-.5)*6,
            lift: random(),
          })
        }
      }
      blooms.push({x,y,size,angle,petals,color,tilt:.74+random()*.25,
        delay:clamp(.7*x/w + .3*(1-y/h))*.32, depth:random()})
    }
  }
  blooms.sort((a,b)=>a.depth-b.depth)

  // At zero the backing is completely opaque, including the little spaces
  // between flowers. At one the last few petals are beyond the frame.
  return function paint(t, gathering) {
    ctx.resetTransform()
    ctx.clearRect(0,0,w,h)
    ctx.globalAlpha=clamp(1-t*1.95)
    ctx.fillStyle='#4c0b2b'
    ctx.fillRect(0,0,w,h)
    const direction = gathering ? -1 : 1
    for (const bloom of blooms) {
      const {x,y,size,tilt,depth,delay} = bloom
      const wave = t - (gathering ? .32-delay : delay)
      if (wave >= .68) continue
      for (const p of bloom.petals) {
        const u = clamp((wave-p.delay)/.54)
        if (u>=1) continue
        // A rolling front peels the flowers apart from lower left to upper right.
        const flight = u*u
        const lift = Math.sin(u*Math.PI)
        const dx = direction*flight*(w + size*1.6) + size*lift*Math.cos(p.phase)*.55
        const dy = -direction*flight*h*(.4+p.lift*.68) + size*lift*Math.sin(p.phase)
        const a = p.angle + u*p.spin + lift*.55
        const r = p.radius * (1 - .41*u) / 200
        const curl = Math.cos(u*(4+p.lift*4))
        const c = Math.cos(a)*r, s = Math.sin(a)*r
        ctx.globalAlpha = (.79 + .21*depth) * clamp((1-u)*3)
        ctx.setTransform(c*curl,s*curl*tilt,-s,c*tilt,x+dx,y+dy)
        ctx.drawImage(bloom.color,-107,-216)
      }
      const u = clamp(wave/.25)
      if (u<1) {
        const r=size*(.29+.13*u)/72
        ctx.setTransform(r,0,0,r*tilt,x,y)
        ctx.globalAlpha=1-u
        ctx.drawImage(center,-72,-72)
      }
    }
    // A few gold flecks separate from each center as the wind passes.
    ctx.resetTransform()
    ctx.fillStyle='#ffdd9b'
    for (const {x,y,delay,angle} of blooms) {
      const u=clamp((t-(gathering ? .32-delay : delay))/.65)
      if (!u || u===1) continue
      ctx.globalAlpha=Math.sin(u*Math.PI)*.95
      for (let i=0;i<8;i++) {
        const a=angle+i*2.4+u
        const r=spacing*(.12+u*.67)
        ctx.beginPath()
        ctx.arc(x+direction*u*u*w+r*Math.cos(a),y-direction*u*h*.55+r*Math.sin(a),
          ratio*(i%3 ? 1 : 1.8),0,tau)
        ctx.fill()
      }
    }
  }
}

const gatherTime = 960
const revealTime = 1880

export default function FlowerCurtain({ returning, onFinish }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const canvas = ref.current
    const paint = makeField(canvas)
    let frame, start, coveredAt
    let switched = !returning

    function land() {
      window.scrollTo({top:0,behavior:'instant'})
      canvas.classList.remove('gathering')
      switched = true
    }
    function finish() {
      if (!switched) land()
      onFinish()
    }
    function animate(now) {
      start ??= now
      const elapsed = now - start
      if (returning && elapsed < gatherTime) {
        paint(1-elapsed/gatherTime,true)
      } else if (coveredAt == null) {
        if (returning) paint(0,false)
        coveredAt = now
      } else {
        // Give the browser a fully covered frame before moving the story.
        if (!switched) land()
        const t = Math.max(0,(now-coveredAt-150)/revealTime)
        if (t>=1) return finish()
        if (t>.41) canvas.classList.add('revealing')
        // The last petals are at the edges. Let the visitor use the controls.
        if (t>.65) canvas.style.pointerEvents='none'
        if (t>0) paint(t,false)
      }
      frame=requestAnimationFrame(animate)
    }
    function key(event) {
      if (event.key==='Escape' || event.key==='Tab') finish()
      if (!switched && event.key==='Home') event.preventDefault()
    }
    function skipReveal() {
      if (switched) finish()
    }
    if (!paint) {
      finish()
      return
    }
    if (returning) canvas.classList.add('gathering')
    else paint(0,false)
    frame=requestAnimationFrame(animate)
    canvas.addEventListener('click',skipReveal)
    window.addEventListener('keydown',key)
    return () => {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('click',skipReveal)
      window.removeEventListener('keydown',key)
    }
  }, [returning,onFinish])

  return <canvas ref={ref} className="flower-curtain" aria-hidden="true"/>
}
