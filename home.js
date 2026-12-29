import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

// PASTE YOUR FIREBASE CONFIG HERE
const firebaseConfig={
  apiKey:'AIzaSyD25rG6WGZpYyiuT24ycHIcUCCepemvnPI',
  authDomain:'jarvis-connect-816ce.firebaseapp.com',
  projectId:'jarvis-connect-816ce',
  appId:'1:336780686395:web:45fc527df86af6f8e1181e'
};
const configured=firebaseConfig.apiKey!=='PASTE_HERE';
let auth,db,user=null,cat='All',busy=false;
if(configured){const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);}

// name, category, icon, colours, folder (none = small game in classic.html), saved keys
const GAMES=[
  ['Crazy Street Racer V2.0','Racing','🏎️','#ff2e88,#5b1a8e','Crazy-street-racer-v2.0','csr_best'],
  ['Crazy Street Racer','Racing','🚗','#f97316,#7c2d12','Crazy-street-racer','csr_best'],
  ['Bike Racing','Racing','🏍️','#ef4444,#7f1d1d','Bike-Racing'],
  ['Bike Racing V2.0','Racing','🔥','#a855f7,#312e81','Bike-Racing-v2.0'],
  ['Subway Runner','Arcade','🏃','#22c55e,#0e7490','Subway-runner','sr3_best sr_best'],
  ['Subway Runner V2.0','Arcade','🚆','#06b6d4,#155e75','Subway-runner-v2.0','sr3_best sr_best'],
  ['Neon Dash','Arcade','🔷','#00c2ff,#3b1fa8','Geometry-dash','nd_best'],
  ['Neon Strike','Shooting','🔫','#b91c1c,#1e3a8a','Shooting-game','ns_best'],
  ['Galaxy Blaster','Shooting','🚀','#4c1d95,#0891b2','Galaxy-Blaster','gb_best'],
  ['Endless Runner','Arcade','👟','#ff7a18,#ff2e88','Endless-runner'],
  ['2048','Puzzle','🔢','#f59e0b,#92400e','2048']
].map(([n,c,i,col,dir,keys])=>({n,c,i,col,dir,keys}));

const pathOf=g=>g.dir?g.dir+'/index.html':'classic.html';
const hidden=new Set();
const $=s=>document.querySelector(s);
const parse=s=>{if(s===null||s===undefined)return undefined;try{return JSON.parse(s);}catch(e){return s;}};
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3500);}

/* ---------- saved data ---------- */
const dataKeys=()=>Object.keys(localStorage).filter(k=>/best|score|coin|point|high|cbr_save|gh_fav/i.test(k)&&!/pass|user|auth|token|account|firebase/i.test(k));
function merge(a,b,key){ // a = this device, b = cloud: the better value wins
  if(a===undefined)return b;
  if(b===undefined||key==='gh_fav')return a;
  if(typeof a==='number'&&typeof b==='number')return Math.max(a,b);
  if(Array.isArray(a)&&Array.isArray(b))return key==='nd_best'?a.map((x,i)=>Math.max(x,b[i]||0)):[...new Set([...a,...b])];
  if(a&&b&&typeof a==='object'&&typeof b==='object'){const out={...b};for(const k in a)out[k]=merge(a[k],b[k],k);return out;}
  return a;
}
async function sync(){
  if(!user||busy)return;
  busy=true;
  try{
    const ref=doc(db,'users',user.uid),snap=await getDoc(ref);
    const cloud=snap.exists()?snap.data().data||{}:{},data={};
    for(const k of new Set([...dataKeys(),...Object.keys(cloud)])){
      const v=merge(parse(localStorage.getItem(k)),parse(cloud[k]),k);
      data[k]=typeof v==='string'?v:JSON.stringify(v);
      localStorage.setItem(k,data[k]);
    }
    await setDoc(ref,{name:user.displayName,data,updated:Date.now()});
  }catch(e){toast('Cloud save failed: '+(e.code||e.message));}
  busy=false;
  render();
}
function best(g){
  let top=0,unit='';
  for(const k of (g.keys||'').split(' ')){
    const v=parse(localStorage.getItem(k));
    if(typeof v==='number')top=Math.max(top,v);
    else if(Array.isArray(v)){top=Math.max(top,...v.slice(0,3));unit='%';}
    else if(v&&v.best)top=Math.max(top,v.best);
  }
  return top?top+unit:'';
}

/* ---------- screen ---------- */
const favs=()=>parse(localStorage.getItem('gh_fav'))||[];
const visible=()=>GAMES.filter(g=>!hidden.has(pathOf(g)));
function render(){
  const list=visible(),fav=favs(),q=$('#q').value.trim().toLowerCase();
  const shown=list.filter(g=>(cat==='All'||(cat==='Favourites'?fav.includes(g.n):g.c===cat))&&(g.n+' '+g.c).toLowerCase().includes(q));
  $('#grid').innerHTML=shown.map(g=>{const b=best(g);return `<article class="card">
<button class="art" data-play="${g.n}" style="background:linear-gradient(140deg,${g.col})" aria-label="Play ${g.n}"><span>${g.i}</span></button>
<button class="fav" data-fav="${g.n}" aria-label="Favourite ${g.n}">${fav.includes(g.n)?'★':'☆'}</button>
<h3>${g.n}</h3><p>${g.c}${b?' · Best '+b:''}</p></article>`;}).join('')||'<p>No games found.</p>';
  $('#chips').innerHTML=['All',...new Set(list.map(g=>g.c)),'Favourites'].map(c=>`<button data-c="${c}" aria-pressed="${c===cat}">${c}</button>`).join('');
  $('#stats').innerHTML=`<span>🎮 ${list.length} games</span><span>🏆 ${list.filter(g=>best(g)).length} best scores</span><span>${user?'☁️ Cloud save on':'💾 This device only'}</span>`;
  $('#hello').textContent=user?`Welcome back, ${(user.displayName||'player').split(' ')[0]}!`:'Press play. Save your best.';
  $('#account').textContent=user?'👤 Profile':'Sign in';
}
function openProfile(){
  $('#pic').src=user.photoURL||'';
  $('#pname').textContent=user.displayName||'Player';
  $('#puid').textContent='User ID: '+user.uid;
  $('#scores').innerHTML=GAMES.filter(g=>best(g)).map(g=>`<li><span>${g.i} ${g.n}</span><b>${best(g)}</b></li>`).join('')||'<li>No scores yet. Play a game!</li>';
  $('#profile').showModal();
}
function play(name){
  const g=GAMES.find(x=>x.n===name);
  if(g.dir){location.href=pathOf(g);return;}
  const f=$('#frame');$('#gname').textContent=name;$('#player').hidden=false;
  f.onload=()=>setTimeout(()=>{
    const text=e=>e.textContent.trim();
    let el=[...f.contentDocument.querySelectorAll('h3')].find(e=>text(e)===name);
    for(;el;el=el.parentElement){
      const b=[...el.querySelectorAll('*')].filter(e=>text(e).startsWith('Play now')).pop();
      if(b){b.click();break;}
    }
  },200);
  f.contentWindow.location.replace('classic.html');
}

/* ---------- buttons ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const {play:p,fav,c}=b.dataset;
  if(p)play(p);
  else if(fav){
    const list=favs();
    localStorage.setItem('gh_fav',JSON.stringify(list.includes(fav)?list.filter(n=>n!==fav):[...list,fav]));
    render();sync();
  }else if(c){cat=c;render();}
});
$('#q').oninput=render;
$('#random').onclick=()=>{const l=visible();if(l.length)play(l[Math.random()*l.length|0].n);};
$('#account').onclick=async()=>{
  if(!configured)return toast('Add your Firebase config in home.js to turn on sign in.');
  if(user)return openProfile();
  try{await signInWithPopup(auth,new GoogleAuthProvider());}
  catch(e){toast('Sign in failed: '+(e.code||e.message));}
};
$('#out').onclick=async()=>{
  await sync();
  dataKeys().forEach(k=>localStorage.removeItem(k));localStorage.removeItem('gh_uid');
  $('#profile').close();await signOut(auth);toast('Signed out');
};
$('#pclose').onclick=()=>$('#profile').close();
$('#close').onclick=()=>{
  const f=$('#frame');f.onload=null;f.contentWindow.location.replace('about:blank');
  $('#player').hidden=true;render();sync();
};
if(localStorage.getItem('gh_theme')==='light')document.documentElement.classList.add('light');
$('#theme').onclick=()=>localStorage.setItem('gh_theme',document.documentElement.classList.toggle('light')?'light':'dark');

/* ---------- start ---------- */
if(configured)onAuthStateChanged(auth,async u=>{
  user=u;
  if(u){
    const last=localStorage.getItem('gh_uid');
    if(last&&last!==u.uid)dataKeys().forEach(k=>localStorage.removeItem(k)); // a different account used this device
    localStorage.setItem('gh_uid',u.uid);
    await sync();
  }
  render();
});
addEventListener('pageshow',()=>{render();sync();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();sync();}});
// games that are not uploaded yet stay hidden
//[...new Set(GAMES.map(g=>pathOf(g)))].forEach(p=>fetch(p,{method:'HEAD'}).then(r=>{if(!r.ok){hidden.add(p);render();}}).catch(()=>{}));
render();
/* ---------- install app ---------- */
let installEvent=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const showInstall=()=>{$('#install').hidden=standalone();};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;showInstall();});
addEventListener('appinstalled',()=>{installEvent=null;$('#install').hidden=true;toast('App installed! Open it from your home screen.');});
$('#install').onclick=async()=>{
  if(installEvent){
    installEvent.prompt();
    await installEvent.userChoice;
    installEvent=null;
  }else if(ios){
    toast('Tap the Share button, then "Add to Home Screen".');
  }else{
    toast('Open the browser menu (⋮) and tap "Install app" or "Add to Home screen".');
  }
};
showInstall();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
