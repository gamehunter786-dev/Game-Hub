const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
if(!window.THREE){$('info').textContent='3D engine did not load. Check internet and refresh.';throw Error('no three');}
const LX=[-6,-2,2,6],V=THREE.Vector3;
const BIKES=[{n:'Street',c:0xff2e88,max:52,grip:5,cost:0},{n:'Sport',c:0x19e3ff,max:64,grip:7,cost:500},{n:'Hyper',c:0xffc23d,max:76,grip:9,cost:1500}];
const SKY=[[0x8ec5ff,1.3],[0xff8f5a,.9],[0x0b0f2a,.25],[0x4d5866,.5]]; // day, sunset, night, rain
const MISSIONS=[['near','Near misses',5,100],['wheel','Wheelie seconds',6,120],['coin','Collect coins',25,80],['jump','Jump ramps',3,150],['flip','Do a backflip',1,250]];

/* renderer */
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.toneMapping=THREE.ACESFilmicToneMapping;R.outputEncoding=THREE.sRGBEncoding;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(70,1,.1,600),tmp=new THREE.Color();
scene.background=new THREE.Color(SKY[0][0]);scene.fog=new THREE.Fog(SKY[0][0],60,280);
scene.add(new THREE.HemisphereLight(0xcfe0ff,0x302838,.7));
const sun=new THREE.DirectionalLight(0xffeedd,1.3);sun.position.set(12,25,10);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-20,right:20,top:35,bottom:-35});sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const spot=new THREE.SpotLight(0xfff2cc,0,55,.6,.5);scene.add(spot,spot.target);

/* shapes */
const cube=new THREE.BoxGeometry(1,1,1),ball=new THREE.SphereGeometry(.5,18,12),cyl=new THREE.CylinderGeometry(.5,.5,1,14),
  tyre=new THREE.TorusGeometry(.42,.14,10,24),ring=new THREE.TorusGeometry(.55,.16,8,20),gem=new THREE.OctahedronGeometry(.8);
const cache={};
const std=(c,r=.5,m=.3)=>cache[c+'_'+r+'_'+m]||(cache[c+'_'+r+'_'+m]=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}));
const glow=c=>cache['g'+c]||(cache['g'+c]=new THREE.MeshBasicMaterial({color:c}));
function mesh(geo,mat,w,h,d,x,y,z,parent=scene){const m=new THREE.Mesh(geo,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=!mat.isMeshBasicMaterial;parent.add(m);return m;}
const box=(mat,w,h,d,x,y,z,p)=>mesh(cube,mat,w,h,d,x,y,z,p);

/* road and city */
box(std(0x262830,.7,.25),19,.1,700,0,-.05,-300).receiveShadow=true;
box(std(0x1b2a1e,1,0),300,.1,700,0,-.2,-300);
box(glow(0xff2e88),.3,.5,700,-9.4,.25,-300);box(glow(0x19e3ff),.3,.5,700,9.4,.25,-300);
const scenery=[];
for(let i=0;i<32;i++)for(const x of[-4,0,4])scenery.push(box(glow(0xeeeeee),.18,.02,4,x,.01,-i*10));
function windows(col){
  const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#262845';g.fillRect(0,0,64,128);g.fillStyle=col;
  for(let y=6;y<128;y+=12)for(let x=6;x<60;x+=14)if(Math.random()<.5)g.fillRect(x,y,7,6);
  return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)});
}
const towers=['#ffd27a','#7ff0ff','#ff6fb0'].map(windows);
for(let i=0;i<20;i++)for(const s of[-1,1]){const h=rnd(10,40),w=rnd(7,14);scenery.push(box(towers[Math.random()*3|0],w,h,11,s*(15+w/2+rnd(0,8)),h/2,-i*16));scenery[scenery.length-1].castShadow=false;}
for(let i=0;i<8;i++)for(const s of[-1,1]){
  const g=new THREE.Group();box(std(0x555577),.2,6,.2,0,3,0,g);box(glow(0xfff1b0),1.8,.2,.4,-s*.8,6,0,g);
  g.position.set(s*10.6,0,-i*40);scene.add(g);scenery.push(g);
}
const rp=new Float32Array(2400);
for(let i=0;i<800;i++)rp.set([rnd(-20,20),rnd(0,16),rnd(-45,8)],i*3);
const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rp,3));
const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xaaccff,size:.09}));rain.visible=false;scene.add(rain);

/* bike with rider. Rear wheel is the pivot, so wheelies look right */
function makeBike(color){
  const g=new THREE.Group(),body=new THREE.Group(),rider=new THREE.Group();g.add(body);body.add(rider);body.position.z=.8;
  const paint=std(color,.2,.7),dark=std(0x15161b,.6,.5),chrome=std(0xd5d9e0,.2,.9),suit=std(0x20263a,.8,.1);
  const wheels=[0,-1.6].map(z=>{const w=new THREE.Group();mesh(tyre,dark,1,1,1,0,0,0,w).rotation.y=Math.PI/2;box(chrome,.06,.8,.06,0,0,0,w);box(chrome,.06,.06,.8,0,0,0,w);w.position.set(0,.56,z);body.add(w);return w;});
  box(dark,.36,.42,.65,0,.62,-.75,body);mesh(ball,paint,.46,.42,.85,0,1,-.95,body);
  box(dark,.32,.14,.75,0,.98,-.35,body);box(paint,.3,.2,.5,0,1.04,.08,body);box(glow(0xff2233),.22,.1,.05,0,1.04,.34,body);
  mesh(ball,paint,.5,.58,.6,0,1.02,-1.45,body);box(glow(0xfff6c8),.2,.14,.06,0,1.04,-1.75,body);
  for(const x of[-.16,.16])box(chrome,.07,.85,.07,x,.92,-1.48,body).rotation.x=.35;
  box(dark,.75,.06,.06,0,1.3,-1.33,body);mesh(cyl,chrome,.15,.95,.15,.27,.5,-.12,body).rotation.x=Math.PI/2;
  for(const x of[-.21,.21]){
    box(suit,.17,.55,.18,x,.93,-.55,rider).rotation.x=-1.1;box(suit,.14,.55,.14,x*1.2,.62,-.78,rider).rotation.x=.45;
    box(paint,.11,.64,.11,x*1.3,1.46,-1.06,rider).rotation.x=1;
  }
  box(paint,.44,.75,.3,0,1.38,-.6,rider).rotation.x=-.65;
  mesh(ball,paint,.38,.38,.4,0,1.86,-.95,rider);box(std(0x07070c,.05,1),.3,.11,.06,0,1.87,-1.15,rider);
  const flame=mesh(new THREE.ConeGeometry(.12,1,10),glow(0x19e3ff),1,1,1,.27,.5,.85,body);flame.rotation.x=Math.PI/2;flame.visible=false;
  scene.add(g);return{g,body,rider,wheels,flame};
}
function car(color,truck){
  const g=new THREE.Group(),L=truck?8:4.2,W=truck?2.5:2.1,paint=std(color,.25,.6);
  box(paint,W,.6,L,0,.75,0,g);
  if(truck){box(std(0xc9cede),W,2.2,5.4,0,2.15,1.1,g);box(paint,W,1.6,2,0,1.85,-2.9,g);}
  else{box(std(0x151a2e,.1,.9),W-.3,.55,2,0,1.3,.2,g);box(paint,W-.45,.12,1.4,0,1.63,.3,g);}
  for(const x of[-W/2+.35,W/2-.35]){box(glow(0xff2233),.45,.18,.06,x,.85,L/2+.02,g);box(glow(0xfff6c8),.45,.18,.06,x,.85,-L/2-.02,g);}
  for(const x of[-W/2,W/2])for(const z of[-L/2+.8,L/2-.8])mesh(cyl,std(0x0a0a0e,.9,0),.9,.36,.9,x,.45,z,g).rotation.z=Math.PI/2;
  scene.add(g);return g;
}

/* sound */
let ac,osc,engine,muted=false;
function audio(){
  if(ac){ac.resume();return;}
  try{
    ac=new(window.AudioContext||window.webkitAudioContext)();osc=ac.createOscillator();osc.type='sawtooth';
    const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=600;engine=ac.createGain();engine.gain.value=0;
    osc.connect(f);f.connect(engine);engine.connect(ac.destination);osc.start();
  }catch(e){ac=null;}
}
function beep(freq,dur=.1,vol=.08,type='square'){
  if(!ac||muted)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;
  o.type=type;o.frequency.value=freq;a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(a);a.connect(ac.destination);o.start();o.stop(t+dur);
}
const hush=()=>{if(engine)engine.gain.value=0;};

/* state and save */
let state='menu',bikeI=0,bike,items=[],K={},fallen=[],speed,px,vx,lean,py,vy,pitch,pv,air,slip,lives,nitro,boost,score,dist,coins,combo,comboT,inv,shield,magnet,shake,level,nextCar,nextCoin,nextPow,nextRamp,crashT,wheelT,msgT=0,mi=0,mp=0;
let data={coins:0,best:0,own:[0],bike:0};
try{Object.assign(data,JSON.parse(localStorage.getItem('cbr_save'))||{});}catch(e){}
bikeI=data.bike;
const store=()=>{try{localStorage.setItem('cbr_save',JSON.stringify(data));}catch(e){}};
const say=t=>{$('msg').textContent=t;msgT=1.3;};
function mission(key,n){
  const m=MISSIONS[mi];if(m[0]!==key)return;mp+=n;
  if(mp>=m[2]){data.coins+=m[3];store();say('Mission done! +'+m[3]+' coins');beep(880,.4);mi=(mi+1)%MISSIONS.length;mp=0;}
}
function setBike(){
  if(bike){scene.remove(bike.g);scene.remove(bike.rider);}
  bike=makeBike(BIKES[bikeI].c);
}
function garage(){
  $('garage').innerHTML='';
  BIKES.forEach((b,i)=>{
    const own=data.own.includes(i),e=document.createElement('button');
    e.className=i===bikeI?'on':'';
    e.textContent=b.n+(own?' · '+(b.max*3.6|0)+' km/h':' · 🔒 '+b.cost);
    e.onclick=()=>{
      if(!own){if(data.coins<b.cost){$('info').textContent='Need '+(b.cost-data.coins)+' more coins';return;}data.coins-=b.cost;data.own.push(i);}
      bikeI=data.bike=i;store();setBike();garage();
    };
    $('garage').appendChild(e);
  });
  $('info').textContent=`🪙 ${data.coins} coins · Best ${data.best}`;
}

/* items */
function add(type,m,x,y,z,extra){m.position.set(x,y,z);if(!m.parent)scene.add(m);items.push(Object.assign({type,m,v:0,w:1.6,len:1.6,h:y},extra));}
const free=(lane,z,gap)=>!items.some(o=>o.type==='car'&&o.lane===lane&&Math.abs(o.m.position.z-z)<gap);
function spawnCar(z){
  if(items.filter(o=>o.type==='car'&&Math.abs(o.m.position.z-z)<20).length>=2)return;
  const lane=Math.random()*4|0;if(!free(lane,z,22))return;
  const truck=Math.random()<.18,m=car([0xe63946,0x2a9d8f,0xf4a261,0x7b2cbf,0xeeeeee][Math.random()*5|0],truck);
  const o={lane,v:truck?14:rnd(16,28),w:truck?2.5:2.1,len:truck?8:4.2,h:truck?3.2:1.6};
  if(level>1&&!truck&&Math.random()<.3){o.dir=lane===0?1:lane===3?-1:Math.random()<.5?-1:1;o.wait=rnd(1,3);o.blink=box(glow(0xffaa00),.35,.35,.35,o.dir*1.1,1.15,2,m);}
  add('car',m,LX[lane],0,z,o);
}
function coin(x,y,z){add('coin',new THREE.Mesh(ring,glow(0xffc23d)),x,y,z);}
function spawnRamp(z){
  const x=LX[Math.random()*4|0];
  const m=box(std(0xffa500,.4,.4),3.2,.2,4.2,0,0,0);m.rotation.x=.32;
  add('ramp',m,x,.65,z,{w:3.2,len:4.2});
  for(let i=1;i<8;i++)coin(x,1.2+Math.sin(i/8*Math.PI)*2.6,z-i*5);
}

/* game flow */
function start(){
  audio();items.forEach(o=>scene.remove(o.m));items=[];fallen=[];setBike();
  speed=20;px=vx=lean=py=vy=pitch=pv=slip=score=dist=coins=combo=comboT=inv=shield=magnet=shake=wheelT=0;
  air=boost=false;lives=3;nitro=60;level=1;nextCar=0;nextCoin=60;nextPow=200;nextRamp=150;
  for(let z=-80;z>-260;z-=40)spawnCar(z);
  state='play';$('menu').hidden=true;
}
function end(){
  state='menu';hush();
  const s=score|0;if(s>data.best)data.best=s;data.coins+=coins;store();
  setBike();garage();$('info').textContent+=` · Last score ${s}`;$('go').textContent='Ride again';$('menu').hidden=false;
}
function crash(why){
  if(inv>0||state!=='play')return;
  if(shield>0&&!why){shield=0;inv=1.5;say('Shield saved you');beep(240,.3);return;}
  lives--;state='crash';crashT=2;combo=0;shake=.9;hush();beep(60,.8,.3,'sawtooth');
  if(navigator.vibrate)navigator.vibrate(250);
  say(why||'CRASH!');
  scene.attach(bike.rider); // rider flies off the bike
  fallen=[{o:bike.rider,v:new V(vx*.4+rnd(-3,3),9,-rnd(3,7))},{o:bike.g,v:new V(rnd(-4,4),5,-1)}];
}
function crashing(dt){
  for(const f of fallen){
    f.v.y-=24*dt;f.o.position.addScaledVector(f.v,dt);
    if(f.o.position.y<0){f.o.position.y=0;f.v.y*=-.4;f.v.x*=.7;f.v.z*=.7;}
    f.o.rotation.x+=f.v.z*dt*.8;f.o.rotation.z+=f.v.x*dt*.8;
  }
  speed*=Math.pow(.15,dt);drive(speed*dt);
  for(const o of items)o.m.position.z+=(speed-o.v)*dt;
  if((crashT-=dt)<=0){
    if(lives<=0)return end();
    setBike();px=vx=lean=py=vy=pitch=pv=slip=0;air=false;speed=15;inv=2.5;state='play';
  }
}
function drive(d){for(const o of scenery){o.position.z+=d;if(o.position.z>20)o.position.z-=320;}}

/* main update */
function update(dt){
  const B=BIKES[bikeI],weather=(level-1)%4,wet=weather===3;
  boost=!!K.n&&!air&&nitro>(boost?0:10);
  const target=K.b?15:boost?B.max+16:(K.g?B.max:B.max*.7)+Math.min(level,10);
  if(!air)speed+=(target-speed)*Math.min(1,dt*(K.b?2:boost?1.5:.55));
  nitro=clamp(nitro+(boost?-26:4)*dt,0,100);
  // steering: the bike leans first, then turns
  const steer=(K.r?1:0)-(K.l?1:0),grip=B.grip*(wet?.6:1)*(slip>0?.12:1);
  lean+=(steer*.6-lean)*Math.min(1,dt*7);
  if(!air)vx+=(Math.tan(lean)*19-vx)*Math.min(1,dt*grip);
  px+=vx*dt;
  if(Math.abs(px)>8.6){px=Math.sign(px)*8.6;vx*=-.4;shake=.25;speed*=.97;}
  if(air){ // jump physics and flips
    vy-=24*dt;py+=vy*dt;
    pv+=((K.w?22:0)-(K.b?14:0))*dt;pv*=Math.pow(.2,dt);pitch+=pv*dt;
    if(py<=0){
      py=0;air=false;shake=.3;
      const turns=Math.round(pitch/6.283),off=pitch-turns*6.283;
      if(Math.abs(off)>.75)return crash('Bad landing!');
      pitch=Math.max(0,off);pv=0;
      if(turns){const p=500*Math.abs(turns);score+=p;say('FLIP! +'+p);mission('flip',1);}
    }
  }else{ // wheelie balance: too far back and you fall
    let torque=K.w&&speed>14?2.6:-3.5;
    if(K.b)torque=-8;
    pv+=(torque+Math.max(0,pitch-.65)*8)*dt;pv*=Math.pow(.1,dt);pitch+=pv*dt;
    if(pitch<=0){pitch=0;pv=0;}
    if(pitch>1.3)return crash('Wheelie too high!');
    if(pitch>.25){wheelT+=dt;score+=30*dt*(1+wheelT);say('WHEELIE '+wheelT.toFixed(1)+'s');mission('wheel',dt);}else wheelT=0;
  }
  const d=speed*dt;dist+=d;score+=d*(boost?1:.5);
  const lv=1+(dist/700|0);
  if(lv>level){level=lv;say(['Day ride','Sunset','Night ride','Rain! Low grip'][(level-1)%4]);beep(660,.3);}
  // weather
  scene.background.lerp(tmp.setHex(SKY[weather][0]),dt);scene.fog.color.copy(scene.background);
  sun.intensity+=(SKY[weather][1]-sun.intensity)*dt;
  spot.intensity=weather>=2?2.5:0;spot.position.set(px,1.4+py,-1);spot.target.position.set(px+vx*.3,0,-20);
  rain.visible=wet;
  if(wet){for(let i=0;i<800;i++){rp[i*3+1]-=22*dt;rp[i*3+2]+=d*.4;if(rp[i*3+1]<0)rp[i*3+1]+=16;if(rp[i*3+2]>8)rp[i*3+2]-=53;}rainGeo.attributes.position.needsUpdate=true;}
  // spawning
  if((nextCar-=d)<=0){spawnCar(-260);nextCar=Math.max(18,36-level*3);}
  if((nextCoin-=d)<=0){const x=LX[Math.random()*4|0];for(let i=0;i<6;i++)coin(x,1,-240-i*5);nextCoin=130;}
  if((nextRamp-=d)<=0){spawnRamp(-260);nextRamp=330;}
  if((nextPow-=d)<=0){
    const t=['nitro','shield','magnet','oil','oil'][Math.random()*5|0],x=LX[Math.random()*4|0];
    if(t==='oil')add(t,mesh(cyl,std(0x050508,.05,1),3,.03,4,0,0,0),x,.02,-250,{w:3,len:4});
    else add(t,new THREE.Mesh(gem,glow({nitro:0x19e3ff,shield:0x4dff9a,magnet:0xff3355}[t])),x,1.2,-250);
    nextPow=220;
  }
  inv-=dt;shield-=dt;magnet-=dt;slip-=dt;comboT-=dt;if(comboT<=0)combo=0;shake*=Math.pow(.02,dt);
  for(let i=items.length-1;i>=0&&state==='play';i--){
    const o=items[i],p=o.m.position;p.z+=(speed-o.v)*dt;
    if(o.type==='car'){
      for(const b of items){const gap=p.z-b.m.position.z;if(b!==o&&b.type==='car'&&b.lane===o.lane&&gap>0&&gap<(o.len+b.len)/2+4&&o.v>b.v)o.v=b.v;}
      if(o.blink&&p.z>-130){
        o.wait-=dt;o.blink.visible=(o.wait*8&1)===0;
        if(o.wait<=0||p.z>-25){if(p.z<=-25&&free(o.lane+o.dir,p.z,14))o.lane+=o.dir;o.m.remove(o.blink);o.blink=null;}
      }
      p.x+=(LX[o.lane]-p.x)*Math.min(1,dt*2.5);
    }else if(o.type!=='ramp'&&o.type!=='oil'){
      o.m.rotation.y+=dt*3;
      if(o.type==='coin'&&magnet>0&&p.z>-25){const k=Math.min(1,dt*9);p.x+=(px-p.x)*k;p.y+=(py+1-p.y)*k;}
    }
    const dx=Math.abs(p.x-px),near=Math.abs(p.z)<o.len/2+.9&&dx<(o.w+.7)/2;
    let gone=p.z>16||p.z<-340;
    if(near){
      if(o.type==='car'){if(py<o.h&&inv<=0){crash();gone=true;}}
      else if(o.type==='ramp'){if(!air&&!o.used){o.used=true;air=true;vy=speed*.2+4;pv=0;say('JUMP!');beep(500,.3,.1,'triangle');mission('jump',1);}}
      else if(o.type==='oil'){if(!air&&!o.used){o.used=true;slip=1.3;vx+=rnd(-7,7);say('Oil slick!');}}
      else if(Math.abs(py+1-p.y)<1.6){
        if(o.type==='coin'){coins++;score+=25;beep(1100,.07);mission('coin',1);}
        else{if(o.type==='nitro')nitro=100;if(o.type==='shield')shield=10;if(o.type==='magnet')magnet=10;say(o.type.toUpperCase()+'!');beep(700,.25);}
        gone=true;
      }
    }else if(o.type==='car'&&!o.passed&&p.z>2){
      o.passed=true;
      if(dx<(o.w+.7)/2+1.3&&speed>28&&inv<=0){combo++;comboT=4;score+=60*combo;nitro=Math.min(100,nitro+12);say('NEAR MISS x'+combo);beep(400+combo*70,.12);mission('near',1);}
    }
    if(gone){scene.remove(o.m);items.splice(i,1);}
  }
  if(state!=='play')return;
  drive(d);
  // bike animation
  bike.g.position.set(px,py,0);bike.g.rotation.set(0,-vx*.015,-lean);
  bike.body.rotation.x=pitch-(K.b&&!air&&speed>30?.07:0);
  bike.wheels.forEach(w=>w.rotation.x-=d/.56);
  bike.rider.position.z=boost?-.08:0;
  bike.g.visible=inv<=0||(inv*10&1)===0;
  bike.flame.visible=boost;bike.flame.scale.y=rnd(.7,1.6);
  const gear=Math.min(5,Math.floor(speed/(B.max/5))),rpm=speed/(B.max/5)-gear;
  if(engine){osc.frequency.value=65+rpm*90+gear*16;engine.gain.value=muted?0:boost?.1:.055;}
  const m=MISSIONS[mi];
  $('stats').textContent=`${score|0} pts · ${speed*3.6|0} km/h · Gear ${gear+1} · 🪙 ${coins} · ${'❤️'.repeat(lives)}${shield>0?' 🛡️':''}${magnet>0?' 🧲':''}`;
  $('nitro').style.width=nitro+'%';
  $('mission').textContent=`Mission: ${m[1]} ${Math.floor(mp)}/${m[2]} (+${m[3]})`;
}
function camera(dt){
  const tall=innerWidth<innerHeight;
  if(state==='menu'){bike.g.rotation.y+=dt*.7;cam.fov=60;cam.position.set(3,2.4,tall?6:4);cam.lookAt(0,.9,0);}
  else{
    cam.fov+=((tall?76:64)+(boost?14:0)+speed*.08-cam.fov)*Math.min(1,dt*4);
    cam.position.set(px*.88+rnd(-shake,shake),3.3+py*.7+rnd(-shake,shake),tall?7.5:6);
    cam.lookAt(px*.92,1.2+py*.8,-8);cam.rotateZ(-lean*.18);
  }
  cam.updateProjectionMatrix();
}

/* controls */
const KEYS={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'g',KeyW:'g',ArrowDown:'b',KeyS:'b',ShiftLeft:'n',ShiftRight:'n',Space:'w'};
function pause(){
  if(state!=='play'&&state!=='pause')return;
  state=state==='play'?'pause':'play';K={};$('pz').textContent=state==='pause'?'▶':'Ⅱ';
  if(state==='pause'){hush();say('Paused');}
}
addEventListener('keydown',e=>{
  if(KEYS[e.code]){K[KEYS[e.code]]=1;if(state!=='menu')e.preventDefault();}
  else if(e.code==='KeyP'&&!e.repeat)pause();
});
addEventListener('keyup',e=>{if(KEYS[e.code])K[KEYS[e.code]]=0;});
addEventListener('blur',()=>K={});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause();});
document.querySelectorAll('[data-k]').forEach(b=>{
  const set=v=>e=>{e.preventDefault();K[b.dataset.k]=v;};
  b.onpointerdown=set(1);b.onpointerup=b.onpointercancel=b.onpointerleave=set(0);b.oncontextmenu=e=>e.preventDefault();
});
$('go').onclick=()=>{$('go').blur();start();};
$('pz').onclick=()=>{$('pz').blur();pause();};
$('snd').onclick=()=>{muted=!muted;$('snd').textContent=muted?'🔇':'🔊';$('snd').blur();if(muted)hush();};
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();setBike();garage();

let last=performance.now();
function loop(now){
  const dt=Math.min(.033,Math.max(0,(now-last)/1000));last=now;
  if(state==='play')update(dt);
  else if(state==='crash')crashing(dt);
  else if(state==='menu')drive(dt*8);
  if(state!=='pause'){camera(dt);if((msgT-=dt)<=0)$('msg').textContent='';}
  R.render(scene,cam);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
