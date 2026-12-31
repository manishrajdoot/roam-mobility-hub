import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

export function createRepository(directory=process.env.ROAM_DATA_DIR||'data',env=process.env) {
  if (env.VERCEL) {
    async function command(args) {
      if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) throw new Error('Partner session storage must be configured for Vercel.')
      const response=await fetch(env.UPSTASH_REDIS_REST_URL,{
        method:'POST',headers:{Authorization:'Bearer '+env.UPSTASH_REDIS_REST_TOKEN,'Content-Type':'application/json'},
        body:JSON.stringify(args),signal:AbortSignal.timeout(10000)
      })
      const data=await response.json()
      if (!response.ok || data.error) throw new Error('Session storage is unavailable.')
      return data.result
    }
    return {
      async put(id,kind,value) { await command(['SET','roam:'+kind+':'+id,JSON.stringify(value)]) },
      async get(id,kind) {
        const value=await command(['GET','roam:'+kind+':'+id])
        return value?JSON.parse(value):null
      }
    }
  }
  let db
  function connection() {
    if (!db) {
      mkdirSync(resolve(directory),{recursive:true})
      db=new DatabaseSync(resolve(directory,'roam.sqlite'))
      db.exec('CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, kind TEXT NOT NULL, payload TEXT NOT NULL)')
    }
    return db
  }
  return {
    put(id,kind,value) {
      connection().prepare('INSERT OR REPLACE INTO sessions (id,kind,payload) VALUES (?,?,?)').run(id,kind,JSON.stringify(value))
    },
    get(id,kind) {
      const row=connection().prepare('SELECT payload FROM sessions WHERE id=? AND kind=?').get(id,kind)
      return row?JSON.parse(row.payload):null
    }
  }
}
