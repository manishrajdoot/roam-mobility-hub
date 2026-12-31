import { randomUUID } from 'node:crypto'
import GtfsRealtimeBindings from 'gtfs-realtime-bindings'
import { modes, validateSearch, demoOffers, flightOffers, bookTestFlight, gatewayUrl, gatewayRequest } from './providers.js'
import { createRepository } from './repository.js'
import { geocode, roadRoute } from './maps.js'

export function createApi(env=process.env) {
  const repository=createRepository(env.ROAM_DATA_DIR||'data',env)
  const partnerOffers=new Map()
  const json=(res,status,data)=>{
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }
  async function bodyOf(req) {
    if (req.body && typeof req.body==='object') return req.body
    if (typeof req.body==='string') {
      try { return JSON.parse(req.body) } catch { throw new Error('Invalid request data.') }
    }
    let body=''
    for await (const chunk of req) {
      body+=chunk
      if (body.length>16000) throw new Error('Request is too large.')
    }
    try { return JSON.parse(body) } catch { throw new Error('Invalid request data.') }
  }
  async function searchMode(query) {
    if (gatewayUrl(env,query.mode)) {
      const data=await gatewayRequest(env,query.mode,'/search',query)
      const offers=(data.offers||[]).slice(0,50).map(o=>{
        const id=env.VERCEL
          ? 'partner-'+Buffer.from(JSON.stringify({mode:query.mode,offerId:o.id,createdAt:Date.now()})).toString('base64url')
          : 'partner-'+randomUUID()
        partnerOffers.set(id,{mode:query.mode,offerId:o.id,createdAt:Date.now()})
        return {...query,id,provider:String(o.provider),price:Number(o.price),currency:String(o.currency),minutes:Number(o.minutes)||null,source:'partner'}
      })
      if (partnerOffers.size>2000) partnerOffers.delete(partnerOffers.keys().next().value)
      return offers
    }
    if(query.mode==='flight' && env.DUFFEL_ACCESS_TOKEN)return flightOffers(env,query)
    return env.ROAM_DEMO_MODE==='true'?demoOffers(query):[]
  }
  return async function api(req,res,next) {
    const path=new URL(req.url,'http://localhost').pathname
    if (!path.startsWith('/api/')) return next ? next() : false
    try {
      if (req.method==='GET' && path==='/api/status') return json(res,200,{
        modes, flight:env.DUFFEL_ACCESS_TOKEN ? (env.DUFFEL_ACCESS_TOKEN.startsWith('duffel_test_')?'duffel-test':'duffel-live'):'unconfigured',
        transit:env.GTFS_RT_URL?'configured':'unconfigured',
        gateways:modes.filter(mode=>gatewayUrl(env,mode)),maps:{routing:Boolean(env.ORS_API_KEY),uberClientId:env.UBER_CLIENT_ID||null}
      })
      if(req.method==='POST' && path==='/api/maps/geocode')return json(res,200,{places:await geocode(env,(await bodyOf(req)).query)})
      if(req.method==='POST' && path==='/api/maps/route')return json(res,200,await roadRoute(env,await bodyOf(req)))
      if (req.method==='POST' && path==='/api/search') {
        const body=await bodyOf(req)
        if (body.mode==='all') {
          const query=validateSearch({...body,mode:'flight'})
          const results=await Promise.allSettled(modes.map(mode=>searchMode({...query,mode})))
          const offers=results.flatMap(r=>r.status==='fulfilled'?r.value.slice(0,3):[])
          const unavailable=modes.filter((_,i)=>results[i].status==='rejected')
          return json(res,200,{offers,unavailable,unconfigured:modes.filter(m=>!gatewayUrl(env,m)&&!(m==='flight'&&env.DUFFEL_ACCESS_TOKEN)&&env.ROAM_DEMO_MODE!=='true')})
        }
        const query=validateSearch(body)
        const configured=gatewayUrl(env,query.mode)||(query.mode==='flight'&&env.DUFFEL_ACCESS_TOKEN)||env.ROAM_DEMO_MODE==='true'
        return json(res,200,{offers:await searchMode(query),unconfigured:configured?[]:[query.mode]})
      }
      if (req.method==='POST' && path==='/api/partner/checkout') {
        const body=await bodyOf(req)
        let offer=partnerOffers.get(body.offerId)
        if (!offer && env.VERCEL && String(body.offerId).startsWith('partner-')) {
          try { offer=JSON.parse(Buffer.from(body.offerId.slice(8),'base64url').toString()) } catch {}
        }
        if (!offer || Date.now()-offer.createdAt>600000 || body.confirm!==true) throw new Error('Search again and confirm the selected partner offer.')
        if (!modes.includes(offer.mode)) throw new Error('Invalid partner mode.')
        if (env.VERCEL && (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN)) throw new Error('Configure partner session storage before checkout.')
        const session=await gatewayRequest(env,offer.mode,'/checkout',{offerId:offer.offerId})
        const url=new URL(session.checkoutUrl)
        if (url.protocol!=='https:') throw new Error('Partner checkout URL must use HTTPS.')
        const id='PG-'+randomUUID()
        if (session.reference) await repository.put(id,'partner',{mode:offer.mode,reference:session.reference})
        return json(res,200,{checkoutUrl:url.href,trackingId:session.reference?id:null})
      }
      if (req.method==='GET' && path.startsWith('/api/partner/tracking/')) {
        const booking=await repository.get(path.split('/').pop(),'partner')
        if (!booking) return json(res,404,{error:'Partner tracking session expired.'})
        return json(res,200,await gatewayRequest(env,booking.mode,'/tracking/'+encodeURIComponent(booking.reference)))
      }
      if (req.method==='POST' && path==='/api/demo-bookings') {
        if(env.ROAM_DEMO_MODE!=='true')return json(res,404,{error:'Demo bookings are disabled.'})
        const query=validateSearch(await bodyOf(req))
        const booking={id:'RM-'+randomUUID().slice(0,8).toUpperCase(),...query,createdAt:Date.now(),source:'demo'}
        if (env.VERCEL) {
          booking.reference=booking.id
          booking.id='D-'+Buffer.from(JSON.stringify(booking)).toString('base64url')
        } else await repository.put(booking.id,'demo',booking)
        return json(res,201,booking)
      }
      if (req.method==='GET' && path.startsWith('/api/demo-bookings/')) {
        const id=path.split('/').pop()
        let booking
        if (env.VERCEL && id.startsWith('D-')) {
          try { booking=JSON.parse(Buffer.from(id.slice(2),'base64url').toString()) } catch {}
        } else booking=await repository.get(id,'demo')
        if (!booking) return json(res,404,{error:'Demo booking expired or server restarted.'})
        const progress=Math.min(1,Math.max(0,(Date.now()-booking.createdAt)/120000))
        return json(res,200,{...booking,progress,status:progress>=1?'Completed':'Simulated en route',updatedAt:Date.now()})
      }
      if (req.method==='POST' && path==='/api/flight/test-booking') {
        return json(res,201,await bookTestFlight(env,await bodyOf(req)))
      }
      if (req.method==='GET' && path==='/api/transit/vehicles') {
        if (!env.GTFS_RT_URL) return json(res,503,{error:'No GTFS Realtime feed configured.'})
        const response=await fetch(env.GTFS_RT_URL,{
          headers:env.GTFS_RT_TOKEN?{Authorization:'Bearer '+env.GTFS_RT_TOKEN}:{},signal:AbortSignal.timeout(15000)
        })
        if (!response.ok) throw new Error('Transit feed is unavailable.')
        const feed=GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(new Uint8Array(await response.arrayBuffer()))
        const vehicles=feed.entity.filter(e=>e.vehicle?.position).slice(0,100).map(e=>({
          id:e.vehicle.vehicle?.id||e.id, trip:e.vehicle.trip?.tripId,
          latitude:e.vehicle.position.latitude, longitude:e.vehicle.position.longitude,
          timestamp:Number(e.vehicle.timestamp?.toString()||0)
        }))
        return json(res,200,{vehicles,feedTimestamp:Number(feed.header.timestamp?.toString()||0)})
      }
      return json(res,404,{error:'API route not found.'})
    } catch (error) {
      return json(res,400,{error:error.message||'Request could not be completed.'})
    }
  }
}
