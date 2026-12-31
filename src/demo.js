export const transportModes=[
  ['flight','Flights'],['train','Trains'],['bus','Buses'],['taxi','Taxis'],['bike','Bike rides'],
  ['metro','Metro'],['ferry','Ferries'],['car','Car rental'],['shuttle','Shuttles']
]
export const searchModes=[['all','All modes'],...transportModes]
const examples={
  flight:[['Skyline Air','Cloudway Air','Horizon Air'],4200,110],
  train:[['Metro Rail','Intercity Express','Regional Rail'],650,240],
  bus:[['City Coach','Express Coach','Comfort Coach'],480,300],
  taxi:[['City Cab','Comfort Cab','Premium Cab'],390,45],
  bike:[['Moto Ride','City Bike','Moto Express'],120,35],
  metro:[['City Metro','Rapid Metro','Urban Rail'],55,35],
  ferry:[['Harbour Ferry','Coastal Ferry','Island Express'],320,60],
  car:[['City Rental','Comfort Rental','Touring Rental'],1800,120],
  shuttle:[['Airport Shuttle','City Shuttle','Express Shuttle'],250,55]
}
export function createDemoOffers(query,makeId=()=>crypto.randomUUID()){
  if(query.mode==='all')return transportModes.flatMap(([mode])=>createDemoOffers({...query,mode},makeId))
  const [names,base,minutes]=examples[query.mode]
  return names.map((provider,i)=>({
    id:'demo-'+makeId(),provider,mode:query.mode,origin:query.origin,destination:query.destination,
    date:query.date,travelers:query.travelers,price:(base+i*Math.round(base*.23))*query.travelers,
    currency:'INR',minutes:minutes+i*15,source:'demo'
  }))
}
