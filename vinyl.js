// Le disque passe de la pochette à la platine dès la lecture.
const onDeck=()=>document.body.classList.contains('mounted')
function mountDeck(){
  eject(true)
  document.body.classList.add('mounted')
  $('hint').hidden=true
  $('return').hidden=false
  $('sleeve').ariaLabel='Examiner le disque sur la platine'
}
function previewDeck(){
  mountDeck()
  document.body.classList.add('preview')
}
function syncDeck(playing){
  if(playing){
    document.body.classList.remove('preview')
    mountDeck()
  }
  document.body.classList.toggle('playing',playing)
}
function positionArm(fraction){
  $('sleeve').style.setProperty('--tilt',(35+fraction*22)+'deg')
}
function leaveDeck(){
  document.body.classList.remove('mounted','preview','playing')
  $('return').hidden=true
  eject(false)
}

// L’étiquette reste droite une fois la rotation terminée.
let inscriptions=[],section=0,rotation=0,gesture=null
const zoomEl=document.getElementById('zoom')
const discEl=document.getElementById('grooves')
function splitText(text,limit=87){
  const result=[]
  let part=''
  for(let word of text.trim().split(/\s+/)){
    if(part.length+word.length+1>limit&&part){result.push(part);part=''}
    while(word.length>limit){result.push(word.slice(0,limit));word=word.slice(limit)}
    part+=(part?' ':'')+word
  }
  if(part)result.push(part)
  return result
}
function inspectRecord(a){
  const date=a.date||(/^\d{4}-\d\d-\d\d$/.test(a.year)?new Date(a.year+'T12:00:00').toLocaleDateString('fr-FR',{dateStyle:'long'}):a.year)
  const info=[date,a.imprint,a.disc,a.tracks.length+(a.tracks.length===1?' piste':' pistes')].filter(Boolean)
  inscriptions=[['Édition',info.join('\n')]]
  for(const s of splitText(a.story||''))inscriptions.push(['Histoire',s])
  for(let n=0;n<a.tracks.length;n+=3){
    const songs=a.tracks.slice(n,n+3).map(([name],j)=>String(n+j+1).padStart(2,'0')+'   '+name).join('\n')
    if(songs.length<=80&&songs.split('\n').every(l=>l.length<30))inscriptions.push(['Pistes',songs])
    else for(const s of splitText(songs))inscriptions.push(['Pistes',s])
  }
  $('arcName').textContent=a.title.toUpperCase()
  $('arcName').parentNode.style.fontSize=Math.min(21,620/a.title.length)+'px'
  $('insArtist').textContent=a.artist
  $('insArtist').style.fontSize=Math.min(8,115/a.artist.length)+'cqw'
  $('paper').style.setProperty('--ink',a.color||'#ffb6c8')
  rotation=0;section=0
  paintLabel()
  zoomEl.showModal()
}
function paintLabel(){
  const [head,text]=inscriptions[section]
  $('insTopic').textContent=head
  $('insText').textContent=text
  $('insText').classList.toggle('long',text.length>62||text.includes('\n'))
  $('serial').textContent='SPINLY   •   '+String(index+1).padStart(3,'0')
  $('count').textContent=(section+1)+' / '+inscriptions.length
  discEl.style.transform='rotate('+rotation+'deg)'
  $('paper').style.transform='rotate('+(-rotation)+'deg)'
}
function rotatePage(step){
  rotation+=step*60
  section=(section+step+inscriptions.length)%inscriptions.length
  paintLabel()
  if(step&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('insText').animate([{opacity:0,transform:'translateX('+step*12+'px)'},{opacity:1,transform:'none'}],{duration:320})
}
function angle(e){
  const r=document.getElementById('macro').getBoundingClientRect()
  return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI
}
document.addEventListener('DOMContentLoaded',()=>{
  $('return').onclick=()=>{audio.pause();leaveDeck()}
  $('hint').onclick=()=>inspectRecord(album())
  $('reduce').onclick=()=>zoomEl.close()
  $('turnBack').onclick=()=>rotatePage(-1)
  $('turnNext').onclick=()=>rotatePage(1)
  zoomEl.onkeydown=e=>{
    if(e.key==='ArrowRight')rotatePage(1)
    if(e.key==='ArrowLeft')rotatePage(-1)
  }
  let last=0
  zoomEl.onwheel=e=>{
    e.preventDefault()
    const delta=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX
    if(Math.abs(delta)>4&&Date.now()-last>360){rotatePage(Math.sign(delta));last=Date.now()}
  }
  const macro=$('macro')
  macro.onpointerdown=e=>{
    if(!e.isPrimary)return
    macro.setPointerCapture(e.pointerId)
    gesture={a:angle(e),total:0,x:e.clientX}
    macro.classList.add('dragging')
  }
  macro.onpointermove=e=>{
    if(!gesture||!e.isPrimary)return
    const a=angle(e)
    gesture.total+=(a-gesture.a+540)%360-180
    gesture.a=a
    discEl.style.transform='rotate('+(rotation+gesture.total)+'deg)'
    if(Math.abs(gesture.total)>50){
      const step=Math.sign(gesture.total)
      rotatePage(step)
      gesture.total-=step*50
      gesture.turned=true
    }
  }
  macro.onpointerup=e=>{
    if(!gesture||!e.isPrimary)return
    const delta=gesture.total
    macro.classList.remove('dragging')
    rotatePage(Math.abs(delta)>20?Math.sign(delta):!gesture.turned&&Math.abs(e.clientX-gesture.x)>35?Math.sign(e.clientX-gesture.x):0)
    gesture=null
  }
  macro.onpointercancel=()=>{gesture=null;macro.classList.remove('dragging');paintLabel()}
})
