import test from 'node:test'
import assert from 'node:assert/strict'
import { readSearchLink, searchLink } from './searchLinks.js'

test('shared searches preserve route, mode, date and travelers',()=>{
  const query={origin:'New Delhi',destination:'São Paulo',mode:'flight',date:'2027-01-15',travelers:3}
  const link=new URL(searchLink('https://example.com',query))
  assert.deepEqual(readSearchLink(link.search,'2026-12-31'),query)
})
test('invalid shared search values fall back to usable defaults',()=>{
  const q=readSearchLink('?mode=unknown&date=2027-02-31&travelers=99&from=Delhi&to=Delhi','2026-12-31')
  assert.deepEqual(q,{mode:'all',origin:'Jaipur',destination:'Delhi',date:'2026-12-31',travelers:1})
})
