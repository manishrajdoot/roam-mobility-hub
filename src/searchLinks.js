const allowedModes=['all','flight','train','bus','taxi','bike','metro','ferry','car','shuttle']
export function readSearchLink(search,today){
  const p=new URLSearchParams(search)
  const clean=(key,fallback)=>p.get(key)?.trim().slice(0,80)||fallback
  let origin=clean('from','Jaipur'),destination=clean('to','Delhi')
  if(origin.toLowerCase()===destination.toLowerCase()){origin='Jaipur';destination='Delhi'}
  const date=p.get('date')||''
  const validDate=/^\d{4}-\d{2}-\d{2}$/.test(date)&&date>=today&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date
  const travelers=Number(p.get('travelers'))
  return {mode:allowedModes.includes(p.get('mode'))?p.get('mode'):'all',origin,destination,
    date:validDate?date:today,travelers:Number.isInteger(travelers)&&travelers>=1&&travelers<=9?travelers:1}
}
export function searchLink(origin,query){
  const url=new URL('/',origin)
  url.search=new URLSearchParams({from:query.origin,to:query.destination,mode:query.mode,date:query.date,travelers:String(query.travelers)}).toString()
  return url.href
}
