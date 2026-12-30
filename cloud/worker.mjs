import {drive} from './drive.mjs'
const auth='https://oauth2.googleapis.com/token'
const session='__Host-spinly', flow='__Host-spinly-flow'
const enc=new TextEncoder()
const b64=data=>btoa(String.fromCharCode(...new Uint8Array(data))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
const random=n=>crypto.getRandomValues(new Uint8Array(n))
async function seal(key,name,data){
  const iv=random(12)
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(name)},key,enc.encode(JSON.stringify(data)))
  return b64(iv)+'.'+b64(cipher)
}
async function open(req,key,name){
  try{
    const part=req.headers.get('Cookie').split(/;\s*/).find(x=>x.startsWith(name+'='))
    const [iv,cipher]=part.slice(name.length+1).split('.')
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv),additionalData:enc.encode(name)},key,decode(cipher))
    const data=JSON.parse(new TextDecoder().decode(bytes))
    if(data.until>Date.now())return data
  }catch{}
}
function cookie(h,name,value='',age=0){
  h.append('Set-Cookie',name+'='+value+'; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax; Path=/')
}
async function tokens(env,fields){
  const r=await fetch(auth,{method:'POST',body:new URLSearchParams({
    client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,...fields
  })})
  if(!r.ok){
    if((await r.json()).error==='invalid_grant')return null
    throw Error('OAuth')
  }
  return r.json()
}
async function api(req,env,url,h){
  const fail=(status)=>new Response(null,{status,headers:h})
  if(!env.GOOGLE_CLIENT_ID||!env.GOOGLE_CLIENT_SECRET||!env.OWNER_EMAIL||!env.SESSION_KEY||!env.APP_ORIGIN)return fail(503)
  if(url.origin!==env.APP_ORIGIN||url.protocol!=='https:')return fail(403)
  const key=await crypto.subtle.importKey('raw',decode(env.SESSION_KEY),'AES-GCM',false,['encrypt','decrypt'])
  const callback=url.origin+'/api/callback'
  const redirect=location=>{h.set('Location',location);return fail(303)}
  const path=url.pathname
  if(req.method==='GET'&&path==='/api/login'){
    const state=b64(random(32)), verifier=b64(random(48))
    const challenge=b64(await crypto.subtle.digest('SHA-256',enc.encode(verifier)))
    cookie(h,flow,await seal(key,flow,{state,verifier,until:Date.now()+600000}),600)
    return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({
      client_id:env.GOOGLE_CLIENT_ID,redirect_uri:callback,response_type:'code',state,
      scope:'openid email https://www.googleapis.com/auth/drive.file',
      access_type:'offline',prompt:'consent select_account',code_challenge:challenge,code_challenge_method:'S256'
    }))
  }
  const owner=env.OWNER_EMAIL.trim().toLowerCase()
  if(req.method==='GET'&&path==='/api/callback'){
    const f=await open(req,key,flow)
    cookie(h,flow)
    if(!f||f.state!==url.searchParams.get('state')||!url.searchParams.has('code'))return redirect('/?error=login')
    const t=await tokens(env,{code:url.searchParams.get('code'),grant_type:'authorization_code',redirect_uri:callback,code_verifier:f.verifier})
    if(!t?.refresh_token)return redirect('/?error=login')
    const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+t.access_token}})
    const user=await profile.json()
    if(!profile.ok||user.email_verified!==true||user.email?.toLowerCase()!==owner)return redirect('/?error=owner')
    const data={owner,until:Date.now()+30*86400000,refresh:t.refresh_token,access:t.access_token,expires:Date.now()+t.expires_in*1000}
    cookie(h,session,await seal(key,session,data),2592000)
    return redirect('/')
  }
  if(req.method!=='GET'&&(req.headers.get('Origin')!==url.origin||req.headers.get('X-Spinly')!=='1'))return fail(403)
  if(path==='/api/logout'&&req.method==='POST'){cookie(h,session);return fail(204)}
  const s=await open(req,key,session)
  if(!s||s.owner!==owner)return fail(401)
  if(s.expires<Date.now()+90000){
    const t=await tokens(env,{refresh_token:s.refresh,grant_type:'refresh_token'})
    if(!t){cookie(h,session);return fail(401)}
    s.access=t.access_token;s.refresh=t.refresh_token||s.refresh;s.expires=Date.now()+t.expires_in*1000
    cookie(h,session,await seal(key,session,s),Math.floor((s.until-Date.now())/1000))
  }
  return drive(req,url,h,s.access)
}
export default {async fetch(req,env){
  const url=new URL(req.url)
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
  const h=new Headers({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff'})
  try{return await api(req,env,url,h)}catch{return new Response(null,{status:502,headers:h})}
}}
