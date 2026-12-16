import React, { useEffect, useState } from 'react'

function Glaze({ id, colors, vertical=false }) {
  return <linearGradient id={id} x2={vertical?0:1} y2={vertical?1:0}>
    {colors.map((color,i)=><stop key={i} offset={i/(colors.length-1)} stopColor={color}/>)}
  </linearGradient>
}

function Candle({ x, y, lit, blowing, delay }) {
  return <g transform={`translate(${x} ${y})`} style={{'--delay': delay + 'ms'}}>
    <path d="M0 -90v15" stroke="#482627" strokeWidth="3"/>
    <rect x="-7" y="-79" width="14" height="80" rx="4" fill="url(#wax)"/>
    {[0,1,2,3,4].map(i=><path d={`M-7 ${-63+i*14}l14 -10`} key={i} stroke="#e8626c" strokeWidth="4" opacity=".85"/>)}
    {lit && <g className="flame">
      <circle cy="-100" r="62" fill="url(#fire)"/>
      <path d="M0 -84Q-17 -88 1 -120Q16 -86 0 -84Z" fill="#ffb025"/>
      <path d="M0 -84Q-10 -88 1 -108Q10 -86 0 -84Z" fill="#fffde6"/>
    </g>}
    {blowing && <path className="smoke" d="M0 -89 C0 -104 26 -101 23 -117 S0 -139 38 -152"
      strokeWidth="4" strokeLinecap="round" stroke="#fff5e0" fill="none" pathLength="1"/>}
  </g>
}

// The two ends of the curved crust move as the slice turns. Project the
// layered face, frosting and toppings from the same points so they stay joined.
function ServedSlice({ reduced }) {
  const [turn,setTurn] = useState(0)
  useEffect(() => {
    if (reduced) return
    let frame, start
    function animate(now) {
      start ??= now
      const t = Math.min(1,Math.max(0,(now-start-370)/850))
      setTurn(t*t*(3-2*t))
      if (t<1) frame=requestAnimationFrame(animate)
    }
    frame=requestAnimationFrame(animate)
    return ()=>cancelAnimationFrame(frame)
  },[reduced])

  const t = reduced ? 1 : turn
  const ax=161+13*t, ay=9-39*t
  const bx=28+132*t, by=49-15*t
  const cx=160+66*t, cy=43-30*t
  // Only extrude the near side of the crust. Split the quadratic where
  // it reaches its rightmost point, just before it turns out of sight.
  const u=Math.min(1,(cx-bx)/(2*cx-ax-bx))
  const qx=bx+(cx-bx)*u, qy=by+(cy-by)*u
  const ex=qx*(1-u)+(cx*(1-u)+ax*u)*u
  const ey=qy*(1-u)+(cy*(1-u)+ay*u)*u
  const edge = (offset,height) =>
    `M${bx} ${by+offset}Q${qx} ${qy+offset} ${ex} ${ey+offset}v${height}Q${qx} ${qy+offset+height} ${bx} ${by+offset+height}Z`
  const berryX=98+t*34
  const berryY=19-t*18
  return <>
    <g className="dessert-plate">
      <ellipse cx="250" cy="374" rx="208" ry="55" fill="url(#dish)"/>
      <ellipse cx="250" cy="368" rx="208" ry="54" fill="#ffecd0"/>
      <ellipse cx="250" cy="369" rx="189" ry="45" stroke="#e9af76" strokeWidth="3" fill="#ffdab0"/>
      <path d="M85 336Q59 360 114 367L332 401Q411 384 412 337Z" fill="#933d3f" opacity=".28"/>
      <path d="M68 366Q96 400 206 406" fill="none" stroke="#fff6dd" strokeWidth="3"/>
    </g>
    <g className="slice">
      <path d={edge(0,141)} fill="url(#sponge)"/>
      {[49,93].map(y=><path key={y} d={edge(y,13)} fill="url(#cream)"/>)}
      <path d={edge(-1,24)} fill="url(#icing)"/>
      <g transform={`matrix(${bx/160} ${by/160} 0 1 0 0)`}>
        <rect width="161" height="141" fill="url(#crumb)"/>
        {[0,1,2].map(layer=><g key={layer} transform={`translate(0 ${layer*44})`}>
          <rect y="15" width="161" height="4" fill="#a63847" opacity=".45"/>
          {Array.from({length:44},(_,i)=><circle key={i} cx={4+(i*73+layer*49)%153} cy={21+((i+3)*13+layer*5)%26+i%6*.47}
            r={.42+(i*7%9)*.14} fill={i%3===0?'#ffeabb':'#8a162e'} opacity=".26"/>)}
          {layer!==2 && <>
            <path d="M0 46q26-4 44 0t43 0t36 0t38 0v12H0Z" fill="#c73752"/>
            <rect y="50" width="161" height="12" fill="url(#filling)"/>
          </>}
        </g>)}
        <path d="M0 0H161V23Q154 31 147 22T127 18Q106 25 99 19T75 19Q57 24 43 17T21 22Q9 36 0 21Z" fill="url(#filling)"/>
      </g>
      <path d={`M0 0L${ax} ${ay}Q${cx} ${cy} ${bx} ${by}Z`} fill="#fff1ce" stroke="#fff1ce" strokeLinejoin="round" strokeWidth="1.6"/>
      <g transform={`translate(${berryX} ${berryY})`}>
        <g opacity={t}>
          <ellipse cy="8" rx="37" ry="9" fill="#efbf8a"/>
          <path d="M-34 7C-48-4-17-6-24-16C-12-10-8-19 2-20C21-21 17-7 30-6Q47 15 16 12Q7 17-10 12Q-26 16-34 7Z" fill="url(#icing)"/>
          <path d="M-27 3Q-16-5-17-11M24 6Q28-3 14-9" stroke="#fffde9" strokeWidth="4" fill="none" strokeLinecap="round"/>
        </g>
        <use href="#cherry" transform={`translate(0 ${-13*t}) scale(${1+.27*t})`}/>
      </g>
    </g>
  </>
}

export function BirthdayCake({lit,cut,blowing,reduced}) {
  const fruit = <g id="cherry">
    <path d="M-1 -8Q-4 -26 14 -35" stroke="#7c3831" strokeWidth="2.8" fill="none"/>
    <circle r="15" fill="url(#berry)"/>
    <ellipse cx="-5" cy="-6" rx="5" ry="3" fill="#ffc5b8" transform="rotate(-20)" />
  </g>
  return <svg className={'birthday-cake'+(cut?' cut':'')+(blowing?' blowing':'')} aria-hidden="true" viewBox="0 0 500 445">
    <defs>
      <Glaze id="cream" colors={['#d17572','#ffd3b8','#fff3d3','#ffc9a7','#b85451']}/>
      <Glaze id="icing" colors={['#ffb89a','#fff6db','#fff1d4','#fdd5af','#ef9982']}/>
      <Glaze id="sponge" colors={['#ac4255','#ff9c9a','#ffb293','#e87776','#ad3540']}/>
      <Glaze id="crumb" colors={['#e87a71','#ffaf8f','#fa9d88','#ee7c71']}/>
      <Glaze id="filling" vertical colors={['#fff9dd','#ffeac4','#f4ae87']}/>
      <Glaze id="wax" colors={['#bf604d','#fffce8','#ffcea1']}/>
      <Glaze id="inside" colors={['#a4494a','#ffb990']}/>
      <Glaze id="dish" colors={['#f2a76c','#fff8cd','#d99660','#fce7a8','#a75234']}/>
      <radialGradient id="berry" cx=".36" cy=".32" r=".65">
        <stop stopColor="#ff8a72"/><stop offset=".45" stopColor="#e02d48"/><stop offset="1" stopColor="#760e2d"/>
      </radialGradient>
      <radialGradient id="fire">
        <stop stopColor="#fffceb"/><stop offset=".2" stopColor="#ffdf68" stopOpacity=".86"/>
        <stop offset="1" stopColor="#ff9022" stopOpacity="0"/>
      </radialGradient>
      {fruit}
      <clipPath id="rest"><path d="M0 0H500V192L235 183L276 400H0Z"/></clipPath>
    </defs>
    <g className="whole-cake">
    <ellipse cx="237" cy="343" rx="205" ry="64" fill="url(#dish)"/>
    <ellipse cx="237" cy="337" rx="204" ry="61" fill="#ffe2b2"/>
    <ellipse cx="237" cy="334" rx="190" ry="56" fill="#cc8161"/>
    <path d="M235 183L397 192V333L235 340Z" fill="url(#inside)"/>
    {[0,55,106].map(i=><path d={`M235 ${197+i}l160 4`} stroke="#ffdfb2" strokeWidth="13" key={i}/>)}
    <g clipPath={cut ? "url(#rest)" : undefined}>
      <path id="body" d="M73 183h324v144a162 48 0 0 1-324 0Z" fill="url(#sponge)"/>
      {[0,52,92].map(i=><path key={i} d={`M73 ${233+i}a162 48 0 0 0 324 0`} fill="none" stroke="url(#cream)" strokeWidth="16"/>)}
      <path fill="url(#icing)" d="M73 182h324v51q-5 16-14 7q-7-16-18-6q-13 45-26 17q-9-28-25-3q-4 48-22 33q-3-3-5-18q-4-23-25-11q-17 17-31 5q-20-22-30 16q-17 37-26-10q-1-23-19-16q-20 16-30-6q-17-28-23 10q-11 24-17-7q2-36-13-24Z"/>
      <ellipse cx="235" cy="183" rx="162" ry="50" fill="#fff1ce"/>
    </g>
    {!cut && <use href="#cherry" x="333" y="202"/>}
    <use href="#cherry" x="110" y="180"/>
    <use href="#cherry" x="290" y="154"/>
    <use href="#cherry" x="167" y="209"/>
    <use href="#cherry" x="223" y="217"/>
    <Candle x={163} y={175} lit={lit} blowing={blowing} delay={150}/>
    <Candle x={229} y={154} lit={lit} blowing={blowing} delay={280}/>
    <Candle x={302} y={181} lit={lit} blowing={blowing} delay={410}/>
    {blowing && <g className="breeze" fill="none" strokeLinecap="round" stroke="#fff7db">
      <path pathLength="1" d="M-8 73 Q78 34 180 61 T340 62 C403 42 377 8 354 25 Q342 36 357 45"/>
      <path pathLength="1" d="M-5 95 Q65 61 153 77 T321 81 Q359 77 415 56"/>
      <path pathLength="1" d="M32 110 Q87 83 157 95 T282 101 C330 88 369 98 367 117 Q364 130 346 120"/>
    </g>}
    </g>
    {cut && <ServedSlice reduced={reduced}/>}
  </svg>
}

export function InstantCamera() {
  return <svg viewBox="0 0 360 285" className="camera-art" aria-hidden="true">
    <defs>
      <radialGradient id="light-burst">
        <stop stopColor="white"/><stop offset=".16" stopColor="#fffdeb" stopOpacity=".98"/>
        <stop offset=".49" stopColor="#ffe8b1" stopOpacity=".46"/>
        <stop offset="1" stopColor="#fff1d9" stopOpacity="0"/>
      </radialGradient>
      <Glaze id="shell" vertical colors={['#fffbee','#fcddbd','#dfaa8e','#ad7366']}/>
      <Glaze id="leather" vertical colors={['#ea958e','#be5a69','#913450']}/>
      <Glaze id="chrome" colors={['#a36356','#ffebcd','#db9d80','#ffe4c3','#b96859']}/>
      <Glaze id="glass" vertical colors={['#a56486','#42263d','#100f26','#574264']}/>
      <radialGradient id="lens" cx=".7" cy=".8"><stop stopColor="#51254c"/><stop offset=".55" stopColor="#24132c"/><stop offset="1" stopColor="#100c19"/></radialGradient>
    </defs>
    <rect x="38" y="32" width="284" height="82" rx="20" fill="url(#shell)"/>
    <rect x="60" y="41" width="240" height="10" rx="5" fill="#5b3541"/>
    <rect x="27" y="59" width="306" height="202" rx="24" fill="url(#shell)" stroke="#ffdfb6" strokeWidth="2"/>
    <path d="M27 123H333V220H27Z" fill="url(#leather)"/>
    <rect x="249" y="74" width="61" height="34" rx="7" fill="#906355" stroke="#fffcda" strokeWidth="4"/>
    <rect x="253" y="78" width="53" height="26" rx="4" fill="#ffeccb"/>
    {Array.from({length:9},(_,i)=><path key={i} d={`M${256+i*5.9} 78v26`} stroke="#dca984" strokeWidth="1.5"/>)}
    <circle cx="71" cy="95" r="18" fill="url(#chrome)"/>
    <circle cx="71" cy="95" r="13" fill="#a62744"/>
    <circle cx="71" cy="93" r="12" fill="url(#leather)"/>
    <circle cx="180" cy="166" r="78" fill="#6c293d" opacity=".4"/>
    <circle cx="180" cy="159" r="78" fill="url(#chrome)"/>
    <circle cx="180" cy="159" r="69" fill="#291827"/>
    <circle cx="180" cy="159" r="64" fill="none" stroke="#947075" strokeDasharray="1 4" strokeWidth="4"/>
    <circle cx="180" cy="159" r="54" fill="url(#glass)" stroke="#110b18" strokeWidth="7"/>
    <circle cx="180" cy="159" r="37" fill="url(#lens)" stroke="#2e2136" strokeWidth="2"/>
    <ellipse cx="163" cy="134" rx="17" ry="10" fill="#ffefeb" opacity=".53" transform="rotate(-32 163 134)"/>
    <circle cx="201" cy="182" r="5" fill="#ffbdd2" opacity=".5"/>
    <path d="M288 187C252 163 280 148 288 164C298 148 325 164 288 187" fill="#ffd6b2"/>
    <g className="flash">
      <circle cx="279" cy="91" r="195" fill="url(#light-burst)"/>
      <path d="M279 -35Q282 86 420 91Q283 95 279 217Q276 96 138 91Q276 86 279 -35" fill="#fff"/>
    </g>
  </svg>
}

export function Present() {
  return <svg aria-hidden="true" viewBox="0 0 280 230">
    <defs>
      <Glaze id="box" colors={['#ac344c','#f99c93','#f88a89','#b63656']}/>
      <Glaze id="silk" colors={['#c27938','#ffefb1','#ffce88','#df843f']}/>
    </defs>
    <rect x="35" y="89" width="210" height="134" rx="7" fill="url(#box)"/>
    <rect x="119" y="105" width="42" height="118" fill="url(#silk)"/>
    <path d="M35 110H245V131L35 118Z" fill="#761d37" opacity=".42"/>
    <g className="lid">
      <path d="M141 77C49 75 51 16 83 24Q116 28 141 77Q186 7 212 31Q236 70 141 77Z" fill="#94233e" stroke="url(#silk)" strokeWidth="14"/>
      <rect x="24" y="74" width="232" height="42" rx="5" fill="url(#box)" stroke="#ffbca0"/>
      <rect x="117" y="74" width="46" height="42" fill="url(#silk)"/>
      <path d="M141 63Q93 71 74 155L94 145L106 164Q107 107 141 63Q172 82 180 144L195 128L215 137Q194 70 141 63Z" fill="url(#silk)"/>
      <rect x="122" y="55" width="36" height="25" rx="9" fill="url(#silk)"/>
    </g>
  </svg>
}
