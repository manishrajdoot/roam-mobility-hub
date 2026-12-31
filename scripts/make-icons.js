import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0})
function crc(b){let n=0xffffffff;for(const v of b)n=table[(n^v)&255]^(n>>>8);return (n^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([len,t,data,sum])}
function icon(size){
  const raw=Buffer.alloc((size*4+1)*size)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const a=(x+.5)/size*512-256,b=(y+.5)/size*512-256,r=Math.hypot(a,b)
    let color=[25,103,84,255]
    if(Math.abs(r-146)<11)color=[229,241,223,255]
    const u=(a-b)/Math.SQRT2,v=(a+b)/Math.SQRT2
    if(Math.abs(u)<104 && Math.abs(v)<(104-Math.abs(u))*.31)color=u>0?[232,173,97,255]:[229,241,223,255]
    const i=y*(size*4+1)+1+x*4;raw.set(color,i)
  }
  const h=Buffer.alloc(13);h.writeUInt32BE(size,0);h.writeUInt32BE(size,4);h[8]=8;h[9]=6
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
mkdirSync('public/icons',{recursive:true})
for(const size of [192,512])writeFileSync('public/icons/roam-'+size+'.png',icon(size))
