import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApi } from './api.js'

const root=resolve(fileURLToPath(new URL('../dist',import.meta.url)))
const api=createApi()
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.webmanifest':'application/manifest+json'}
const server=createServer(async(req,res)=>{
  const serve=async()=>{
    try {
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
      const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname))
      if (!file.startsWith(root+sep)) throw new Error('Invalid path')
      const content=await readFile(file)
      res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'})
      res.end(content)
    } catch {res.writeHead(404);res.end('Not found')}
  }
  await api(req,res,serve)
})
server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('Roam running at http://localhost:'+(process.env.PORT||3000)))
