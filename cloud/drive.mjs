const base='https://www.googleapis.com/drive/v3/files'
const upload='https://www.googleapis.com/upload/drive/v3/files'
const valid=id=>typeof id==='string'&&/^[\w-]{8,180}$/.test(id)
const marker=kind=>({spinly:kind})
export async function drive(req,url,h,access){
  const end=(status,body=null)=>new Response(body,{status,headers:h})
  const json=data=>Response.json(data,{headers:h})
  const call=(target,method='GET',body,headers={})=>fetch(target,{
    method,body,headers:{Authorization:'Bearer '+access,...headers},redirect:'manual'
  })
  const error=r=>end([401,403,404,409,412,429,507].includes(r.status)?r.status:502)
  const {pathname:p}=url,method=req.method
  const type={'Content-Type':'application/json'}
  if(p==='/api/library'&&method==='POST'){
    const q="trashed=false and appProperties has { key='spinly' and value='folder' }"
    const found=await call(base+'?'+new URLSearchParams({q,fields:'files(id)',orderBy:'createdTime'}))
    if(!found.ok)return error(found)
    let folder=(await found.json()).files[0]?.id
    if(!folder){
      const r=await call(base,'POST',JSON.stringify({name:'Spinly',mimeType:'application/vnd.google-apps.folder',appProperties:marker('folder')}),type)
      if(!r.ok)return error(r)
      folder=(await r.json()).id
    }
    const query="'"+folder+"' in parents and trashed=false and appProperties has { key='spinly' and value='catalogue' }"
    const result=await call(base+'?'+new URLSearchParams({q:query,fields:'files(id,version)',orderBy:'createdTime'}))
    if(!result.ok)return error(result)
    const file=(await result.json()).files[0]
    if(!file){
      const r=await call(base+'?fields=id,version','POST',JSON.stringify({name:'catalogue.json',parents:[folder],mimeType:'application/json',appProperties:marker('catalogue')}),type)
      if(!r.ok)return error(r)
      return json({folder,...await r.json(),albums:[],audio:{}})
    }
    const data=await call(base+'/'+file.id+'?alt=media')
    if(!data.ok)return error(data)
    const text=await data.text()
    const {albums,audio}=text?JSON.parse(text):{albums:[],audio:{}}
    if(!Array.isArray(albums)||!audio)return end(422)
    return json({folder,...file,albums,audio})
  }
  const id=url.searchParams.get('id')
  if(!valid(id))return end(400)
  if(p==='/api/media'&&method==='GET'){
    const range=req.headers.get('Range')
    if(range&&!/^bytes=\d*-\d*$/.test(range))return end(416)
    const r=await call(base+'/'+id+'?alt=media','GET',undefined,range?{Range:range}:{})
    if(!r.ok)return r.status===416?end(416):error(r)
    if(!/^(audio\/[a-z0-9.+-]+|image\/(png|jpeg|webp))$/i.test(r.headers.get('Content-Type')))return end(415)
    for(const k of ['Content-Type','Content-Length','Content-Range'])if(r.headers.has(k))h.set(k,r.headers.get(k))
    h.set('Accept-Ranges','bytes')
    return end(r.status,r.body)
  }
  if(method!=='PUT')return end(405)
  const meta=await call(base+'/'+id+'?fields=appProperties,version,trashed')
  if(!meta.ok)return error(meta)
  const info=await meta.json()
  if(info.trashed)return end(404)
  if(p==='/api/catalogue'&&info.appProperties?.spinly==='catalogue'){
    if(info.version!==url.searchParams.get('v'))return end(409)
    if(!req.headers.has('Content-Length')||+req.headers.get('Content-Length')>4000000)return end(413)
    const data=await req.json()
    if(!Array.isArray(data.albums)||!data.audio)return end(400)
    const r=await call(upload+'/'+id+'?uploadType=media&fields=version','PATCH',JSON.stringify({albums:data.albums,audio:data.audio}),type)
    return r.ok?json(await r.json()):error(r)
  }
  if(p==='/api/upload'&&info.appProperties?.spinly==='folder'){
    const mime=req.headers.get('Content-Type'),size=req.headers.get('Content-Length')
    if(!/^(audio\/[a-z0-9.+-]+|image\/(png|jpeg|webp))$/i.test(mime))return end(415)
    if(!Number(size)||Number(size)>95000000)return end(413)
    const name=(url.searchParams.get('name')||'Piste').slice(0,200)
    const r=await call(upload+'?uploadType=resumable&fields=id','POST',JSON.stringify({name,parents:[id],appProperties:marker('media')}),{
      ...type,'X-Upload-Content-Type':mime,'X-Upload-Content-Length':size
    })
    if(!r.ok)return error(r)
    const target=new URL(r.headers.get('Location'))
    if(target.origin!=='https://www.googleapis.com'||!target.pathname.startsWith('/upload/drive/'))return end(502)
    const put=await call(target,'PUT',req.body,{'Content-Type':mime,'Content-Length':size})
    return put.ok?json(await put.json()):error(put)
  }
  return end(403)
}
