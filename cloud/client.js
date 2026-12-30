window.cloud=(()=>{
  let catalogue,busy=false
  const messages={
    401:'Session expirée. Reconnecte-toi avec Google.',
    403:'Accès refusé. Vérifie les autorisations Drive et l’espace disponible.',
    409:'La collection a changé. Recharge la page avant de réessayer.',
    413:'Ce fichier est trop volumineux (95 Mo maximum).',
    415:'Format incompatible. Utilise un MP3 ou une pochette JPEG, WebP ou PNG.',
    429:'Trop de demandes. Réessaie dans un instant.',
    503:'La connexion à Google Drive attend la configuration du Worker.'
  }
  async function api(route,method='POST',body){
    const r=await fetch('/api/'+route,{method,headers:{'X-Spinly':'1'},body})
    if(!r.ok)throw Error(messages[r.status]||'Google Drive est indisponible. Réessaie dans un instant.')
    return r.status===204?null:r.json()
  }
  const media=id=>{
    if(!/^[\w-]{8,180}$/.test(id))throw Error('Identifiant de fichier invalide.')
    return '/api/media?id='+id
  }
  async function start(){
    const login=$('login'),error=new URLSearchParams(location.search).get('error')
    try{
      if(error){
        history.replaceState(null,'','/')
        throw Error(error==='owner'?'Ce compte ne fait pas partie de cette bibliothèque.':'Connexion annulée ou expirée.')
      }
      catalogue=await api('library')
      for(const a of catalogue.albums){
        if(!Array.isArray(a.tracks)||!a.tracks.length)continue
        albums.push({...a,cover:a.cover?media(a.cover):''})
      }
      for(const [k,id] of Object.entries(catalogue.audio))files.set(k,media(id))
      document.body.classList.remove('locked')
      draw()
    }catch(e){
      $('status').textContent=e.message===messages[401]?'Connecte-toi pour retrouver tes vinyles et tes morceaux sur Google Drive.':e.message
      if(e.message!==messages[503]){
        login.style.display='inline-block';login.hidden=false
        if(!error&&e.message!==messages[401]){login.href='/';login.textContent='Réessayer'}
      }
    }
  }
  async function save(entries,photo){
    if(busy)throw Error('Un import est déjà en cours.')
    busy=true
    const counter=document.createElement('p')
    counter.role='status'
    box.prepend(counter)
    const next=structuredClone(catalogue)
    const upload=file=>api('upload?id='+next.folder+'&name='+encodeURIComponent(file.name),'PUT',file).then(r=>r.id)
    try{
      const meta=entries.find(([k])=>k.startsWith('album:'))?.[1]
      if(meta){
        counter.textContent='Envoi de la pochette…'
        const image=photo?.size?await upload(photo):''
        next.albums.push({...meta,cover:image})
        meta.cover=image?media(image):''
      }
      const songs=entries.filter(([k])=>!k.startsWith('album:'))
      let n=0
      for(const [k,file] of songs){
        counter.textContent='Envoi vers Drive · '+(++n)+' / '+songs.length
        next.audio[k]=await upload(file)
      }
      const result=await api('catalogue?id='+next.id+'&v='+next.version,'PUT',JSON.stringify({albums:next.albums,audio:next.audio}))
      next.version=result.version
      catalogue=next
      for(const item of songs)item[1]=media(next.audio[item[0]])
    }finally{busy=false;counter.remove()}
  }
  function controls(){
    note('Google Drive · Collection privée')
    button('Actualiser',()=>{if(!busy)location.reload()})
    button('Déconnexion',async()=>{
      if(busy)return
      try{await api('logout');location.replace('/')}catch{alert('Déconnexion impossible. Vérifie la connexion.')}
    }).style.margin='8px'
  }
  return {start,save,controls}
})()
