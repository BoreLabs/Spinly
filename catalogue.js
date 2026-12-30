const cover='https://www.gtavi-thealbum.com/cdn/shop/files/album-artwork.jpg?v=1788512880&width=1500'
const albums=[0,1].map(i=>({
  id:'vi'+i,title:'Grand Theft Auto VI: The Album',artist:'Artistes variés',year:'2026',
  date:'20 novembre 2026', imprint:'Atlantic Records', faces:i?{0:'C',9:'D'}:{0:'A',8:'B'},
  color:'#f4a6b0',link:'https://www.gtavi-thealbum.com/',
  cover,disc:'Disque '+(i+1),tracks:i?tracks.slice(18):tracks.slice(0,18),
  story:'Pour raconter Vice City et le reste de Leonida, Rockstar Games et Atlantic Records ont réuni 34 morceaux originaux sur deux vinyles. Le premier s’ouvre sur la rencontre de Justice et Michael McDonald. Le second passe de Cardi B à Rose Gray avant de rejoindre le jazz de Stanley Clarke, Yussef Dayes et Robert Glasper sur « Overtown Lights ».'
}))

function edition(details,names){
  albums.push({...details,disc:'',tracks:names.map(name=>[name,details.artist])})
}
edition({
  id:'vraievie',title:'La vraie vie',artist:'Bigflo & Oli',year:'2017',color:'#f5cf83',
  date:'11 octobre 2024',imprint:'Polydor · Réédition 2 LP',
  cover:'https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/2c/24/95/2c249533-4e3b-f12b-c5aa-84c51bc30337/00602557729603.rgb.jpg/900x900bb.jpg',
  link:'https://www.e.leclerc/fp/la-vraie-vie-0602458945751',
  story:'En 2017, les deux frères toulousains signent leur deuxième album. Sur « Dommage », quatre destins se croisent autour des occasions manquées. La réédition de 2024 répartit les quinze titres sur deux vinyles.'
},['La vraie vie','Alors alors','Personne','Salope !','Trop tard','Papa','Répondez-moi','Olivio','La vie normale','Autre part','Dommage','Ça va trop vite','Sac à dos','Dans mon lit','Je suis'])
edition({
  id:'qalf',title:'QALF',artist:'Damso',year:'2020',date:'19 février 2021',color:'#a7cfca',
  imprint:'Trente-quatre Centimes',faces:{0:'A',4:'B',10:'C'},
  cover:'https://creators-images-production.fra1.cdn.digitaloceanspaces.com/releases/3245277424/img-mb-1981084963.jpg',
  link:'https://www.lediscopathe.com/release/16371057/Damso-QALF',
  story:'QALF est le quatrième album de Damso. Le rappeur belge invite notamment Hamza, Lous and the Yakuza et Fally Ipupa. Sur cette édition de 2021, la musique occupe trois faces. Le deuxième disque ne se lit que d’un côté.'
},['MEVTR','Life Life','Deux toiles de mer','Sentimental','Thevie Radio (Interlude)','BXL Zoo','Cœur en miettes','Pour l’argent','BPM','D’ja roulé','911','Fais ça bien',"Rose Marthe’s Love",'8horizontal','Vie','Merci'])
