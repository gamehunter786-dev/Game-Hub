const $=id=>document.getElementById(id),V=THREE.Vector3,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const FACING=Math.PI; // change to 0 if soldiers walk backwards
const touch=matchMedia('(pointer:coarse)').matches;if(touch)document.body.classList.add('touch');

/* ---------- renderer, sky, light ---------- */
const ren=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
ren.setPixelRatio(Math.min(devicePixelRatio,1.5));
ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
ren.toneMapping=THREE.ACESFilmicToneMapping;ren.outputEncoding=THREE.sRGBEncoding;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,1,.03,300);
cam.rotation.order='YXZ';scene.add(cam);
function canvasTex(size,paint){const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
const sky=canvasTex(512,g=>{
  const gr=g.createLinearGradient(0,0,0,512);[[0,'#2f5f9e'],[.46,'#bdd6ee'],[.53,'#a89c88'],[1,'#4a4238']].forEach(s=>gr.addColorStop(...s));
  g.fillStyle=gr;g.fillRect(0,0,512,512);
  const s=g.createRadialGradient(150,130,4,150,130,45);s.addColorStop(0,'#fff');s.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=s;g.fillRect(100,80,100,100);
});
sky.mapping=THREE.EquirectangularReflectionMapping;scene.background=sky;
scene.environment=new THREE.PMREMGenerator(ren).fromEquirectangular(sky).texture;
scene.fog=new THREE.Fog(0xbdd0e0,35,120);
scene.add(new THREE.HemisphereLight(0xcfe4ff,0x55483a,.35));
const sun=new THREE.DirectionalLight(0xfff1d6,1.6);sun.position.set(28,40,16);sun.castShadow=true;
sun.shadow.mapSize.set(touch?1024:2048,touch?1024:2048);sun.shadow.bias=-.0006;
Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42});sun.shadow.camera.updateProjectionMatrix();scene.add(sun);

/* ---------- materials ---------- */
function surface(color,repeat,lines){
  const t=canvasTex(256,g=>{
    g.fillStyle=color;g.fillRect(0,0,256,256);
    for(let i=0;i<6000;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.14)':'rgba(255,255,255,.09)';g.fillRect(rnd(0,256),rnd(0,256),rnd(1,3),rnd(1,3));}
    if(lines){g.strokeStyle='rgba(0,0,0,.35)';g.fillStyle='rgba(0,0,0,.25)';g.lineWidth=3;lines(g);}
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=8;return t;
}
const pbr=(map,roughness,metalness)=>new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.02,roughness,metalness});
const flat=(color,roughness=.6,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const concrete=pbr(surface('#86827a',24,g=>g.strokeRect(0,0,256,256)),.95,0);
const brick=pbr(surface('#a08a6c',5,g=>{for(let y=0;y<256;y+=32)for(let x=(y%64)/2-32;x<256;x+=64)g.strokeRect(x,y,64,32);}),.9,0);
const wood=pbr(surface('#8d5c2e',1,g=>{g.lineWidth=14;g.strokeRect(7,7,242,242);g.beginPath();g.moveTo(14,14);g.lineTo(242,242);g.stroke();}),.8,0);
const steel=color=>pbr(surface(color,2,g=>{for(let x=0;x<256;x+=22)g.fillRect(x,0,9,256);}),.5,.55);
const sand=pbr(surface('#b09a6a',1),1,0),gunM=flat(0x222529,.35,.85),tan=flat(0x6b5a3e),glove=flat(0x26261f,.9),sleeve=flat(0x4d5c3b,.95),brass=flat(0xd4a94a,.3,1);
const hidden=new THREE.MeshBasicMaterial({visible:false});
const basicCache={},basic=c=>basicCache[c]||(basicCache[c]=new THREE.MeshBasicMaterial({color:c}));
const BOX=new THREE.BoxGeometry(1,1,1),CYL=new THREE.CylinderGeometry(.5,.5,1,20),BALL=new THREE.SphereGeometry(.5,12,10);
function mesh(geo,mat,w,h,d,x,y,z,parent=scene){const m=new THREE.Mesh(geo,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=m.receiveShadow=!mat.isMeshBasicMaterial;parent.add(m);return m;}

/* ---------- world ---------- */
const floor=mesh(BOX,concrete,61,1,61,0,-.5,0);floor.castShadow=false;
let solids=[];
function solid(geo,mat,w,h,d,x,y,z,extra){const m=mesh(geo,mat,w,h,d,x,y,z),s=Object.assign({m,hx:w/2,hy:h/2,hz:d/2},extra);m.userData.s=s;solids.push(s);return s;}
const red=steel('#8e3b32'),blue=steel('#2f5d7c'),green=steel('#4d6640'),barrelM=steel('#b0432e');
for(const[x,z]of[[-6,2],[7,-4],[0,12]])for(let r=0;r<3;r++)for(let i=0;i<5-r%2;i++)
  mesh(CYL,sand,.46,.92,.46,x-1.85+i*.92+(r%2)*.46,.22+r*.37,z).rotation.z=Math.PI/2;
function level(){
  solids.forEach(s=>scene.remove(s.m));solids=[];
  for(const[x,z,w,d]of[[0,-30,61,1],[0,30,61,1],[-30,0,1,60],[30,0,1,60]])solid(BOX,brick,w,5,d,x,2.5,z);
  for(const[x,z,w,d,m]of[[-14,-9,6,2.5,red],[13,-12,2.5,6,blue],[-12,13,2.5,6,green],[14,10,6,2.5,red],[0,-19,6,2.5,green]])solid(BOX,m,w,2.6,d,x,1.3,z);
  for(const[x,z]of[[-6,2],[7,-4],[0,12]])solid(BOX,hidden,4.6,1.1,.5,x,.55,z);
  for(const[x,z]of[[-4,-8],[5,6],[-19,3],[18,-3]])for(const[dx,y]of[[0,.6],[1.25,.6],[.6,1.8]])solid(BOX,wood,1.2,1.2,1.2,x+dx,y,z,{v:new V,mass:1});
  for(const[x,z]of[[-8,-14],[9,-7],[-15,-1],[11,3],[-5,17],[8,17]])solid(CYL,barrelM,1,1.4,1,x,.7,z,{v:new V,mass:1.5,hp:40,barrel:true});
}

/* ---------- weapons ---------- */
const GUNS=[
  {n:'RIFLE',mag:30,rate:.095,dmg:24,pel:1,spread:.018,rel:1.7,kick:.009,zoom:52},
  {n:'SHOTGUN',mag:6,rate:.8,dmg:15,pel:8,spread:.075,rel:2.1,kick:.05,zoom:60},
  {n:'SNIPER',mag:5,rate:1.2,dmg:130,pel:1,spread:.06,rel:2.5,kick:.07,zoom:20}
];
const holder=new THREE.Group();cam.add(holder);
const models=GUNS.map((G,k)=>{
  const g=new THREE.Group();holder.add(g);
  const p=(mat,w,h,d,x,y,z,rx=0,geo=BOX,ry=0)=>{const m=mesh(geo,mat,w,h,d,x,y,z,g);m.rotation.set(rx,ry,0);return m;};
  const len=[.4,.55,.7][k],half=Math.PI/2;
  p(gunM,.07,.1,.4,0,0,0);
  p(gunM,.028,len,.028,0,.02,-.2-len/2,half,CYL);
  p(k===1?tan:gunM,.075,.075,.24,0,-.01,-.31);
  p(gunM,.045,.17,.08,0,-.12,-.07,.25);
  p(tan,.06,.09,.24,0,-.03,.3);
  p(gunM,.045,.13,.055,0,-.1,.13,-.3);
  if(k===2)p(gunM,.065,.26,.065,0,.1,-.03,half,CYL);
  else{p(gunM,.012,.045,.012,0,.07,-.17);p(gunM,.012,.04,.012,-.022,.07,.12);p(gunM,.012,.04,.012,.022,.07,.12);}
  p(glove,.09,.09,.1,.01,-.11,.15);p(sleeve,.11,.11,.4,.08,-.19,.36,.35);
  p(glove,.09,.07,.1,-.02,-.07,-.3);p(sleeve,.1,.1,.42,-.13,-.17,-.1,.35,BOX,-.5);
  return g;
});
const glowT=canvasTex(64,g=>{const r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.3,'#ffc24d');r.addColorStop(1,'rgba(255,120,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);});
const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false}));holder.add(flash);
const muzzleL=new THREE.PointLight(0xffb060,0,12);holder.add(muzzleL);
const blastL=new THREE.PointLight(0xff7a20,0,26);scene.add(blastL);

/* ---------- sound ---------- */
let ac,noiseBuf;
function audio(){try{
  if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  ac.resume();
}catch(e){}}
function noise(freq,dur,vol){
  if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain(),t=ac.currentTime;
  s.buffer=noiseBuf;f.type='lowpass';f.frequency.value=freq;a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f);f.connect(a);a.connect(ac.destination);s.start();s.stop(t+dur);
}

/* ---------- soldiers ---------- */
let soldier=null;
const URLS=['https://raw.githubusercontent.com/mrdoob/three.js/r128/examples/models/gltf/Soldier.glb','https://threejs.org/examples/models/gltf/Soldier.glb'];
function ready(){$('go').disabled=false;$('go').textContent='Start mission';}
function loadModel(i){
  if(i>=URLS.length||!THREE.GLTFLoader||!THREE.SkeletonUtils)return ready();
  new THREE.GLTFLoader().load(URLS[i],g=>{soldier=g;ready();},undefined,()=>loadModel(i+1));
}
function dummy(){ // used only if the model cannot download
  const g=new THREE.Group();
  mesh(BOX,sleeve,.55,.7,.32,0,1.15,0,g);mesh(BALL,tan,.32,.34,.32,0,1.66,0,g);
  for(const s of[-1,1]){mesh(BOX,glove,.2,.8,.24,s*.16,.4,0,g);mesh(BOX,sleeve,.15,.65,.18,s*.38,1.15,0,g);}
  return g;
}
function anim(f,name){
  if(!f.act||f.cur===name||!f.act[name])return;
  if(f.cur)f.act[f.cur].fadeOut(.2);
  f.act[name].reset().fadeIn(.2).play();f.cur=name;
}
function spawn(){
  const g=new THREE.Group();g.rotation.order='YXZ';
  const model=soldier?THREE.SkeletonUtils.clone(soldier.scene):dummy();
  if(soldier)model.rotation.y=FACING;
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});
  g.add(model);mesh(BOX,gunM,.07,.1,.7,.16,1.2,.32,g);
  const body=mesh(BOX,hidden,.65,1.45,.45,0,.75,0,g),head=mesh(BOX,hidden,.3,.34,.3,0,1.64,0,g);
  const a=rnd(0,6.28);g.position.set(Math.cos(a)*26,0,Math.sin(a)*26);scene.add(g);
  const f={g,hp:70+wave*8,cd:rnd(1,2.5),side:Math.random()<.5?-1:1,dead:0,hit:[body,head],t:0,last:new V};
  body.userData.f=head.userData.f=f;head.userData.head=true;
  if(soldier){f.mix=new THREE.AnimationMixer(model);f.act={};for(const c of soldier.animations)f.act[c.name]=f.mix.clipAction(c);anim(f,'Run');}
  foes.push(f);
}

/* ---------- game state ---------- */
let state='menu',hp,score,wave,ammo,gi,nades,cool,reload,kick,aim,duck,firing,vy,ground,yaw,pitch,eyeH,foes=[],bits=[],decals=[],thrown=[],queue,spawnT,lastHit,time,hurt,mark,msgT,flashT,shake,bob=0,mv={x:0,y:0},keys={},best=0;
const pos=new V,ray=new THREE.Raycaster();
try{best=+localStorage.getItem('ns_best')||0;}catch(e){}
const say=t=>{$('msg').textContent=t;msgT=1.6;};
function bit(m,v,life){bits.push({m,v,life});}
function puff(p,color,n=6,speed=3){for(let i=0;i<n;i++)bit(mesh(BOX,basic(color),.05,.05,.05,p.x,p.y,p.z),new V(rnd(-1,1),rnd(0,1.4),rnd(-1,1)).multiplyScalar(speed),rnd(.2,.6));}
function tracer(a,b){const m=mesh(BOX,basic(0xffe6a0),.012,.012,a.distanceTo(b),0,0,0);m.position.lerpVectors(a,b,.5);m.lookAt(b);bit(m,null,.04);}
function damage(n){if(state!=='play')return;hp-=n;lastHit=time;hurt=1;shake=Math.max(shake,.08);noise(300,.15,.4);if(navigator.vibrate)navigator.vibrate(60);if(hp<=0)over();}
function kill(f,head){
  if(f.dead)return;f.dead=.001;
  const pts=head?150:100;score+=pts;say((head?'HEADSHOT +':'ENEMY DOWN +')+pts);
  if(Math.random()<.2&&nades<5){nades++;say('+1 GRENADE');}
}
function explode(c){
  puff(c,0xffa53d,40,10);puff(c,0x555555,30,5);noise(500,.9,1);blastL.position.copy(c);blastL.position.y+=1;blastL.intensity=10;shake=.3;
  for(const f of foes){const d=f.g.position.distanceTo(c);if(!f.dead&&d<7){f.hp-=240*(1-d/7);if(f.hp<=0)kill(f);}}
  for(const s of solids){
    if(!s.v)continue;const d=s.m.position.distanceTo(c);
    if(d<6){s.v.addScaledVector(s.m.position.clone().sub(c).normalize(),(6-d)*2.5);s.v.y+=6-d;if(s.barrel&&d<4&&s.fuse===undefined)s.fuse=.18;}
  }
  const d=pos.distanceTo(c);if(d<6)damage(55*(1-d/6));
}
function blowBarrel(s){const i=solids.indexOf(s);if(i<0)return;solids.splice(i,1);scene.remove(s.m);explode(s.m.position.clone());}

/* ---------- actions ---------- */
function doReload(){if(state!=='play'||reload>0||ammo[gi]===GUNS[gi].mag)return;reload=GUNS[gi].rel;noise(2000,.1,.2);}
function setGun(i){if(state!=='play'||i===gi)return;gi=i;reload=0;cool=.35;say(GUNS[i].n);}
function jump(){if(state==='play'&&ground){vy=7.5;duck=false;}}
function throwNade(){
  if(state!=='play'||nades<1)return;nades--;
  const d=cam.getWorldDirection(new V),p=cam.position.clone().addScaledVector(d,.6);
  const v=d.multiplyScalar(14);v.y+=4;thrown.push({m:mesh(BALL,green,.2,.24,.2,p.x,p.y,p.z),v,t:2});
}
function shoot(){
  const G=GUNS[gi];
  if(cool>0||reload>0)return;
  if(ammo[gi]<1){doReload();return;}
  ammo[gi]--;cool=G.rate;kick=1;flashT=.05;shake=Math.max(shake,G.pel>1?.06:.012);
  pitch+=G.kick*(aim?.6:1);yaw+=rnd(-.4,.4)*G.kick;
  noise(gi===0?2600:900,gi===0?.14:.45,gi===0?.35:.8);
  cam.updateMatrixWorld(true);
  const targets=[floor,...solids.map(s=>s.m),...foes.filter(f=>!f.dead).flatMap(f=>f.hit)];
  const moving=Math.hypot(mv.x,mv.y)>.1||keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD;
  const spread=G.spread*(aim?(G.pel>1?.6:.08):1)*(moving?1.5:1)*(duck?.7:1);
  const muzzle=flash.getWorldPosition(new V);
  const shell=cam.localToWorld(new V(.14,-.14,-.4)),right=new V(1,0,0).applyQuaternion(cam.quaternion);
  bit(mesh(CYL,brass,.018,.05,.018,shell.x,shell.y,shell.z),right.multiplyScalar(rnd(1.5,2.5)).setY(rnd(1.5,2.5)),1.5);
  for(let i=0;i<G.pel;i++){
    ray.setFromCamera({x:rnd(-1,1)*spread,y:rnd(-1,1)*spread},cam);
    const h=ray.intersectObjects(targets)[0],end=h?h.point:ray.ray.at(80,new V);
    tracer(muzzle,end);
    if(!h)continue;
    const{f,s,head}=h.object.userData;
    if(f){
      if(f.dead)continue;
      f.hp-=G.dmg*(head?2.5:1);puff(h.point,0x8a1c1c,4,2);mark=.14;
      if(f.hp<=0)kill(f,head);
      continue;
    }
    puff(h.point,0xc9bfae,4,2.5);
    if(s&&s.v){
      s.v.addScaledVector(ray.ray.direction,G.dmg*.12/s.mass);s.v.y+=G.dmg*.03/s.mass;
      if(s.barrel&&(s.hp-=G.dmg)<=0)blowBarrel(s);
    }else{ // bullet hole
      const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);
      const m=mesh(BALL,basic(0x151515),.09,.09,.015,0,0,0);
      m.position.copy(h.point).addScaledVector(n,.005);m.lookAt(h.point.clone().add(n));
      decals.push(m);if(decals.length>60)scene.remove(decals.shift());
    }
  }
}

/* ---------- physics ---------- */
function collide(p,r,h){
  let top=0;
  for(const s of solids){
    const m=s.m.position,dx=p.x-m.x,dz=p.z-m.z,ox=s.hx+r-Math.abs(dx),oz=s.hz+r-Math.abs(dz),t=m.y+s.hy;
    if(ox<=0||oz<=0)continue;
    if(p.y>=t-.4){top=Math.max(top,t);continue;}
    if(p.y+h<m.y-s.hy)continue;
    const a=ox<oz?'x':'z',sign=Math.sign(a==='x'?dx:dz);
    p[a]+=sign*Math.min(ox,oz);
    if(s.v)s.v[a]-=sign*1.2/s.mass;
  }
  p.x=clamp(p.x,-29,29);p.z=clamp(p.z,-29,29);
  return top;
}
function physics(dt){
  for(const s of[...solids]){
    if(!s.v)continue;
    if(s.fuse!==undefined&&(s.fuse-=dt)<=0){blowBarrel(s);continue;}
    const p=s.m.position;s.v.y-=22*dt;p.addScaledVector(s.v,dt);
    let rest=p.y<=s.hy;if(rest)p.y=s.hy;
    for(const o of solids){
      if(o===s)continue;
      const q=o.m.position,x=s.hx+o.hx-Math.abs(p.x-q.x),y=s.hy+o.hy-Math.abs(p.y-q.y),z=s.hz+o.hz-Math.abs(p.z-q.z);
      if(x<=0||y<=0||z<=0)continue;
      if(y<x&&y<z){if(p.y>q.y){p.y+=y;rest=true;}}
      else{const a=x<z?'x':'z';p[a]+=p[a]>q[a]?Math.min(x,z):-Math.min(x,z);if(o.v)o.v[a]+=s.v[a]*.5;s.v[a]*=.3;}
    }
    if(rest){s.v.y=s.v.y<-5?-s.v.y*.2:0;const k=Math.pow(.02,dt);s.v.x*=k;s.v.z*=k;}
  }
  for(let i=thrown.length-1;i>=0;i--){
    const n=thrown[i],p=n.m.position,old=p.clone();
    n.v.y-=20*dt;p.addScaledVector(n.v,dt);
    if(solids.some(s=>{const q=s.m.position;return Math.abs(p.x-q.x)<s.hx&&Math.abs(p.y-q.y)<s.hy&&Math.abs(p.z-q.z)<s.hz;})){p.copy(old);n.v.x*=-.5;n.v.z*=-.5;n.v.y*=.5;}
    if(p.y<.12){p.y=.12;n.v.y*=-.45;n.v.x*=.7;n.v.z*=.7;}
    if((n.t-=dt)<=0){scene.remove(n.m);thrown.splice(i,1);explode(p.clone());}
  }
  for(let i=bits.length-1;i>=0;i--){
    const b=bits[i],p=b.m.position;b.life-=dt;
    if(b.v){b.v.y-=15*dt;p.addScaledVector(b.v,dt);b.m.rotation.x+=dt*8;if(p.y<.03){p.y=.03;b.v.y*=-.35;b.v.x*=.6;b.v.z*=.6;}}
    if(b.life<=0){scene.remove(b.m);bits.splice(i,1);}
  }
}

/* ---------- enemy AI ---------- */
function enemies(dt){
  const eye=cam.position,walls=solids.map(s=>s.m);
  for(let i=foes.length-1;i>=0;i--){
    const f=foes[i],p=f.g.position;
    if(f.dead){ // fall over, then vanish
      f.dead+=dt;f.g.rotation.x=Math.max(-1.55,f.g.rotation.x-dt*(1+f.dead*9));
      if(f.dead>5){scene.remove(f.g);foes.splice(i,1);}
      continue;
    }
    const dx=pos.x-p.x,dz=pos.z-p.z,d=Math.hypot(dx,dz),from=new V(p.x,1.45,p.z),dir=eye.clone().sub(from),far=dir.length();
    ray.set(from,dir.normalize());const h=ray.intersectObjects(walls)[0],see=!h||h.distance>far;
    f.g.rotation.y=Math.atan2(dx,dz);
    if(!see||d>14){
      const a=f.g.rotation.y+(see?0:f.side*1.1),speed=3+Math.min(wave*.12,1.5);
      p.x+=Math.sin(a)*speed*dt;p.z+=Math.cos(a)*speed*dt;anim(f,'Run');
      if((f.t+=dt)>1){if(p.distanceTo(f.last)<1)f.side*=-1;f.last.copy(p);f.t=0;}
    }else anim(f,'Idle');
    collide(p,.4,1.8);p.y=0;
    f.cd-=dt;
    if(see&&d<40&&f.cd<=0){
      f.cd=rnd(.7,1.9);
      const gunPos=f.g.localToWorld(new V(.16,1.2,.7)),hit=Math.random()<clamp(.75-d/50,.15,.65)*(duck?.6:1);
      const aimAt=eye.clone();aimAt.y-=.2;if(!hit){aimAt.x+=rnd(-1.5,1.5);aimAt.z+=rnd(-1.5,1.5);}
      tracer(gunPos,aimAt);puff(gunPos,0xffc24d,3,1);noise(1200,.18,clamp(.4-d/100,.08,.4));
      if(hit)damage(rnd(5,10));
      if(state!=='play')return;
    }
    if(f.mix)f.mix.update(dt);
  }
}

/* ---------- main update ---------- */
function update(dt){
  time+=dt;
  const G=GUNS[gi];
  let ix=mv.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),iz=mv.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);
  const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
  const crouch=duck||keys.KeyC,sprint=!aim&&!crouch&&(keys.ShiftLeft||mv.y<-.93);
  const speed=crouch?2.8:sprint?9:aim?3.2:5.8,sn=Math.sin(yaw),cs=Math.cos(yaw);
  pos.x+=(ix*cs+iz*sn)*speed*dt;pos.z+=(-ix*sn+iz*cs)*speed*dt;
  vy-=22*dt;pos.y+=vy*dt;
  const top=collide(pos,.4,1.6);ground=pos.y<=top;if(ground){pos.y=top;vy=0;}
  eyeH+=((crouch?1:1.65)-eyeH)*Math.min(1,dt*12);
  if(ground&&l>.1)bob+=dt*speed*1.5;
  pitch=clamp(pitch,-1.45,1.45);
  cam.position.set(pos.x+rnd(-shake,shake),pos.y+eyeH+Math.sin(bob)*.04+rnd(-shake,shake),pos.z);
  cam.rotation.set(pitch,yaw,0);
  cool-=dt;if(reload>0&&(reload-=dt)<=0)ammo[gi]=G.mag;
  if(firing||keys.mouse)shoot();
  cam.fov+=((aim&&reload<=0?G.zoom:sprint&&l>.1?82:75)-cam.fov)*Math.min(1,dt*12);cam.updateProjectionMatrix();

  // weapon animation
  const scoped=aim&&gi===2&&reload<=0;
  models.forEach((m,i)=>m.visible=i===gi&&!scoped);
  const sway=aim?.002:.012,target=new V(aim?0:.2,aim?-.092:-.2,aim?-.36:-.45);
  holder.position.lerp(target,Math.min(1,dt*14));
  models[gi].position.set(Math.cos(bob/2)*sway,Math.sin(bob)*sway-(reload>0?.18:0),kick*.07);
  models[gi].rotation.set(kick*.12-(reload>0?.6:0),0,reload>0?.5:sprint&&l>.1?.35:0);
  flash.position.set(0,.02,-.22-[.4,.55,.7][gi]);muzzleL.position.copy(flash.position);
  flashT-=dt;flash.visible=flashT>0&&!scoped;flash.scale.setScalar(rnd(.14,.24));flash.material.rotation=rnd(0,6);
  muzzleL.intensity=flashT>0?3:0;blastL.intensity*=Math.pow(.002,dt);

  if(!queue&&!foes.some(f=>!f.dead)){wave++;queue=2+wave*2;spawnT=2;nades=Math.min(5,nades+1);say('WAVE '+wave);}
  if(queue&&(spawnT-=dt)<=0&&foes.filter(f=>!f.dead).length<8){spawn();queue--;spawnT=Math.max(.5,1.6-wave*.1);}
  physics(dt);enemies(dt);
  if(time-lastHit>5)hp=Math.min(100,hp+12*dt);

  kick*=Math.pow(.0005,dt);shake*=Math.pow(.01,dt);hurt*=Math.pow(.06,dt);
  mark-=dt;msgT-=dt;if(msgT<=0)$('msg').textContent='';
  $('scope').style.display=scoped?'block':'none';
  $('cross').textContent=mark>0?'✕':aim&&gi<2?'·':'+';$('cross').style.color=mark>0?'#ff4040':'#fff';
  $('hurt').style.opacity=Math.max(hurt,hp<30?.5:0);
  $('top').textContent=`Wave ${wave} · Score ${score}`;
  $('bar').textContent=`❤ ${Math.max(0,Math.ceil(hp))}  |  ${G.n} ${reload>0?'reloading…':ammo[gi]+'/'+G.mag}  |  💣 ${nades}`;
  radar();
}
const rg=$('radar').getContext('2d');
function radar(){
  rg.clearRect(0,0,90,90);rg.fillStyle='#7cff4d';rg.fillRect(43,43,5,5);rg.fillStyle='#ff4040';
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(const f of foes){if(f.dead)continue;const x=f.g.position.x-pos.x,z=f.g.position.z-pos.z;
    rg.fillRect(43+clamp((x*c-z*s)*1.4,-38,38),43+clamp((x*s+z*c)*1.4,-38,38),5,5);}
}

/* ---------- menu ---------- */
function lock(){if(touch)return;try{const p=$('c').requestPointerLock();if(p)p.catch(()=>{});}catch(e){}}
function release(){firing=aim=false;keys={};mv={x:0,y:0};$('stick').style.display=$('knob').style.display='none';if(document.pointerLockElement)document.exitPointerLock();}
function start(){
  [...bits,...thrown].forEach(o=>scene.remove(o.m));decals.forEach(m=>scene.remove(m));foes.forEach(f=>sc
