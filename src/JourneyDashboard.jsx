import React, { useEffect, useState } from 'react'
import { readTools, writeTools } from './travelTools.js'
import { translate } from './language'

const statuses=['unknown','planned','confirmed','cancelled','refundPending','refunded']
const labels={unknown:'Unknown',planned:'Planned',confirmed:'Confirmed',cancelled:'Cancelled',refundPending:'Refund pending',refunded:'Refunded'}
export function JourneyDashboard({bookings,lang,onTrack,onRemove,onWallet}){
  const t=(k,f)=>translate(lang,k,f)
  const [data,setData]=useState(readTools),[filter,setFilter]=useState('all'),[error,setError]=useState('')
  useEffect(()=>{
    const sync=()=>setData(readTools())
    window.addEventListener('roam-tools-updated',sync);window.addEventListener('storage',sync)
    return()=>{window.removeEventListener('roam-tools-updated',sync);window.removeEventListener('storage',sync)}
  },[])
  function updateStatus(id,status){
    try{writeTools({...data,wallet:data.wallet.map(w=>w.id===id?{...w,status}:w)});setError('')}
    catch{setError(t('storageError','Device storage is unavailable.'))}
  }
  function removeWallet(id){
    try{writeTools({...data,wallet:data.wallet.filter(w=>w.id!==id)});setError('')}
    catch{setError(t('storageError','Device storage is unavailable.'))}
  }
  const rows=[
    ...bookings.map(b=>({id:b.id,kind:'session',date:b.date,title:b.origin+' → '+b.destination,booking:b})),
    ...data.wallet.map(w=>({id:w.id,kind:'note',date:w.date,title:w.title,wallet:w}))
  ].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))
  const shown=rows.filter(r=>filter==='all'||r.kind===filter)
  return <div className="journey-dashboard">
    <p className="muted">{t('dashboardHint','Provider sessions and booking notes saved on this device. Notes and their statuses are entered manually.')}</p>
    <div className="dashboard-stats">
      <div><strong>{bookings.length}</strong><span>{t('sessions','Provider sessions')}</span></div>
      <div><strong>{data.wallet.length}</strong><span>{t('notes','Booking notes')}</span></div>
      <div><strong>{data.wallet.filter(w=>w.status==='refundPending').length}</strong><span>{t('refundPending','Refund pending')}</span></div>
    </div>
    <div className="result-tools">
      <label>{t('filter','Filter')}<select value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="all">{t('allItems','All entries')}</option><option value="session">{t('sessions','Provider sessions')}</option><option value="note">{t('notes','Booking notes')}</option>
      </select></label>
      <button className="outline" onClick={onWallet}>{t('addNote','Add booking note')}</button>
    </div>
    {error&&<p role="alert" className="error">{error}</p>}
    {!shown.length&&<p className="empty">{t('noEntries','No entries in this view yet.')}</p>}
    {shown.map(r=><article className="tool-card" key={r.kind+r.id}>
      <h3>{r.title}</h3><p className="muted">{r.date} · {r.kind==='note'?r.wallet.provider:r.booking.source==='partner'?t('partnerSession','Partner session'):t('demo','Demo')}</p>
      {r.kind==='note'?<>
        <p>{t('reference','Booking reference')} · {r.wallet.reference}</p>
        <label>{t('manualStatus','Status you recorded')}<select value={r.wallet.status||'unknown'} onChange={e=>updateStatus(r.id,e.target.value)}>
          {statuses.map(s=><option key={s} value={s}>{t(s==='unknown'?'statusUnknown':s,labels[s])}</option>)}
        </select></label>
        <button className="text-button" onClick={()=>removeWallet(r.id)}>{t('remove','Remove')}</button>
      </>:<div className="result-tools"><button className="outline" onClick={()=>onTrack(r.booking)}>{t('track','View status')}</button>
        <button className="text-button" onClick={()=>onRemove(r.id)}>{t('remove','Remove')}</button></div>}
    </article>)}
  </div>
}
