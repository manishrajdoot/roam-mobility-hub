import test from 'node:test'
import assert from 'node:assert/strict'
import { createApi } from './api.js'
import { modes } from './providers.js'

async function request(api,method,url,body){
  let status,data
  const res={writeHead(s){status=s},end(s){data=JSON.parse(s)}}
  await api({method,url,body},res)
  return {status,data}
}
const query={mode:'all',origin:'Delhi',destination:'Mumbai',date:'2027-01-10',travelers:2}
test('multi-mode search returns labeled options for every mode',async()=>{
  const result=await request(createApi({ROAM_DEMO_MODE:'true'}),'POST','/api/search',query)
  assert.equal(result.status,200)
  assert.equal(result.data.offers.length,modes.length*3)
  for(const mode of modes)assert.ok(result.data.offers.some(o=>o.mode===mode&&o.source==='demo'))
  assert.deepEqual(result.data.unavailable,[])
})
test('Vercel demo tracking works across independent function instances',async()=>{
  const booking=await request(createApi({VERCEL:'1',ROAM_DEMO_MODE:'true'}),'POST','/api/demo-bookings',{...query,mode:'train'})
  assert.equal(booking.status,201)
  const tracking=await request(createApi({VERCEL:'1'}),'GET','/api/demo-bookings/'+booking.data.id)
  assert.equal(tracking.status,200)
  assert.equal(tracking.data.origin,query.origin)
  assert.ok(tracking.data.progress>=0&&tracking.data.progress<=1)
})

test('unconfigured production search does not invent fares or bookings',async()=>{
  const api=createApi({})
  const result=await request(api,'POST','/api/search',query)
  assert.deepEqual(result.data.offers,[])
  assert.deepEqual(result.data.unconfigured,modes)
  assert.equal((await request(api,'POST','/api/demo-bookings',{...query,mode:'train'})).status,404)
})
test('invalid multi-mode requests return a readable error',async()=>{
  const result=await request(createApi({}),'POST','/api/search',{...query,destination:'Delhi'})
  assert.equal(result.status,400)
  assert.match(result.data.error,/different locations/)
})
