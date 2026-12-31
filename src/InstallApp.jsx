import React, { useEffect, useState } from 'react'

export function InstallApp(){
  const [prompt,setPrompt]=useState(null),[help,setHelp]=useState(false),[installed,setInstalled]=useState(false)
  useEffect(()=>{
    const onPrompt=e=>{e.preventDefault();setPrompt(e)}
    const onInstalled=()=>{setInstalled(true);setPrompt(null);setHelp(false)}
    window.addEventListener('beforeinstallprompt',onPrompt)
    window.addEventListener('appinstalled',onInstalled)
    if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)setInstalled(true)
    if(import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
    return()=>{window.removeEventListener('beforeinstallprompt',onPrompt);window.removeEventListener('appinstalled',onInstalled)}
  },[])
  async function install(){
    if(prompt){await prompt.prompt();await prompt.userChoice;setPrompt(null)}else setHelp(!help)
  }
  if(installed)return null
  return <div className="install-wrap"><button className="outline" onClick={install}>↓ Install app</button>
    {help&&<div className="install-help" role="status"><strong>Install Roam</strong><p>On iPhone or iPad, open Share and choose Add to Home Screen. On Chrome or Edge, use the browser menu’s Install app option when available.</p>
      <button className="text-button" onClick={()=>setHelp(false)}>Close</button></div>}</div>
}
