import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for (const name of ['app.js','style.css','tracks.js','catalogue.js','vinyl.js','vinyl.css']) copyFileSync(name,'dist/'+name)
copyFileSync('cloud/client.js','dist/client.js')
const html=readFileSync('index.html','utf8')
  .replace('<script defer src="app.js">','<script defer src="client.js"></script><script defer src="app.js">')
  .replace('<body>',`<body class="locked">
  <style>
  body.locked> :is(header,main,footer),body:not(.locked) #gate{display:none}
  #gate{margin:auto;max-width:410px;padding:36px 25px;text-align:center}
  #gate .brand{justify-content:center;font-size:34px}
  #gate h1{margin-top:42px;font-size:29px}
  #gate p{margin-bottom:26px}
  #gate a{text-decoration:none;padding:15px 26px;display:inline-block}
  </style>
  <section id="gate"><div class="brand"><i></i>Spinly</div>
  <h1>Ma bibliothèque privée</h1>
  <p id="status" role="status">Ouverture de la collection…</p>
  <a id="login" class="pill" hidden href="/api/login" style="display:none">Continuer avec Google</a></section>`)
writeFileSync('dist/index.html',html)
