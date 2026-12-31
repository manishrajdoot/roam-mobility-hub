import React, { useMemo, useState, useEffect } from 'react'
import { catalog, regions } from './catalog'
import { transportModes } from './demo'
import { Icon } from './Illustrations'
import { translate } from './language'

const key='roam-fare-notes-v1'
const currencies=['INR','USD','EUR','GBP','AED','SGD']
const format=(amount,currency)=>new Intl.NumberFormat('en',{style:'currency',currency,maximumFractionDigits:2}).format(amount)
const sameRoute=(a,b)=>['origin','destination','date','travelers'].every(k=>String(a[k]).trim().toLowerCase()===String(b[k]).trim().toLowerCase())
function readNotes(){try{const n=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(n)?n:[]}catch{return []}}

export function ProviderWorkspace({query,offers,lang}){
  const t=(k,f)=>translate(lang,k,f)
  const [tab,setTab]=useState('directory'),[region,setRegion]=useState('All'),[mode,setMode]=useState('All'),[search,setSearch]=useState('')
  const [notes,setNotes]=useState(readNotes),[name,setName]=useState(''),[amount,setAmount]=useState(''),[currency,setCurrency]=useState('INR')
  const [storageError,setStorageError]=useState(false)
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(notes));setStorageError(false)}catch{setStorageError(true)}},[notes])
  const directory=useMemo(()=>catalog.filter(p=>(region==='All'||p.region===region||p.region==='Global')&&(mode==='All'||p.mode===mode)&&p.name.toLowerCase().includes(search.toLowerCase().trim())),[region,mode,search])
  const routeNotes=notes.filter(n=>sameRoute(n,query))
  const providerOffers=offers.filter(o=>o.source==='partner'||o.source==='duffel-live').map(o=>({id:o.id,name:o.provider,amount:o.price,currency:o.currency,source:'Provider quote'}))
  const rows=[...providerOffers,...routeNotes.map(n=>({...n,source:'Your note'}))]
  const groups=[...new Set(rows.map(r=>r.currency))]
  function add(e){
    e.preventDefault()
    if(!name.trim()||!Number.isFinite(Number(amount))||Number(amount)<=0)return
    setNotes(old=>[{id:crypto.randomUUID(),name:name.trim(),amount:Number(amount),currency,origin:query.origin,destination:query.destination,date:query.date,travelers:query.travelers},...old])
    setName('');setAmount('')
  }
  return <section className="provider-workspace" id="providers">
    <div className="section-top"><div><div className="kicker">TRAVEL WORKSPACE</div><h2>{t('providerDirectory','Provider directory')}</h2><p>Find official booking sites and compare quotes for your route.</p></div></div>
    <div className="workspace-tabs" role="group" aria-label="Provider workspace view">
      <button className={'chip '+(tab==='directory'?'selected':'')} aria-pressed={tab==='directory'} onClick={()=>setTab('directory')}>{t('browse','Browse providers')}</button>
      <button className={'chip '+(tab==='quotes'?'selected':'')} aria-pressed={tab==='quotes'} onClick={()=>setTab('quotes')}>{t('compare','Fare comparison')} ({rows.length})</button>
    </div>
    {tab==='directory'?<>
      <div className="directory-filters">
        <label>{t('region','Region')}<select value={region} onChange={e=>setRegion(e.target.value)}><option>All</option>{regions.map(r=><option key={r}>{r}</option>)}</select></label>
        <label>{t('transportType','Transport')}<select value={mode} onChange={e=>setMode(e.target.value)}><option>All</option>{transportModes.map(([id,label])=><option key={id} value={id}>{t(id,label)}</option>)}</select></label>
        <label>{t('providerName','Provider name')}<input placeholder="Search providers" value={search} onChange={e=>setSearch(e.target.value)}/></label>
      </div>
      <p className="muted">{directory.length} providers · Regional coverage varies. Visit the provider for current availability and prices.</p>
      <div className="directory-grid">{directory.map(p=><a className="directory-card" href={p.url} target="_blank" rel="noreferrer" key={p.name}>
        <span className="directory-icon"><Icon name={p.mode} size={20}/></span><span><strong>{p.name}</strong><small>{p.region} · {transportModes.find(([id])=>id===p.mode)?.[1]}</small></span><span className="external">↗</span>
      </a>)}</div>
      {!directory.length&&<p className="empty">No providers match these filters.</p>}
    </>:<>
      <div className="quote-panel"><h3>{query.origin} → {query.destination}</h3><p className="muted">{query.date} · {query.travelers} traveler(s). Add a quote from a provider website to compare it here.</p>
        <form className="quote-form" onSubmit={add}>
          <label>Provider<input required maxLength="80" value={name} onChange={e=>setName(e.target.value)} placeholder="Provider name"/></label>
          <label>Total fare<input required type="number" min=".01" step=".01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Amount"/></label>
          <label>Currency<select value={currency} onChange={e=>setCurrency(e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
          <button className="primary">Add quote</button>
        </form>
        <p className="muted">Quotes are grouped by currency. Your notes are stored on this device. Prices can change before checkout.</p>
      </div>
      {storageError&&<p className="error">Device storage is unavailable. Notes will last for this session.</p>}
      {!rows.length&&<p className="empty">No real quotes for this route yet. Demo prices are excluded from comparisons.</p>}
      {groups.map(c=><div className="quote-group" key={c}><h3>{c} quotes</h3>{rows.filter(r=>r.currency===c).sort((a,b)=>a.amount-b.amount).map((r,i)=><div className="quote-row" key={r.id}>
        <div><strong>{r.name}</strong><small>{r.source}{i===0?' · Lowest in this currency':''}</small></div><strong>{format(r.amount,c)}</strong>
        {r.source==='Your note'&&<button className="text-button" onClick={()=>setNotes(old=>old.filter(n=>n.id!==r.id))}>Remove</button>}
      </div>)}</div>)}
    </>}
  </section>
}
