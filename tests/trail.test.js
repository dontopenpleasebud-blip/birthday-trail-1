import test from 'node:test'
import assert from 'node:assert/strict'
import { journey, point, steps, trailMotion } from '../src/journey.js'

function run(route, start=0) {
  const tick=trailMotion(route)
  let time=0
  tick(start,0,false)
  const frame=(p,frames=1,still=false,covered=false)=>{
    let state
    for(let i=0;i<frames;i++) state=tick(p,++time/30,still,covered)
    return state
  }
  frame.resize=tick.resize
  return frame
}

function near(actual,expected,limit=.002) {
  const d=Math.hypot(actual[0]-expected[0],actual[1]-expected[1])
  assert.ok(d<limit,`Distance ${d} exceeds ${limit}`)
}

function shapeOnly(trace,loop) {
  assert.equal(trace.complete,true)
  for(let i=0;i<=steps;i++) {
    near(trace.samples.subarray(i*3),point(loop,(steps+trace.phase-i)%steps))
    assert.ok(trace.samples[i*3+2]>0)
  }
}

for(const [w,h] of [[390,844],[1366,768]]) {
  const route=journey(w,h)

  test(`A full outline waits for its visible chapter, both ways at ${w}px`,()=>{
    for(let i=0;i<4;i++) for(const direction of [1,-1]) {
      const from=direction>0 ? i : i+1
      const frame=run(route,from)
      for(let n=1;n<82;n++) {
        const state=frame(from+direction*n/100)
        if(n>18) {
          assert.equal(state.chapter,null)
          assert.equal(state.complete,false)
          assert.equal(state.motif,null)
        }
      }
      const settled=frame(from+direction*.89,96)
      assert.equal(settled.chapter,from+direction)
      assert.equal(settled.motif,null)
      shapeOnly(settled,route.loops[from+direction])
      let phase=settled.phase
      for(let j=0;j<240;j++) {
        const state=frame(from+direction*.89)
        const d=(state.phase-phase+steps)%steps
        assert.ok(d>0 && d<2)
        phase=state.phase
      }
    }
  })

  test(`Midway pauses draw a small, anchored shape and erase the crossing at ${w}px`,()=>{
    const frame=run(route)
    let last=null
    for(const p of [.24,.5,.73,1.5,2.44,3.55,3.27,2.34,1.22,.5]) {
      const initial=frame(p)
      const pin=initial.samples.slice(0,2)
      const state=frame(p,100)
      assert.equal(state.chapter,null)
      assert.ok(['heart','flower','infinity'].includes(state.motif))
      assert.notEqual(state.motif,last)
      last=state.motif
      assert.ok(state.complete)
      let nearest=Infinity, farthest=0
      for(let j=0;j<=steps;j++) {
        const [x,y,light]=state.samples.subarray(3*j)
        const distance=Math.hypot(pin[0]-x,pin[1]-y)
        nearest=Math.min(nearest,distance)
        farthest=Math.max(farthest,distance)
        assert.ok(x>=0 && y>=0 && x<=w && y<=h)
        assert.ok(light>0)
      }
      assert.ok(nearest<2)
      assert.ok(farthest>20 && farthest<Math.min(w,h)*.18)
      near(state.samples,state.samples.subarray(steps*3))
      assert.equal(frame(p,200).motif,last)
    }
  })

  test(`A tiny scroll continues from the live point, even halfway through a sketch at ${w}px`,()=>{
    for(const wait of [2,9,26,44,89,152,247,413]) {
      const frame=run(route)
      const state=frame(.41,wait)
      const head=state.samples.slice(0,2)
      const offset=state.offset
      const after=frame(.4101)
      near(after.samples,head,2)
      assert.ok((after.offset-offset+steps)%steps>0)
      assert.equal(after.motif,null)
      assert.equal(after.chapter,null)
      shapeOnly(frame(1,104),route.loops[1])
    }
  })
}

test('A foreground fade can veto a chapter and restore it without another scroll',()=>{
  const route=journey(390,844)
  const motion=trailMotion(route)
  let state=motion(0,0,false)
  for(let i=1;i<100;i++) state=motion(.89,i/30,false,false,null)
  assert.ok(state.motif)
  for(let i=100;i<210;i++) state=motion(.89,i/30,false,false,1)
  shapeOnly(state,route.loops[1])
})

test('A resize preserves a local sketch and a covered return resets the star',()=>{
  const frame=run(journey(390,844),3)
  const state=frame(2.63,88)
  const next=journey(390,802)
  const x=state.samples[0],y=state.samples[1]
  frame.resize(next)
  near(state.samples,[x,y*802/844])
  assert.ok(state.motif)
  shapeOnly(frame(2.1,108),next.loops[2])
  shapeOnly(frame(0,1,false,true),next.loops[0])
})

test('Reduced motion stays still, including inside a transition',()=>{
  const route=journey(320,568)
  const frame=run(route)
  for(const p of [3.9,2.5]) {
    const trace=frame(p,1,true)
    const before=trace.samples.slice()
    if(p===3.9) shapeOnly(trace,route.loops[4])
    else assert.equal(trace.chapter,null)
    assert.deepEqual(frame(p,200,true).samples,before)
  }
})
