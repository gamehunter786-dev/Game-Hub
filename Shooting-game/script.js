const $=id=>document.getElementById(id);
if(!window.THREE){$('info').textContent='3D engine did not load. Check internet and refresh.';throw Error('no three');}
const V=THREE.Vector3,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ren=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
ren.setPixelRatio(Math.min(devicePixelRatio,1.5));
ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
ren.toneMapping=THREE.ACESFilmicToneMapping;ren.outputEncoding=THREE.sRGBEncoding;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0a1024);scene.fog=new THREE.FogExp2(0x0a1024,.016);
const cam=new THREE.PerspectiveCamera(75,1,.05,200);cam.rotation.order='YXZ';scene.add(cam);
scene.add(new THREE.HemisphereLight(0x8fb4ff,0x201020,.8));
const sun=new THREE.DirectionalLight(0xffe0c0,1);sun.position.set(20,35,10);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40});
sun.shadow.camera.updateProjectionMatrix();scene.add(sun);
[[-25,-25,0xff2e9a],[25,25,0x20e6ff],[-25,25,0x7c3aed],[25,-25,0xffa53d]].forEach(([x,z,c])=>{const l=new THREE.PointLight(c,1.6,32);l.position.set(x,4,z);scene.add(l);});

function tex(paint,rep=1){const c=document.createElement('canvas');c.width=c.height=128;paint(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);return t;}
const floorT=tex(g=>{g.fillStyle='#1b2038';g.fillRect(0,0,128,128);for(let i=0;i<700;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.07})`;g.fillRect(rnd(0,128),rnd(0,128),2,2);}g.strokeStyle='#20e6ff55';g.lineWidth=2;g.strokeRect(0,0,128,128);},20);
const crateT=tex(g=>{g.fillStyle='#8a5a2b';g.fillRect(0,0,128,128);g.strokeStyle='#3d2410';g.lineWidth=10;g.strokeRect(5,5,118,118);g.beginPath();g.moveTo(10,10);g.lineTo(118,118);g.moveTo(118,10);g.lineTo(10,118);g.stroke();});
const std=(color,o)=>new THREE.MeshStandardMaterial(Object.assign({color,roughness:.55,metalness:.3},o));
const cache={},neon=c=>cache[c]||(cache[c]=new THREE.MeshBasicMaterial({color:c}));
const geo=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(.5,.5,1,18);
const wallM=std(0x2a3155),crateM=std(0xffffff,{map:crateT}),barrelM=std(0xd62828,{emissive:0x550000});
function box(w,h,d,mat,x,y,z,parent=scene){const m=new THREE.Mesh(geo,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=m.receiveShadow=!mat.isMeshBasicMaterial;parent.add(m);return m;}
const world=[box(60,1,60,std(0xffffff,{map:floorT}),0,-.5,0)];
for(const[x,z,w,d]of[[0,-30.5,62,1],[0,30.5,62,1],[-30.5,0,1,60],[30.5,0,1,60]]){
  world.push(box(w,6,d,wallM,x,3,z));box(w+.1,.15,d+.1,neon(0xff2e9a),x,4.5,z);
}
let solids=[];
function solid(w,h,d,mat,x,y,z,extra){const m=box(w,h,d,mat,x,y,z),s=Object.assign({m,hx:w/2,hy:h/2,hz:d/2},extra);m.userData.s=s;solids.push(s);return s;}
function level(){
  solids.forEach(s=>scene.remove(s.m));solids=[];
  for(const[x,z]of[[-12,-10],[12,-10],[-12,12],[12,12],[0,-18],[0,19]]){const s=solid(3,5,3,wallM,x,2.5,z);box(1.03,.03,1.03,neon(0x20e6ff),0,.2,0,s.m);}
  solid(7,1.2,1,wallM,-9,.6,2);solid(7,1.2,1,wallM,9,.6,-2);
  for(const[x,z]of[[-4,-7],[5,6],[-19,3],[18,-4]])for(const[dx,y]of[[0,.6],[1.3,.6],[.65,1.8]])solid(1.2,1.2,1.2,crateM,x+dx,y,z,{v:new V,mass:1});
  for(const[x,z]of[[-7,-14],[8,-13],[-15,-2],[15,4],[-5,14],[7,16]])solid(1,1.4,1,barrelM,x,.7,z,{v:new V,mass:1.5,hp:30,barrel:true}).m.geometry=cyl;
}

const gun=new THREE.Group();cam.add(gun);
const gm=std(0x3a4266,{metalness:.8,roughness:.3});
box(.12,.14,.5,gm,0,0,0,gun);box(.05,.05,.35,gm,0,.03,-.4,gun);box(.08,.2,.1,gm,0,-.15,.1,gun);
const strip=box(.125,.025,.36,neon(0x20e6ff),0,.04,0,gun),spark=box(.09,.09,.09,neon(0xffe9a0),0,.03,-.62,gun);
const flash=new THREE.PointLight(0xffc070,0,14);flash.position.set(.25,-.15,-1.1);cam.add(flash);
const blast=new THREE.PointLight(0xff8020,0,25);scene.add(blast);

let ac,noiseBuf;
function audio(){try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();noiseBuf=ac.createBuffer(1,ac.sampleRate*.7,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}ac.resume();}catch(e){}}
function env(node,dur,vol){const a=ac.createGain(),t=ac.currentTime;a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);node.connect(a);a.connect(ac.destination);}
function noise(freq,dur,vol){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noiseBuf;f.type='lowpass';f.frequency.value=freq;s.connect(f);env(f,dur,vol);s.start();s.stop(ac.currentTime+dur);}
function beep(freq,dur,vol=.08){if(!ac)return;const o=ac.createOscillator();o.frequency.value=freq;env(o,dur,vol);o.start();o.stop(ac.currentTime+dur);}

const guns=[{name:'RIFLE',mag:30,rate:.1,dmg:20,pellets:1,spread:.012,reload:1.4,kick:.008,col:0x20e6ff},{name:'SHOTGUN',mag:7,rate:.75,dmg:14,pellets:9,spread:.09,reload:1.8,kick:.05,col:0xffa53d}];
let state='menu',hp,score,wave,vy,ground,yaw,pitch,foes=[],bits=[],orbs=[],drops=[],queue,spawnT,cool,reloading,gunI=0,recoil,shake,hurt,power,firing=false,mv={x:0,y:0},keys={},best=0,bob=0,msgT=0,hitT=0;
const pos=new V,ray=new THREE.Raycaster();
try{best=+localStorage.getItem('ns_best')||0;}catch(e){}
const say=t=>{$('msg').textContent=t;msgT=1.4;};
function chunk(m,v,life){bits.push({m,v,life});}
function sparks(p,color,n,speed=5){for(let i=0;i<n;i++)chunk(box(.08,.08,.08,neon(color),p.x,p.y,p.z),new V(rnd(-1,1),rnd(0,1.5),rnd(-1,1)).multiplyScalar(speed),rnd(.2,.7));}

function spawn(){
  const r=Math.random(),type=wave>2&&r<.18?2:wave>1&&r<.45?1:0;
  const T=[{hp:60,sp:3,c:0x8b93b8,s:1},{hp:40,sp:6,c:0xb5179e,s:.8},{hp:240,sp:2,c:0x9d0208,s:1.5}][type];
  const g=new THREE.Group(),mat=std(T.c,{metalness:.6});
  const parts=[box(.8,.8,.5,mat,0,1.15,0,g),box(.45,.4,.45,mat,0,1.8,0,g),box(.25,.75,.3,mat,-.22,.38,0,g),box(.25,.75,.3,mat,.22,.38,0,g),box(.18,.7,.2,mat,-.55,1.15,0,g),box(.18,.7,.2,mat,.55,1.15,0,g)];
  box(.35,.08,.05,neon(type===1?0xffee00:0x20e6ff),0,1.82,.24,g);
  g.scale.setScalar(T.s);
  const a=rnd(0,6.28);g.position.set(Math.cos(a)*27,0,Math.sin(a)*27);scene.add(g);
  const f={g,parts,type,s:T.s,hp:T.hp,sp:T.sp*(1+wave*.03),cd:rnd(1,3),t:0,side:Math.random()<.5?-1:1};
  parts.forEach(p=>p.userData.f=f);parts[1].userData.head=true;foes.push(f);
}
function kill(f,dir,head){
  const i=foes.indexOf(f);if(i<0)return;foes.splice(i,1);
  for(const p of[...f.g.children]){scene.attach(p);chunk(p,new V(rnd(-3,3),rnd(2,6),rnd(-3,3)).addScaledVector(dir,6),3);}
  scene.remove(f.g);
  const pts=(f.type===2?300:100)+(head?50:0);score+=pts;say((head?'HEADSHOT +':'+')+pts);beep(head?900:500,.15);
  if(Math.random()<.3){const k=Math.random()<.6?'hp':'power';drops.push({k,life:15,m:box(.5,.5,.5,neon(k==='hp'?0x3dff7c:0xffd23d),f.g.position.x,.6,f.g.position.z)});}
}
function damage(n){if(state!=='play')return;hp-=n;hurt=1;shake=Math.max(shake,.12);beep(110,.2,.15);if(hp<=0)over();}
function explode(s){
  const i=solids.indexOf(s);if(i<0)return;solids.splice(i,1);scene.remove(s.m);
  const c=s.m.position;sparks(c,0xffa53d,40,12);sparks(c,0xffee88,20,8);noise(600,.7,.8);blast.position.copy(c);blast.intensity=9;shake=.4;
  for(const f of[...foes]){const d=f.g.position.distanceTo(c);if(d<7){f.hp-=220*(1-d/7);if(f.hp<=0)kill(f,f.g.position.clone().sub(c).normalize(),false);}}
  for(const o of solids){if(!o.v)continue;const d=o.m.position.distanceTo(c);if(d<7){o.v.addScaledVector(o.m.position.clone().sub(c).normalize(),(7-d)*2.5);o.v.y+=6*(1-d/7);if(o.barrel&&d<4)o.fuse=.15;}}
  const d=pos.distanceTo(c);if(d<6)damage(40*(1-d/6));
}
function reload(){const G=guns[gunI];if(state!=='play'||reloading>0||G.ammo===G.mag)return;reloading=G.reload;beep(250,.15);}
function swap(){gunI=1-gunI;reloading=0;cool=.3;strip.material=neon(guns[gunI].col);say(guns[gunI].name);}
function jump(){if(ground&&state==='play')vy=8;}
function shoot(){
  const G=guns[gunI];
  if(cool>0||reloading>0)return;
  if(G.ammo<=0){reload();return;}
  const big=G.pellets>1;
  G.ammo--;cool=G.rate;recoil=1;pitch+=G.kick;flash.intensity=3;shake=Math.max(shake,big?.1:.02);
  noise(big?900:2600,big?.4:.12,big?.6:.25);
  cam.updateMatrixWorld(true);
  const targets=[...world,...solids.map(s=>s.m),...foes.flatMap(f=>f.parts)],muzzle=spark.getWorldPosition(new V);
  for(let i=0;i<G.pellets;i++){
    ray.setFromCamera({x:rnd(-1,1)*G.spread,y:rnd(-1,1)*G.spread},cam);
    const h=ray.intersectObjects(targets)[0],end=h?h.point:ray.ray.at(60,new V);
    const t=box(.015,.015,muzzle.distanceTo(end),neon(G.col),0,0,0);t.position.lerpVectors(muzzle,end,.5);t.lookAt(end);chunk(t,null,.05);
    if(!h)continue;
    const{f,s,head}=h.object.userData,dmg=G.dmg*(power>0?2:1);
    if(f){
      if(!foes.includes(f))continue;
      f.hp-=dmg*(head?2.5:1);f.g.position.addScaledVector(ray.ray.direction,.04);
      sparks(h.point,head?0xffd23d:0xff2e9a,4);hitT=.12;
      if(f.hp<=0)kill(f,ray.ray.direction,head);
    }else{
      sparks(h.point,0xffd9a0,3,3);
      if(s&&s.v){s.v.addScaledVector(ray.ray.direction,dmg*.15/s.mass);s.v.y+=dmg*.04;if(s.barrel&&(s.hp-=dmg)<=0)explode(s);}
    }
  }
}
function collide(p,r,h){
  let top=0;
  for(const s of solids){
    const m=s.m.position,dx=p.x-m.x,dz=p.z-m.z,ox=s.hx+r-Math.abs(dx),oz=s.hz+r-Math.abs(dz),t=m.y+s.hy;
    if(ox<=0||oz<=0)continue;
    if(p.y>=t-.45){top=Math.max(top,t);continue;}
    if(p.y+h<m.y-s.hy)continue;
    const a=ox<oz?'x':'z',sign=Math.sign(a==='x'?dx:dz);
    p[a]+=sign*Math.min(ox,oz);
    if(s.v)s.v[a]-=sign*1.5/s.mass;
  }
  p.x=clamp(p.x,-29.4,29.4);p.z=clamp(p.z,-29.4,29.4);
  return top;
}
function physics(dt){
  for(const s of[...solids]){
    if(!s.v)continue;
    if(s.fuse!==undefined&&(s.fuse-=dt)<=0){explode(s);continue;}
    const p=s.m.position;s.v.y-=22*dt;p.addScaledVector(s.v,dt);
    let rest=false;
    if(p.y<s.hy){p.y=s.hy;rest=true;}
    for(const o of solids){
      if(o===s)continue;
      const q=o.m.position,dx=p.x-q.x,dy=p.y-q.y,dz=p.z-q.z,x=s.hx+o.hx-Math.abs(dx),y=s.hy+o.hy-Math.abs(dy),z=s.hz+o.hz-Math.abs(dz);
      if(x<=0||y<=0||z<=0)continue;
      if(y<=x&&y<=z){if(dy>0){p.y+=y;rest=true;}}
      else{const a=x<z?'x':'z';p[a]+=Math.sign(a==='x'?dx:dz)*Math.min(x,z);if(o.v)o.v[a]+=s.v[a]*.5;s.v[a]*=.3;}
    }
    if(rest){s.v.y=s.v.y<-5?-s.v.y*.25:0;const k=Math.pow(.02,dt);s.v.x*=k;s.v.z*=k;}
    for(const a of['x','z'])if(Math.abs(p[a])>29){p[a]=Math.sign(p[a])*29;s.v[a]*=-.4;}
  }
}
function update(dt){
  let ix=mv.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),iz=mv.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);
  const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
  const sp=keys.ShiftLeft?10:6.5,sn=Math.sin(yaw),cs=Math.cos(yaw);
  pos.x+=(ix*cs+iz*sn)*sp*dt;pos.z+=(-ix*sn+iz*cs)*sp*dt;
  vy-=22*dt;pos.y+=vy*dt;
  const top=collide(pos,.45,1.7);ground=pos.y<=top;if(ground){pos.y=top;vy=0;}
  cool-=dt;power-=dt;if(reloading>0&&(reloading-=dt)<=0)guns[gunI].ammo=guns[gunI].mag;
  if(firing||keys.mouse)shoot();
  physics(dt);
  if(!queue&&!foes.length){wave++;queue=3+wave*2;spawnT=2;hp=Math.min(100,hp+20);say('WAVE '+wave);}
  if(queue&&(spawnT-=dt)<=0){spawn();queue--;spawnT=Math.max(.4,1.4-wave*.1);}
  const eye=new V(pos.x,pos.y+1.5,pos.z),blocks=solids.map(s=>s.m);
  for(const f of foes){
    const p=f.g.position,dx=pos.x-p.x,dz=pos.z-p.z,d=Math.hypot(dx,dz);
    const from=new V(p.x,1.5*f.s,p.z),dir=eye.clone().sub(from),far=dir.length();dir.normalize();
    ray.set(from,dir);const h=ray.intersectObjects(blocks)[0],see=!h||h.distance>far;
    f.g.rotation.y=Math.atan2(dx,dz);f.cd-=dt;
    if(d>(f.type===1?1.2:9)||!see){
      const a=Math.atan2(dx,dz)+(see?0:f.side);
      p.x+=Math.sin(a)*f.sp*dt;p.z+=Math.cos(a)*f.sp*dt;f.t+=dt;
      f.parts[2].rotation.x=Math.sin(f.t*10)*.5;f.parts[3].rotation.x=-f.parts[2].rotation.x;
    }
    collide(p,.45*f.s,1.8);
    if(f.cd<=0){
      if(d<1.7&&Math.abs(pos.y)<1.5){damage(12);f.cd=1;}
      else if(f.type!==1&&see&&d<35){orbs.push({m:box(.25,.25,.25,neon(0xff3355),from.x,from.y,from.z),v:dir.multiplyScalar(13),life:4,dmg:f.type===2?20:8});f.cd=rnd(1.6,3);}
    }
    if(state!=='play')return;
  }
  for(let i=orbs.length-1;i>=0;i--){
    const o=orbs[i],p=o.m.position;p.addScaledVector(o.v,dt);o.life-=dt;o.m.rotation.x+=dt*8;
    const hit=p.distanceTo(eye)<.7,wall=solids.some(s=>Math.abs(p.x-s.m.position.x)<s.hx&&Math.abs(p.y-s.m.position.y)<s.hy&&Math.abs(p.z-s.m.position.z)<s.hz);
    if(hit||wall||o.life<=0){scene.remove(o.m);orbs.splice(i,1);if(hit)damage(o.dmg);}
  }
  for(let i=drops.length-1;i>=0;i--){
    const d=drops[i];d.life-=dt;d.m.rotation.y+=dt*3;
    const got=Math.hypot(d.m.position.x-pos.x,d.m.position.z-pos.z)<1.3;
    if(got){if(d.k==='hp'){hp=Math.min(100,hp+30);say('+30 HEALTH');}else{power=10;say('DOUBLE DAMAGE');}beep(700,.25);}
    if(got||d.life<=0){scene.remove(d.m);drops.splice(i,1);}
  }
  for(let i=bits.length-1;i>=0;i--){
    const b=bits[i],p=b.m.position;b.life-=dt;
    if(b.v){b.v.y-=18*dt;p.addScaledVector(b.v,dt);if(p.y<.1){p.y=.1;b.v.y*=-.4;b.v.x*=.7;b.v.z*=.7;}else{b.m.rotation.x+=dt*6;b.m.rotation.z+=dt*4;}}
    if(b.life<=0){scene.remove(b.m);bits.splice(i,1);}
  }
  recoil*=Math.pow(.001,dt);shake*=Math.pow(.01,dt);hurt*=Math.pow(.05,dt);flash.intensity*=Math.pow(1e-8,dt);blast.intensity*=Math.pow(.001,dt);
  spark.visible=flash.intensity>1;if(ground&&l>.1)bob+=dt*sp*1.6;
  gun.position.set(.25+Math.cos(bob/2)*.012,-.22+Math.sin(bob)*.012-(reloading>0?.15:0),-.55+recoil*.08);
  gun.rotation.x=recoil*.15-(reloading>0?.7:0);
  cam.position.set(pos.x+rnd(-shake,shake),pos.y+1.6+Math.sin(bob)*.05+rnd(-shake,shake),pos.z);
  pitch=clamp(pitch,-1.4,1.4);cam.rotation.set(pitch,yaw,0);
  hitT-=dt;msgT-=dt;if(msgT<=0)$('msg').textContent='';
  $('cross').textContent=hitT>0?'✕':'+';$('cross').style.color=hitT>0?'#ff2e9a':'#fff';
  $('hurt').style.opacity=hurt;
  $('hp').textContent='❤️ '+Math.max(0,Math.ceil(hp));
  $('stats').textContent='Wave '+wave+' · '+score;
  $('ammo').textContent=guns[gunI].name+' '+(reloading>0?'…':guns[gunI].ammo)+(power>0?' ⚡':'');
  radar();
}
const rg=$('radar').getContext('2d');
function radar(){
  rg.clearRect(0,0,90,90);rg.fillStyle='#7cff4d';rg.fillRect(43,43,5,5);rg.fillStyle='#ff2e9a';
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(const f of foes){const x=f.g.position.x-pos.x,z=f.g.position.z-pos.z;rg.fillRect(43+clamp((x*c-z*s)*1.4,-38,38),43+clamp((x*s+z*c)*1.4,-38,38),5,5);}
}

const touch=matchMedia('(pointer:coarse)').matches;if(touch)document.body.classList.add('touch');
function lock(){if(touch)return;try{const p=$('c').requestPointerLock();if(p)p.catch(()=>{});}catch(e){}}
function unlock(){if(document.pointerLockElement)document.exitPointerLock();}
function start(){
  for(const o of[...bits,...orbs,...drops])scene.remove(o.m);
  foes.forEach(f=>scene.remove(f.g));
  bits=[];foes=[];orbs=[];drops=[];level();
  hp=100;score=wave=queue=vy=yaw=pitch=cool=reloading=recoil=shake=hurt=power=gunI=0;mv={x:0,y:0};
  guns.forEach(g=>g.ammo=g.mag);strip.material=neon(guns[0].col);pos.set(0,0,10);state='play';$('menu').hidden=true;
}
function over(){
  state='menu';firing=false;keys={};unlock();
  const record=score>best;
  if(record){best=score;try{localStorage.setItem('ns_best',best);}catch(e){}}
  $('title').textContent=record?'New best!':'You died';
  $('info').textContent=`Score ${score} · Wave ${wave} · Best ${best}`;
  $('go').textContent='Play again';$('menu').hidden=false;
}
function pause(){
  if(state!=='play')return;
  state='pause';firing=false;keys={};mv={x:0,y:0};unlock();
  $('title').textContent='Paused';$('go').textContent='Resume';$('menu').hidden=false;
}
$('go').onclick=()=>{audio();if(state==='pause'){state='play';$('menu').hidden=true;}else start();$('go').blur();lock();};
$('pz').onclick=()=>{$('pz').blur();pause();};
const ptr={};
function down(e){
  if(state!=='play')return;e.preventDefault();
  if(e.pointerType==='mouse'){if(document.pointerLockElement)keys.mouse=1;else lock();return;}
  e.target.setPointerCapture(e.pointerId);
  const k=e.target.id==='fire'?'fire':e.clientX<innerWidth/2?'joy':'look';
  ptr[e.pointerId]={x:e.clientX,y:e.clientY,k};if(k==='fire')firing=true;
}
function move(e){
  const p=ptr[e.pointerId];if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(p.k==='joy'){mv.x=clamp(dx/50,-1,1);mv.y=clamp(dy/50,-1,1);}
  else{yaw-=dx*.006;pitch-=dy*.006;p.x=e.clientX;p.y=e.clientY;}
}
function up(e){
  if(e.pointerType==='mouse'){keys.mouse=0;return;}
  const p=ptr[e.pointerId];if(!p)return;
  if(p.k==='joy')mv={x:0,y:0};
  if(p.k==='fire')firing=false;
  delete ptr[e.pointerId];
}
for(const id of['c','fire']){const el=$(id);el.onpointerdown=down;el.onpointermove=move;el.onpointerup=el.onpointercancel=up;}
$('jump').onpointerdown=jump;$('rel').onpointerdown=reload;$('swap').onpointerdown=()=>{if(state==='play')swap();};
document.addEventListener('mousemove',e=>{if(document.pointerLockElement&&state==='play'){yaw-=e.movementX*.0022;pitch-=e.movementY*.0022;}});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)pause();});
addEventListener('keydown',e=>{
  keys[e.code]=1;
  if(e.code==='Space'){e.preventDefault();jump();}
  if(e.code==='KeyR')reload();
  if(e.code==='KeyQ'&&!e.repeat&&state==='play')swap();
  if(e.code==='KeyP')pause();
});
addEventListener('keyup',e=>keys[e.code]=0);
addEventListener('blur',()=>keys={});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
document.addEventListener('contextmenu',e=>e.preventDefault());
function resize(){ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();level();cam.position.set(0,9,26);cam.rotation.set(-.3,0,0);

let last=performance.now();
function loop(now){
  const dt=Math.min(.033,Math.max(0,(now-last)/1000));last=now;
  if(state==='play')update(dt);
  ren.render(scene,cam);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
