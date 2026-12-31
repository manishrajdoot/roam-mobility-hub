import test from 'node:test'
import assert from 'node:assert/strict'
import { modes, validateSearch, demoOffers, gatewayUrl } from './providers.js'

const query={mode:'train',origin:'Delhi',destination:'Mumbai',date:'2027-01-10',travelers:2}
test('all transport modes return labeled demo offers',()=>{
  for (const mode of modes) {
    const offers=demoOffers(validateSearch({...query,mode}))
    assert.equal(offers.length,3)
    assert.ok(offers.every(o=>o.source==='demo' && o.price>0 && o.mode===mode))
  }
})
test('invalid routes and traveler counts are rejected',()=>{
  assert.throws(()=>validateSearch({...query,destination:'Delhi'}))
  assert.throws(()=>validateSearch({...query,travelers:0}))
  assert.throws(()=>validateSearch({...query,mode:'unknown'}))
})
test('gateway configuration is mode specific',()=>{
  assert.equal(gatewayUrl({ROAM_TRAIN_GATEWAY_URL:'https://example.com/'},'train'),'https://example.com')
  assert.equal(gatewayUrl({},'bus'),undefined)
})
