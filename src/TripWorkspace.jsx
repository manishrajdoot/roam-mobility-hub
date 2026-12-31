import React, { useEffect, useState } from 'react'
import { transportModes } from './demo'
import { Icon } from './Illustrations'

const storage='roam-trip-plans-v1'
const currencies=['INR','USD','EUR','GBP','AED','SGD']
const id=()=>crypto.randomUUID()
function read(){
  try{const value=JSON.parse(localStorage.getItem(storage)||'[]');return Array.isArray(value)?value:[]}catch{return []}
}
function totals(legs){
  const sum={}
  for(const leg of legs)if(leg.price!=null&&/^[A-Z]{3}$/.test(leg.currency))sum[leg.currency]=(sum[leg.currency]||0)+Number(leg.price)
  return Object.entries(sum)
}
function format(n,c){return new Intl.NumberFormat('en',{style:'currency',currency:c,maximumFractionDigits:2}).format(n)}
function download(name,content,type){
  const url=URL.createObjectURL(new Blob([content],{type}))
  const a=document.createElement('a');a.href=url;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function toLeg(offer){
  return {id:id(),mode:offer.mode,origin:offer.origin,destination:offer.destination,date:offer.date,
    provider:offer.provider,price:offer.price,currency:offer.currency,source:offer.source}
}
export function TripWorkspace({offer,onNotice}){
  const [trips,setTrips]=useState(read),[selected,setSelected]=useState(null)
  const [pending,setPending]=useState(offer||null),[target,setTarget]=useState('new')
  const [title,setTitle]=useState(offer?offer.origin+' to '+offer.destination:'')
  const [manual,setManual]=useState(false),[leg,setLeg]=useState({mode:'train',origin:'',destination:'',date:'',provider:'',price:'',currency:'INR'})
  const [error,setError]=useState('')
  const trip=trips.find(t=>t.id===selected)
  useEffect(()=>{try{localStorage.setItem(storage,JSON.stringify(trips))}catch{setError('Device storage is unavailable. Changes will last for this session.')}},[trips])
  function create(e){
    e.preventDefault()
    if(target!=='new'&&pending){
      setTrips(old=>old.map(t=>t.id===target?{...t,legs:[...t.legs,toLeg(pending)]}:t))
      setSelected(target)
    }else{
      if(!title.trim())return
      const t={id:id(),title:title.trim(),notes:'',legs:pending?[toLeg(pending)]:[]}
      setTrips(old=>[t,...old]);setSelected(t.id)
    }
    setPending(null);setTitle('');setTarget('new');onNotice('Trip plan saved.')
  }
  function updateTrip(changes){
    setTrips(old=>old.map(t=>t.id===selected?{...t,...changes}:t))
  }
  function addLeg(e){
    e.preventDefault()
    if(!leg.origin.trim()||!leg.destination.trim()||leg.origin.trim()===leg.destination.trim()){setError('Enter two different locations.');return}
    updateTrip({legs:[...trip.legs,{...leg,id:id(),origin:leg.origin.trim(),destination:leg.destination.trim(),price:leg.price===''?null:Number(leg.price),source:'manual'}]})
    setLeg({mode:'train',origin:'',destination:'',date:'',provider:'',price:'',currency:'INR'});setManual(false);setError('')
  }
  function exportText(){
    const lines=[trip.title,'',...trip.legs.map((l,i)=>`${i+1}. ${l.date} · ${l.origin} → ${l.destination} · ${l.provider||l.mode}${l.price!=null?' · '+format(l.price,l.currency):''}${l.source==='demo'?' (demo estimate)':''}`),'',...totals(trip.legs).map(([c,n])=>'Total '+c+': '+format(n,c)),'','Notes',trip.notes]
    download('roam-trip.txt',lines.join('\n'),'text/plain;charset=utf-8')
  }
  function backup(){
    download('roam-trips.json',JSON.stringify({version:1,trips},null,2),'application/json')
  }
  async function restore(e){
    const file=e.target.files?.[0]
    e.target.value=''
    if(!file)return
    try{
      if(file.size>256000)throw new Error('Choose a backup smaller than 256 KB.')
      const data=JSON.parse(await file.text())
      if(data.version!==1||!Array.isArray(data.trips)||data.trips.length>100)throw new Error('This is not a supported Roam backup.')
      const restored=data.trips.map(t=>{
        if(typeof t.title!=='string'||!t.title.trim()||!Array.isArray(t.legs)||t.legs.length>100)throw new Error('The backup contains an invalid trip.')
        return {id:id(),title:t.title.slice(0,100),notes:String(t.notes||'').slice(0,10000),legs:t.legs.map(l=>{
          if(!transportModes.some(([m])=>m===l.mode)||typeof l.origin!=='string'||typeof l.destination!=='string'||!/^[A-Z]{3}$/.test(l.currency||'INR'))throw new Error('The backup contains an invalid leg.')
          const price=l.price==null?null:Number(l.price)
          if(price!==null&&(!Number.isFinite(price)||price<0))throw new Error('The backup contains an invalid price.')
          return {id:id(),mode:l.mode,origin:l.origin.slice(0,80),destination:l.destination.slice(0,80),date:String(l.date||'').slice(0,10),
            provider:String(l.provider||'').slice(0,80),price,currency:l.currency||'INR',source:['demo','manual','partner','duffel-test','duffel-live'].includes(l.source)?l.source:'manual'}
        })}
      })
      setTrips(old=>[...restored,...old]);setError('');onNotice('Trip backup imported.')
    }catch(err){setError(err.message||'Could not read the backup.')}
  }
  return <div className="trip-workspace">
    <p className="muted">Plan and organize journeys on this device. Saved legs do not reserve tickets.</p>
    {error&&<p className="error" role="alert">{error}</p>}
    {(pending||!trip)&&<form className="trip-create" onSubmit={create}>
      {pending&&<p className="status-pill">Adding {pending.origin} → {pending.destination}</p>}
      {pending&&trips.length>0&&<label>Trip<select value={target} onChange={e=>setTarget(e.target.value)}><option value="new">Create a new trip</option>{trips.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label>}
      {target==='new'&&<label>Trip name<input required maxLength="100" value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Winter city break"/></label>}
      <button className="primary">{pending?'Add to trip':'Create trip'}</button>
    </form>}
    {trips.length>0&&<div className="trip-switch"><label>Open trip<select value={selected||''} onChange={e=>{setSelected(e.target.value);setManual(false);setPending(null)}}>
      <option value="" disabled>Choose a trip</option>{trips.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label></div>}
    {trip&&<div className="trip-detail">
      <label>Trip name<input maxLength="100" value={trip.title} onChange={e=>updateTrip({title:e.target.value})}/></label>
      <h3>Journey legs</h3>
      {!trip.legs.length&&<p className="empty">No legs yet. Add a search result or enter one manually.</p>}
      {trip.legs.map(l=><div className="trip-leg" key={l.id}><span className="directory-icon"><Icon name={l.mode}/></span>
        <div><strong>{l.origin} → {l.destination}</strong><small>{l.date} · {l.provider||l.mode} · {l.source==='demo'?'Demo estimate':l.source==='duffel-test'?'Sandbox quote':l.source==='manual'?'Manual':'Provider quote'}</small>
          {l.price!=null&&<span>{format(l.price,l.currency)}</span>}</div>
        <button className="text-button" onClick={()=>updateTrip({legs:trip.legs.filter(x=>x.id!==l.id)})}>Remove</button>
      </div>)}
      {totals(trip.legs).map(([c,n])=><p className="trip-total" key={c}>Planned total · {format(n,c)}</p>)}
      {manual?<form className="trip-create" onSubmit={addLeg}>
        <div className="directory-filters">
          <label>Mode<select value={leg.mode} onChange={e=>setLeg({...leg,mode:e.target.value})}>{transportModes.map(([m,label])=><option key={m} value={m}>{label}</option>)}</select></label>
          {['origin','destination','date','provider','price'].map(k=><label key={k}>{k}<input type={k==='date'?'date':k==='price'?'number':'text'} required={['origin','destination','date'].includes(k)} min={k==='price'?'0':undefined} step={k==='price'?'.01':undefined} value={leg[k]} onChange={e=>setLeg({...leg,[k]:e.target.value})}/></label>)}
          <label>Currency<select value={leg.currency} onChange={e=>setLeg({...leg,currency:e.target.value})}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
        </div><div className="result-tools"><button className="primary">Add leg</button><button type="button" className="outline" onClick={()=>setManual(false)}>Cancel</button></div>
      </form>:<button className="outline" onClick={()=>setManual(true)}>+ Add a leg</button>}
      <label>Trip notes<textarea rows="4" value={trip.notes} onChange={e=>updateTrip({notes:e.target.value})} placeholder="Accommodation, reminders and plans"/></label>
      <div className="result-tools"><button className="outline" onClick={exportText}>Export itinerary</button>
        <button className="text-button" onClick={()=>{setTrips(old=>old.filter(t=>t.id!==trip.id));setSelected(null)}}>Remove trip</button></div>
    </div>}
    <div className="backup-actions"><button className="outline" onClick={backup} disabled={!trips.length}>Export all trips</button>
      <label className="outline import-label">Import backup<input type="file" accept=".json,application/json" onChange={restore}/></label></div>
  </div>
}
