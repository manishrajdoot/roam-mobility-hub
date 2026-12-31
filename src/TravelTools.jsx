import React, { useEffect, useState } from 'react'
import { cityPoint, distanceKm } from './geo'
import { translate } from './language'
import { allocateBudget, calendarEvent, downloadFile, planDays, readTools, writeTools } from './travelTools.js'
import { TripWorkspace } from './TripWorkspace'

const currencies=['INR','USD','EUR','GBP','AED','SGD']
const uid=()=>crypto.randomUUID()
const localDate=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const money=(n,c,lang)=>new Intl.NumberFormat(lang==='hi'?'hi-IN':'en',{style:'currency',currency:c,maximumFractionDigits:2}).format(n)
const dayText={arrival:'Arrange arrival and accommodation.',explore:'Choose local sights and allow time for travel.',departure:'Check departure time and luggage.'}
const suggestions={unknown:'Compare local transport and flight options.',long:'Compare flights and airport transfers.',medium:'Compare trains, buses and road travel.',short:'Compare local transit and taxi options.'}
function savedTripCount(){
  try{const trips=JSON.parse(localStorage.getItem('roam-trip-plans-v1')||'[]');return Array.isArray(trips)?trips.length:0}catch{return 0}
}
function planText(p,t){
  return [p.title,p.origin+' → '+p.destination+' · '+p.date,'',t('allocation','Budget allocation'),
    ...allocateBudget(p.budget).map(([k,n])=>t(k,k)+': '+money(n,p.currency,'en')),'',
    ...planDays(p.days).map((k,i)=>t('day','Day')+' '+(i+1)+': '+t(k==='explore'?'exploreDay':k==='departure'?'finish':'arrival',dayText[k])),
    '',t('suggest','Travel options')+': '+t(p.suggestion,suggestions[p.suggestion]||p.suggestion)].join('\n')
}
export function ReminderWatcher({onNotice}){
  useEffect(()=>{
    function check(){
      const data=readTools(),now=Date.now(),due=data.reminders.filter(r=>!r.fired&&Number.isFinite(Date.parse(r.when))&&Date.parse(r.when)<=now)
      if(!due.length)return
      const ids=new Set(due.map(r=>r.id))
      try{writeTools({...data,reminders:data.reminders.map(r=>ids.has(r.id)?{...r,fired:true}:r)})}catch{return}
      for(const r of due){
        if(now-Date.parse(r.when)>86400000)continue
        onNotice('Reminder · '+r.title)
        if(data.notifications&&'Notification' in window&&Notification.permission==='granted'){
          if('serviceWorker' in navigator)navigator.serviceWorker.getRegistration().then(reg=>reg?.showNotification('Roam reminder',{body:r.title,icon:'/icons/roam-192.png'})).catch(()=>{})
        }
      }
    }
    check();const timer=setInterval(check,15000);return()=>clearInterval(timer)
  },[onNotice])
  return null
}
export function TravelTools({lang,onNotice,initialTab='smart',status}){
  const t=(k,f)=>translate(lang,k,f)
  const [tab,setTab]=useState(initialTab),[data,setData]=useState(readTools),[error,setError]=useState('')
  const [form,setForm]=useState({title:'',origin:'Jaipur',destination:'Delhi',date:localDate(),days:3,travelers:1,budget:15000,currency:'INR'})
  const [plan,setPlan]=useState(null)
  const [wallet,setWallet]=useState({title:'',provider:'',reference:'',date:localDate()})
  const [reminder,setReminder]=useState({title:'',when:localDate()+'T09:00'})
  useEffect(()=>{const sync=()=>setData(readTools());window.addEventListener('roam-tools-updated',sync);window.addEventListener('storage',sync)
    return()=>{window.removeEventListener('roam-tools-updated',sync);window.removeEventListener('storage',sync)}},[])
  function save(next){
    try{writeTools(next);setData(next);setError('');return true}catch{setError(t('storageError','Device storage is unavailable.'));return false}
  }
  function generate(e){
    e.preventDefault()
    if(!form.origin.trim()||!form.destination.trim()||form.origin.trim().toLowerCase()===form.destination.trim().toLowerCase()){setError(t('different','Choose two different locations.'));return}
    const a=cityPoint(form.origin),b=cityPoint(form.destination),distance=a&&b?distanceKm(a,b):null
    const suggestion=distance==null?'unknown':distance>1200?'long':distance>100?'medium':'short'
    setPlan({...form,title:form.title.trim()||form.origin+' to '+form.destination,budget:Number(form.budget),days:Number(form.days),travelers:Number(form.travelers),suggestion})
    setError('')
  }
  function savePlan(){
    if(save({...data,plans:[{...plan,id:uid()},...data.plans]}))onNotice(t('planSaved','Plan saved.'))
  }
  function addWallet(e){
    e.preventDefault()
    if(save({...data,wallet:[{...wallet,id:uid()},...data.wallet]}))setWallet({title:'',provider:'',reference:'',date:localDate()})
  }
  function addReminder(e){
    e.preventDefault()
    if(!Number.isFinite(Date.parse(reminder.when))||Date.parse(reminder.when)<=Date.now()){setError(t('future','Choose a future reminder time.'));return}
    if(save({...data,reminders:[{...reminder,id:uid(),fired:false},...data.reminders]}))setReminder({title:'',when:localDate()+'T09:00'})
  }
  async function notifications(){
    if(data.notifications){save({...data,notifications:false});return}
    if(!('Notification' in window)){setError(t('noNotify','Notifications are unavailable in this browser.'));return}
    const permission=await Notification.requestPermission()
    if(permission==='granted')save({...data,notifications:true})
    else setError(t('denied','Notification permission was not granted.'))
  }
  const field=(key,label,type='text',extra={})=><label key={key}>{t(key,label)}<input type={type} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} {...extra}/></label>
  const planCard=p=><div className="tool-card">
    <h3>{p.title}</h3><p>{p.origin} → {p.destination} · {p.date}</p>
    <strong>{t('allocation','Budget allocation')} · {money(p.budget,p.currency,lang)}</strong>
    <div className="budget-split">{allocateBudget(p.budget).map(([k,n])=><span key={k}>{t(k,k)} <b>{money(n,p.currency,lang)}</b></span>)}</div>
    <p className="muted">{t('perPerson','Budget per traveler')}: {money(p.budget/p.travelers,p.currency,lang)}</p>
    <p><strong>{t('suggest','Travel options')}</strong> · {t(p.suggestion,suggestions[p.suggestion]||p.suggestion)}</p>
    <strong>{t('itinerary','Daily itinerary')}</strong>
    <ol>{planDays(p.days).map((k,i)=><li key={i}>{t(k==='explore'?'exploreDay':k==='departure'?'finish':'arrival',dayText[k])}</li>)}</ol>
    <button className="outline" onClick={()=>downloadFile('roam-itinerary.txt',planText(p,t),'text/plain;charset=utf-8')}>{t('export','Download')}</button>
  </div>
  return <div className="travel-tools">
    <div className="workspace-tabs" role="group" aria-label={t('tools','Travel tools')}>
      {[['smart','Smart plan'],['overview','Overview'],['saved','Saved trips'],['wallet','Travel wallet'],['reminders','Reminders'],['services','Service overview']].map(([k,label])=>
        <button key={k} className={'chip '+(tab===k?'selected':'')} aria-pressed={tab===k} onClick={()=>{setTab(k);setError('')}}>{t(k,label)}</button>)}
    </div>
    {error&&<p className="error" role="alert">{error}</p>}
    {tab==='services'&&<>
      <p className="muted">{t('serviceHint','Integration configuration reported by the server. Availability is checked when a search is made.')}</p>
      {!status?<p className="empty">{t('statusUnavailable','Server status is unavailable.')}</p>:<div className="tool-card">
        {[[t('flight','Flights'),status.flight==='unconfigured'?false:true],
          [t('journeyMap','Journey map'),status.maps?.routing],
          [t('transit','Live transit'),status.transit==='configured']].map(([label,configured])=>
          <div className="service-row" key={label}><strong>{label}</strong><span>{configured?t('configured','Configured'):t('notConfigured','Not configured')}</span></div>)}
        <strong>{t('gatewayModes','Partner gateways')}</strong>
        {status.gateways?.length?<p>{status.gateways.map(m=>t(m,m)).join(' · ')}</p>:<p>{t('noneConfigured','None configured')}</p>}
      </div>}
    </>}
    {tab==='overview'&&<>
      <p className="muted">{t('local','Saved on this device.')}</p>
      <div className="budget-split">
        {[[t('saved','Saved trips'),data.plans.length+savedTripCount(),'saved'],[t('wallet','Travel wallet'),data.wallet.length,'wallet'],
          [t('reminders','Reminders'),data.reminders.filter(r=>!r.fired&&Date.parse(r.when)>Date.now()).length,'reminders']].map(([label,n,key])=>
          <button className="outline" key={key} onClick={()=>setTab(key)}>{label} · {n}</button>)}
      </div>
    </>}
    {tab==='smart'&&<>
      <p className="muted">{t('local','Saved on this device.')} {t('smartHint','Create a budget and daily plan using local rules. Amounts are planning allocations.')}</p>
      <form className="tool-form" onSubmit={generate}>
        {field('title','Trip name','text',{maxLength:100})}{field('origin','Origin','text',{required:true,maxLength:80})}
        {field('destination','Destination','text',{required:true,maxLength:80})}{field('date','Date','date',{required:true,min:localDate()})}
        {field('days','Days','number',{required:true,min:1,max:14})}{field('travelers','Travelers','number',{required:true,min:1,max:9})}
        {field('budget','Total budget','number',{required:true,min:1,max:100000000,step:'.01'})}
        <label>{t('currency','Currency')}<select value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
        <button className="primary">{t('generate','Generate plan')}</button>
      </form>
      {plan&&<>{planCard(plan)}<button className="primary" onClick={savePlan}>{t('save','Save plan')}</button></>}
    </>}
    {tab==='saved'&&<>
      {data.plans.map(p=><React.Fragment key={p.id}>{planCard(p)}<button className="text-button" onClick={()=>save({...data,plans:data.plans.filter(x=>x.id!==p.id)})}>{t('remove','Remove')}</button></React.Fragment>)}
      <TripWorkspace onNotice={onNotice}/>
    </>}
    {tab==='wallet'&&<>
      <p className="muted">{t('walletHint','Booking notes stay on this device. Do not enter payment details or OTPs.')}</p>
      <form className="tool-form" onSubmit={addWallet}>
        {[['title','Trip name'],['provider','Provider'],['reference','Booking reference'],['date','Date']].map(([k,label])=><label key={k}>{t(k,label)}
          <input required type={k==='date'?'date':'text'} maxLength={100} value={wallet[k]} onChange={e=>setWallet({...wallet,[k]:e.target.value})}/></label>)}
        <button className="primary">{t('add','Add')}</button>
      </form>
      {!data.wallet.length&&<p className="muted">{t('empty','Nothing saved yet.')}</p>}
      {data.wallet.map(w=><div className="tool-card" key={w.id}><h3>{w.title}</h3><p>{w.provider} · {w.date}</p><p>{t('reference','Booking reference')} · {w.reference}</p>
        <button className="text-button" onClick={()=>save({...data,wallet:data.wallet.filter(x=>x.id!==w.id)})}>{t('remove','Remove')}</button></div>)}
    </>}
    {tab==='reminders'&&<>
      <p className="muted">{t('reminderHint','Reminders appear while the app is open. Download a calendar file for a calendar reminder.')}</p>
      <button className="outline" onClick={notifications}>{data.notifications?t('disable','Disable notifications'):t('notify','Enable notifications')}</button>
      <form className="tool-form" onSubmit={addReminder}>
        <label>{t('reminderTitle','Reminder title')}<input required maxLength={100} value={reminder.title} onChange={e=>setReminder({...reminder,title:e.target.value})}/></label>
        <label>{t('time','Date and time')}<input required type="datetime-local" value={reminder.when} onChange={e=>setReminder({...reminder,when:e.target.value})}/></label>
        <button className="primary">{t('add','Add')}</button>
      </form>
      {!data.reminders.length&&<p className="muted">{t('empty','Nothing saved yet.')}</p>}
      {data.reminders.map(r=><div className="tool-card" key={r.id}><strong>{r.title}</strong><p>{new Date(r.when).toLocaleString(lang==='hi'?'hi-IN':'en')}</p>
        <div className="result-tools"><button className="outline" onClick={()=>downloadFile('roam-reminder.ics',calendarEvent(r),'text/calendar')}>{t('calendar','Calendar file')}</button>
          <button className="text-button" onClick={()=>save({...data,reminders:data.reminders.filter(x=>x.id!==r.id)})}>{t('remove','Remove')}</button></div></div>)}
    </>}
  </div>
}
