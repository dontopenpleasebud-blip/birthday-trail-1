import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'

// Only rendered while the lens crosses the center of the flower. The field
// hides the switch from the front of the lotus to the far side of the light.
const screen = `
  varying vec2 coord;
  void main() {
    coord=position.xy;
    gl_Position=vec4(coord*2.,0.,1.);
  }`
const mist = `
  uniform float progress;
  uniform vec2 viewport;
  varying vec2 coord;
  void main(){
    float p=progress;
    vec2 v=(coord-vec2(0.,.04))*viewport;
    float r=length(v);
    float angle=atan(v.y,v.x);
    float cool=smoothstep(.475,.568,p);
    float cover=smoothstep(.39,.49,p)*(1.-smoothstep(.548,.68,p));
    float focus=1.-smoothstep(.49,.57,p);
    float shine=exp(-r*(3.+focus*1.6));
    float shafts=.42+.13*cos(angle*17.+r*3.)+.11*cos(angle*31.-r*1.8)+.23*cos(angle*5.-r);
    vec3 warm=mix(vec3(.39,.08,.23),vec3(.98,.80,.63),exp(-r*1.4));
    vec3 blue=mix(vec3(.015,.055,.21),vec3(.16,.48,.70),exp(-r*2.2));
    vec3 color=mix(warm,blue,cool);
    color+=mix(vec3(1.,.65,.52),vec3(.57,.79,.96),cool)*
        (.13+.48*shine+.058*shafts)*(1.-smoothstep(.49,.623,p));
    color+=vec3(1.,.98,.92)*exp(-r*16.);
    gl_FragColor=vec4(color,cover);
  }`

// Thin, projected ribbons stream away from the vanishing point. Vary the
// length with depth, keeping the closest streaks soft and a few stars round.
const stream = `
  uniform float progress, time;
  uniform vec2 viewport;
  varying vec2 local;
  varying float alpha, blue, depth;
  void main(){
    float id=float(gl_InstanceID);
    float a=id*2.399963+time*.012;
    vec2 direction=vec2(cos(a),sin(a));
    float seed=fract(sin(id*41.87)*1931.9);
    float z=fract(id*.41421356+(progress-.42)*3.9+time*.032);
    depth=z;
    float radius=.019+.145*z/(1.063-z);
    float speed=smoothstep(.374,.485,progress)*(1.-smoothstep(.54,.691,progress));
    float blur=step(.963,seed);
    float width=(.0012+.0024*seed+.042*blur)*(.24+z*1.5);
    float len=width+speed*(.005+.135*seed*seed)*z*z;
    local=uv*2.-1.;
    vec2 pos=direction*(radius+local.y*len)+vec2(direction.y,-direction.x)*local.x*width;
    gl_Position=vec4((pos/viewport+vec2(0.,.04))*2.,0.,1.);
    alpha=(.2+.58*seed)*smoothstep(.07,.52,z)*(1.-smoothstep(.935,1.,z));
    alpha*=smoothstep(.36,.48,progress)*(1.-smoothstep(.58,.79,progress));
    blue=smoothstep(.464,.53,progress);
  }`
const sparks = `
  varying vec2 local;
  varying float alpha, blue, depth;
  void main(){
    float halo=1.-smoothstep(.04,1.,length(local));
    float weight=alpha*halo*halo;
    vec3 color=mix(vec3(1.,.74,.47),vec3(.53,.84,1.),blue);
    gl_FragColor=vec4(mix(color,vec3(1.),depth*.48),weight);
  }`

export default function Dive({position,reduced,route,w,h}) {
  const group=useRef(null)
  const uniforms=useMemo(()=>({
    progress:{value:0},time:{value:0},
    viewport:{value:new T.Vector2(w,h).divideScalar(Math.min(w,h))}
  }),[w,h])
  const args=useMemo(()=>[{uniforms}],[uniforms])
  useFrame(({clock})=>{
    const t=position.current-3
    group.current.visible=!reduced && t>.36 && t<.79
    uniforms.progress.value=t
    uniforms.time.value=clock.elapsedTime
  })
  return <group ref={group} visible={false}>
    <mesh renderOrder={6} frustumCulled={false}>
      <planeGeometry/>
      <shaderMaterial args={args} vertexShader={screen} fragmentShader={mist}
        transparent depthTest={false} depthWrite={false}/>
    </mesh>
    <instancedMesh args={[undefined,undefined,route.mobile?640:1100]} renderOrder={7} frustumCulled={false}>
      <planeGeometry/>
      <shaderMaterial args={args} vertexShader={stream} fragmentShader={sparks}
        transparent depthTest={false} depthWrite={false} blending={T.AdditiveBlending}/>
    </instancedMesh>
  </group>
}
