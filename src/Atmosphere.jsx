import React, { useEffect, useRef } from 'react'
import { bloomPose, journey, randomSequence, steps, trailMotion } from './journey'

function stars(canvas, w, h) {
  const ctx = canvas.getContext('2d')
  const rand = randomSequence(411)
  const count = Math.floor(w*h/1400)
  for (let i = 0; i < count; i++) {
    const x = rand()*w, y = rand()*h, r = .22+rand()**4*1.1
    const behindText = w < h ? y > .48*h && y < .81*h && x > .08*w && x < .92*w :
      y > .25*h && y < .73*h && x > .08*w && x < .9*w
    const lit = !behindText && i < count*.075
    ctx.globalAlpha = lit ? .95 : .2+rand()*.58
    if (lit) {
      const grad = ctx.createRadialGradient(x,y,0,x,y,12*r)
      grad.addColorStop(0,'#ffcf95aa')
      grad.addColorStop(.22,'#ff996244')
      grad.addColorStop(1,'#fc7e4e00')
      ctx.fillStyle=grad
      ctx.fillRect(x-12*r,y-12*r,24*r,24*r)
    }
    ctx.fillStyle = i%3===1 ? '#ffbbb7' : '#ffe0b4'
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
    if (lit && i<count*.018) {
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(1+rand()*1.1,1+rand()*1.3)
      ctx.fill(new Path2D('M0 -5 Q.35 -.25 3 0 Q.35 .25 0 5 Q-.35 .25 -3 0 Q-.35 -.25 0 -5'))
      ctx.restore()
    }
  }
}

// On browsers without WebGL, cache each flower silhouette. The Canvas
// version uses the same scroll positions as the 3D stem, gust and dive.
function paintedBloom(form) {
  const image=document.createElement('canvas')
  image.width=image.height=480
  const ctx=image.getContext('2d')
  ctx.translate(240,240)
  const outlines=[
    'M0 0 C-78 -18 -95 -132 -21 -172 Q74 -129 0 0Z',
    'M0 0 C-12 -75 -80 -130 18 -213 C65 -144 26 -51 0 0Z',
    'M0 0 C-61 -102 -4 -178 27 -197 Q-4 -146 43 -61 Q33 -18 0 0Z',
  ]
  const petal=new Path2D(outlines[form])
  const silk=ctx.createLinearGradient(0,0,0,-210)
  silk.addColorStop(0,'#ffdf8e')
  silk.addColorStop(.44,form===2?'#89e6ff':'#ff9e94')
  silk.addColorStop(.82,form===2?'#619eea':'#e33768')
  silk.addColorStop(1,form===2?'#e2fcff':'#ffd0b4')
  ctx.fillStyle=silk
  ctx.strokeStyle='#fff4d6aa'
  ctx.globalAlpha=.83
  ctx.save()
  for (let i=0;i<(form===2?12:34);i++) {
    ctx.rotate(form===2?Math.PI/6:2.39996)
    if (i && i%12===0) ctx.scale(.75,.75)
    ctx.fill(petal)
    ctx.stroke(petal)
  }
  ctx.restore()
  ctx.globalAlpha=1
  const glow=ctx.createRadialGradient(0,0,0,0,0,145)
  glow.addColorStop(0,'#ffffff')
  glow.addColorStop(.24,form===2?'#aceeff':'#fffec2')
  glow.addColorStop(1,'#ff8f4e00')
  ctx.fillStyle=glow
  ctx.fillRect(-145,-145,290,290)
  return image
}

function drawFallback(ctx, route, w, h, progress, trace, still) {
  ctx.clearRect(0,0,w,h)
  const {x,y,size,rose,wind,lotus,nova,tilt,dive}=bloomPose(route,w,h,progress,still)
  const {samples}=trace
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size,size)
  if(progress<1.7) {
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.bezierCurveTo(.2,.74,-.12,1.27,.03,2.5)
    ctx.lineWidth=.03
    // Fade the stem before the letter on narrow screens, just as in 3D.
    const extent=route.mobile ? (.47+.28*Math.sin(progress*Math.PI)**4)*h : h
    const ink=ctx.createLinearGradient(0,0,0,Math.max(.01,(extent-y)/size))
    ink.addColorStop(0,'#759135')
    ink.addColorStop(.62,'#759135')
    ink.addColorStop(1,'#75913500')
    ctx.strokeStyle=ink
    ctx.globalAlpha=.72*(1-wind)
    ctx.stroke()
  }
  ctx.translate(0,-.35*(1-rose))
  ctx.scale(.46+.66*rose,.76+.24*rose)
  ctx.rotate(progress*.63)
  route.images ??= [paintedBloom(0),paintedBloom(1),paintedBloom(2)]
  const weights=[1-lotus,lotus-nova,nova]
  for (let i=0;i<3;i++) {
    if (weights[i]<=0) continue
    ctx.globalAlpha=weights[i]*(1-wind)*.81
    ctx.drawImage(route.images[i],-1,-1,2,2)
  }
  ctx.restore()
  if (wind || nova) {
    const petal=new Path2D('M0 0 C.31 -.17 .82 -.56 1 -.03 C.97 .51 .3 .42 0 0')
    ctx.save()
    ctx.translate(x,y)
    ctx.globalAlpha=.73*(wind+nova)
    ctx.fillStyle=wind?'#fc8e9c':'#8adfff'
    for(let i=0;i<22;i++){
      const a=i*2.39996+progress*2
      const r=size*(wind*(.4+i*.09)+nova*1.28)
      const scale=size*(wind*.37+nova*.21)
      ctx.save()
      ctx.translate(Math.cos(a)*r,Math.sin(a)*r)
      ctx.rotate(tilt+a*3)
      ctx.scale(scale,scale)
      ctx.fill(petal)
      ctx.restore()
    }
    ctx.restore()
  }
  if (dive>0) {
    ctx.save()
    ctx.translate(x,y)
    ctx.globalAlpha=dive
    const glow=ctx.createRadialGradient(0,0,0,0,0,Math.max(w,h)*.69)
    glow.addColorStop(0,'#fffdf4')
    glow.addColorStop(.32,`rgb(${245-156*nova} 164 ${142+76*nova})`)
    glow.addColorStop(1,`rgb(${87-69*nova} 26 ${56+27*nova})`)
    ctx.fillStyle=glow
    ctx.fillRect(-x,-y,w,h)
    ctx.strokeStyle='#fffc'
    ctx.beginPath()
    for (let i=0;i<165;i++) {
      const t=(i*.414214+progress*3.9)%1, r=(.02+t*t*.76)*Math.max(w,h)
      const dx=Math.cos(i*2.39996)*r,dy=Math.sin(i*2.39996)*r
      ctx.moveTo(dx,dy)
      ctx.lineTo(dx*(1+.12*t),dy*(1+.12*t))
    }
    ctx.stroke()
    ctx.restore()
  }
  const opacity=1-dive*(1-trace.rest)
  ctx.lineWidth=1.5
  ctx.strokeStyle='#ffcd95'
  ctx.shadowColor='#ff883e'
  ctx.shadowBlur=4
  // Batch short runs into one stroke to keep this lightweight without WebGL.
  for(let i=0;i<steps;i+=5) {
    const brightness=samples[3*(i+2)+2]
    if (brightness<.005) continue
    ctx.beginPath()
    ctx.globalAlpha=Math.min(1,brightness)*opacity
    ctx.moveTo(samples[i*3],samples[i*3+1])
    for(let j=i+1;j<=i+5;j++) ctx.lineTo(samples[j*3],samples[j*3+1])
    ctx.stroke()
  }
  ctx.shadowBlur=0
  drawLight(ctx,samples,opacity,1-.35*trace.mini)
  ctx.globalAlpha=1
}

function drawLight(ctx,[x,y],opacity,scale) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(scale,scale)
  ctx.globalAlpha=opacity
  const glow=ctx.createRadialGradient(0,0,0,0,0,45)
  glow.addColorStop(0,'#fffbc9')
  glow.addColorStop(.16,'#ff8e39a8')
  glow.addColorStop(1,'#f9753500')
  ctx.fillStyle=glow
  ctx.fillRect(-45,-45,90,90)
  ctx.fillStyle='#fff3b3'
  ctx.fill(new Path2D('M0 -22 Q1 -1 20 0 Q1 1 0 22 Q-1 1 -20 0 Q-1 -1 0 -22'))
  ctx.beginPath()
  ctx.arc(0,0,4,0,2*Math.PI)
  ctx.fill()
  ctx.restore()
}

export function Atmosphere({ position, fallback, paused }) {
  const ref = useRef(null)
  const still = useRef(null)
  useEffect(() => {
    const layers = ref.current.querySelectorAll('.light')
    let route, motion
    const draw = () => {
      const p=position.current
      const trace=motion(p,performance.now()/1000,paused,false,position.chapter)
      drawFallback(still.current.getContext('2d'),route,ref.current.clientWidth,ref.current.clientHeight,p,trace,paused)
    }
    const redraw = () => {
      const p = position.current
      layers.forEach((layer,i) => {
        layer.style.opacity = Math.max(0,Math.min(1,p-i))
      })
      if (fallback) draw()
    }
    const resize = () => {
      const { clientWidth:w, clientHeight:h }=ref.current
      const ratio = Math.min(devicePixelRatio,1.5)
      for(const canvas of ref.current.querySelectorAll('canvas')) {
        canvas.width = w*ratio
        canvas.height = h*ratio
        canvas.getContext('2d').scale(ratio,ratio)
      }
      stars(ref.current.querySelector('canvas'),w,h)
      if (fallback) {
        route=journey(w,h)
        if (motion) motion.resize(route)
        else motion=trailMotion(route)
      }
      redraw()
    }
    resize()
    const timer=fallback && !paused ? setInterval(()=>{if (!document.hidden) draw()}, 60) : null
    window.addEventListener('scroll',redraw)
    window.addEventListener('resize',resize)
    return () => {
      clearInterval(timer)
      window.removeEventListener('scroll',redraw)
      window.removeEventListener('resize',resize)
    }
  }, [fallback,position,paused])
  return <div className="atmosphere" ref={ref}>
    <div className="light wishes-light"/>
    <div className="light candle-light"/>
    <div className="light print-light"/>
    <div className="light gift-light"/>
    <canvas/>
    {fallback && <canvas ref={still}/>}
  </div>
}
