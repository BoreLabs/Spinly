const $ = id => document.getElementById(id)
const paths = {
  library:'M4 4v16M9 4v16M14 5l5 15', plus:'M5 12h14M12 5v14', close:'M6 6l12 12M6 18L18 6',
  left:'M15 5l-7 7 7 7', right:'M9 5l7 7-7 7', list:'M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13',
  info:'M12 11v5m0-9v.3 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  shuffle:'M3 6h2q3 0 5 4l4 6q1 2 4 2h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m5-6q1-3 4-3h3m-3-3 3 3-3 3',
  repeat:'M16 2l4 4-4 4m4-4H7q-4 0-4 5m5 11-4-4 4-4m-4 4h13q4 0 4-5',
  play:'M6 4L20 12 6 20Z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',
  prev:'M5 4v16M19 5L7 12l12 7z',next:'M19 4v16M5 5l12 7-12 7z',
  volume:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 5q6 7 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',check:'M4 12l5 5L20 6'
}
function icon(name){
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${['play','pause','prev','next'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
const cover='https://www.gtavi-thealbum.com/cdn/shop/files/album-artwork.jpg?v=1788512880&width=1500'
const albums=[0,1].map(i=>({
  id:'vi'+i,title:'Grand Theft Auto VI: The Album',artist:'Artistes variés',year:'2026',
  cover,disc:'Disque '+(i+1),tracks:i?tracks.slice(18):tracks.slice(0,18),
  story:'Pour raconter Vice City et le reste de Leonida, Rockstar Games et Atlantic Records ont réuni 34 morceaux originaux sur deux vinyles. Le premier s’ouvre sur la rencontre de Justice et Michael McDonald. Le second passe de Cardi B à Rose Gray avant de rejoindre le jazz de Stanley Clarke, Yussef Dayes et Robert Glasper sur « Overtown Lights ».'
}))
let db,index=0,pos=0,source='',page='',startX,ignore=false,lastWheel=0
const files=new Map(),audio=$('audio'), panel=$('panel'),box=$('content')
const album=()=>albums[index], key=(n=pos)=>album().id+':'+n
if(!window.cloud){const request=indexedDB.open('spinly',1)
request.onupgradeneeded=()=>request.result.createObjectStore('library')
request.onsuccess=()=>{
  db=request.result
  const cursor=db.transaction('library').objectStore('library').openCursor()
  cursor.onsuccess=()=>{
    const c=cursor.result
    if(!c){dots();if(panel.open&&page==='library')library();if(panel.open&&page==='list')list();return}
    if(c.key.startsWith('album:'))albums.push(c.value)
    else files.set(c.key,c.value)
    c.continue()
  }
}
}
function save(entries,photo){
  if(window.cloud)return window.cloud.save(entries,photo)
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('library','readwrite')
    tx.oncomplete=resolve
    tx.onabort=reject
    for(const [k,v] of entries)tx.objectStore('library').put(v,k)
  })
}
function show(title,type){
  page=type
  $('heading').textContent=title
  box.replaceChildren()
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
}
function note(text){
  const p=document.createElement('p');p.textContent=text;box.append(p)
}
function button(text,fn){
  const b=document.createElement('button');b.textContent=text;b.className='pill';b.onclick=fn;box.append(b);return b
}
function row(title,subtitle,fn,symbol,picture){
  const b=button('',fn);b.className='row'
  b.innerHTML=(picture?'<span class="mini"></span>':'')+'<span class="text"><b></b><small></small></span>'+icon(symbol)
  if(picture)b.firstChild.style.backgroundImage='url("'+picture+'")'
  b.querySelector('b').textContent=title;b.querySelector('small').textContent=subtitle
  return b
}
$('close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel&&e.clientY<panel.getBoundingClientRect().top)panel.close()}
function dots(){
  $('dots').replaceChildren()
  albums.forEach((a,i)=>{
    if(albums.length>9&&Math.abs(i-index)>3)return
    const b=document.createElement('button')
    b.ariaLabel=a.title+' '+a.disc
    b.className=i===index?'selected':''
    b.onclick=()=>select(i)
    $('dots').append(b)
  })
}
function draw(){
  const a=album()
  $('art').hidden=!a.cover
  $('art').onerror=()=>$('art').hidden=true
  if(a.cover)$('art').src=a.cover
  else $('art').removeAttribute('src')
  $('fallback').textContent=a.title
  for(const id of ['thumb','label'])$(id).style.backgroundImage=a.cover?'url("'+a.cover+'")':''
  $('title').textContent=a.title
  $('meta').textContent=[a.artist,a.year,a.disc].filter(Boolean).join('  ·  ')
  $('list').innerHTML=icon('list')+a.tracks.length+(a.tracks.length===1?' piste':' pistes')
  dots();current()
}
function current(){
  const [name,artist]=album().tracks[pos]
  $('song').textContent=name;$('artist').textContent=artist
}
function unload(){
  audio.pause();audio.removeAttribute('src');audio.load()
  if(source&&!window.cloud)URL.revokeObjectURL(source)
  source='';progress()
}
function eject(on){
  $('sleeve').ariaPressed=String(on)
  $('sleeve').ariaLabel=on?'Ranger le vinyle':'Sortir le vinyle'
}
function select(i){
  if(panel.open)panel.close()
  if(i===index)return
  unload();eject(false)
  const dir=i>index?1:-1
  index=(i+albums.length)%albums.length
  pos=0;draw()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('sleeve').animate([{opacity:0,transform:'translateX('+dir*65+'px)'},{opacity:1,transform:'none'}],{duration:350})
}
$('back').onclick=()=>select(index-1)
$('forward').onclick=()=>select(index+1)
$('carousel').onpointerdown=e=>{ignore=false;startX=e.clientX}
$('carousel').onpointercancel=()=>startX=null
$('carousel').onpointerup=e=>{
  if(startX!=null&&Math.abs(e.clientX-startX)>35){ignore=true;select(index+(e.clientX<startX?1:-1))}
  startX=null
}
window.addEventListener('wheel',e=>{
  if(panel.open||(document.body.scrollHeight>innerHeight+12&&!$('carousel').contains(e.target)))return
  const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
  if(Math.abs(delta)>6&&Date.now()-lastWheel>520){lastWheel=Date.now();select(index+Math.sign(delta))}
})
document.onkeydown=e=>{
  if(panel.open||e.target.tagName==='INPUT')return
  if(e.key==='ArrowRight')select(index+1)
  if(e.key==='ArrowLeft')select(index-1)
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle()}
}
$('sleeve').onclick=()=>{
  if(ignore){ignore=false;return}
  const out=$('sleeve').ariaPressed!=='true'
  eject(out)
  if(!out)audio.pause()
  else if(available().length)toggle()
}
function library(){
  show('Ma collection','library')
  albums.forEach((a,i)=>row(a.title,[a.artist,a.disc].filter(Boolean).join(' · '),()=>select(i),i===index?'check':'right',a.cover))
  button('Ajouter un vinyle',add)
  window.cloud?.controls()
}
$('library').onclick=library
$('about').onclick=()=>{
  const a=album()
  show('À propos','about')
  note(a.title+' — '+a.artist)
  note(a.disc?'20 novembre 2026 · Atlantic Records · 2 vinyles':a.year)
  note(a.story||'Aucune description.')
  if(a.disc){
    note(index?'Disque 2 · Faces C et D · 16 pistes':'Disque 1 · Faces A et B · 18 pistes')
    box.insertAdjacentHTML('beforeend','<a href="https://www.gtavi-thealbum.com/" target="_blank" rel="noopener">Site officiel de l’album ↗</a>')
  }
}
function list(message=''){
  show(album().disc||'Pistes','list')
  note(message||window.cloud&&'Importez vos fichiers dans l’ordre des pistes. Ils seront enregistrés sur votre Google Drive.'||'Associez vos fichiers audio dans l’ordre des pistes. Ils restent dans ce navigateur.')
  button('Importer des fichiers',()=>pick(0,true))
  album().tracks.forEach(([name,artist],n)=>{
    if(album().disc&&(n===0||n===(index?9:8)))note('Face '+(index?(n?'D':'C'):(n?'B':'A')))
    const exists=files.has(key(n))
    const b=row(String(n+1).padStart(2,'0')+'   '+name,artist,()=>exists?play(n):pick(n,false),exists?'play':'plus')
    if(n===pos)b.classList.add('active')
    if(exists){
      const replace=button('Remplacer',()=>pick(n,false))
      replace.className='replace'
    }
  })
}
$('list').onclick=()=>list()
function pick(n,multiple){
  const input=document.createElement('input')
  input.type='file';input.multiple=multiple;input.accept='audio/*'
  const a=album()
  input.onchange=async()=>{
    const items=Array.from(input.files)
    if(!items.length||album()!==a)return
    if(items.length>a.tracks.length&&!(index===0&&items.length===34))return list('Sélectionnez les fichiers de ce disque ou les 34 titres depuis le premier disque.')
    const entries=items.map((f,i)=>[i>=18&&a.id==='vi0'?'vi1:'+(i-18):key(n+i),f])
    if(entries.some(([k])=>files.has(k))&&!confirm('Remplacer les fichiers déjà associés à ces pistes ?'))return
    try{await save(entries)}catch(err){return list(window.cloud?err.message:'Import impossible. Vérifiez le stockage disponible et les permissions du navigateur.')}
    entries.forEach(([k,f])=>files.set(k,f))
    if(album()!==a)return
    unload();pos=n;current();eject(true)
    if(panel.open)list('Import terminé. Touchez une piste pour l’écouter.')
  }
  input.click()
}
function add(){
  show('Ajouter un vinyle','add')
  box.innerHTML=`<form>
  <label>Album<input required name="title" maxlength="100"></label>
  <label>Artiste<input required name="artist" maxlength="100"></label>
  <label>Date de sortie<input name="year" type="date"></label>
  <label>Pochette<input name="cover" type="file" accept="image/jpeg,image/png,image/webp"></label>
  <label>Histoire<textarea name="story" rows="3"></textarea></label>
  <label>Pistes dans l’ordre de lecture<input required name="songs" type="file" multiple accept="audio/*"></label>
  <small>Enregistrement local sur cet appareil.</small>
  <button class="pill">Ajouter à ma collection</button></form>`
  if(window.cloud)box.querySelector('small').textContent='Enregistrement privé dans Google Drive.'
  box.firstChild.onsubmit=async e=>{
    e.preventDefault()
    const form=e.target,data=new FormData(form),songs=data.getAll('songs'),photo=data.get('cover')
    form.querySelector('button').disabled=true
    const a={id:crypto.randomUUID(),title:data.get('title'),artist:data.get('artist'),disc:'',year:data.get('year'),story:data.get('story'),cover:'',tracks:songs.map(f=>[f.name.replace(/\.[^.]+$/,''),data.get('artist')])}
    const entries=songs.map((f,i)=>[a.id+':'+i,f])
    try{
      if(!window.cloud&&photo.size)a.cover=await new Promise((res,rej)=>{const reader=new FileReader();reader.onload=()=>res(reader.result);reader.onerror=rej;reader.readAsDataURL(photo)})
      await save([['album:'+Date.now(),a],...entries],photo)
    }catch(err){form.querySelector('button').disabled=false;return alert(window.cloud?err.message:'Enregistrement impossible. Vérifiez le stockage disponible.')}
    entries.forEach(([k,f])=>files.set(k,f))
    albums.push(a);select(albums.length-1)
  }
}
$('add').onclick=add
function available(){return album().tracks.map((_,n)=>n).filter(n=>files.has(key(n)))}
function play(n){
  if(!files.has(key(n)))return list()
  panel.close();unload();pos=n;current();eject(true)
  source=window.cloud?files.get(key()):URL.createObjectURL(files.get(key()))
  audio.src=source;resume()
}
function resume(){
  audio.play().catch(e=>{if(e.name!=='AbortError')list(window.cloud?'Lecture impossible. Actualise la collection pour vérifier ta session et la présence du fichier dans Drive.':'Lecture impossible. Essayez un fichier MP3 compatible.')})
}
function toggle(){
  if(!audio.paused)return audio.pause()
  eject(true)
  if(source)return resume()
  if(!available().length)return list('Pour écouter cet album, importez vos fichiers audio dans l’ordre des pistes ou touchez le + à côté d’un titre.')
  play(files.has(key())?pos:available()[0])
}
function step(d,auto=false){
  const choices=available()
  if(!choices.length){
    pos=(pos+d+album().tracks.length)%album().tracks.length;current();return
  }
  const i=choices.indexOf(pos)
  if($('shuffle').ariaPressed==='true'&&choices.length>1)return play(choices[(Math.max(i,0)+1+Math.floor(Math.random()*(choices.length-1)))%choices.length])
  if(auto&&i===choices.length-1){
    if(album().id==='vi0'&&albums[1].tracks.some((_,j)=>files.has('vi1:'+j))){select(1);play(available()[0])}
    return
  }
  play(choices[(i+d+choices.length)%choices.length])
}
$('next').onclick=()=>step(1)
$('prev').onclick=()=>step(-1)
$('play').onclick=toggle
audio.onended=()=>step(1,true)
audio.onplay=audio.onpause=()=>{
  $('play').innerHTML=icon(audio.paused?'play':'pause')
  $('play').ariaLabel=audio.paused?'Lire':'Pause'
  document.body.classList.toggle('playing',!audio.paused)
}
for(const id of ['repeat','shuffle'])$(id).onclick=()=>{
  $(id).ariaPressed=String($(id).ariaPressed!=='true')
  audio.loop=$('repeat').ariaPressed==='true'
}
function time(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function progress(){
  $('elapsed').textContent=time(audio.currentTime||0)
  $('duration').textContent=isFinite(audio.duration)?time(audio.duration):'–:––'
  $('seek').value=audio.currentTime/audio.duration*1000||0
  $('seek').style.setProperty('--value',$('seek').value/10+'%')
}
audio.ontimeupdate=audio.onloadedmetadata=progress
$('seek').oninput=e=>{if(isFinite(audio.duration))audio.currentTime=audio.duration*e.target.value/1000;progress()}
$('volume').oninput=e=>{audio.muted=false;audio.volume=e.target.value/100}
$('mute').onclick=()=>audio.muted=!audio.muted
audio.onvolumechange=()=>{
  const v=audio.muted?0:audio.volume*100
  $('mute').innerHTML=icon(v?'volume':'muted')
  $('volume').value=v;$('volume').style.setProperty('--value',v+'%')
}
audio.volume=.8
if(window.cloud)window.cloud.start()
else draw()
