import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
const rl=createInterface({input:process.stdin,output:process.stdout})
const ask=async label=>(await rl.question(label+' ')).trim()
try{
  const origin=(await ask('URL du Worker https://spinly.…workers.dev')).replace(/\/$/,'')
  if(!/^https:\/\/spinly\.[a-z0-9-]+\.workers\.dev$/.test(origin))throw Error('Adresse workers.dev invalide.')
  const email=await ask('Adresse Google propriétaire de la collection')
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Adresse e-mail invalide.')
  const file=(await ask('Chemin du fichier JSON OAuth téléchargé depuis Google, hors du dépôt')).replace(/^["']|["']$/g,'')
  let web
  try{web=JSON.parse(readFileSync(file,'utf8')).web}catch{throw Error('Fichier JSON illisible.')}
  if(!web?.client_id?.endsWith('.apps.googleusercontent.com')||!web.client_secret||!web.redirect_uris?.includes(origin+'/api/callback'))
    throw Error('Vérifie le client Web et son URI de redirection, puis télécharge de nouveau le JSON.')
  console.log('Vérifie que Wrangler est connecté au compte Cloudflare qui héberge '+origin+'.')
  if(await ask('Mettre à jour les secrets du Worker spinly et fermer les anciennes sessions ? Taper OUI pour continuer.')==='OUI'){
    const secrets={APP_ORIGIN:origin,OWNER_EMAIL:email,GOOGLE_CLIENT_ID:web.client_id,GOOGLE_CLIENT_SECRET:web.client_secret,SESSION_KEY:randomBytes(32).toString('base64url')}
    const result=spawnSync('npm exec --yes --package=wrangler@4.177.0 -- wrangler secret bulk --name spinly',{shell:true,stdio:['pipe','inherit','inherit'],input:JSON.stringify(secrets),env:{...process.env,WRANGLER_SEND_METRICS:'false'}})
    if(result.status!==0)throw Error('Configuration Cloudflare incomplète.')
    console.log('Ouvre '+origin+' pour te connecter.')
  }
}catch(e){console.error(e.message);process.exitCode=1}finally{rl.close()}
