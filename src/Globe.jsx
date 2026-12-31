import React, { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { feature } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'

function texture(){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#235b59';ctx.fillRect(0,0,1024,512)
  ctx.strokeStyle='#46817b';ctx.lineWidth=.6
  for(let x=0;x<1024;x+=28.44){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,512);ctx.stroke()}
  for(let y=0;y<512;y+=28.44){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1024,y);ctx.stroke()}
  const countries=feature(world,world.objects.countries).features
  for(const country of countries){
    const polys=country.geometry.type==='Polygon'?[country.geometry.coordinates]:country.geometry.coordinates
    for(const polygon of polys){
      ctx.beginPath()
      for(const ring of polygon){
        ring.forEach(([lng,lat],i)=>{const x=(lng+180)/360*1024,y=(90-lat)/180*512;i?ctx.lineTo(x,y):ctx.moveTo(x,y)})
        ctx.closePath()
      }
      ctx.fillStyle='#87b49a';ctx.fill('evenodd');ctx.strokeStyle='#b6ceb0';ctx.lineWidth=.65;ctx.stroke()
    }
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return map
}
function position(lat,lng,r){
  const a=lat*Math.PI/180,b=lng*Math.PI/180
  return new THREE.Vector3(r*Math.cos(a)*Math.cos(b),r*Math.sin(a),-r*Math.cos(a)*Math.sin(b))
}
function Earth({reduced}){
  const group=useRef(),marker=useRef()
  const map=useMemo(texture,[])
  const curve=useMemo(()=>{
    const a=position(26.91,75.78,1.36),b=position(51.5,-.12,1.36)
    const points=Array.from({length:65},(_,i)=>{
      const t=i/64
      return a.clone().lerp(b,t).normalize().multiplyScalar(1.36+Math.sin(t*Math.PI)*.28)
    })
    return new THREE.CatmullRomCurve3(points)
  },[])
  useFrame(({clock},delta)=>{
    if(!reduced&&group.current)group.current.rotation.y-=Math.min(delta,.05)*.055
    if(!reduced&&marker.current)marker.current.position.copy(curve.getPoint((clock.elapsedTime*.09)%1))
  })
  return <group ref={group} rotation={[.08,-1.6,-.12]}>
    <mesh><sphereGeometry args={[1.35,80,48]}/><meshStandardMaterial map={map} roughness={0.86}/></mesh>
    <mesh><tubeGeometry args={[curve,64,.009,8,false]}/><meshBasicMaterial color="#f5c779"/></mesh>
    <mesh ref={marker} position={curve.getPoint(0)}><sphereGeometry args={[.035,16,12]}/><meshBasicMaterial color="#ffe5ad"/></mesh>
    {[position(26.91,75.78,1.36),position(51.5,-.12,1.36)].map((p,i)=><mesh key={i} position={p}><sphereGeometry args={[.025,12,10]}/><meshBasicMaterial color="#ffdc99"/></mesh>)}
  </group>
}
export default function Globe(){
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return <div className="globe-canvas" aria-hidden="true"><Canvas camera={{position:[0,0,4.5],fov:39}} dpr={[1,1.5]} frameloop={reduced?'demand':'always'} gl={{alpha:true,antialias:true}}>
    <ambientLight intensity={1.65}/><directionalLight position={[3,4,5]} intensity={2.1} color="#fff1d6"/>
    <Earth reduced={reduced}/>
  </Canvas></div>
}
