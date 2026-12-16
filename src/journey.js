// Positions are CSS pixels on the camera's focal plane.
export function randomSequence(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
}

export const steps = 220
const crossing = 136

// Even spacing keeps the star moving through tight corners without stalling.
function curve(start) {
  const points = [start], lengths = [0]
  function cubic(a,b,end,detail=56) {
    const from = points.at(-1)
    for (let i=1; i<=detail; i++) {
      const t=i/detail, u=1-t
      const at=j=>from[j]*u*u*u+3*a[j]*u*u*t+3*b[j]*u*t*t+end[j]*t*t*t
      const x=at(0), y=at(1), prev=points.at(-1)
      lengths.push(lengths.at(-1)+Math.hypot(x-prev[0],y-prev[1]))
      points.push([x,y])
    }
  }
  function sample(count=steps) {
    let index=1
    return Array.from({length:count+1},(_,i)=>{
      const distance=lengths.at(-1)*i/count
      while(index<points.length-1 && lengths[index]<distance) index++
      const t=(distance-lengths[index-1])/(lengths[index]-lengths[index-1] || 1)
      return point(points,index-1+t)
    })
  }
  return {cubic,sample}
}

export function point(path,t) {
  const i=Math.min(path.length-2,Math.max(0,Math.floor(t)))
  const [x,y]=path[i], [nx,ny]=path[i+1]
  const f=Math.min(1,Math.max(0,t-i))
  return [x+(nx-x)*f,y+(ny-y)*f]
}

function heart(x,y,r) {
  const at=(u,v)=>[x+u*r,y+v*r*.9]
  const path=curve(at(0,0))
  path.cubic(at(-.39,-.86),at(-1,-.47),at(-1,.13))
  path.cubic(at(-1,.71),at(-.47,1.22),at(0,1.64))
  path.cubic(at(.47,1.22),at(1,.71),at(1,.13))
  path.cubic(at(1,-.47),at(.39,-.86),at(0,0))
  return path.sample()
}

function star(x,y,r) {
  const tips=Array.from({length:10},(_,i)=>{
    const angle=(i*.2-.9)*Math.PI, radius=r*(i%2 ? .46 : 1)
    return [x+radius*Math.cos(angle),y+radius*Math.sin(angle)]
  })
  const inset=([a,b],[c,d])=>[a+(c-a)*.056,b+(d-b)*.056]
  const path=curve(inset(tips[0],tips[1]))
  for(let i=1;i<=10;i++) {
    const tip=tips[i%10], last=tips[i-1]
    const from=inset(last,tip), to=inset(tip,last)
    path.cubic(from,to,to,2)
    path.cubic(tip,tip,inset(tip,tips[(i+1)%10]),12)
  }
  return path.sample()
}

// Follow the print's slight tilt. Broad corners let the star skim the
// outside of the square without vanishing behind the photo for half a lap.
function frame(x,y,r) {
  const at=(u,v)=>[x+r*(1.26*u-.12*v),y+r*(.11*u+1.35*v)]
  const path=curve(at(1,0))
  path.cubic(at(1,-.79),at(.83,-1),at(0,-1))
  path.cubic(at(-.83,-1),at(-1,-.79),at(-1,0))
  path.cubic(at(-1,.79),at(-.83,1),at(0,1))
  path.cubic(at(.83,1),at(1,.79),at(1,0))
  return path.sample()
}

function ribbon(x,y,rx,ry) {
  const at=(u,v)=>[x+u*rx,y+v*ry]
  const path=curve(at(1,-.1))
  path.cubic(at(1,-1.53),at(-1,-1.02),at(-1,.12))
  path.cubic(at(-1,1.38),at(.94,1.21),at(.94,.2))
  path.cubic(at(.94,-.15),at(.54,.14),at(.83,.26))
  path.cubic(at(.99,.32),at(1,.1),at(1,-.1))
  return path.sample()
}

export function journey(w,h) {
  const mobile=w<=1100 && h>w*.95
  const radius=Math.min(w*(mobile ? .43 : .218),h*(mobile ? .227 : .34))
  const x=mobile ? .5*w : .685*w, y=mobile ? .305*h : .49*h
  const size=mobile ? Math.min(w*.248,h*.117) : Math.min(w*.1475,h*.28)
  const photo=mobile ? Math.min(.34*w,(h<=690 ? .165 : .18)*h) : Math.min(.1575*w,.26*h,305)
  const photoX=mobile ? .47*w : .45*w+Math.min(.42*w,875)-photo
  const loops=[
    frame(photoX,h*(mobile ? .35 : .49),photo),
    star(w*(mobile ? .5 : .28),h*(mobile ? .3 : .48),radius*(mobile ? 1.02 : 1.12)),
    ribbon(w*(mobile ? .5 : .718),h*(mobile ? .312 : .5),radius,.84*radius),
    heart(w*(mobile ? .806 : .431),h*(mobile ? .36 : .315),Math.min(w*.10,h*.09)),
    heart(x,y-.52*size,size),
  ]
  return {loops,mobile,w,h,flower:{x,y,size}}
}

// A full outline belongs to a foreground chapter. Changing the highlighted
// navigation dot halfway through a transition is too early to reveal it.
const near=.18
export function trailChapter(p,visibility=1) {
  const chapter=Math.round(p)
  return Math.abs(p-chapter)<=near+1e-6 && visibility>=.5 ? chapter : null
}

// A small single-stroke drawing for a pause between chapters.
function miniature(kind,r) {
  if(kind==='heart') return heart(0,0,r)
  if(kind==='infinity') {
    const path=curve([0,0])
    path.cubic([1.43*r,-1.55*r],[1.43*r,1.55*r],[0,0])
    path.cubic([-1.43*r,-1.55*r],[-1.43*r,1.55*r],[0,0])
    return path.sample()
  }
  const polar=(a,length)=>[r*Math.sin(a)*length,-r*Math.cos(a)*length]
  const petal=Math.PI*2/5
  const path=curve(polar(-petal/2,.45))
  for(let i=0;i<5;i++) {
    const a=petal*i
    path.cubic(polar(a-.45,1.27),polar(a+.45,1.27),polar(a+petal/2,.45))
  }
  return path.sample()
}

// Slide the seam around a miniature until it leaves along the incoming
// tangent. The live point is always the very first sample, even at an edge.
function atRest(route,tail,kind) {
  const {w,h}=route
  const x=tail[0], y=tail[1], dx=x-tail[3], dy=y-tail[4]
  const points=miniature(kind,Math.min(53,Math.min(w,h)*.077))
  const xs=points.map(p=>p[0]), ys=points.map(p=>p[1])
  const left=12-Math.min(...xs), right=w-12-Math.max(...xs)
  const top=12-Math.min(...ys), bottom=h-12-Math.max(...ys)
  let best=Infinity, seam=0
  for(let i=0;i<steps;i++) {
    const [u,v]=points[i], [a,b]=points[i+1]
    const align=(dx*(a-u)+dy*(b-v))/(Math.hypot(dx,dy)*Math.hypot(a-u,b-v)||1)
    const overflow=Math.max(0,left-x+u,x-u-right,top-y+v,y-v-bottom)
    const score=overflow*.65-align
    if(score<best) { best=score; seam=i }
  }
  const [ox,oy]=points[seam]
  return points.map((_,i)=>{
    const [a,b]=points[(seam+i)%steps]
    return [x+a-ox,y+b-oy]
  })
}

// Cross the gap from the actual tip, including when leaving a half-drawn
// miniature. A shorter approach avoids repeating a swoop after every pause.
function connect(route,tail,chapter,direct) {
  const {w,h,mobile,loops}=route
  const start=[tail[0],tail[1]], end=loops[chapter][0]
  const dx=start[0]-tail[3], dy=start[1]-tail[4]
  const reach=.15*Math.min(w,h)/(Math.hypot(dx,dy)||1)
  const first=[Math.max(14,Math.min(w-14,start[0]+dx*reach)),
    Math.max(14,Math.min(h-14,start[1]+dy*reach))]
  const next=loops[chapter][9]
  const last=[2*end[0]-next[0],2*end[1]-next[1]]
  const path=curve(start)
  if(direct) {
    path.cubic(first,last,end)
  } else {
    const guides=mobile ? [
      [.19,.48,.18,.08],[.42,.57,-.28,-.01],[.48,.74,.34,0],
      [.14,.55,-.09,-.29],[.17,.62,-.13,-.22]
    ] : [
      [.44,.76,.17,.05],[.53,.66,-.24,.06],[.55,.82,.22,.08],
      [.28,.75,-.19,-.12],[.44,.82,.24,.06]
    ]
    const [x,y,u,v]=guides[chapter]
    path.cubic(first,[(x-u)*w,(y-v)*h],[x*w,y*h])
    path.cubic([(x+u)*w,(y+v)*h],last,end)
  }
  return path.sample(crossing)
}

// One cursor for scrolling, drawing and circling. Negative cursor values
// are on a connector. Zero is the seam of the active loop. Both renderers
// read the same samples, ordered from head to tail as x, y, light.
export function trailMotion(route) {
  const samples=new Float32Array((steps+1)*3)
  const carry=new Float32Array(samples.length)
  const trace={samples,chapter:null,motif:null,phase:0,complete:false,rest:0,offset:0,mini:0}
  const periods=[6.2,5.8,5.4,4.5,7]
  const motifs=['heart','flower','infinity']
  let previous, lastFrame, lastMove, turn, direction=1
  let cursor=steps, bridge, departed, local, destination, travelRate
  let motifIndex=0

  function depart(target,p,now) {
    const direct=!!local || Math.abs(target-p)<.43
    carry.set(samples)
    departed=now
    bridge=connect(route,carry,target,direct)
    destination=target
    travelRate=crossing/Math.max(.34,Math.abs(target-p)-near+.055)
    local=null
    trace.motif=null
    cursor=-crossing
  }

  function pause(now) {
    carry.set(samples)
    departed=now
    trace.motif=motifs[motifIndex]
    motifIndex=(motifIndex+1+Math.floor(Math.random()*2))%motifs.length
    local=atRest(route,carry,trace.motif)
    bridge=null
    cursor=0
  }

  function draw(now,still) {
    const loop=local || route.loops[destination]
    const fade=Math.max(0,1-(now-departed)/.48)
    const outline=local ? .53 : trace.chapter===4 ? .58 : .31
    trace.complete=cursor>=steps
    trace.phase=(cursor+steps)%steps
    for(let i=0;i<=steps;i++) {
      const s=cursor-i, j=i*3
      const at=s+(bridge ? crossing : 0)
      if(at<0) {
        const index=Math.floor(-at), t=-at-index
        const a=index*3, b=Math.min(a+3,steps*3)
        for(let k=0;k<3;k++) samples[j+k]=carry[a+k]*(1-t)+carry[b+k]*t
        samples[j+2]*=fade*fade*(3-2*fade)
        continue
      }
      const line=s<0 ? bridge : loop
      const position=s<0 ? at : s%steps
      const a=Math.floor(position), b=a+1, t=position-a
      samples[j]=line[a][0]+(line[b][0]-line[a][0])*t
      samples[j+1]=line[a][1]+(line[b][1]-line[a][1])*t
      const glow=Math.exp(-5.4*i/steps)
      samples[j+2]=s<0
        ? 1.34*Math.max(0,1-i/crossing)**1.6*Math.max(0,1-Math.max(0,cursor)/36)
        : still ? .67 : outline+(1.47-outline)*glow
    }
    return trace
  }

  function tick(p,now,still,covered=false,chapter=trailChapter(p)) {
    const dt=Math.min(.1,Math.max(0,now-(lastFrame ?? now)))
    lastFrame=now
    if(covered && previous===p && !still) return trace
    if(previous===undefined || still || covered) {
      previous=turn=p
      lastMove=departed=now
      trace.chapter=chapter
      trace.motif=local=bridge=null
      trace.rest=trace.offset=trace.mini=0
      direction=1
      destination=chapter ?? Math.floor(p)
      cursor=steps
      if(chapter===null) {
        // A resize or a restored page can start inside a gap. Even here
        // never show the nearest full outline before its scene appears.
        const origin=route.loops[destination]
        bridge=connect(route,[...origin[0],0,...origin[steps-1]],destination+1,false)
        destination++
        travelRate=crossing
        cursor=-crossing*(1-(p%1))
        carry.fill(0)
      }
      return draw(now,still)
    }

    const delta=p-previous
    const changed=chapter!==trace.chapter
    if(direction*(p-turn)<-.035) direction=-direction
    if(direction*(p-turn)>0) turn=p
    const target=chapter ?? (direction===1 ? Math.ceil(p) : Math.floor(p))
    if(target!==destination || (local && (delta!==0 || changed)) || (changed && chapter===null)) {
      depart(target,previous,now)
    }
    previous=p
    trace.chapter=chapter
    let advance=0
    if(delta!==0) {
      // Scroll distance advances the current cursor, never rewinds it.
      const rate=cursor<0 ? travelRate : steps
      advance=Math.min(Math.abs(delta)*rate,dt*330)
      lastMove=now
    } else if(now-lastMove>.17) {
      if(chapter===null && !local) pause(now)
      const cruise=steps/(local ? 3.4 : periods[chapter])
      const remaining=Math.max(0,steps-cursor)
      const finish=cursor<0 ? 192 : 158
      const speed=cruise+(finish-cruise)*Math.min(1,remaining/65)
      advance=dt*speed*Math.min(1,(now-lastMove-.17)/.22)
    }
    // A long scroll, a reversal or a flick can consume the connector, but
    // only a visible chapter can unlock its full-size shape.
    if(chapter===null && !local) advance=Math.min(advance,Math.max(0,-cursor-.01))
    trace.rest=Math.max(0,Math.min(1,trace.rest+(now-lastMove>.14 ? 2.5 : -4)*dt))
    trace.mini+=((local ? 1 : 0)-trace.mini)*(1-Math.exp(-10*dt))
    cursor+=advance
    trace.offset=(trace.offset+advance)%steps
    return draw(now,false)
  }

  tick.resize=next=>{
    if(next===route) return
    for(const buffer of [carry,samples]) {
      for(let i=0;i<buffer.length;i+=3) {
        buffer[i]*=next.w/route.w
        buffer[i+1]*=next.h/route.h
      }
    }
    if(local) local=local.map(([x,y])=>[x*next.w/route.w,y*next.h/route.h])
    if(bridge) bridge=bridge.map(([x,y])=>[x*next.w/route.w,y*next.h/route.h])
    route=next
  }
  return tick
}

// The canvas and the WebGL renderer frame the same moving flower.
// Anchor the bloom near the illustration between the full-screen reveals.
export function bloomPose(route,w,h,p,still=false) {
  const {mobile,flower}=route
  const ease=(a,b)=>{
    const t=Math.max(0,Math.min(1,(p-a)/(b-a)))
    return t*t*t*(10+t*(6*t-15))
  }
  const rose=ease(0,.79)
  const wind=ease(1.04,1.52)-ease(1.52,2.03)
  const lotus=ease(1.27,1.9)
  const nova=still ? ease(3.27,3.82) : ease(3.485,3.55)
  const dive=still ? 0 : ease(3.19,3.47)-ease(3.57,3.86)
  const arrive=still ? nova : ease(3.64,3.93)
  const center=mobile ? [
    [.827,.315],[.5,.333],[.5,.31],[.48,.303],[.5,.46]
  ] : [
    [.854,.505],[.28,.525],[.718,.51],[.29,.49],[.5,.5]
  ]
  const i=Math.min(3,Math.floor(p))
  const mix=(a,b,k)=>a+(b-a)*k
  const at=(j,target)=>mix(mix(center[i][j],center[i+1][j],ease(i,i===3 ? 3.41 : i+1)),target,arrive)
  const x=at(0,flower.x/w)*w
  const y=(at(1,flower.y/h)+wind*(mobile ? .17 : .075))*h
  const radius=Math.min(w*(mobile ? .423 : .231),h*(mobile ? .214 : .371))
  // Look straight through the lotus, then pull back past a ring of blue
  // petals. Keep the two perspectives independent on either side of the light.
  const size=mix(radius*(.84+.16*rose)*(1+.14*Math.sin(p*Math.PI)**2),flower.size,arrive)
  const zoomIn=.48*ease(3.17,3.38)+3.25*ease(3.34,3.51)
  const zoomOut=(mobile ? .14 : 0)+2.35*(1-ease(3.51,3.73))
  const zoom=still ? 1 : 1+mix(zoomIn,zoomOut,nova)*(1-arrive)
  const tilt=-1.19+.62*rose+.5*lotus-.58*nova-.45*Math.sin(p*Math.PI)*lotus*(1-nova)*(1-dive)-.43*nova*(1-arrive)
  return {x,y,size:size*zoom,zoom,tilt,wind,lotus,dive,nova,rose,arrive}
}
