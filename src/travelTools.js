export const toolsKey='roam-travel-tools-v1'
export function readTools(){
  try{
    const data=JSON.parse(localStorage.getItem(toolsKey)||'{}')
    return {plans:Array.isArray(data.plans)?data.plans:[],wallet:Array.isArray(data.wallet)?data.wallet:[],reminders:Array.isArray(data.reminders)?data.reminders:[],notifications:Boolean(data.notifications)}
  }catch{return {plans:[],wallet:[],reminders:[],notifications:false}}
}
export function writeTools(data){
  localStorage.setItem(toolsKey,JSON.stringify(data))
  window.dispatchEvent(new Event('roam-tools-updated'))
}
export function allocateBudget(total){
  const cents=Math.round(Number(total)*100)
  if(!Number.isFinite(cents)||cents<0)return []
  const parts=[['transport',.4],['stay',.3],['food',.2]]
  const amounts=parts.map(([key,share])=>[key,Math.floor(cents*share)])
  amounts.push(['reserve',cents-amounts.reduce((sum,[,n])=>sum+n,0)])
  return amounts.map(([key,n])=>[key,n/100])
}
export function planDays(days){
  const count=Math.min(14,Math.max(1,Math.floor(Number(days)||1)))
  return Array.from({length:count},(_,i)=>i===0?'arrival':i===count-1?'departure':'explore')
}
export function calendarEvent(reminder){
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
  const start=reminder.when.replace(/[-:]/g,'')+'00'
  const escape=s=>String(s).replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(',','\\,').replaceAll(';','\\;').replaceAll('\r','')
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Roam//Travel reminders//EN','BEGIN:VEVENT',
    'UID:'+reminder.id+'@roam-mobility-hub','DTSTAMP:'+stamp,'DTSTART:'+start,
    'SUMMARY:'+escape(reminder.title),'END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
export function downloadFile(name,content,type){
  const url=URL.createObjectURL(new Blob([content],{type}))
  const a=document.createElement('a');a.href=url;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
