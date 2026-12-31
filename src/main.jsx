import React, { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HeroArt, Icon } from './Illustrations'
import { transportModes, searchModes } from './demo'
import { ProviderHandoff } from './ProviderHandoff'
import { readSearchLink } from './searchLinks'
import { InstallApp } from './InstallApp'
import { ProviderWorkspace } from './ProviderWorkspace'
import { TripWorkspace } from './TripWorkspace'
import { TravelTools, ReminderWatcher } from './TravelTools.jsx'
import { translate } from './language'
import './styles.css'
import './platform.css'
import './workspace.css'

const Globe=lazy(()=>import('./Globe'))
const RouteMap=lazy(()=>import('./RouteMap'))
class GlobeFallback extends React.Component {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?<HeroArt/>:this.props.children}
}
function DeferredRouteMap({query,status}){
  const host=useRef(null)
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    if(!('IntersectionObserver' in window)){setReady(true);return}
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){setReady(true);observer.disconnect()}
    },{rootMargin:'350px'})
    observer.observe(host.current)
    return()=>observer.disconnect()
  },[])
  return <div ref={host}>{ready?
    <Suspense fallback={<p className="map-placeholder" role="status">Loading journey map…</p>}><RouteMap query={query} status={status}/></Suspense>:
    <p className="map-placeholder">Journey map loads as you scroll.</p>}</div>
}

const modes=searchModes
const dateText=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const now=dateText(new Date())
const initial=readSearchLink(window.location.search,now)
const formatMoney=(n,c)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:c,maximumFractionDigits:2}).format(n)
async function api(path,body) {
  const response=await fetch('/api'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
  const data=await response.json()
  if(!response.ok)throw new Error(data.error||'Request failed.')
  return data
}
async function searchOffers(query){
  return api('/search',query)
}
function readBookings(){
  try {const b=JSON.parse(localStorage.getItem('roam-mobility-bookings')||'[]');return Array.isArray(b)?b:[]} catch{return []}
}
function Dialog({title,close,children}) {
  const ref=useRef(null)
  useEffect(()=>{const d=ref.current;d.showModal();return()=>{if(d.open)d.close()}},[])
  return <dialog ref={ref} className="modal" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="modal-inner"><div className="modal-head"><h2>{title}</h2><button className="icon-button" onClick={close} aria-label="Close"><Icon name="close"/></button></div>{children}</div>
  </dialog>
}
function Tracking({booking}) {
  const [data,setData]=useState(null),[error,setError]=useState('')
  useEffect(()=>{
    let active=true
    const refresh=()=>{
      if(booking.id.startsWith('offline-')){
        const progress=Math.min(1,Math.max(0,(Date.now()-booking.createdAt)/120000))
        setData({...booking,progress,status:progress>=1?'Completed':'Simulated en route'});return
      }
      api('/demo-bookings/'+booking.id).then(d=>{if(active){setData(d);setError('')}}).catch(e=>{if(active)setError(e.message)})
    }
    refresh();const timer=setInterval(refresh,3000)
    return()=>{active=false;clearInterval(timer)}
  },[booking.id])
  if(error)return <p className="empty">{error}</p>
  if(!data)return <p>Loading tracking…</p>
  return <div className="tracking"><div className="status-pill">Simulation · {data.status}</div>
    <h3>{data.origin} → {data.destination}</h3>
    <div className="route-track"><span className="route-marker" style={{left:'calc('+data.progress*100+'% - '+data.progress*28+'px)'}}><Icon name={data.mode} size={19}/></span></div>
    <div className="track-labels"><span>{data.origin}</span><span>{data.destination}</span></div>
    <p className="muted">Updates every 3 seconds. This route is simulated and does not represent a real vehicle location.</p>
  </div>
}
function TransitFeed(){
  const [feed,setFeed]=useState(null),[error,setError]=useState('')
  useEffect(()=>{
    let active=true
    const refresh=()=>api('/transit/vehicles').then(d=>{if(active){setFeed(d);setError('')}}).catch(e=>{if(active)setError(e.message)})
    refresh();const timer=setInterval(refresh,15000)
    return()=>{active=false;clearInterval(timer)}
  },[])
  if(error)return <div className="empty">{error} Configure a GTFS Realtime feed on the server to view actual vehicle positions.</div>
  if(!feed)return <p>Loading feed…</p>
  return <div><p className="muted">Feed updated {feed.feedTimestamp?new Date(feed.feedTimestamp*1000).toLocaleString():'time unavailable'} · Refreshes every 15 seconds</p>
    <div className="feed-list">{feed.vehicles.map(v=><div className="feed-row" key={v.id}><Icon name="train"/><div><strong>{v.id}</strong><p>{v.latitude.toFixed(4)}, {v.longitude.toFixed(4)}</p><small>{v.timestamp?new Date(v.timestamp*1000).toLocaleString():'Timestamp unavailable'}</small></div></div>)}</div>
    {!feed.vehicles.length&&<p>No vehicle positions in this feed.</p>}</div>
}
function PartnerTracking({id}){
  const [data,setData]=useState(null),[error,setError]=useState('')
  useEffect(()=>{
    let active=true
    const refresh=()=>api('/partner/tracking/'+id).then(d=>{if(active){setData(d);setError('')}}).catch(e=>{if(active)setError(e.message)})
    refresh();const timer=setInterval(refresh,15000)
    return()=>{active=false;clearInterval(timer)}
  },[id])
  if(error)return <p className="empty">{error}</p>
  if(!data)return <p>Loading provider status…</p>
  return <div className="tracking"><div className="status-pill">{data.status||'Status unavailable'}</div>
    {data.latitude!=null&&data.longitude!=null&&<p>Vehicle position {Number(data.latitude).toFixed(4)}, {Number(data.longitude).toFixed(4)}</p>}
    <p className="muted">{data.updatedAt?'Updated '+new Date(data.updatedAt).toLocaleString():'Provider status'} · Refreshes every 15 seconds</p></div>
}
function TestCheckout({offer,close,onDone}){
  const [passenger,setPassenger]=useState({given_name:'',family_name:'',born_on:'',email:'',phone_number:'',title:'mr',gender:'m'})
  const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
  async function submit(e){
    e.preventDefault();setBusy(true);setError('')
    try{const order=await api('/flight/test-booking',{offerId:offer.id,passenger,confirm:confirmed});onDone(order)}catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <form className="checkout" onSubmit={submit}><p className="muted">Duffel sandbox only. Use fictional passenger details. No real ticket is issued.</p>
    {['given_name','family_name','born_on','email','phone_number'].map(k=><label key={k}>{k.replaceAll('_',' ')}<input required type={k==='born_on'?'date':k==='email'?'email':'text'} value={passenger[k]} onChange={e=>setPassenger({...passenger,[k]:e.target.value})}/></label>)}
    <div className="budget-row"><label>Title<select value={passenger.title} onChange={e=>setPassenger({...passenger,title:e.target.value})}><option>mr</option><option>ms</option><option>mrs</option><option>miss</option><option>dr</option></select></label><label>Gender<select value={passenger.gender} onChange={e=>setPassenger({...passenger,gender:e.target.value})}><option>m</option><option>f</option></select></label></div>
    <label className="check"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Confirm sandbox order</label>
    {error&&<p role="alert" className="error">{error}</p>}<div className="result-tools"><button className="primary" disabled={busy}>{busy?'Creating…':'Create test order'}</button><button type="button" className="outline" onClick={close}>Cancel</button></div>
  </form>
}
function App(){
  const [lang,setLang]=useState(()=>{try{return localStorage.getItem('roam-language')==='hi'?'hi':'en'}catch{return 'en'}})
  const t=(key,fallback)=>translate(lang,key,fallback)
  const [form,setForm]=useState(initial),[query,setQuery]=useState(initial)
  const [offers,setOffers]=useState([]),[status,setStatus]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState('')
  const [bookings,setBookings]=useState(readBookings),[modal,setModal]=useState(null),[notice,setNotice]=useState('')
  const [sort,setSort]=useState('recommended')
  const [modeFilter,setModeFilter]=useState('all'),[limit,setLimit]=useState(9)
  const [unavailable,setUnavailable]=useState([]),[offline,setOffline]=useState(false)
  const requestId=useRef(0), resultsRef=useRef(null)
  useEffect(()=>{document.documentElement.lang=lang;try{localStorage.setItem('roam-language',lang)}catch{}},[lang])
  useEffect(()=>{
    api('/status').then(setStatus).catch(()=>{})
    const id=++requestId.current
    searchOffers(initial).then(d=>{if(id===requestId.current){setOffers(d.offers);setUnavailable(d.unavailable||[]);setOffline(Boolean(d.offline))}}).catch(e=>{if(id===requestId.current)setError(e.message)}).finally(()=>{if(id===requestId.current)setBusy(false)})
  },[])
  useEffect(()=>{try{localStorage.setItem('roam-mobility-bookings',JSON.stringify(bookings))}catch{}},[bookings])
  useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),4000);return()=>clearTimeout(t)},[notice])
  const update=(k,v)=>setForm(f=>({...f,[k]:v}))
  async function search(e){
    e.preventDefault()
    if(form.origin.trim().toLowerCase()===form.destination.trim().toLowerCase()){setError('Choose two different locations.');return}
    const id=++requestId.current
    setBusy(true);setError('');setOffers([]);setQuery({...form});setModeFilter('all');setLimit(9);setUnavailable([]);setOffline(false)
    try{const d=await searchOffers(form);if(id===requestId.current){setOffers(d.offers);setUnavailable(d.unavailable||[]);setOffline(Boolean(d.offline))}}catch(e){if(id===requestId.current)setError(e.message)}
    finally{if(id===requestId.current)setBusy(false)}
    resultsRef.current?.scrollIntoView({behavior:'smooth',block:'start'})
  }
  async function bookDemo(offer){
    setModal(m=>({...m,busy:true,error:''}))
    try{
      const request={mode:offer.mode,origin:offer.origin,destination:offer.destination,date:offer.date,travelers:offer.travelers}
      let b
      try{b=await api('/demo-bookings',request)}catch(e){
        if(!(e instanceof TypeError))throw e
        b={...request,id:'offline-'+crypto.randomUUID(),createdAt:Date.now(),source:'demo'}
      }
      setBookings(old=>[b,...old]);setModal({type:'track',booking:b});setNotice('Demo booking created.')
    }catch(e){setModal(m=>({...m,busy:false,error:e.message}))}
  }
  async function partnerCheckout(offer){
    setModal(m=>({...m,busy:true,error:''}))
    try{
      const session=await api('/partner/checkout',{offerId:offer.id,confirm:true})
      if(session.trackingId)setBookings(old=>[{id:session.trackingId,source:'partner',origin:offer.origin,destination:offer.destination,date:offer.date},...old])
      setModal({type:'handoff',session})
    }catch(e){setModal(m=>({...m,busy:false,error:e.message}))}
  }
  function selectMode(mode){update('mode',mode)}
  const sorted=offers.filter(o=>modeFilter==='all'||o.mode===modeFilter).sort((a,b)=>{
    if(sort==='fast')return (a.minutes??Infinity)-(b.minutes??Infinity)
    if(sort==='low'){
      if(a.source==='demo'&&b.source!=='demo')return 1
      if(b.source==='demo'&&a.source!=='demo')return -1
      return a.currency.localeCompare(b.currency)||a.price-b.price
    }
    return Number(a.source==='demo')-Number(b.source==='demo')
  })
  const sources=[...new Set(offers.map(o=>o.source))]
  const source=sources.length===1?sources[0]:sources.length?'mixed':null
  return <>
    <ReminderWatcher onNotice={setNotice}/>
    <header className="hub-header"><div className="container nav">
      <a className="brand" href="#top"><span className="brand-icon"><Icon name="compass" size={26}/></span>Roam<span className="brand-dot">.</span></a>
      <nav aria-label="Main navigation"><button className="nav-link active" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>{t('explore','Explore')}</button>
        <button className="nav-link" onClick={()=>setModal({type:'tools'})}>{t('planner','Trip planner')}</button>
        <button className="nav-link" onClick={()=>setModal({type:'bookings'})}>{t('journeys','My journeys')}</button>
        <button className="nav-link" onClick={()=>document.getElementById('providers')?.scrollIntoView({behavior:'smooth'})}>{t('providers','Providers')}</button>
        <button className="saved-button" onClick={()=>setModal({type:'feed'})}><Icon name="pin" size={17}/> {t('transit','Live transit')}</button>
        <button className="outline language-toggle" onClick={()=>setLang(lang==='hi'?'en':'hi')} aria-label={lang==='hi'?'Switch to English':'हिंदी में बदलें'}>{lang==='hi'?'English':'हिंदी'}</button><InstallApp/></nav>
    </div></header>
    <main id="top">
      <section className="hero hub-hero"><div className="hero-globe-wrap"><GlobeFallback><Suspense fallback={<HeroArt/>}><Globe/></Suspense></GlobeFallback></div>
        <div className="container hero-content"><div className="eyebrow"><span className="eyebrow-line"/> MOBILITY HUB</div>
          <h1>{t('heroA','Every journey,')}<br/><em>{t('heroB','one place.')}</em></h1><p>{t('heroText','Explore flights, rail, buses and city rides in one travel workspace.')}</p>
        </div>
      </section>
      <div className="container hub-container">
        <section className="search-panel" aria-label="Transport search">
          <div className="mode-tabs" role="group" aria-label="Transport type">{modes.map(([id,label])=><button key={id} type="button" className={'mode-tab '+(form.mode===id?'chosen':'')} aria-pressed={form.mode===id} onClick={()=>selectMode(id)}><Icon name={id} size={21}/>{t(id,label)}</button>)}</div>
          <form onSubmit={search}>
            <div className="route-fields">
              <label>{t('from','From')}<div className="input-icon"><Icon name="pin" size={18}/><input required maxLength="80" value={form.origin} onChange={e=>update('origin',e.target.value)} placeholder={t('origin','Origin city')}/></div></label>
              <button type="button" className="swap" aria-label="Swap origin and destination" onClick={()=>setForm(f=>({...f,origin:f.destination,destination:f.origin}))}>⇄</button>
              <label>{t('to','To')}<div className="input-icon"><Icon name="pin" size={18}/><input required maxLength="80" value={form.destination} onChange={e=>update('destination',e.target.value)} placeholder={t('destination','Destination city')}/></div></label>
              <label>{t('departure','Departure')}<input type="date" required min={now} value={form.date} onChange={e=>update('date',e.target.value)}/></label>
              <label>{t('travelers','Travelers')}<input type="number" required min="1" max="9" value={form.travelers} onChange={e=>update('travelers',Number(e.target.value))}/></label>
            </div>
            <div className="search-bottom"><span className="hint">{form.mode==='flight'&&status?.flight&&status.flight!=='demo'?'Use IATA airport codes for Duffel, such as DEL and BOM.':t('hint','Enter cities to explore routes and available providers.')}</span>
              <button className="primary" disabled={busy}><Icon name="search" size={18}/>{busy?t('searching','Searching…'):t('search','Search journeys')}</button></div>
          </form>
        </section>
        <DeferredRouteMap query={query} status={status}/>
        <section className="results hub-results" ref={resultsRef}>
          <div className="section-top"><div><div className="kicker">JOURNEY OPTIONS</div><h2>{query.origin} <span className="heading-arrow">→</span> {query.destination}</h2>
            <p>{busy?'Searching providers…':sorted.length+' options'} · {query.date} · {query.travelers} traveler{query.travelers===1?'':'s'}</p></div>
            <div className="result-tools">{query.mode==='all'&&<select aria-label="Filter transport" value={modeFilter} onChange={e=>{setModeFilter(e.target.value);setLimit(9)}}><option value="all">All modes</option>{transportModes.map(([m,l])=><option key={m} value={m}>{l}</option>)}</select>}
              <select aria-label="Sort results" value={sort} onChange={e=>setSort(e.target.value)}><option value="recommended">Recommended</option><option value="low">Price by currency</option><option value="fast">Shortest duration</option></select></div>
          </div>
          {offline&&<p className="empty">Offline mode · Showing sample journeys only.</p>}
          {unavailable.length>0&&<p className="empty">Some providers could not be reached: {unavailable.join(', ')}. Other results are shown.</p>}
          {!busy&&source&&<div className={'source-banner '+(source==='demo'||source==='mixed'?'demo':'')}><span className="source-dot"/>{source==='demo'?'Demo inventory · Prices and schedules are simulated':source==='mixed'?'Mixed sources · Check the label on each option':source==='duffel-test'?'Duffel sandbox · Test offers only':source==='partner'?'Partner inventory · Confirm availability at checkout':'Duffel live search · Availability may change'}</div>}
          {error&&<div className="empty error" role="alert">{error}</div>}
          {!busy&&!error&&!sorted.length&&<div className="empty">No live quotes are available for this search. Connected providers may be limited. Open a provider to check current availability and fares.</div>}
          {!busy&&<ProviderHandoff key={query.origin+'|'+query.destination+'|'+query.mode} query={query} status={status}/>}
          <div className="journey-list">{sorted.slice(0,limit).map((o,i)=><article className="journey-card" key={o.id}>
            <div className="journey-icon"><Icon name={o.mode} size={25}/></div>
            <div className="journey-info"><div className="journey-name"><h3>{o.provider}</h3>{i===0&&<span className="best">Option 1</span>}</div>
              <p>{o.origin} <span className="heading-arrow">→</span> {o.destination} · {o.minutes?o.minutes+' min':o.duration||'Duration varies'}</p>
              <span className="muted">{transportModes.find(([m])=>m===o.mode)?.[1]} · {o.source==='demo'?'Simulated service':o.source==='duffel-test'?'Sandbox flight':o.source==='partner'?'Partner quote':'Airline offer'}</span></div>
            <div className="journey-price"><small>Total estimate</small><strong>{formatMoney(o.price,o.currency)}</strong></div>
            <div className="journey-actions"><button className="outline" onClick={()=>setModal({type:'trips',offer:o})}>Add to trip</button>
            {o.source==='demo'?<button className="plan-button" onClick={()=>setModal({type:'book',offer:o})}>Try booking <Icon name="arrow" size={17}/></button>:
            o.source==='partner'?<button className="plan-button" onClick={()=>setModal({type:'partner',offer:o})}>Continue <Icon name="arrow" size={17}/></button>:
            o.source==='duffel-test'&&o.travelers===1?<button className="plan-button" onClick={()=>setModal({type:'checkout',offer:o})}>Test booking</button>:
            <span className="muted">Quote only</span>}</div>
          </article>)}</div>
          {sorted.length>limit&&<button className="outline load-more" onClick={()=>setLimit(n=>n+9)}>Show more options</button>}
        </section>
        <aside className="travel-assist"><div className="head-icon"><Icon name="compass"/></div><div><strong>Planning tip</strong><p>{source==='demo'?'These options are examples. Check the provider directory for actual fares, then save quotes to compare them.':sorted.length?'Compare the total price and duration before continuing to the provider.':'Try another date or transport type if no services are available.'}</p></div></aside>
        <ProviderWorkspace query={query} offers={offers}/>
      </div>
    </main>
    <footer><div className="container">Roam · Mobility Hub</div></footer>
    {notice&&<div className="toast" role="status">{notice}</div>}
    {modal?.type==='tools'&&<Dialog title={t('planner','Trip planner')} close={()=>setModal(null)}><TravelTools lang={lang} onNotice={setNotice} initialTab={modal.tab||'smart'}/></Dialog>}
    {modal?.type==='trips'&&<Dialog title="Trip planner" close={()=>setModal(null)}><TripWorkspace offer={modal.offer} onNotice={setNotice}/></Dialog>}
    {modal?.type==='book'&&<Dialog title="Try a demo booking" close={()=>setModal(null)}>
      <p className="muted">This creates a simulated journey. No ticket or payment is made.</p><h3>{modal.offer.origin} → {modal.offer.destination}</h3>
      <p>{modal.offer.provider} · {formatMoney(modal.offer.price,modal.offer.currency)}</p>
      {modal.error&&<p className="error">{modal.error}</p>}<div className="result-tools"><button className="primary" disabled={modal.busy} onClick={()=>bookDemo(modal.offer)}>{modal.busy?'Creating…':'Confirm demo booking'}</button></div>
    </Dialog>}
    {modal?.type==='track'&&<Dialog title="Journey tracking" close={()=>setModal(null)}><Tracking key={modal.booking.id} booking={modal.booking}/></Dialog>}
    {modal?.type==='partner'&&<Dialog title="Continue to partner" close={()=>setModal(null)}>
      <p>{modal.offer.provider} · {formatMoney(modal.offer.price,modal.offer.currency)}</p><p className="muted">Create a hosted checkout session. Review and complete any payment with the provider.</p>
      {modal.error&&<p className="error">{modal.error}</p>}<div className="result-tools"><button className="primary" disabled={modal.busy} onClick={()=>partnerCheckout(modal.offer)}>{modal.busy?'Preparing…':'Prepare checkout'}</button></div>
    </Dialog>}
    {modal?.type==='handoff'&&<Dialog title="Checkout session ready" close={()=>setModal(null)}>
      <p>Continue with the provider to review and complete the booking.</p><div className="result-tools">
      <a className="primary" href={modal.session.checkoutUrl} target="_blank" rel="noreferrer">Open provider checkout ↗</a>
      {modal.session.trackingId&&<button className="outline" onClick={()=>setModal({type:'partner-track',id:modal.session.trackingId})}>View status</button>}</div>
    </Dialog>}
    {modal?.type==='partner-track'&&<Dialog title="Provider tracking" close={()=>setModal(null)}><PartnerTracking id={modal.id}/></Dialog>}
    {modal?.type==='bookings'&&<Dialog title="My journeys" close={()=>setModal(null)}>
      <button className="outline" onClick={()=>setModal({type:'tools',tab:'wallet'})}>{t('wallet','Travel wallet')}</button>
      {!bookings.length?<div className="empty">Your demo journeys will appear here after a trial booking.</div>:
      <div className="plan-list">{bookings.map(b=><div className="plan-item" key={b.id}><strong>{b.origin} → {b.destination}</strong><p className="muted">{b.id} · {b.source==='partner'?'Partner session':'Demo'} · {b.date}</p>
        <div className="result-tools"><button className="outline" onClick={()=>setModal(b.source==='partner'?{type:'partner-track',id:b.id}:{type:'track',booking:b})}>Track</button><button className="text-button" onClick={()=>setBookings(old=>old.filter(x=>x.id!==b.id))}>Remove</button></div></div>)}</div>}
    </Dialog>}
    {modal?.type==='feed'&&<Dialog title="Live transit feed" close={()=>setModal(null)}><TransitFeed/></Dialog>}
    {modal?.type==='checkout'&&<Dialog title="Duffel test booking" close={()=>setModal(null)}><TestCheckout offer={modal.offer} close={()=>setModal(null)} onDone={order=>{setModal({type:'order',order});setNotice('Test order created.')}}/></Dialog>}
    {modal?.type==='order'&&<Dialog title="Test order created" close={()=>setModal(null)}><p>{modal.order.reference||modal.order.id}</p><p className="muted">Sandbox order only. No real ticket was issued.</p></Dialog>}
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
