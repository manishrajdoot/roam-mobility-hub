import React, { useState } from 'react'
import { catalog } from './catalog'
import { transportModes } from './demo'
import { cityPoint, mapsLink, uberLink } from './geo'
import { searchLink } from './searchLinks'
import { Icon } from './Illustrations'
import { translate } from './language'

export function ProviderHandoff({query,status,lang}){
  const t=(k,f)=>translate(lang,k,f)
  const [mode,setMode]=useState(query.mode==='all'?'all':query.mode)
  const [copyState,setCopyState]=useState('')
  const [expanded,setExpanded]=useState(false)
  const priority=['Uber','Ola','Rapido','IRCTC','redBus','Air India','IndiGo']
  const providers=catalog.filter(p=>mode==='all'||p.mode===mode).sort((a,b)=>{
    const rank=p=>priority.includes(p.name)?priority.indexOf(p.name):priority.length
    return rank(a)-rank(b)
  })
  const uber=uberLink(status?.maps?.uberClientId,cityPoint(query.origin),cityPoint(query.destination))
  const routeText=query.origin+' → '+query.destination+' · '+query.date+' · '+query.travelers+' traveler(s)'
  async function copyRoute(){
    try{await navigator.clipboard.writeText(routeText);setCopyState('Route copied')}
    catch{setCopyState('Copy unavailable. Select the route text above to copy it.')}
  }
  async function shareRoute(){
    try{await navigator.clipboard.writeText(searchLink(window.location.origin,query));setCopyState('Roam search link copied')}
    catch{setCopyState('Unable to copy the link in this browser.')}
  }
  return <section className="handoff-workspace" aria-labelledby="handoffTitle">
    <div className="handoff-heading">
      <div><div className="kicker">PROVIDER WORKSPACE</div><h3 id="handoffTitle">{t('continueProvider','Continue with a provider')}</h3></div>
      <span className="handoff-tag">Your route</span>
    </div>
    <p className="handoff-route">{routeText}</p>
    <p className="muted">Keep this workspace open while you check availability or book with a provider. Route details are sent only when the provider supports them.</p>
    <div className="handoff-actions">
      <a className="primary" href={mapsLink(query.origin,query.destination,'transit')} target="_blank" rel="noreferrer">Transit directions ↗</a>
      <a className="outline" href={mapsLink(query.origin,query.destination,'driving')} target="_blank" rel="noreferrer">Driving directions ↗</a>
      <button className="outline" onClick={copyRoute}>{t('copyRoute','Copy route')}</button>
      <button className="outline" onClick={shareRoute}>{t('copyLink','Copy search link')}</button>
    </div>
    {copyState&&<p className="muted" role="status">{copyState}</p>}
    <label className="handoff-filter">{t('transportType','Transport')}
      <select value={mode} onChange={e=>{setMode(e.target.value);setExpanded(false)}}>
        <option value="all">All providers</option>
        {transportModes.map(([id,label])=><option key={id} value={id}>{t(id,label)}</option>)}
      </select>
    </label>
    <div className="handoff-provider-grid">
      {(expanded?providers:providers.slice(0,7)).map(p=>{
        const hasRoute=p.name==='Uber'&&Boolean(uber)
        return <a key={p.name} href={hasRoute?uber:p.url} target="_blank" rel="noreferrer" className="handoff-provider">
          <span className="directory-icon"><Icon name={p.mode} size={20}/></span>
          <span><strong>{p.name}</strong><small>{hasRoute?'Open with route':p.region+' · Official site'}</small></span>
          <span className="external">↗</span>
        </a>
      })}
    </div>
    {providers.length>7&&<button className="text-button" onClick={()=>setExpanded(v=>!v)}>{expanded?'Show fewer providers':'Show all '+providers.length+' providers'}</button>}
    <p className="map-privacy">Sign-in, payment and booking take place with the provider. Live quotes and status appear in Roam when an approved partner API is connected.</p>
  </section>
}
