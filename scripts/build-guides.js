import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const base='https://roam-mobility-hub.vercel.app'
const guides=[
  {
    slug:'flights',mode:'flight',title:'Flight planning guide',
    description:'Prepare a domestic or international flight search, compare fare details and plan airport transfers.',
    sections:[
      ['Choose your airports','A city may have several airports. Check the departure and arrival airport codes before searching. For example, Jaipur uses JAI and Delhi uses DEL.'],
      ['Compare the full journey','Check the fare currency, baggage allowance, connection time and arrival date. Allow time for immigration and airport transfers on international trips.'],
      ['Continue to booking','Use the airline or flight provider to confirm the current fare and ticket conditions. Availability can change before payment.']
    ]
  },
  {
    slug:'trains',mode:'train',title:'Train travel planning guide',
    description:'Plan a rail journey by checking station names, train classes, schedules and booking options.',
    sections:[
      ['Check the stations','Enter the actual departure and arrival stations where possible. Large cities often have multiple stations with different connections.'],
      ['Compare services','Review departure time, journey duration, class and seat availability with the rail operator. Some services require a reservation.'],
      ['Before you travel','Keep the booking reference and check the operator for platform changes or disruption information.']
    ]
  },
  {
    slug:'buses',mode:'bus',title:'Bus journey planning guide',
    description:'Explore intercity bus journeys and check boarding points, arrival stops and operator booking details.',
    sections:[
      ['Find the boarding point','Intercity buses may depart from several terminals in one city. Confirm the pickup address and how you will get there.'],
      ['Compare the options','Check journey duration, luggage rules, seating type and cancellation conditions directly with the operator.'],
      ['Confirm your ticket','Review the date and passenger details on the booking provider before paying. Keep your ticket available for boarding.']
    ]
  },
  {
    slug:'taxis',mode:'taxi',title:'Taxi and city ride planning guide',
    description:'Prepare a taxi trip with pickup and destination details, map directions and local ride providers.',
    sections:[
      ['Set a precise pickup','Choose a street address or map pin for the pickup. At airports and stations, check the designated ride pickup area.'],
      ['Review the fare','The ride provider can show an available estimate for your location. Traffic, tolls and waiting time may affect the final fare.'],
      ['Follow your ride','Use the provider app for driver details and trip status. Roam can open directions for your chosen route.']
    ]
  },
  {
    slug:'bike-rides',mode:'bike',title:'Bike ride planning guide',
    description:'Plan a short bike journey or explore motorcycle taxi providers where local services are available.',
    sections:[
      ['Choose the ride type','A cycling route and a motorcycle taxi are different services. Check which option is available for your location.'],
      ['Review pickup and dropoff','Set clear map points and confirm the locations in the provider app before requesting a ride.'],
      ['Check local conditions','Consider weather, road conditions and helmet requirements. For a booked ride, review the provider estimate and availability.']
    ]
  }
]
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
for(const g of guides){
  const path='/guides/'+g.slug+'/'
  const dir=join('dist','guides',g.slug)
  await mkdir(dir,{recursive:true})
  const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(g.title)} | Roam Mobility Hub</title>
<meta name="description" content="${escape(g.description)}">
<link rel="canonical" href="${base}${path}">
<meta property="og:title" content="${escape(g.title)} | Roam">
<meta property="og:description" content="${escape(g.description)}">
<meta property="og:url" content="${base}${path}">
<link rel="stylesheet" href="/seo.css"></head>
<body><main class="travel-guides"><p><a href="/">Roam Mobility Hub</a></p>
<h1>${escape(g.title)}</h1><p>${escape(g.description)}</p>
${g.sections.map(([h,p])=>`<section><h2>${escape(h)}</h2><p>${escape(p)}</p></section>`).join('')}
<p><a href="/?mode=${g.mode}">Open ${escape(g.title.toLowerCase())} in Roam</a></p>
<nav aria-label="More travel guides">${guides.filter(x=>x!==g).map(x=>`<a href="/guides/${x.slug}/">${escape(x.title)}</a>`).join('')}</nav>
</main></body></html>`
  await writeFile(join(dir,'index.html'),html)
}
await writeFile('dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/',...guides.map(g=>'/guides/'+g.slug+'/')].map(p=>`<url><loc>${base}${p}</loc></url>`).join('\n')}
</urlset>`)
