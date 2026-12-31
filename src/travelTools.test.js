import test from 'node:test'
import assert from 'node:assert/strict'
import { allocateBudget, calendarEvent, planDays } from './travelTools.js'

test('budget allocations preserve the total to the nearest cent',()=>{
  for(const total of [1,15000,125.37]){
    const parts=allocateBudget(total)
    assert.equal(parts.length,4)
    assert.equal(Math.round(parts.reduce((s,[,n])=>s+n,0)*100),Math.round(total*100))
  }
  assert.deepEqual(allocateBudget(-1),[])
})
test('itineraries have bounded day counts',()=>{
  assert.deepEqual(planDays(3),['arrival','explore','departure'])
  assert.equal(planDays(99).length,14)
  assert.equal(planDays(0).length,1)
})
test('calendar export preserves local time and escapes event text',()=>{
  const event=calendarEvent({id:'test',title:'Train, Delhi; return',when:'2027-01-10T09:30'})
  assert.match(event,/DTSTART:20270110T093000/)
  assert.ok(event.includes('SUMMARY:Train\\, Delhi\\; return'))
  assert.ok(event.includes('BEGIN:VEVENT'))
})
