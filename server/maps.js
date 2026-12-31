const profiles={taxi:'driving-car',car:'driving-car',bus:'driving-hgv',shuttle:'driving-car',bike:'cycling-regular',walk:'foot-walking'}
async function ors(env,url,options={}){
  if(!env.ORS_API_KEY)throw new Error('Road routing is not configured. Open external directions or choose map points.')
  const response=await fetch(url,{...options,signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw new Error('The mapping provider could not return a route. Try external directions.')
  return response.json()
}
export async function geocode(env,text){
  const q=String(text||'').trim().slice(0,100)
  if(q.length<2)throw new Error('Enter a place name.')
  const url=new URL('https://api.openrouteservice.org/geocode/search')
  url.search=new URLSearchParams({api_key:env.ORS_API_KEY||'',text:q,size:'5'}).toString()
  const data=await ors(env,url)
  return (data.features||[]).map(f=>({label:f.properties?.label||q,lng:f.geometry.coordinates[0],lat:f.geometry.coordinates[1],precision:'geocoded'}))
}
export async function roadRoute(env,body){
  const profile=profiles[body.mode]
  if(!profile)throw new Error('Road directions are unavailable for this transport type.')
  const points=[body.origin,body.destination]
  if(points.some(p=>!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lng)||Math.abs(p.lat)>90||Math.abs(p.lng)>180))throw new Error('Choose two valid map points.')
  const data=await ors(env,'https://api.openrouteservice.org/v2/directions/'+profile+'/geojson',{
    method:'POST',headers:{Authorization:env.ORS_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({coordinates:points.map(p=>[p.lng,p.lat]),instructions:true})
  })
  const feature=data.features?.[0]
  if(!feature)throw new Error('No road route was returned.')
  const coordinates=feature.geometry.coordinates
  const props=feature.properties
  const steps=(props.segments||[]).flatMap(s=>(s.steps||[]).map(step=>({
    instruction:step.instruction,distance:step.distance,
    point:coordinates[step.way_points?.[0]]?{lng:coordinates[step.way_points[0]][0],lat:coordinates[step.way_points[0]][1]}:null
  })))
  return {coordinates:coordinates.map(([lng,lat])=>[lat,lng]),distance:props.summary.distance,duration:props.summary.duration,steps}
}
