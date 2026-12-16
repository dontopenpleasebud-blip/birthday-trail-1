import StoryBloom from './StoryBloom'
import Dive from './Dive'
import React, { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { journey, randomSequence, point, steps, trailMotion } from './journey'

const tau = 2 * Math.PI
const mix = T.MathUtils.lerp
const smooth = (n,a,b) => T.MathUtils.smoothstep(n,a,b)

// Each petal starts as a fine grid. Bend its midrib, cup the sides and ripple
// its rim independently. Local space runs from the stem to the outer edge.
const petalVertex = `
  varying vec2 coord;
  varying float light;
  varying float seed;
  uniform float time;
  void main() {
    seed = float(gl_InstanceID)*13.17;
    coord = uv;
    float u = uv.x*2.-1.;
    float v = .5-.5*cos(uv.y*3.14159);
    coord.y=v;
    float s = sin(seed);
    float curve = pow(max(0., sin(3.14159*pow(v,1.37))),.52);
    float edge = pow(abs(u),2.);
    vec3 p;
    p.x = u*(.001 + curve*(.38+.065*s)) + .11*sin(v*4.)*sin(seed*7.);
    p.y = v + (.045*edge - .032*cos(u*7.+seed))*v*v*curve + .05*s*u*curve;
    p.z = (.3*edge+.054*cos(u*4.+seed))*curve + .12*sin(v*4.6+seed)
      + (.04*sin(u*11.+seed+v*2.) + .10*cos(time*.56+seed+u*2.))*v*v*curve;
    light = sin(5.*u + seed*.4 + v*2.)*.12 + .05*sin(12.*u+v*5.+seed);
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p,1.);
  }`

const petalFragment = `
  varying vec2 coord;
  varying float light;
  varying float seed;
  uniform float warmth;
  uniform float fade;
  void main(){
    vec2 uv = coord;
    float u = uv.x*2.-1.;
    float v = uv.y;
    float line = u * (1. + .10*sin(v*4.+seed))+.1*sin(v*6.+seed);
    float fibre = .014*sin(line*103.+seed)+.011*sin(line*218.);
    float edge = pow(abs(u), 5.);
    float rim = max(smoothstep(.965,1.,v), smoothstep(.955,1.,abs(u)));
    float shading = v*.85 + light + edge*.16 + .10*sin(seed*2.7) + fibre;
    vec3 wine = vec3(.22,.021,.134);
    vec3 rose = mix(vec3(.96,.237,.398),vec3(.96,.348,.18),warmth);
    vec3 blush = mix(vec3(1.,.72,.704),vec3(1.,.79,.459),warmth);
    vec3 col = mix(wine,rose,smoothstep(.0,.69,shading));
    col = mix(col,blush,smoothstep(.5,1.08,shading));
    col += rim*.135*vec3(1.,.7,.33) + vec3(.025,.0,.03);
    gl_FragColor = vec4(col*(.65+.12*fade),.95);
  }`

// A narrow ribbon with analytically shaded edges, so even the light's
// soft halo is just one draw. No bloom passes or screen-sized render targets.
const lineVertex = `
  varying vec2 coord;
  void main(){
    coord=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const lineFragment = `
  uniform float threadOpacity;
  varying vec2 coord;
  uniform float finish;
  void main(){
    float d=abs(coord.x-.5)*2.;
    float glow=exp(-d*5.)*.34 + exp(-d*21.)*.65;
    float core=1.-smoothstep(.015,.09,d);
    float strength=coord.y;
    glow += finish * .73 * exp(-d*3.4);
    vec3 c=(vec3(1.,.49,.22)*glow+vec3(1.,.89,.62)*core)*strength;
    gl_FragColor=vec4(c,c.r*.68)*threadOpacity;
  }`
const pointVertex = `
  attribute float size;
  attribute float intensity;
  varying float brightness;
  uniform float time;
  uniform float ratio;
  void main(){
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_PointSize=size*ratio;
    brightness=intensity*(.83+.17*sin(time*1.7+size*83.));
  }`
const pointFragment = `
  uniform float threadOpacity;
  varying float brightness;
  void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float a=brightness*(1.-smoothstep(.12,1.,r));
    gl_FragColor=vec4(1.,.69,.40,.7)*a*threadOpacity;
  }`
const flare = `
  uniform float threadOpacity;
  varying vec2 coord;
  uniform float time;
  void main(){
    vec2 p=abs(coord-.5)*2.;
    float r=length(p);
    float k=1.+.05*sin(time*2.);
    float rays=exp(-p.x*120.-p.y*4.)+exp(-p.y*150.-p.x*5.);
    float hot=1.-smoothstep(.044,.074,r*k);
    vec3 c=vec3(1.,.36,.1)*exp(-r*4.8)+vec3(1.,.70,.24)*exp(-r*14.)*1.8;
    c+=vec3(1.,.87,.58)*rays*1.4+vec3(1.,1.,.92)*hot;
    gl_FragColor=vec4(c,c.r*.72)*threadOpacity;
  }`

const glimmer = { transparent:true, depthWrite:false, depthTest:false, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneFactor }
function thread(count) {
  const ribbon = new T.PlaneGeometry(1,1,1,steps)
  const dust = new T.BufferGeometry()
  const rand = randomSequence(80)
  const spread = Array.from({length:count}, () => {
    const radius = 1+rand()**3*26
    return [rand(),(rand()-.5)*radius*2,(rand()-.5)*radius*2]
  })
  dust.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
  dust.setAttribute('size',new T.BufferAttribute(Float32Array.from(spread,()=>.9+rand()**3*3.3),1))
  dust.setAttribute('intensity',new T.BufferAttribute(new Float32Array(count),1))
  return { ribbon, dust, spread }
}

function drawThread(trace,line,head,w,h,z) {
  const {samples,offset,mini}=trace
  const {ribbon,dust,spread}=line
  const {position,uv}=ribbon.attributes
  // Keep the projected stroke aligned with the screen-space path even
  // as it winds through depth. Store light at each vertex in the V channel.
  for(let i=0;i<=steps;i++) {
    const j=i*3, a=Math.max(0,j-3), b=Math.min(j+3,steps*3)
    const nx=samples[b+1]-samples[a+1], ny=samples[b]-samples[a]
    const scale=(11-3*mini)/(Math.hypot(nx,ny)||1)
    const depth=h*.13*Math.sin((offset-i)*Math.PI*2/steps)
    const k=1-depth/z, x=(samples[j]-w*.5)*k, y=(h*.5-samples[j+1])*k
    position.setXYZ(2*i,x-nx*scale,y-ny*scale,depth)
    position.setXYZ(2*i+1,x+nx*scale,y+ny*scale,depth)
    uv.setY(2*i,samples[j+2])
    uv.setY(2*i+1,samples[j+2])
  }
  position.needsUpdate=uv.needsUpdate=true
  spread.forEach(([f,dx,dy],i)=>{
    // Anchor dust to a position on the path so it fades with the same tail.
    const at=(offset+f*steps)%steps
    const j=Math.floor(at)*3, t=at-Math.floor(at)
    const x=samples[j]*(1-t)+samples[j+3]*t
    const y=samples[j+1]*(1-t)+samples[j+4]*t
    dust.attributes.position.setXYZ(i,x-w*.5+dx,h*.5-y+dy,0)
    dust.attributes.intensity.setX(i,(samples[j+2]*(1-t)+samples[j+5]*t)*(1-.7*mini))
  })
  dust.attributes.position.needsUpdate=dust.attributes.intensity.needsUpdate=true
  head.position.set(samples[0]-w*.5,h*.5-samples[1],0)
  head.scale.setScalar(1-.29*mini)
}

// A few smaller petals frame the letter, yield to the travelling flower
// during the gust, then gather along the last section of the thread.
const count = 24
const transform = new T.Object3D()
function placePetals(mesh, route, p, w,h,time,z,opened) {
  const {loops,mobile} = route
  const m=Math.min(w,h)
  const finish = smooth(p,3.26,4)
  const scatter = smooth(p,1,1.4)-smooth(p,1.65,2.2)
  const right = smooth(p,1.21,1.86)-smooth(p,2.25,2.89)
  for(let i=0;i<count;i++) {
    const seed=i*23.37, sin=Math.sin(seed), cos=Math.cos(seed)
    const a=seed*1.41+p*.73+.04*Math.cos(time*.45+seed)
    const u=.5+(.49+.043*sin)*Math.cos(a)
    const v=.5+(.46+.07*cos)*Math.sin(a)
    const clear=mobile ? Math.abs(v-.675)*2.1 : Math.hypot((u-mix(.68,.29,right))*1.3,v-.5)
    const size=m*(.044+.022*cos)*smooth(clear,.28,.48)*(1-scatter)
    const at=(i/count+time*.005)%1
    const [hx,hy]=point(loops[4],steps*at)
    const depth=m*.14*sin
    const scale=1-depth/z
    transform.position.set((mix(w*u,hx,finish)-w*.5)*scale,(h*.5-mix(h*v,hy,finish))*scale,depth)
    transform.rotation.set(cos+.28*Math.cos(time*.46+seed)+p*.65,sin+p,seed+.21*Math.sin(time*.33+seed)+p,'ZXY')
    transform.scale.setScalar(mix(size,m*(opened ? .032 : .022)*(1+.43*sin),finish)*scale)
    transform.updateMatrix()
    mesh.setMatrixAt(i,transform.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
}

function World({position,reduced,covered,opened,onReady}) {
  const {size:{width:w,height:h},gl,invalidate} = useThree()
  const mesh=useRef(null), head=useRef(null)
  const route=useMemo(()=>journey(w,h),[w,h])
  const motion=useRef(null)
  if (!motion.current) motion.current=trailMotion(route)
  const line=useMemo(()=>thread(route.mobile?330:680),[route.mobile])
  useEffect(() => () => {
    line.dust.dispose()
    line.ribbon.dispose()
  }, [line])
  const uniforms=useMemo(()=>({
    time:{value:0},warmth:{value:0},fade:{value:0},finish:{value:0},ratio:{value:gl.getPixelRatio()},
    threadOpacity:{value:1}
  }),[gl])
  // Pass the shared uniforms into the Three.js constructors. R3F copies
  // individual uniforms passed as JSX props, detaching them from useFrame.
  const shaderArgs=useMemo(()=>[{uniforms}],[uniforms])
  useEffect(()=>{
    const canvas=gl.domElement
    function lost(){onReady(false)}
    function ready(){onReady(true); invalidate()}
    ready()
    canvas.addEventListener('webglcontextlost',lost)
    canvas.addEventListener('webglcontextrestored',ready)
    // Keep the path in sync with scroll, but spare the GPU the idle
    // background animation while the foreground flowers are moving.
    const scrollOnly = reduced || covered
    if (scrollOnly) window.addEventListener('scroll',invalidateFrame)
    function invalidateFrame(){invalidate()}
    const interval = scrollOnly ? null : setInterval(()=>{
      if (!document.hidden) invalidate()
    },1000/(route.mobile?24:30))
    return ()=>{
      clearInterval(interval)
      window.removeEventListener('scroll',invalidateFrame)
      canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('webglcontextrestored',ready)
    }
  },[gl,route.mobile,reduced,covered,invalidate,onReady])
  useFrame(({camera,clock})=>{
    const p=position.current
    const time=reduced?0:clock.elapsedTime
    const z=h*(1.5+Math.sin(p*Math.PI)*.12)
    camera.position.z=z
    camera.fov=Math.atan(.5*h/z)*360/Math.PI
    camera.updateProjectionMatrix()
    uniforms.time.value=time
    uniforms.warmth.value=smooth(p,.8,2)*(1-smooth(p,2.2,3.6))
    uniforms.fade.value=.88-.61*smooth(p,1.16,1.95)+.45*smooth(p,3.26,4)
    uniforms.finish.value=smooth(p,3.84,4)*(opened ? 1 : .65)
    const opacity=reduced ? 1 : 1-smooth(p,3.32,3.47)+smooth(p,3.75,3.92)
    motion.current.resize(route)
    const trace=motion.current(p,clock.elapsedTime,reduced,covered,position.chapter)
    // The dive yields to a local drawing if the visitor pauses in the light.
    uniforms.threadOpacity.value=mix(opacity,1,trace.rest)
    drawThread(trace,line,head.current,w,h,z)
    placePetals(mesh.current,route,p,w,h,time,z,opened)
    mesh.current.visible=opacity>.015
  })
  return <>
    <StoryBloom {...{route,w,h,position,reduced,opened}}/>
    <Dive {...{route,w,h,position,reduced}}/>
    <instancedMesh ref={mesh} args={[undefined,undefined,count]} frustumCulled={false}>
      <planeGeometry args={[1,1,route.mobile?14:22,route.mobile?17:25]}/>
      <shaderMaterial vertexShader={petalVertex} fragmentShader={petalFragment} args={shaderArgs}
        side={T.DoubleSide} transparent forceSinglePass />
    </instancedMesh>
    <mesh geometry={line.ribbon} frustumCulled={false} renderOrder={8}>
      <shaderMaterial args={shaderArgs} vertexShader={lineVertex} fragmentShader={lineFragment} side={T.DoubleSide} forceSinglePass {...glimmer}/>
    </mesh>
    <points geometry={line.dust} frustumCulled={false} renderOrder={9}>
      <shaderMaterial args={shaderArgs} vertexShader={pointVertex} fragmentShader={pointFragment} {...glimmer}/>
    </points>
    <mesh ref={head} renderOrder={10}>
      <planeGeometry args={route.mobile?[90,90]:[126,126]}/>
      <shaderMaterial args={shaderArgs} vertexShader={lineVertex} fragmentShader={flare} {...glimmer}/>
    </mesh>
  </>
}

export default function Garden(props) {
  const supported = useMemo(() => {
    const test = document.createElement('canvas').getContext('webgl2')
    test?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!test
  },[])
  if (!supported) return null
  return <Canvas frameloop="demand" dpr={[1,Math.min(innerWidth,innerHeight)<=760 ? 1.2 : 1.5]}
    gl={{alpha:true,antialias:true,powerPreference:'low-power'}}
    camera={{near:1,far:12000,position:[0,0,1200]}}>
    <World {...props}/>
  </Canvas>
}
