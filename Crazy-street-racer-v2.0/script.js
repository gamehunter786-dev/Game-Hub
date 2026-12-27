const $=id=>document.getElementById(id);
if(!window.THREE){$('info').textContent='3D engine did not load. Check your internet and refresh.';throw new Error('three.js missing');}
const LX=[-6,-2,2,6],PAINT=[0xff2e88,0x19e3ff,0xffc23d,0x7cff4d,0xe8ecff],SKIES=[0x120a2e,0x4a1446,0x0a2f4a,0x54222a];
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.75));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.1,600),tmp=new THREE.Color();
scene.background=new THREE.Color(SKIES[0]);
scene.fog=new THREE.Fog(SKIES[0],70,290);
scene.add(new THREE.HemisphereLight(0x9fb4ff,0x301840,1));
const sun=new THREE.DirectionalLight(0xffd0e0,.7);sun.position.set(5,12,8);scene.add(sun);

const cube=new THREE.BoxGeometry(1,1,1),wheel=new THREE.CylinderGeometry(.45,.45,.36,14),
  cone=new THREE.ConeGeometry(.22,1.6,10),ring=new THREE.TorusGeometry(.6,.18,8,18),gem=new THREE.OctahedronGeometry(.9);
const cache={};
const lam=c=>cache['l'+c]||(cache['l'+c]=new THREE.MeshLambertMaterial({color:c}));
const glow=c=>cache['g'+c]||(cache['g'+c]=new THREE.MeshBasicMaterial({color:c}));
function mesh(geo,mat,x,y,z,parent=scene){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;}
function box(w,h,d,mat,x,y,z,parent){const m=mesh(cube,mat,x,y,z,parent);m.scale.set(w,h,d);return m;}

/* road and city */
box(300,.1,700,lam(0x0d0b18),0,-.2,-300);
box(19,.1,700,lam(0x222436),0,-.06,-300);
box(.3,.5,700,glow(0xff2e88),-9.4,.25,-300);
box(.3,.5,700,glow(0x19e3ff),9.4,.25,-300);
const scenery=[];
for(let i=0;i<32;i++)for(const x of[-4,0,4])scenery.push(box(.18,.02,4,glow(0xdddddd),x,.01,-i*10));
function windows(col){
  const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#17142f';g.fillRect(0,0,64,128);g.fillStyle=col;
  for(let y=6;y<128;y+=12)for(let x=6;x<60;x+=14)if(Math.random()<.45)g.fillRect(x,y,7,6);
  return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)});
}
const towers=['#ffc23d','#19e3ff','#ff2e88'].map(windows);
for(let i=0;i<20;i++)for(const s of[-1,1]){
  const h=10+Math.random()*30,w=7+Math.random()*7;
  scenery.push(box(w,h,11,towers[Math.random()*3|0],s*(15+w/2+Math.random()*8),h/2,-i*16));
}
for(let i=0;i<8;i++)for(const s of[-1,1]){
  const g=new THREE.Group();box(.2,6,.2,lam(0x555577),0,3,0,g);box(1.8,.2,.4,glow(0xfff1b0),-s*.8,6,0,g);
  g.position.set(s*10.6,0,-i*40);scene.add(g);scenery.push(g);
}
const streaks=[];
for(let i=0;i<50;i++){
  const l=box(.04,.04,5,glow(0xbff6ff),(i%2?1:-1)*(3+Math.random()*9),.8+Math.random()*7,-Math.random()*60);
  l.visible=false;streaks.push(l);
}

/* vehicles */
function car(color,truck){
  const g=new THREE.Group(),L=truck?8:4.2,W=truck?2.5:2.1;
  box(W,.6,L,lam(color),0,.75,0,g);
  if(truck){box(W,2.2,5.4,lam(0xc9cede),0,2.15,1.1,g);box(W,1.6,2,lam(color),0,1.85,-2.9,g);}
  else{box(W-.35,.55,2,lam(0x151a2e),0,1.3,.2,g);box(W-.5,.12,1.4,lam(color),0,1.63,.3,g);box(W,.1,.45,lam(color),0,1.35,1.9,g);}
  for(const x of[-W/2+.35,W/2-.35]){box(.45,.18,.06,glow(0xff2233),x,.85,L/2+.02,g);box(.45,.18,.06,glow(0xfff6c8),x,.85,-L/2-.02,g);}
  for(const x of[-W/2,W/2])for(const z of[-L/2+.8,L/2-.8])mesh(wheel,lam(0x08080c),x,.45,z,g).rotation.z=Math.PI/2;
  return g;
}
let player,flames;
function setPaint(c){
  if(player)scene.remove(player);
  player=car(c);scene.add(player);
  flames=[-.5,.5].map(x=>{const f=mesh(cone,glow(0x19e3ff),x,.7,2.9,player);f.rotation.x=Math.PI/2;f.visible=false;return f;});
}
const bubble=mesh(new THREE.SphereGeometry(2.7,16,12),new THREE.MeshBasicMaterial({color:0x4dff9a,transparent:true,opacity:.22}),0,1,0);

/* sound */
let ac,osc,engine,muted=false;
function audio(){
  if(ac){ac.resume();return;}
  try{
    ac=new(window.AudioContext||window.webkitAudioContext)();
    osc=ac.createOscillator();osc.type='sawtooth';
    const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=420;
    engine=ac.createGain();engine.gain.value=0;
    osc.connect(f);f.connect(engine);engine.connect(ac.destination);osc.start();
  }catch(e){ac=null;}
}
function beep(freq,dur=.1,vol=.08,type='square'){
  if(!ac||muted)return;
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
  o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(ac.destination);o.start();o.stop(t+dur);
}
const hush=()=>{if(engine)engine.gain.value=0;};

/* game */
let state='menu',items=[],K={},speed=0,px=0,vx=0,score=0,dist=0,coins=0,lives=3,nitro=60,boost=false,shield=false,
  inv=0,combo=0,comboT=0,level=1,shake=0,nextCar=0,nextCoin=60,nextPower=220,best=0,msgTimer;
try{best=+localStorage.getItem('csr_best')||0;}catch(e){}

function msg(t){const m=$('msg');m.textContent=t;m.style.opacity=1;clearTimeout(msgTimer);msgTimer=setTimeout(()=>m.style.opacity=0,1100);}
function add(m,o){scene.add(m);items.push(Object.assign(o,{m}));}
const free=(lane,z,gap)=>!items.some(o=>o.type==='car'&&o.lane===lane&&Math.abs(o.m.position.z-z)<gap);
function spawnCar(z){
  if(items.filter(o=>o.type==='car'&&Math.abs(o.m.position.z-z)<18).length>=2)return;
  const lane=Math.random()*4|0;if(!free(lane,z,20))return;
  const truck=Math.random()<.18,m=car(PAINT[Math.random()*5|0],truck);
  m.position.set(LX[lane],0,z);
  const o={type:'car',lane,v:truck?14:16+Math.random()*12,w:truck?2.5:2.1,len:truck?8:4.2};
  if(level>1&&!truck&&Math.random()<.3){
    o.dir=lane===0?1:lane===3?-1:Math.random()<.5?-1:1;
    o.wait=1+Math.random()*2;
    o.blink=box(.35,.35,.35,glow(0xffaa00),o.dir*1.1,1.15,2,m);
  }
  add(m,o);
}
function pickup(type,x,z){
  const m=type==='coin'?new THREE.Mesh(ring,glow(0xffc23d)):new THREE.Mesh(gem,glow(type==='nitro'?0x19e3ff:0x4dff9a));
  m.position.set(x,1.1,z);add(m,{type,v:0,w:1.6,len:1.6});
}
function start(){
  audio();
  items.forEach(o=>scene.remove(o.m));items=[];
  speed=20;px=vx=score=dist=coins=inv=combo=shake=nextCar=0;lives=3;nitro=60;level=1;nextCoin=60;nextPower=220;shield=boost=false;
  for(let z=-70;z>-260;z-=35)spawnCar(z);
  state='play';$('menu').hidden=true;$('pz').textContent='Ⅱ';
}
function end(){
  state='menu';hush();
  const s=score|0,record=s>best;
  if(record){best=s;try{localStorage.setItem('csr_best',best);}catch(e){}}
  $('title').textContent=record?'New best!':'Crashed!';
  $('info').textContent=`Score ${s} · ${(dist/1000).toFixed(2)} km · ${coins} coins`;
  $('go').textContent='Race again';$('menu').hidden=false;hud();
}
function pause(){
  if(state==='menu')return;
  state=state==='play'?'pause':'play';
  $('pz').textContent=state==='pause'?'▶':'Ⅱ';
  if(state==='pause'){hush();K={};msg('Paused');}
}
function crash(){
  inv=2;shake=1;combo=0;
  if(shield){shield=false;msg('Shield saved you');beep(240,.3);return;}
  lives--;speed*=.4;beep(70,.6,.3,'sawtooth');
  if(navigator.vibrate)navigator.vibrate(200);
  if(lives<=0)end();else msg('Crash!');
}
function collect(type){
  if(type==='coin'){coins++;score+=25;beep(1100,.08);}
  else if(type==='nitro'){nitro=Math.min(100,nitro+45);msg('Nitro +45%');beep(520,.25);}
  else{shield=true;msg('Shield on');beep(780,.25);}
}
function drive(d){for(const o of scenery){o.position.z+=d;if(o.position.z>20)o.position.z-=320;}}
function camera(dt){
  const tall=innerWidth<innerHeight,fov=(tall?78:65)+(boost?16:0);
  cam.fov+=(fov-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix();
  cam.position.set(px*(tall?.85:.6)+(Math.random()-.5)*shake,(tall?5.4:4.3)+(Math.random()-.5)*shake,tall?12:9.5);
  cam.lookAt(px*(tall?.8:.45),1,-10);
}
function hud(){
  $('score').textContent=score|0;$('best').textContent=Math.max(best,score|0);
  $('kmh').textContent=speed*3.6|0;$('dist').textContent=(dist/1000).toFixed(2);
  $('lives').textContent='❤️'.repeat(Math.max(0,lives))+(shield?' 🛡️':'');
  $('bar').style.width=nitro+'%';
}
function update(dt){
  boost=!!K.n&&nitro>(boost?0:10);
  const target=K.b?14:boost?85:(K.g?60:40)+Math.min(level*2,20);
  speed+=(target-speed)*Math.min(1,dt*(K.b?2.5:boost?1.8:.8));
  nitro=Math.max(0,Math.min(100,nitro+(boost?-28:3)*dt));
  vx+=(((K.r?1:0)-(K.l?1:0))*14-vx)*Math.min(1,dt*10);
  px=Math.max(-7.8,Math.min(7.8,px+vx*dt));
  player.position.x=px;player.rotation.set(0,-vx*.02,vx*.006);
  const d=speed*dt;dist+=d;score+=d*(boost?1:.5);
  const lv=1+(dist/800|0);
  if(lv>level){level=lv;msg('Level '+lv);beep(660,.3);}
  scene.background.lerp(tmp.setHex(SKIES[(level-1)%4]),dt);scene.fog.color.copy(scene.background);
  if((nextCar-=d)<=0){spawnCar(-260);nextCar=Math.max(16,34-level*3);}
  if((nextCoin-=d)<=0){const x=LX[Math.random()*4|0];for(let i=0;i<6;i++)pickup('coin',x,-240-i*5);nextCoin=130;}
  if((nextPower-=d)<=0){pickup(Math.random()<.6?'nitro':'shield',LX[Math.random()*4|0],-250);nextPower=300;}
  inv-=dt;comboT-=dt;if(comboT<=0)combo=0;shake*=Math.pow(.02,dt);
  for(let i=items.length-1;i>=0&&state==='play';i--){
    const o=items[i],p=o.m.position;p.z+=(speed-o.v)*dt;
    if(o.type==='car'){
      for(const b of items){
        const gap=p.z-b.m.position.z;
        if(b!==o&&b.type==='car'&&b.lane===o.lane&&gap>0&&gap<(o.len+b.len)/2+4&&o.v>b.v)o.v=b.v;
      }
      if(o.blink&&p.z>-130){
        o.wait-=dt;o.blink.visible=(o.wait*8&1)===0;
        if(o.wait<=0||p.z>-25){
          if(p.z<=-25&&free(o.lane+o.dir,p.z,14))o.lane+=o.dir;
          o.m.remove(o.blink);o.blink=null;
        }
      }
      p.x+=(LX[o.lane]-p.x)*Math.min(1,dt*2.5);
    }else o.m.rotation.y+=dt*3;
    const dx=Math.abs(p.x-px);let gone=p.z>16||p.z<-330;
    if(Math.abs(p.z)<(o.len+4.2)/2-.2&&dx<(o.w+2.1)/2-.15){
      if(o.type!=='car'){collect(o.type);gone=true;}
      else if(inv<=0){crash();gone=true;}
    }else if(o.type==='car'&&!o.passed&&p.z>2){
      o.passed=true;
      if(dx<(o.w+2.1)/2+1.4&&speed>30&&inv<=0){
        combo++;comboT=4;score+=50*combo;nitro=Math.min(100,nitro+10);
        msg('Near miss x'+combo+'  +'+50*combo);beep(400+combo*80,.12);
      }
    }
    if(gone){scene.remove(o.m);items.splice(i,1);}
  }
  drive(d);
  player.visible=inv<=0||(inv*10&1)===0;
  bubble.position.x=px;
  for(const f of flames){f.visible=boost;f.scale.y=.7+Math.random()*.8;}
  for(const l of streaks){l.visible=boost;l.position.z+=d*2;if(l.position.z>10)l.position.z-=70;}
  if(engine&&state==='play'){
    osc.frequency.value=55+(speed%18)*5+(speed/18|0)*14;
    engine.gain.value=muted?0:boost?.09:.05;
  }
  hud();
}

/* controls */
const KEYS={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'g',KeyW:'g',ArrowDown:'b',KeyS:'b',ShiftLeft:'n',ShiftRight:'n',Space:'n'};
addEventListener('keydown',e=>{
  if(KEYS[e.code]){K[KEYS[e.code]]=1;e.preventDefault();}
  else if(e.code==='KeyP'&&!e.repeat)pause();
  else if(e.code==='Enter'&&state==='menu'){e.preventDefault();start();}
});
addEventListener('keyup',e=>{if(KEYS[e.code])K[KEYS[e.code]]=0;});
addEventListener('blur',()=>K={});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause();});
document.querySelectorAll('[data-k]').forEach(b=>{
  const set=v=>e=>{e.preventDefault();K[b.dataset.k]=v;};
  b.onpointerdown=set(1);b.onpointerup=b.onpointercancel=b.onpointerleave=set(0);
  b.oncontextmenu=e=>e.preventDefault();
});
const tap=(id,fn)=>$(id).onclick=()=>{$(id).blur();fn();};
tap('go',start);tap('rs',start);tap('pz',pause);
tap('snd',()=>{muted=!muted;$('snd').textContent=muted?'🔇':'🔊';if(muted)hush();});
PAINT.forEach((c,i)=>{
  const b=document.createElement('button');
  b.style.background='#'+c.toString(16).padStart(6,'0');b.ariaLabel='Car colour '+(i+1);
  if(!i)b.className='on';
  b.onclick=()=>{document.querySelectorAll('#paint button').forEach(x=>x.className='');b.className='on';setPaint(c);};
  $('paint').appendChild(b);
});
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();setPaint(PAINT[0]);hud();

let last=performance.now();
function loop(now){
  const dt=Math.min(.04,Math.max(0,(now-last)/1000));last=now;
  if(state==='play')update(dt);
  else if(state==='menu'){boost=false;drive(dt*15);}
  bubble.visible=shield;
  if(state!=='pause')camera(dt);
  R.render(scene,cam);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
/* ===== ULTRA GRAPHICS UPGRADE: keep this at the very end ===== */
function geom(key,make){geom.c=geom.c||{};return geom.c[key]||(geom.c[key]=make());}
function envTex(){ // reflections for paint and wet road
  if(!envTex.t){
    const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);
    [[0,'#1b2a6b'],[.45,'#c96bb0'],[.55,'#2a2040'],[1,'#0b0a14']].forEach(s=>gr.addColorStop(...s));
    g.fillStyle=gr;g.fillRect(0,0,256,128);
    for(let i=0;i<10;i++){g.fillStyle=['#fff','#19e3ff','#ff2e88'][i%3];g.fillRect(i*26,34+(i%3)*8,9,12);}
    const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;
    envTex.t=new THREE.PMREMGenerator(R).fromEquirectangular(t).texture;
  }
  return envTex.t;
}
function paintMat(color){
  return geom('paint'+color,()=>new THREE.MeshPhysicalMaterial({color,metalness:.65,roughness:.22,clearcoat:1,clearcoatRoughness:.08,envMap:envTex(),envMapIntensity:1.3}));
}
function shell(points,width,mat,parent){ // smooth bodywork from a side outline [z,y]
  const geo=geom('s'+points.join()+'_'+width,()=>{
    const s=new THREE.Shape();s.moveTo(...points[0]);s.splineThru(points.slice(1).map(p=>new THREE.Vector2(...p)));
    const e=new THREE.ExtrudeGeometry(s,{depth:width,bevelThickness:Math.min(width*.35,.18),bevelSize:.05,bevelSegments:5,curveSegments:24});
    e.rotateY(-Math.PI/2);e.translate(width/2,0,0);return e;
  });
  return mesh(geo,mat,0,0,0,parent);
}
function car(color,truck){
  const g=new THREE.Group(),paint=paintMat(color),glass=paintMat(0x101826),chrome=paintMat(0xe8ecf5),dark=lam(0x14151a),W=truck?2.3:2;
  g.userData.wheels=[];
  if(truck){
    shell([[-4,.75],[-3.95,2.1],[-3.5,2.75],[-2.3,2.8],[-2.2,.75]],1.9,paint,g);
    shell([[-4.1,1.75],[-3.75,2.45],[-3.6,2.4],[-3.95,1.7]],1.7,glass,g);
    mesh(geom('tank',()=>new THREE.CylinderGeometry(1.15,1.15,5.4,28)),chrome,0,1.95,1,g).rotation.x=Math.PI/2;
    for(const z of[-1.7,3.7])mesh(geom('dome',()=>new THREE.SphereGeometry(1.15,24,12)),chrome,0,1.95,z,g).scale.z=.4;
    box(1.6,.35,7.8,dark,0,.75,0,g);
  }else{
    shell([[-2.1,.5],[-1.98,.8],[-1.2,.98],[0,1.02],[1.5,1.12],[2.1,1],[2.05,.45],[1.4,.35],[-1.6,.35]],1.6,paint,g);
    shell([[-.85,1],[-.15,1.5],[.7,1.53],[1.45,1.08]],1.35,glass,g);
    shell([[-.18,1.5],[.25,1.6],[.75,1.53],[.25,1.53]],1.15,paint,g);
    shell([[1.7,1.36],[2.16,1.44],[2.14,1.5],[1.74,1.44]],1.6,paint,g);
    for(const x of[-.7,.7])box(.08,.36,.2,dark,x,1.2,1.9,g);
    for(const x of[-1.02,1.02])box(.04,.05,2.3,glow(color),x,.42,0,g);
    for(const x of[-1.1,1.1])box(.22,.13,.16,paint,x,1.12,-.6,g);
  }
  for(const x of[-W/2,W/2])for(const z of truck?[-3.1,1.9,3.2]:[-1.35,1.35]){
    const w=new THREE.Group();w.position.set(x,.45,z);g.add(w);g.userData.wheels.push(w);
    mesh(geom('tyre',()=>new THREE.TorusGeometry(.32,.13,12,28)),lam(0x0b0b0e),0,0,0,w).rotation.y=Math.PI/2;
    mesh(geom('rim',()=>new THREE.TorusGeometry(.22,.035,8,28)),chrome,0,0,0,w).rotation.y=Math.PI/2;
    for(let i=0;i<3;i++)box(.06,.44,.05,chrome,0,0,0,w).rotation.x=i*Math.PI/3;
  }
  for(const x of[-.65,.65]){
    box(.5,.1,.08,glow(0xff2233),x,.86,truck?4:2.24,g);
    box(.4,.12,.08,glow(0xfff6c8),x,.78,truck?-4.12:-2.22,g);
  }
  return g;
}

/* rounded towers, neon arches, billboards */
const roundGeo=new THREE.CylinderGeometry(.55,.55,1,28);
scenery.forEach(m=>{if(m.material&&m.material.map&&Math.random()<.55)m.geometry=roundGeo;});
const archGeo=new THREE.TorusGeometry(10.4,.14,8,64,Math.PI);
for(let i=0;i<4;i++)scenery.push(mesh(archGeo,glow(i%2?0x19e3ff:0xff2e88),0,0,-i*80-40));
['GAME HUB','TURBO','NITRO','STREET KING'].forEach((word,i)=>{
  const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d'),side=i%2?1:-1;
  g.fillStyle='#0b0f2a';g.fillRect(0,0,256,96);g.strokeStyle=g.fillStyle=i%2?'#19e3ff':'#ff2e88';g.lineWidth=8;g.strokeRect(6,6,244,84);
  g.font='bold 34px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(word,128,50);
  const b=mesh(new THREE.PlaneGeometry(6,2.25),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}),side*12.5,6,-i*80-70);
  b.rotation.y=-side*.35;scenery.push(b);
});

/* moon and stars */
mesh(new THREE.SphereGeometry(9,24,16),new THREE.MeshBasicMaterial({color:0xfff2d8,fog:false}),60,75,-300);
const starGeo=new THREE.BufferGeometry(),starPos=new Float32Array(900);
for(let i=0;i<300;i++)starPos.set([(Math.random()-.5)*500,20+Math.random()*140,-300],i*3);
starGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));
scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:1.3,fog:false})));

/* wet reflective road */
const roughC=document.createElement('canvas');roughC.width=roughC.height=256;
{const g=roughC.getContext('2d');g.fillStyle='#999';g.fillRect(0,0,256,256);
for(let i=0;i<3000;i++){g.fillStyle=Math.random()<.5?'#bbb':'#777';g.fillRect(Math.random()*256,Math.random()*256,2,2);}
g.fillStyle='#111';for(let i=0;i<7;i++){g.beginPath();g.ellipse(Math.random()*256,Math.random()*256,10+Math.random()*30,6+Math.random()*14,Math.random()*3,0,7);g.fill();}}
const rough=new THREE.CanvasTexture(roughC);rough.wrapS=rough.wrapT=THREE.RepeatWrapping;rough.repeat.set(2,70);
const road=scene.children.find(m=>m.isMesh&&m.scale.x===19);
if(road)road.material=new THREE.MeshStandardMaterial({color:0x1a1d2b,metalness:.7,roughness:.5,roughnessMap:rough,envMap:envTex(),envMapIntensity:.8});

/* neon underglow, headlights, spinning wheels */
const glowC=document.createElement('canvas');glowC.width=glowC.height=64;
{const g=glowC.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,64,64);}
const under=new THREE.Mesh(new THREE.PlaneGeometry(4.4,6.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(glowC),color:0x19e3ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
under.rotation.x=-Math.PI/2;under.position.y=.03;scene.add(under);
const headlight=new THREE.SpotLight(0xfff2cc,2,60,.55,.6);scene.add(headlight,headlight.target);
const baseCamera=camera;
camera=function(dt){
  baseCamera(dt);
  const x=player.position.x,v=state==='play'?speed:15;
  rough.offset.y+=v*dt/10;
  under.position.x=x;under.visible=player.visible;
  headlight.position.set(x,1.5,-1.5);headlight.target.position.set(x+vx*.2,0,-22);
  (player.userData.wheels||[]).forEach(w=>w.rotation.x-=v*dt/.45);
  cam.rotateZ(-vx*.003);
};

/* bloom glow (delete this last block if your phone lags) */
(function load(files,i){
  if(i===files.length)return startBloom();
  const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/'+files[i]+'.js';
  s.onload=()=>load(files,i+1);document.head.appendChild(s);
})(['shaders/CopyShader','shaders/LuminosityHighPassShader','postprocessing/EffectComposer','postprocessing/RenderPass','postprocessing/ShaderPass','postprocessing/UnrealBloomPass'],0);
function startBloom(){
  const composer=new THREE.EffectComposer(R),draw=R.render.bind(R);
  composer.addPass(new THREE.RenderPass(scene,cam));
  composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.75,.4,.72));
  const fit=()=>{composer.setPixelRatio(Math.min(devicePixelRatio,1.5));composer.setSize(innerWidth,innerHeight);};
  addEventListener('resize',fit);fit();
  let busy=false;
  R.render=(s,c)=>{if(busy||s!==scene)return draw(s,c);busy=true;composer.render();busy=false;};
}
