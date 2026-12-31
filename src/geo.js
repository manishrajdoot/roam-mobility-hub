export const cities=[
  ['Jaipur',26.9124,75.7873],['Delhi',28.6139,77.209],['Mumbai',19.076,72.8777],['Bengaluru',12.9716,77.5946],
  ['Hyderabad',17.385,78.4867],['Chennai',13.0827,80.2707],['Kolkata',22.5726,88.3639],['Pune',18.5204,73.8567],
  ['Ahmedabad',23.0225,72.5714],['Lucknow',26.8467,80.9462],['Agra',27.1767,78.0081],['Goa',15.2993,74.124],
  ['Chandigarh',30.7333,76.7794],['Indore',22.7196,75.8577],['Udaipur',24.5854,73.7125],['Jodhpur',26.2389,73.0243],
  ['New York',40.7128,-74.006],['Los Angeles',34.0522,-118.2437],['Chicago',41.8781,-87.6298],['San Francisco',37.7749,-122.4194],
  ['London',51.5072,-0.1276],['Paris',48.8566,2.3522],['Dubai',25.2048,55.2708],['Singapore',1.3521,103.8198],
  ['Tokyo',35.6762,139.6503],['Sydney',-33.8688,151.2093],['Toronto',43.6532,-79.3832],['Berlin',52.52,13.405],
  ['Rome',41.9028,12.4964],['Bangkok',13.7563,100.5018],['Kathmandu',27.7172,85.324],['Dhaka',23.8103,90.4125]
]
export function cityPoint(name){
  const key=String(name||'').split(',')[0].trim().toLowerCase()
  const city=cities.find(([n])=>n.toLowerCase()===key||key==='new delhi'&&n==='Delhi'||key==='bangalore'&&n==='Bengaluru')
  return city?{label:city[0],lat:city[1],lng:city[2],precision:'city'}:null
}
const rad=x=>x*Math.PI/180
export function distanceKm(a,b){
  if(!a||!b)return 0
  const dLat=rad(b.lat-a.lat),dLng=rad(b.lng-a.lng)
  const h=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLng/2)**2
  return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)))
}
export function greatCircle(a,b,count=48){
  if(!a||!b)return []
  const vector=p=>[Math.cos(rad(p.lat))*Math.cos(rad(p.lng)),Math.cos(rad(p.lat))*Math.sin(rad(p.lng)),Math.sin(rad(p.lat))]
  const u=vector(a),v=vector(b),omega=Math.acos(Math.max(-1,Math.min(1,u.reduce((s,x,i)=>s+x*v[i],0))))
  if(Math.abs(Math.sin(omega))<1e-7)return [[a.lat,a.lng],[b.lat,b.lng]]
  let previous=a.lng
  return Array.from({length:count+1},(_,i)=>{
    const t=i/count,k=Math.sin((1-t)*omega)/Math.sin(omega),m=Math.sin(t*omega)/Math.sin(omega)
    const [x,y,z]=u.map((n,j)=>k*n+m*v[j])
    const lat=Math.atan2(z,Math.hypot(x,y))*180/Math.PI
    let lng=Math.atan2(y,x)*180/Math.PI
    while(lng-previous>180)lng-=360
    while(lng-previous< -180)lng+=360
    previous=lng
    return [lat,lng]
  })
}
export function mapsLink(origin,destination,mode='transit'){
  const url=new URL('https://www.google.com/maps/dir/')
  url.search=new URLSearchParams({api:'1',origin,destination,travelmode:mode}).toString()
  return url.href
}
export function uberLink(clientId,origin,destination){
  if(!clientId||!origin||!destination)return null
  const url=new URL('https://m.uber.com/looking')
  const location=p=>JSON.stringify({latitude:p.lat,longitude:p.lng,addressLine1:p.label})
  url.search=new URLSearchParams({client_id:clientId,pickup:location(origin),'drop[0]':location(destination)}).toString()
  return url.href
}
