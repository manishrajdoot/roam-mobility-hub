import { createApi } from '../server/api.js'

const api=createApi(process.env)
export default async function handler(req,res) {
  await api(req,res)
}
