import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'

import { bloomPose } from './journey'

// Thirty-four instances keep their identities through every movement.
// The rose follows the golden angle. Each petal takes a short turn into
// its lotus whorl, then bends into a ribbon or joins the outer orbit.
const petals = `
  uniform float time,story,rose,wind,lotus,nova,opening,flight;
  varying vec2 surface;
  varying vec3 viewPoint;
  varying float variation,layer;
  const float TAU=6.2831853;
  mat2 spin(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
  float turn(float d){return atan(sin(d),cos(d));}
  void main(){
    float i=float(gl_InstanceID), k=i/33., s=sin(i*73.28);
    float u=uv.x*2.-1., v=.5-.5*cos(uv.y*3.141593);
    #ifdef AURA
      u=0.;
      v=.85;
    #endif
    float wave=sin(time*.5+i*18.2);
    float arc=max(0.,sin(v*3.141593));
    float ga=i*2.399963;
    float release=smoothstep(.04+.25*k,.76+.24*k,rose);
    float rim=v*v*(1.-k);
    // The rose has a broad, rolled lip. Shape its corners separately
    // from the pointed tips of the lotus so the top never pinches closed.
    float sheet=pow(max(0.,sin(pow(v,1.24)*3.141593)),.42);
    float rounded=mix(sheet,1.,smoothstep(.73,.96,v));
    float lip=v+v*v*v*sheet*(.018*cos(u*5.+i)-.06*u*u);
    float cup=(.077*u*u+.027*cos(5.*u+s))*sheet+.028*wave;
    float width=(.26+.16*release-.13*k+.023*s)*sheet;
    float radial=mix(.04+.155*arc+.133*lip+.093*rim,
        .06+(.92-.69*k)*lip+.10*arc,release);
    float height=mix((.6+.21*k)*lip,(.49+.31*k)*lip+.19*arc-.48*rim*lip,release);
    vec3 bud=vec3(radial-cup*rounded*(1.-release),u*width+.08*s*sheet,
        height+cup*sheet*release+.051*s*v+.038*u*sheet);
    bud.xy=spin(.56*v+.12*s*sheet)*bud.xy;

    float row=i<16.?0.:(i<28.?1.:2.);
    float stepAngle=TAU/(row<.5?16.:(row<1.5?12.:6.));
    float lotusAngle=i*stepAngle+.45*row;
    vec3 lily=vec3(v*(1.05-.207*row),u*arc*(.25+.018*row),
      (.12+.155*row)*v+.16*arc+.23*cup+(.22*u*u-.08)*arc+.032*s*v);
    lily.xy=spin(.08*s*v)*lily.xy;
    vec3 p=mix(bud,lily,lotus);

    // A free petal rolls around its own axis as it travels through the gust.
    float drift=story*4.+time*.33;
    vec3 blown=vec3(v-.48,u*sheet*.38,.24*sheet*(1.-u*u)+.13*u*v);
    blown.xz=spin(ga+drift*.78)*blown.xz;
    blown.yz=spin(2.*s+drift)*blown.yz;
    blown.xy=spin(1.8*s+drift*.58)*blown.xy;
    blown*=.40+.22*(.5+.5*s);
    blown+=vec3(.31+1.87*k+.19*wave,.24*cos(i*17.),.89*s);
    p=mix(p,blown,wind);

    float ring=step(12.,i);
    float curl=v*(2.54+.25*wave-.37*flight);
    float blade=.123*pow(arc,.59)*u;
    vec3 ribbon=vec3(.76*sin(curl*.92),blade+.15*v*v,
      .38*sin(curl)-.54*v*v+.09*u*u*arc);
    vec3 orbit=vec3(.21*arc-.06,u*sheet*.10+.09*v*v,.55*(v-.45));
    orbit.yz=spin(i*1.71+time*.26)*orbit.yz;
    orbit.xz=spin(1.54*s+wave*.68)*orbit.xz;
    orbit+=vec3(1.32+.18*s+.09*wave,0.,.22*cos(i*27.+time*.38));
    // The near petals pass the lens first. The far ones spiral back into
    // their places around the blue flower as the view opens up.
    float loose=1.-smoothstep(.547,.717+.05*s,story-3.);
    ribbon.xz=spin(loose*(1.23+s))*ribbon.xz;
    ribbon+=loose*vec3(.49+.31*s,.41*sin(ga),.14*s);
    orbit+=loose*vec3(-.58+.28*s,.23*cos(ga),.38*s);
    p=mix(p,mix(ribbon,orbit,ring),nova);
    float novaAngle=TAU*i/(ring>.5?22.:12.);
    float a=ga+lotus*turn(lotusAngle-ga)+nova*turn(novaAngle-lotusAngle);
    a+=time*.043+.62*story+opening*.45+wind*(2.76+s*1.5);
    a+=ring*nova*.56*sin(time*.19)+.047*s;
    a+=loose*nova*(1.25+.5*s);
    p.xy=spin(a)*p.xy;
    surface=vec2(u,v);
    variation=s;
    layer=k;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    #ifdef AURA
      // Project a soft pool of light at each curled tip, without a blur pass.
      surface=uv*2.-1.;
      mv.xy+=surface*length(modelViewMatrix[0].xyz)*mix(.52,.35,ring);
    #endif
    viewPoint=mv.xyz;
    gl_Position=projectionMatrix*mv;
  }`

const aura = `
  varying vec2 surface;
  uniform float story,flight;
  void main(){
    float radius=length(surface);
    float light=(1.-smoothstep(.0,1.,radius))*exp(-3.1*radius);
    light*=smoothstep(3.54,3.62,story)*(.13+.48*flight);
    gl_FragColor=vec4(.58,.89,1.,.6)*light;
  }`

const silk = `
  uniform float rose,wind,lotus,nova,dive,opening,story,flight;
  varying vec2 surface;
  varying vec3 viewPoint;
  varying float variation,layer;
  void main(){
    float u=surface.x, v=surface.y;
    vec3 normal=normalize(cross(dFdx(viewPoint),dFdy(viewPoint)));
    float light=.47+.53*abs(dot(normal,normalize(vec3(-.46,.72,.52))));
    float side=1.-abs(normal.z);
    float line=u+.06*sin(v*5.+variation);
    float fibre=.018*sin(132.*line)+.021*sin(69.*line+v*3.);
    float crease=.5+.5*cos(line*6.-variation);
    float rim=.65*smoothstep(.965,1.,abs(u))+.76*smoothstep(.97,1.,v);
    float edge=pow(abs(u),4.);
    vec3 base=mix(vec3(.42,.012,.09),vec3(.98,.30,.45),v*.91+.17*variation+.18*crease);
    base=mix(base,mix(vec3(.98,.42,.57),vec3(.87,.07,.32),v*.9),lotus);
    vec3 col=base*(light+.11*crease+fibre+.13*side);
    col+=vec3(1.,.84,.72)*(.34*edge+.37*rim+.21*side*side+.26*smoothstep(.64,1.,v));
    col+=vec3(1.,.70,.40)*exp(-v*4.)*(.75+.55*layer)*rose*(1.-wind);
    vec3 ice=mix(vec3(.09,.32,.65),vec3(.57,.91,1.),.39*crease+.62*light+.15*variation);
    ice+=vec3(.64,.86,1.)*(.35*side+.52*rim+.38*edge+fibre+.18*opening);
    ice+=vec3(.31,.43,.57)*flight*(.08+.35*v+.35*side);
    col=mix(col,ice,nova);
    float quiet=pow(abs(cos(story*3.141593)),5.)*rose*(1.-nova);
    float outside=step(.35,layer)*nova;
    col*=1.-.29*quiet;
    gl_FragColor=vec4(col,(.97-.15*wind-.08*lotus-.29*outside)*(1.-.50*dive));
  }`

// Keep the curved stem upright as the head of the rose tilts to camera.
const stalk = `
  uniform float time;
  varying vec2 surface;
  varying float leaf,screenY;
  float bow(float t){return .10*sin(2.4*t)+.05*t*sin(.44*time);}
  void main(){
    float i=float(gl_InstanceID), u=uv.x*2.-1., v=uv.y;
    leaf=step(.5,i);
    surface=vec2(u,v);
    float d=v*3.25;
    vec3 p=vec3(bow(d)+u*.017,-d,-.04);
    if(i>.5){
      float side=i<1.5?-1.:1.;
      float y=.36+.38*i;
      float l=sin(3.141593*v);
      p=vec3(bow(y)+side*(.62*v+.06*l*u),-y+.23*v+.117*l+.118*l*u,.12*l*abs(u)-.07);
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    screenY=.5-.5*gl_Position.y/gl_Position.w;
  }`
const green = `
  varying vec2 surface;
  varying float leaf,screenY;
  uniform float story,portrait;
  void main(){
    float u=surface.x, v=surface.y;
    float line=.06*sin((v-.32*abs(u))*121.);
    float light=mix(.62-.31*u-.29*u*u,.48-.33*u+.14*v+line+.42*exp(-abs(u)*37.),leaf);
    float a=(1.-smoothstep(1.42,1.85,story))*mix(1.-smoothstep(.48,.98,v),1.,leaf);
    float limitY=.47+.28*pow(abs(sin(story*3.141593)),4.);
    a*=1.-portrait*smoothstep(limitY-.13,limitY,screenY);
    gl_FragColor=vec4(mix(vec3(.16,.11,.053),vec3(.66,.82,.28),light),a*.92);
  }`

// A short filament and a gold tip for every stamen, in a single draw.
const filaments = `
  uniform float time,nova,flight;
  varying float tip;
  varying vec2 endCap;
  void main(){
    float i=float(gl_InstanceID), a=2.39996*i+time*.07, v=uv.y;
    float seed=fract(i*.38197);
    float h=.16+.17*seed+.24*nova-.155*flight;
    tip=smoothstep(.86,.95,v);
    float u=(uv.x-.5)*(.004+.022*tip);
    endCap=vec2(uv.x*2.-1.,(v-.96)*25.);
    float r=(.07+.12*seed)+v*v*(.095+.043*sin(i*13.+time));
    vec3 p=vec3(cos(a)*r+sin(a)*u,sin(a)*r-cos(a)*u,v*h+.032*v*sin(a+time));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`
const pollen = `
  varying float tip;
  varying vec2 endCap;
  uniform float lotus,nova,flight;
  void main(){
    float point=1.-smoothstep(.6,1.,length(endCap));
    vec3 color=mix(vec3(1.,.65+.31*tip,.16+.56*tip),vec3(.79,.94,1.),nova);
    gl_FragColor=vec4(color,smoothstep(.82,1.,lotus)*(.46+.54*point)*
      (1.-.41*flight)*mix(1.,point,tip));
  }`

// One soft light on the flower, with a small expanding ring on opening.
// Everything uses the story's existing render target.
const glowPlane = `
  varying vec2 coord;
  void main(){
    coord=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const glow = `
  uniform float time,arrival,opening,rose,wind,lotus,nova,dive,flight;
  varying vec2 coord;
  void main(){
    vec2 p=coord;
    float r=length(p);
    float a=atan(p.y,p.x);
    float flash=sin(opening*3.14159);
    float breath=.96+.045*sin(time*1.8);
    float radial=.78+.16*sin(12.*a+r*5.-time*.56)+.06*sin(a*49.+time);
    float ring=exp(-abs(r-opening*.95)*155.)*flash;
    float star=exp(-abs(p.x)*190.-abs(p.y)*11.)+exp(-abs(p.y)*295.-abs(p.x)*5.);
    vec3 col=vec3(1.,.28,.16)*exp(-r*4.7)*radial*.62;
    col+=vec3(1.,.73,.43)*(exp(-r*15.)*1.23+.3*ring+star*.68);
    col+=vec3(1.,.96,.82)*exp(-r*35.)*2.45;
    col*=(1.-smoothstep(.68,.99,r))*arrival*breath*(.66+opening*.44+flash*.83);
    col*=rose*rose*(1.-wind*.77)*(.22+lotus*.28);
    float dist=length((p+vec2(0.,.085))*vec2(1.,1.85));
    float ripples=pow(max(0.,cos(49.*dist-time*1.4)),14.);
    col+=vec3(.52,.22,.26)*ripples*(1.-smoothstep(.38,1.,dist))*
      (1.-smoothstep(.85,.98,abs(p.y)))*smoothstep(.76,1.,lotus)*(1.-nova);
    vec3 ice=vec3(.20,.62,1.)*exp(-r*4.)*radial*1.5;
    ice+=vec3(.77,.92,1.)*(exp(-r*12.)*1.8+star*.62+ring*.5);
    ice=mix(ice,vec3(.25,.79,1.)*exp(-r*4.7)*1.54+vec3(.88,1.,1.)*exp(-r*11.),flight);
    col=mix(col,ice*(.67+.42*opening+flash*.88)*(1.-smoothstep(.6,.98,r)),nova);
    col+=vec3(1.,.71,.58)*dive*exp(-5.*r)*1.05*radial*(1.-nova);
    // A pale thread of light anchors the new bloom until the heart takes over.
    float thread=exp(-abs(p.x)*570.)*smoothstep(.0,.06,-p.y);
    col+=vec3(.42,.88,1.)*flight*(thread+.49*exp(-r*3.)*radial)*
      (1.-smoothstep(.56,.97,r));
    gl_FragColor=vec4(col,max(col.b,col.r)*.56);
  }`

// Stars drift outward in depth, with a gentle acceleration on arrival.
const moteVertex = `
  uniform float time,arrival,opening,ratio,nova,dive;
  varying float shine, hue;
  void main(){
    float i=float(gl_VertexID);
    float angle=i*2.399963 + .025*time + arrival*.38;
    float seed=fract(sin(i*12.72)*4671.92);
    float t=fract(seed+time*.016+nova*.37+opening*.18+dive*.08);
    float r=.04+t*t*3.8;
    float z=.36*sin(i+time*.24);
    vec3 p=vec3(cos(angle)*r,sin(angle)*r,z);
    shine=arrival*smoothstep(0.,.18,t)*(1.-smoothstep(.78,1.,t))*(.7+.3*cos(i*11.+time*1.4));
    hue=fract(i*.173);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=ratio*(1.6+pow(hue,6.)*7.+sin(opening*3.14159)*1.6);
  }`
const moteFragment = `
  uniform float nova;
  varying float shine,hue;
  void main(){
    vec2 p=abs(gl_PointCoord-.5)*2.;
    float radius=length(p);
    float glow=exp(-radius*3.)+.75*(1.-smoothstep(.05,.38,radius));
    if(hue>.92) glow+=exp(-min(p.x,p.y)*18.-radius*2.);
    vec3 spark=mix(vec3(1.,.31,.4),vec3(1.,.89,.56),hue);
    spark=mix(spark,vec3(.53,.71+.24*hue,1.),nova);
    gl_FragColor=vec4(spark*shine*glow,shine*glow*.62);
  }`
const light = {transparent:true,depthWrite:false,depthTest:false,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor}

export default function StoryBloom({route,w,h,position,reduced,opened}) {
  const root=useRef(null)
  const openedAt=useRef(null)
  const head=useRef(null)
  const stem=useRef(null)
  const glowRef=useRef(null)
  const tips=useRef(null)
  const threads=useRef(null)
  const count=route.mobile ? 590 : 1220
  const points=useMemo(()=>new Float32Array(count*3),[count])
  const uniforms=useMemo(()=>({
    rose:{value:0},wind:{value:0},lotus:{value:0},nova:{value:0},dive:{value:0},
    portrait:{value:0},story:{value:0},time:{value:0},arrival:{value:0},opening:{value:0},ratio:{value:1},flight:{value:0}
  }),[])
  const args=useMemo(()=>[{uniforms}],[uniforms])
  useFrame(({clock,gl,camera})=>{
    const p=position.current, now=clock.elapsedTime
    if(opened && openedAt.current===null) openedAt.current=now
    const pose=bloomPose(route,w,h,p,reduced)
    const {x,y,size,tilt,rose,wind,lotus,nova,dive,zoom,arrive}=pose
    // Approach along the camera axis. Compensate x/y for perspective so the
    // center stays under the vanishing point while the petal tips rush past.
    const distance=1/zoom
    root.current.position.set((x-w/2)*distance,(h/2-y)*distance,camera.position.z*(1-distance))
    root.current.scale.setScalar(size*distance)
    head.current.rotation.x=tilt
    stem.current.visible=p<1.85
    threads.current.visible=lotus>.82
    glowRef.current.visible=p>.05
    tips.current.visible=p>3.54
    uniforms.portrait.value=route.mobile ? 1 : 0
    uniforms.story.value=p
    uniforms.rose.value=rose
    uniforms.wind.value=wind
    uniforms.lotus.value=lotus
    uniforms.nova.value=nova
    uniforms.dive.value=dive
    uniforms.flight.value=nova*(1-arrive)
    uniforms.arrival.value=.53+.47*nova
    uniforms.time.value=reduced ? 0 : now
    uniforms.ratio.value=gl.getPixelRatio()
    uniforms.opening.value=opened ? nova*(reduced ? 1 : Math.min(1,(now-openedAt.current)/1.8)) : 0
  })
  return <group ref={root}>
    <instancedMesh ref={stem} args={[undefined,undefined,3]} renderOrder={-5} frustumCulled={false}>
      <planeGeometry args={[1,1,4,28]}/>
      <shaderMaterial args={args} vertexShader={stalk} fragmentShader={green}
        transparent depthWrite={false} side={T.DoubleSide} forceSinglePass/>
    </instancedMesh>
    <points renderOrder={-3} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[points,3]}/></bufferGeometry>
      <shaderMaterial args={args} vertexShader={moteVertex} fragmentShader={moteFragment} {...light}/>
    </points>
    <group ref={head}>
      <instancedMesh args={[undefined,undefined,34]} renderOrder={-2} frustumCulled={false}>
        <planeGeometry args={[1,1,route.mobile?12:16,24]}/>
        <shaderMaterial args={args} vertexShader={petals} fragmentShader={silk}
          transparent side={T.DoubleSide} forceSinglePass/>
      </instancedMesh>
      <instancedMesh ref={threads} args={[undefined,undefined,64]} renderOrder={-1} frustumCulled={false}>
        <planeGeometry args={[1,1,1,24]}/>
        <shaderMaterial args={args} vertexShader={filaments} fragmentShader={pollen}
          transparent depthWrite={false} side={T.DoubleSide} forceSinglePass/>
      </instancedMesh>
      <instancedMesh ref={tips} args={[undefined,undefined,34]} renderOrder={1} frustumCulled={false}>
        <planeGeometry/>
        <shaderMaterial args={args} defines={{AURA:1}} vertexShader={petals} fragmentShader={aura} {...light}/>
      </instancedMesh>
    </group>
    <mesh ref={glowRef} renderOrder={-1} frustumCulled={false}>
      <planeGeometry args={[3.6,3.6]}/>
      <shaderMaterial args={args} vertexShader={glowPlane} fragmentShader={glow} {...light}/>
    </mesh>
  </group>
}
