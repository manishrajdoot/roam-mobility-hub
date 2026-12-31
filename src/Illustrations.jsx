import React, { useId } from 'react'

export function Icon({ name, size = 20, ...props }) {
  const paths = {
    all: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    metro: <><rect x="5" y="3" width="14" height="16" rx="5"/><path d="M5 11h14M9 15h.1m6 0h.1M8 19l-3 3m11-3 3 3"/></>,
    ferry: <><path d="m2 14 10-4 10 4-3 5H5Zm4-2V7h12v5M9 7V4h6v3M2 21q3-2 6 0t6 0 8 0"/></>,
    car: <><path d="m4 12 2-6h12l2 6M3 12h18v7H3Zm3 7v3m12-3v3M8 15h1m6 0h1"/></>,
    shuttle: <><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 12h18M8 6v6m8-6v6M6 19v3m12-3v3"/></>,
    flight: <path d="m22 3-7 9 2 8-2 1-4-7-5 4v3l-2 1-1-5-2-3 2-1 3 2 5-4-7-4 1-2 8 2 9-5Z"/>,
    train: <><rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 11h14M8 18l-3 4m11-4 3 4M9 15h.1m6 0h.1M9 6h6"/></>,
    bus: <><rect x="3" y="4" width="18" height="15" rx="3"/><path d="M3 12h18M8 4v8m8-8v8M6 19v3m12-3v3M7 16h1m8 0h1"/></>,
    taxi: <><path d="m4 12 2-6h12l2 6M3 12h18v7H3Zm3 7v3m12-3v3M8 15h1m6 0h1"/></>,
    bike: <><circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="m5 17 5-9 5 9H5m10 0 4-10h-4M8 8h4"/></>,
    compass: <><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/></>,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
    users: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/></>,
    bookmark: <path d="M6 4h12v17l-6-4-6 4Z"/>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
    arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
    sliders: <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="17" r="2" fill="currentColor"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    compare: <><rect x="3" y="5" width="7" height="14" rx="2"/><rect x="14" y="5" width="7" height="14" rx="2"/></>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/></>,
    mountain: <path d="m2 20 8-15 5 9 3-5 4 11Zm5-9 3 2 3-2"/>,
    food: <><path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18m10-18c-4 4-4 9 0 10v8m0-18v10"/></>,
    museum: <><path d="m2 9 10-6 10 6ZM4 20h16M6 11v7m6-7v7m6-7v7"/></>,
    shopping: <><path d="M4 8h16l-1 13H5Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></>,
    leaf: <><path d="M20 3C8 3 3 8 5 15s15 7 15-12Z"/><path d="M3 21 15 9"/></>
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name] || paths.compass}</svg>
}

export function HeroArt() {
  const id = 'art' + useId().replace(/[^a-zA-Z0-9]/g, '')
  return <svg className="hero-art" viewBox="0 0 650 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id={id+'sky'} x2="0" y2="1"><stop stopColor="#a6d8c4"/><stop offset="1" stopColor="#e5e5bb"/></linearGradient>
      <linearGradient id={id+'hill'} x2="0.9" y2="1"><stop stopColor="#508c79"/><stop offset="1" stopColor="#173f38"/></linearGradient>
      <pattern id={id+'grain'} width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".6" fill="#204d40" opacity=".18"/></pattern>
    </defs>
    <rect width="650" height="320" fill={'url(#'+id+'sky)'}/>
    <circle cx="498" cy="70" r="43" fill="#f6c776"/>
    <path d="M0 216 105 93 165 158 259 52 380 184 438 112 572 208 650 145V320H0Z" fill="#8eafa1"/>
    <path d="m193 128 66-76 72 79-53-25-20 13-15-27zM65 141l40-48 44 48-40-15-17 16z" fill="#e9edcf"/>
    <path d="M0 250 117 160 205 210 313 121 390 199 478 143 650 229V320H0Z" fill="#659985"/>
    <path d="M0 274Q80 213 177 232T345 212Q425 167 500 209T650 203V320H0Z" fill={'url(#'+id+'hill)'}/>
    <path d="M0 295Q120 236 232 265T440 249Q544 214 650 252V320H0Z" fill="#244f44"/>
    <path d="M242 320Q288 285 369 282T449 252Q442 277 388 292T337 320Z" fill="#a9c6ac"/>
    <g fill="#183f35">{Array.from({length:24},(_,i)=>{let x=i*31-12,y=260+Math.sin(i*2.2)*12;return <path key={i} d={`M${x} ${y} l9 -26 9 26 h-6 v9 h-5 v-9Z`}/>})}</g>
    <rect width="650" height="320" fill={'url(#'+id+'grain)'}/>
    <path d="M333 71q45-36 92-13" stroke="#376c59" strokeWidth="2" strokeDasharray="5 6" fill="none"/>
    <path d="m427 55 15 2-12 8 2-5-7-1Z" fill="#376c59"/>
  </svg>
}

export function Scene({ place }) {
  const id = 'scene' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const [sky, mid, deep] = place.colors
  const city = place.scene === 'city'
  return <svg className="scene" viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label={place.name+' landscape illustration'}>
    <defs><linearGradient id={id+'s'} x2="0" y2="1"><stop stopColor={sky}/><stop offset="1" stopColor="#f5e9cf"/></linearGradient></defs>
    <rect width="400" height="180" fill={'url(#'+id+'s)'}/><circle cx="330" cy="39" r="23" fill="#ffe7ae"/>
    {city ? <>
      <path d="M0 136Q100 102 207 128T400 108V180H0Z" fill={mid}/>
      {Array.from({length:15},(_,i)=>{const x=i*29-7,h=25+(i*17%55);return <g key={i}><rect x={x} y={151-h} width="25" height={h} rx="1" fill={deep}/><path d={`M${x+5} ${157-h}v10 m7 -10v10 m7 -10v10`} stroke={sky} strokeWidth="2" opacity=".7"/></g>})}
      <path d="M0 161q100-17 205-5t195-9v33H0Z" fill={deep}/>
    </> : place.scene === 'mountain' ? <>
      <path d="M0 158 99 36 163 112 250 22 400 157Z" fill={mid}/>
      <path d="m65 78 34-42 35 42-31-15z m146-16 39-40 44 40-44-20z" fill="#f4f1dd"/>
      <path d="M0 150q110-50 200 0t200-29v59H0Z" fill={deep}/>
    </> : <>
      <path d="M0 101q100-18 200 0t200-8v87H0Z" fill={mid}/>
      <path d="M0 166q135-45 250-20t150-8v42H0Z" fill="#e9c994"/>
      <path d="M36 163q23-53 14-94l7-2q15 49-13 96Z" fill={deep}/>
      <path d="M54 71Q17 45 0 79q29-14 54-4 30-28 61 3-33-11-61-3Z" fill={deep}/>
      <path d="M170 116h43m35 11h56m32-17h34" stroke="#e2eee0" strokeWidth="2" opacity=".7"/>
    </>}
  </svg>
}
