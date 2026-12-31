import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from '../src/catalog.js'
import { transportModes, createDemoOffers } from '../src/demo.js'

test('manifest includes installable PNG icons',()=>{
  const manifest=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'))
  assert.equal(manifest.display,'standalone')
  for(const size of [192,512]){
    const icon=manifest.icons.find(i=>i.sizes===size+'x'+size)
    assert.ok(icon)
    const png=readFileSync('public'+icon.src)
    assert.equal(png.readUInt32BE(16),size)
    assert.equal(png.readUInt32BE(20),size)
  }
})
test('directory modes and links are valid',()=>{
  const modes=new Set(transportModes.map(([id])=>id))
  assert.equal(new Set(catalog.map(p=>p.name)).size,catalog.length)
  for(const p of catalog){
    assert.ok(modes.has(p.mode))
    assert.equal(new URL(p.url).protocol,'https:')
  }
})
test('offline examples cover each transport mode',()=>{
  for(const [mode] of transportModes){
    const offers=createDemoOffers({mode,origin:'A',destination:'B',date:'2027-01-01',travelers:1},()=> 'test')
    assert.equal(offers.length,3)
    assert.ok(offers.every(o=>o.mode===mode&&o.source==='demo'))
  }
})
