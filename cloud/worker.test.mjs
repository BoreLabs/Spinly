import {test} from 'node:test'
import assert from 'node:assert/strict'
import worker from './worker.mjs'
const origin='https://spinly.test'
const env={APP_ORIGIN:origin,OWNER_EMAIL:'owner@example.org',SESSION_KEY:Buffer.alloc(32,1).toString('base64url'),GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'fixture'}
const req=(path,cookie='',method='GET',headers={},body)=>worker.fetch(new Request(origin+'/api/'+path,{method,headers:{cookie,origin,'X-Spinly':'1',...headers},body}),env)
const cookie=(r,prefix)=>r.headers.getSetCookie().find(s=>s.startsWith('__Host-spinly'+prefix+'=')).split(';')[0]
test('Configuration, contrôle des accès et origine',async()=>{
  assert.equal((await worker.fetch(new Request(origin+'/api/login'),{})).status,503)
  assert.equal((await req('library','','POST')).status,401)
  assert.equal((await req('logout','','POST',{origin:'https://example.net'})).status,403)
  assert.equal((await req('callback?code=x&state=y')).headers.get('location'),'/?error=login')
})
test('OAuth, renouvellement, catalogue, import, lecture partielle et déconnexion',async t=>{
  let refresh=0,email='other@example.org',range
  t.mock.method(globalThis,'fetch',async(target,opts)=>{
    const u=new URL(target)
    if(u.hostname==='oauth2.googleapis.com'){
      if(opts.body.get('grant_type')==='refresh_token')refresh++
      return Response.json({refresh_token:'private-refresh',access_token:'private-access',expires_in:refresh?3600:5})
    }
    if(u.hostname==='openidconnect.googleapis.com')return Response.json({email,email_verified:true})
    if(u.searchParams.has('q'))return Response.json({files:[{id:u.searchParams.get('q').includes('folder')?'folder123':'catalogue123',version:'8'}]})
    if(u.pathname.endsWith('media123')){
      range=opts.headers.Range
      return new Response('ab',{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes 0-1/4'}})
    }
    if(u.searchParams.has('alt'))return Response.json({albums:[],audio:{}})
    if(u.searchParams.get('uploadType')==='resumable')return new Response(null,{headers:{Location:'https://www.googleapis.com/upload/drive/v3/files?upload_id=test'}})
    if(u.searchParams.has('upload_id'))return Response.json({id:'media123'})
    return Response.json({appProperties:{spinly:u.pathname.endsWith('folder123')?'folder':'catalogue'},version:'8'})
  })
  async function login(){
    const r=await req('login')
    const u=new URL(r.headers.get('Location'))
    assert.equal(u.searchParams.get('code_challenge_method'),'S256')
    return req('callback?code=test&state='+u.searchParams.get('state'),cookie(r,'-flow'))
  }
  assert.equal((await login()).headers.get('Location'),'/?error=owner')
  email=env.OWNER_EMAIL
  const logged=await login()
  assert.match(logged.headers.getSetCookie()[1],/Secure; HttpOnly/)
  const c=cookie(logged,'')
  assert.ok(!c.includes('private-'))
  assert.equal((await req('library',c+'xx','POST')).status,401)
  const data=await req('library',c,'POST')
  assert.equal((await data.json()).folder,'folder123')
  assert.equal(refresh,1)
  const fresh=cookie(data,'')
  assert.equal((await req('catalogue?id=catalogue123&v=7',fresh,'PUT')).status,409)
  const upload=await req('upload?id=folder123',fresh,'PUT',{'Content-Type':'audio/mpeg','Content-Length':'2'},'ab')
  assert.equal((await upload.json()).id,'media123')
  const audio=await req('media?id=media123',fresh,'GET',{Range:'bytes=0-1'})
  assert.equal(range,'bytes=0-1')
  assert.equal(audio.status,206)
  assert.equal(await audio.text(),'ab')
  assert.equal(refresh,1)
  assert.match((await req('logout',fresh,'POST')).headers.get('Set-Cookie'),/Max-Age=0/)
})
