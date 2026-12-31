import { randomUUID } from 'node:crypto'

export const modes = ['flight','train','bus','taxi','bike']
const partners = {
  flight: { name:'Google Flights', url:'https://www.google.com/travel/flights' },
  train: { name:'IRCTC', url:'https://www.irctc.co.in/' },
  bus: { name:'redBus', url:'https://www.redbus.in/' },
  taxi: { name:'Ola', url:'https://www.olacabs.com/' },
  bike: { name:'Rapido', url:'https://www.rapido.bike/' }
}
export function validateSearch(body) {
  if (!modes.includes(body.mode)) throw new Error('Choose a transport mode.')
  const origin=String(body.origin||'').trim().slice(0,80)
  const destination=String(body.destination||'').trim().slice(0,80)
  const date=String(body.date||'')
  const travelers=Number(body.travelers)
  if (!origin || !destination || origin.toLowerCase()===destination.toLowerCase()) throw new Error('Enter two different locations.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))) throw new Error('Choose a valid date.')
  if (!Number.isInteger(travelers) || travelers<1 || travelers>9) throw new Error('Travelers must be between 1 and 9.')
  return { mode:body.mode, origin, destination, date, travelers }
}
export function demoOffers(query) {
  const names={ flight:['Skyline Air','Cloudway Air','Horizon Air'], train:['Metro Rail','Intercity Express','Regional Rail'], bus:['City Coach','Express Coach','Comfort Coach'], taxi:['City Cab','Comfort Cab','Premium Cab'], bike:['Moto Ride','City Bike','Moto Express'] }
  const base={flight:4200,train:650,bus:480,taxi:390,bike:120}[query.mode]
  const minutes={flight:110,train:240,bus:300,taxi:45,bike:35}[query.mode]
  return names[query.mode].map((name,i)=>({
    id:'demo-'+randomUUID(), provider:name, mode:query.mode, origin:query.origin, destination:query.destination,
    date:query.date, travelers:query.travelers, price:(base+i*Math.round(base*.23))*query.travelers,
    currency:'INR', minutes:minutes+i*15, source:'demo', partner:partners[query.mode]
  }))
}
async function duffel(env,path,body) {
  const response=await fetch('https://api.duffel.com'+path,{
    method:body?'POST':'GET',
    headers:{Authorization:'Bearer '+env.DUFFEL_ACCESS_TOKEN,'Duffel-Version':'v2','Content-Type':'application/json',Accept:'application/json'},
    ...(body?{body:JSON.stringify({data:body})}:{}), signal:AbortSignal.timeout(45000)
  })
  if (!response.ok) throw new Error('Duffel could not complete the request. Check the provider account and route.')
  return (await response.json()).data
}
export async function flightOffers(env,query) {
  const codes={delhi:'DEL',mumbai:'BOM',bengaluru:'BLR',london:'LHR',paris:'PAR','new york':'NYC'}
  const code=s=>codes[s.toLowerCase()]||s.toUpperCase()
  if (!/^[A-Z]{3}$/.test(code(query.origin)) || !/^[A-Z]{3}$/.test(code(query.destination))) throw new Error('Flight search requires three-letter IATA codes, such as DEL and BOM.')
  const data=await duffel(env,'/air/offer_requests?return_offers=true',{
    slices:[{origin:code(query.origin),destination:code(query.destination),departure_date:query.date}],
    passengers:Array.from({length:query.travelers},()=>({type:'adult'})), cabin_class:'economy'
  })
  return (data.offers||[]).slice(0,30).map(o=>({
    id:o.id, provider:o.slices?.[0]?.segments?.map(s=>s.operating_carrier?.name||s.marketing_carrier?.name).filter(Boolean).join(' / ')||o.owner?.name,
    mode:'flight', origin:query.origin, destination:query.destination, date:query.date, travelers:query.travelers,
    price:Number(o.total_amount), currency:o.total_currency, duration:o.slices?.[0]?.duration,
    source:env.DUFFEL_ACCESS_TOKEN.startsWith('duffel_test_')?'duffel-test':'duffel-live'
  }))
}
export function gatewayUrl(env,mode) {
  return env['ROAM_'+mode.toUpperCase()+'_GATEWAY_URL']?.replace(/\/$/,'')
}
export async function gatewayRequest(env,mode,path,body) {
  const base=gatewayUrl(env,mode)
  if (!base) throw new Error('Partner gateway is not configured.')
  const token=env['ROAM_'+mode.toUpperCase()+'_GATEWAY_TOKEN']
  const response=await fetch(base+path,{
    method:body?'POST':'GET',
    headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)
  })
  if (!response.ok) throw new Error('The partner gateway could not complete the request.')
  return response.json()
}
export async function bookTestFlight(env,body) {
  if (!env.DUFFEL_ACCESS_TOKEN?.startsWith('duffel_test_')) throw new Error('Only Duffel test bookings are enabled in this preview.')
  if (body.confirm!==true || !/^off_[a-zA-Z0-9]+$/.test(String(body.offerId))) throw new Error('Confirm a valid test offer first.')
  const offer=await duffel(env,'/air/offers/'+body.offerId)
  if (offer.live_mode || offer.passengers?.length!==1) throw new Error('This preview supports one adult test passenger only.')
  const p=body.passenger||{}
  for (const k of ['given_name','family_name','born_on','email','phone_number','title','gender']) {
    if (typeof p[k]!=='string' || !p[k].trim() || p[k].length>120) throw new Error('Complete all test passenger fields.')
  }
  const passenger=Object.fromEntries(['given_name','family_name','born_on','email','phone_number','title','gender'].map(k=>[k,p[k]]))
  const order=await duffel(env,'/air/orders',{
    selected_offers:[offer.id], passengers:[{...passenger,id:offer.passengers[0].id}],
    payments:[{type:'balance',currency:offer.total_currency,amount:offer.total_amount}]
  })
  return {id:order.id,reference:order.booking_reference,source:'duffel-test',status:'Test order created'}
}
