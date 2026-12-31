import React, { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Marker, Circle, Polyline, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { cityPoint, distanceKm, greatCircle, mapsLink, uberLink } from './geo'
import { Icon } from './Illustrations'
import { translate } from './language'

const tileUrl=import.meta.env.VITE_MAP_TILE_URL||'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const attribution=import.meta.env.VITE_MAP_ATTRIBUTION||'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const pin=(color,label)=>L.divIcon({className:'map-pin',html:'<span style="background:'+color+'">'+label+'</span>',iconSize:[28,28],iconAnchor:[14,14]})
const startIcon=pin('#196754','A'),endIcon=pin('#bb7138','B'),gpsIcon=pin('#246cbe','●')
async function mapApi(path,body){
  const res=await fetch('/api/maps/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  const data=await res.json()
  if(!res.ok)throw new Error(data.error||'Map service unavailable.')
  return data
}
function MapEvents({points,follow,position,pick,onPick}){
  const map=useMap()
  useMapEvents({click(e){if(pick)onPick(pick,{lat:e.latlng.lat,lng:e.latlng.lng,label:'Map pin',precision:'pin'})}})
  const a=points[0],b=points[1]
  useEffect(()=>{
    if(follow&&position){map.panTo([position.lat,position.lng],{animate:false});return}
    if(a&&b){const line=greatCircle(a,b);map.fitBounds(line,{padding:[35,35],maxZoom:11,animate:false})}
    else if(a)map.setView([a.lat,a.lng],9)
    else if(b)map.setView([b.lat,b.lng],9)
  },[map,a?.lat,a?.lng,b?.lat,b?.lng,follow,follow?position?.lat:null,follow?position?.lng:null])
  return null
}
export default function RouteMap({query,form,status,lang}){
  const t=(k,f)=>translate(lang,k,f)
  const [points,setPoints]=useState(()=>[cityPoint(query.origin),cityPoint(query.destination)])
  const [position,setPosition]=useState(null),[gpsOn,setGpsOn]=useState(false),[follow,setFollow]=useState(false)
  const [pick,setPick]=useState(null),[route,setRoute]=useState(null),[roadMode,setRoadMode]=useState('taxi')
  const [message,setMessage]=useState(''),[loading,setLoading]=useState(false),[choices,setChoices]=useState(null)
  const [voice,setVoice]=useState(false),[alerts,setAlerts]=useState(false),[step,setStep]=useState(0)
  const watch=useRef(null),lastSpoken=useRef(-1)
  useEffect(()=>{
    setPoints([cityPoint(query.origin),cityPoint(query.destination)]);setRoute(null);setChoices(null);setStep(0);setPick(null);setMessage('');lastSpoken.current=-1
  },[query.origin,query.destination])
  useEffect(()=>()=>{if(watch.current!==null)navigator.geolocation.clearWatch(watch.current);window.speechSynthesis?.cancel()},[])
  const line=useMemo(()=>route?.coordinates||greatCircle(points[0],points[1]),[route,points])
  const distance=points.every(Boolean)?distanceKm(...points):null
  function stopGps(){
    if(watch.current!==null)navigator.geolocation.clearWatch(watch.current)
    watch.current=null;setGpsOn(false);setPosition(null);setFollow(false);setVoice(false);setAlerts(false);window.speechSynthesis?.cancel()
  }
  function startGps(){
    if(!navigator.geolocation){setMessage('GPS is unavailable in this browser.');return}
    if(watch.current!==null)return
    setMessage('Waiting for location permission…')
    watch.current=navigator.geolocation.watchPosition(p=>{
      setPosition({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy,speed:p.coords.speed,label:'Current location',precision:'gps'})
      setGpsOn(true);setMessage('')
    },e=>{setMessage(e.code===1?'Location permission was denied. You can still use the map.':'Location is unavailable. Try again outdoors.');if(e.code===1)stopGps()}, {enableHighAccuracy:true,maximumAge:5000,timeout:15000})
  }
  function changePoint(index,p){
    setPoints(old=>old.map((v,i)=>i===index?p:v));setRoute(null);setStep(0);setPick(null);setChoices(null);lastSpoken.current=-1
  }
  async function resolvePlaces(){
    setLoading(true);setMessage('')
    try{
      const results=await Promise.all([query.origin,query.destination].map(async name=>{
        const local=cityPoint(name)
        return local?[local]:(await mapApi('geocode',{query:name})).places
      }))
      if(results.some(r=>!r.length)){setMessage('No matching place found. Select points on the map.');return}
      setChoices(results);setPoints(results.map(r=>r[0]));setRoute(null)
      setMessage('Check the selected places before requesting directions.')
    }catch(e){setMessage(e.message)}finally{setLoading(false)}
  }
  async function road(){
    if(!points.every(Boolean)){setMessage('Choose a start and destination on the map first.');return}
    setLoading(true);setMessage('')
    try{
      const r=await mapApi('route',{mode:roadMode,origin:points[0],destination:points[1]})
      setRoute(r);setStep(0);lastSpoken.current=-1;setMessage('Road route ready.')
    }catch(e){setMessage(e.message)}finally{setLoading(false)}
  }
  useEffect(()=>{
    if(!route?.steps?.length||!position)return
    setStep(old=>{
      let next=old
      while(next+1<route.steps.length&&route.steps[next+1].point&&distanceKm(position,route.steps[next+1].point)<.06)next++
      return next
    })
  },[position,route])
  useEffect(()=>{
    const instruction=route?.steps?.[step]?.instruction
    if(!instruction||lastSpoken.current===step)return
    lastSpoken.current=step
    if(voice&&'speechSynthesis' in window){window.speechSynthesis.cancel();window.speechSynthesis.speak(new SpeechSynthesisUtterance(instruction))}
    if(alerts&&Notification.permission==='granted'){
      navigator.serviceWorker?.ready.then(reg=>reg.showNotification('Roam directions',{body:instruction,icon:'/icons/roam-192.png'})).catch(()=>{})
    }
  },[step,route,voice,alerts])
  async function toggleAlerts(){
    if(alerts){setAlerts(false);return}
    if(!('Notification' in window)){setMessage('Notifications are unavailable on this browser.');return}
    const permission=await Notification.requestPermission()
    setAlerts(permission==='granted')
    if(permission!=='granted')setMessage('Notifications were not enabled.')
  }
  function toggleVoice(){
    if(!('speechSynthesis' in window)){setMessage('Voice guidance is unavailable on this browser.');return}
    window.speechSynthesis.cancel()
    if(!voice&&route?.steps?.[step]?.instruction)window.speechSynthesis.speak(new SpeechSynthesisUtterance(route.steps[step].instruction))
    setVoice(!voice)
  }
  const origin=points[0]?.precision==='pin'||points[0]?.precision==='gps'?points[0].lat+','+points[0].lng:query.origin
  const destination=points[1]?.precision==='pin'||points[1]?.precision==='gps'?points[1].lat+','+points[1].lng:query.destination
  const uber=uberLink(status?.maps?.uberClientId,points[0],points[1])
  const navigationMode=roadMode==='walk'?'walking':roadMode==='bike'?'bicycling':'driving'
  return <section className="map-workspace" aria-labelledby="mapTitle">
    <div className="map-heading"><div><div className="kicker">{t('routeWorkspace','ROUTE WORKSPACE')}</div><h2 id="mapTitle">{t('journeyMap','Journey map')}</h2></div>
      <span className={'gps-status '+(gpsOn?'on':'')}>{gpsOn?t('gpsOn','GPS active'):t('gpsOff','GPS off')}</span></div>
    <div className="map-layout">
      <div className="map-frame">
        <MapContainer center={[22,75]} zoom={4} scrollWheelZoom={false} className="leaflet-map">
          <TileLayer url={tileUrl} attribution={attribution}/>
          <MapEvents points={points} follow={follow} position={position} pick={pick} onPick={changePoint}/>
          {line.length>1&&<Polyline positions={line} pathOptions={{color:route?'#196754':'#c17e36',weight:route?5:3,dashArray:route?undefined:'7 9'}}/>}
          {points[0]&&<Marker position={[points[0].lat,points[0].lng]} icon={startIcon}/>}
          {points[1]&&<Marker position={[points[1].lat,points[1].lng]} icon={endIcon}/>}
          {position&&<><Circle center={[position.lat,position.lng]} radius={position.accuracy} pathOptions={{color:'#246cbe',fillOpacity:.12}}/>
            <Marker position={[position.lat,position.lng]} icon={gpsIcon}/></>}
        </MapContainer>
        {pick!==null&&<div className="map-pick">Tap the map to set {pick===0?'start':'destination'} <button onClick={()=>setPick(null)}>Cancel</button></div>}
      </div>
      <div className="map-controls">
        <strong>{points[0]?.label||query.origin} → {points[1]?.label||query.destination}</strong>
        <p className="muted">{route?(route.distance/1000).toFixed(1)+' km by road · '+Math.round(route.duration/60)+' min':distance!=null?distance.toFixed(0)+' km direct distance · approximate':'Select both locations to display a route.'}</p>
        {!route&&<p className="muted">Dashed lines show a geographic overview, not a navigable route.</p>}
        <div className="result-tools"><button className="outline" onClick={gpsOn?stopGps:startGps}>{gpsOn?t('stopGps','Stop GPS'):t('enableGps','Enable GPS')}</button>
          {gpsOn&&<button className="outline" onClick={()=>setFollow(v=>!v)}>{follow?t('stopFollow','Stop follow'):t('follow','Follow me')}</button>}</div>
        {position&&<p className="muted">Location accuracy ±{Math.round(position.accuracy)} m</p>}
        <div className="result-tools"><button className="outline" onClick={()=>setPick(0)}>{t('setStart','Set start')}</button><button className="outline" onClick={()=>setPick(1)}>{t('setEnd','Set end')}</button>
          {position&&<button className="outline" onClick={()=>changePoint(0,position)}>{t('useGps','Use GPS as start')}</button>}</div>
        {status?.maps?.routing&&<button className="outline" disabled={loading} onClick={resolvePlaces}>Find entered places</button>}
        {choices&&choices.map((list,i)=><label key={i}>{i===0?'Start match':'End match'}<select value={Math.max(0,list.indexOf(points[i]))} onChange={e=>changePoint(i,list[Number(e.target.value)])}>
          {list.map((p,j)=><option key={j} value={j}>{p.label}</option>)}</select></label>)}
        <label>{t('roadProfile','Road profile')}<select value={roadMode} onChange={e=>{setRoadMode(e.target.value);setRoute(null);setStep(0)}}>
          <option value="taxi">{t('driving','Driving')}</option><option value="bike">{t('cycling','Cycling')}</option><option value="walk">{t('walking','Walking')}</option></select></label>
        {status?.maps?.routing&&<button className="primary" disabled={loading} onClick={road}>{loading?'Loading…':'Get road directions'}</button>}
        <a className="outline map-link" href={mapsLink(origin,destination,navigationMode)} target="_blank" rel="noreferrer">{t('directions','Open directions')} ↗</a>
        {uber&&<a className="outline map-link" href={uber} target="_blank" rel="noreferrer">Open Uber with route ↗</a>}
        {route?.steps?.length>0&&<div className="directions-list"><strong>Directions</strong><p>{route.steps[step]?.instruction}</p>
          <div className="result-tools"><button className="outline" onClick={toggleVoice}>{voice?'Voice on':'Enable voice'}</button>
            <button className="outline" onClick={toggleAlerts}>{alerts?'Alerts on':'Enable alerts'}</button></div>
          <button className="text-button" disabled={step===0} onClick={()=>setStep(n=>Math.max(0,n-1))}>Previous</button>
          <button className="text-button" disabled={step===route.steps.length-1} onClick={()=>setStep(n=>Math.min(route.steps.length-1,n+1))}>Next step</button></div>}
        {message&&<p className="muted" role="status">{message}</p>}
        <p className="map-privacy">GPS starts only with your permission. Road directions require a configured routing provider. Navigation updates while this page is open.</p>
      </div>
    </div>
  </section>
}
