const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],V=THREE.Vector3;
const FACING=0; // set to Math.PI if the runner faces you
const LX=[-2.5,0,2.5],ROOF=3.2,phone=matchMedia('(pointer:coarse)').matches;

/* ---------- renderer, sky, light ---------- */
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.toneMapping=THREE.ACESFilmicToneMapping;R.outputEncoding=THREE.sRGBEncoding;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.1,500);
function tex(w,h,paint,rx=1,ry=1){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t;
}
function grain(g,w,h,n){for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.2)':'rgba(255,255,255,.12)';g.fillRect(rnd(0,w),rnd(0,h),rnd(1,4),rnd(1,4));}}
const sky=tex(512,256,g=>{
  const gr=g.createLinearGradient(0,0,0,256);[[0,'#1d3b72'],[.38,'#7fa6d9'],[.5,'#ffc98a'],[.53,'#5a4c48'],[1,'#26222a']].forEach(s=>gr.addColorStop(...s));
  g.fillStyle=gr;g.fillRect(0,0,512,256);
  const s=g.createRadialGradient(140,108,3,140,108,40);s.addColorStop(0,'#fff6d8');s.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=s;g.fillRect(96,64,90,90);
});
sky.mapping=THREE.EquirectangularReflectionMapping;scene.background=sky;
const env=new THREE.PMREMGenerator(R).fromEquirectangular(sky).texture;
scene.fog=new THREE.Fog(0xd8a884,45,200);
scene.add(new THREE.HemisphereLight(0xbcd4ff,0x4a3a30,.6));
const sun=new THREE.DirectionalLight(0xffd6a0,1.7);sun.position.set(-12,20,8);sun.castShadow=true;
sun.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);sun.shadow.bias=-.0005;
Object.assign(sun.shadow.camera,{left:-18,right:18,top:35,bottom:-25});sun.shadow.camera.updateProjectionMatrix();scene.add(sun);

/* ---------- materials and shapes ---------- */
const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.7,metalness:.1},o));
const metal=(color,r=.3)=>std({color,metalness:.9,roughness:r,envMap:env});
const paint=color=>new THREE.MeshPhysicalMaterial({color,metalness:.5,roughness:.3,clearcoat:1,envMap:env});
const light=color=>new THREE.MeshBasicMaterial({color});
const BOX=new THREE.BoxGeometry(1,1,1),CYL=new THREE.CylinderGeometry(.5,.5,1,20),BALL=new THREE.SphereGeometry(.5,16,12);
function mesh(geo,mat,w,h,d,x,y,z,parent=scene){const m=new THREE.Mesh(geo,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
const steel=metal(0xb8bcc4,.25),post=metal(0x6b7280,.5),dark=std({color:0x1b1d22}),gold=metal(0xffc928,.22);
const glass=std({color:0x0b1626,metalness:.9,roughness:.08,envMap:env});

/* ---------- track and city ---------- */
const gravel=tex(256,256,g=>{g.fillStyle='#6b625a';g.fillRect(0,0,256,256);grain(g,256,256,9000);},6,80);
mesh(BOX,std({map:gravel,bumpMap:gravel,bumpScale:.05,roughness:1}),12,.2,300,0,-.1,-130).castShadow=false;
for(const x of LX)for(const s of[-.72,.72])mesh(BOX,steel,.09,.14,300,x+s,.1,-130);
const sleepers=new THREE.InstancedMesh(BOX,std({color:0x4a3524,roughness:.95}),330),o3=new THREE.Object3D();
for(let i=0,k=0;i<110;i++)for(const x of LX){o3.position.set(x,.04,-i*1.6+8);o3.scale.set(2,.08,.4);o3.updateMatrix();sleepers.setMatrixAt(k++,o3.matrix);}
sleepers.receiveShadow=true;sleepers.frustumCulled=false;scene.add(sleepers);
const scenery=[];
const brick=std({map:tex(256,128,g=>{
  g.fillStyle='#8a5a48';g.fillRect(0,0,256,128);g.strokeStyle='#3e2a22';
  for(let y=0;y<128;y+=16)for(let x=(y%32)-32;x<256;x+=32)g.strokeRect(x,y,32,16);
  g.font='bold 34px sans-serif';[['RUN','#22d3ee'],['GAME','#22c55e'],['GO!','#f472b6']].forEach(([w,c],i)=>{g.fillStyle=c;g.fillText(w,8+i*88,62+i*18);});
},3,1)});
for(let i=0;i<10;i++)for(const s of[-1,1])scenery.push(mesh(BOX,brick,.6,3,24,s*6.4,1.5,-i*24));
const facades=['#8d8378','#6e7b8c','#a3705a','#5d6b60'].map(c=>std({map:tex(128,256,g=>{
  g.fillStyle=c;g.fillRect(0,0,128,256);
  for(let y=8;y<256;y+=20)for(let x=8;x<128;x+=24){g.fillStyle=Math.random()<.3?'#ffd98a':'#24364f';g.fillRect(x,y,14,12);}
  grain(g,128,256,800);}),metalness:.3,roughness:.6,envMap:env}));
for(let i=0;i<16;i++)for(const s of[-1,1]){const h=rnd(8,26),w=rnd(6,10);scenery.push(mesh(BOX,pick(facades),w,h,rnd(9,13),s*(11+w/2+rnd(0,4)),h/2,-i*15));}
for(let i=0;i<12;i++){
  const g=new THREE.Group();for(const x of[-5.6,5.6])mesh(CYL,post,.22,7,.22,x,3.5,0,g);
  mesh(BOX,post,11.4,.14,.14,0,6.8,0,g);mesh(BALL,light(pick([0x22c55e,0xff3b30])),.28,.28,.28,-5.4,5.4,.2,g);
  g.position.z=-i*20;scene.add(g);scenery.push(g);
}

/* ---------- trains, ramps, barriers, coins ---------- */
function rounded(w,h,r){
  const s=new THREE.Shape(),x=-w/2;s.moveTo(x+r,0);s.lineTo(x+w-r,0);s.quadraticCurveTo(x+w,0,x+w,r);s.lineTo(x+w,h-r);
  s.quadraticCurveTo(x+w,h,x+w-r,h);s.lineTo(x+r,h);s.quadraticCurveTo(x,h,x,h-r);s.lineTo(x,r);s.quadraticCurveTo(x,0,x+r,0);return s;
}
const trainGeo=new THREE.ExtrudeGeometry(rounded(2.2,2.7,.45),{depth:15.6,bevelThickness:.2,bevelSize:.06,bevelSegments:4,curveSegments:10});
trainGeo.translate(0,.45,-15.8);
const winGeo=new THREE.PlaneGeometry(14.4,.85);
const winMat=std({map:tex(64,64,g=>{g.fillStyle='#d5dde8';g.fillRect(0,0,64,64);g.fillStyle='#14263d';g.fillRect(6,8,52,48);},6,1),metalness:.6,roughness:.15,envMap:env});
const paints=[0x0e9f6e,0x0891b2,0xd9304f,0xe8a317,0x5b4bd6].map(paint);
function train(){
  const g=new THREE.Group();mesh(trainGeo,pick(paints),1,1,1,0,0,0,g);
  for(const s of[-1,1])mesh(winGeo,winMat,1,1,1,s*1.17,2.15,-8,g).rotation.y=s*Math.PI/2;
  mesh(BOX,glass,1.7,1,.05,0,2.3,.03,g);mesh(BOX,steel,2.2,.14,.05,0,1.45,.03,g);
  for(const x of[-.65,.65])mesh(BALL,light(0xfff3c4),.28,.22,.1,x,1.05,.05,g);
  for(const z of[-2.5,-13.5]){
    mesh(BOX,dark,2,.4,2.6,0,.45,z,g);
    for(const x of[-.75,.75])for(const d of[-.7,.7])mesh(CYL,post,.6,.2,.6,x,.35,z+d,g).rotation.z=Math.PI/2;
  }
  return g;
}
const rampShape=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(-6,ROOF),new THREE.Vector2(-6,0)]);
const rampGeo=new THREE.ExtrudeGeometry(rampShape,{depth:2.2,bevelEnabled:false});rampGeo.rotateY(-Math.PI/2);rampGeo.translate(1.1,0,0);
const rampMat=std({color:0xe8a317,metalness:.4,roughness:.5,envMap:env});
const stripes=std({map:tex(128,32,g=>{g.fillStyle='#fff';g.fillRect(0,0,128,32);g.fillStyle='#e11d48';for(let x=-32;x<128;x+=32){g.beginPath();g.moveTo(x,32);g.lineTo(x+16,32);g.lineTo(x+48,0);g.lineTo(x+32,0);g.fill();}}),roughness:.5});
const sign=std({map:tex(256,128,g=>{g.fillStyle='#0891b2';g.fillRect(0,0,256,128);g.strokeStyle='#fff';g.lineWidth=8;g.strokeRect(6,6,244,116);g.fillStyle='#fff';g.font='bold 56px sans-serif';g.textAlign='center';g.fillText('▼ ROLL',128,84);})});
function barrier(type){
  const g=new THREE.Group(),high=type==='high';
  mesh(BOX,high?sign:stripes,2.2,high?1.1:.42,.16,0,high?2.05:.85,0,g);
  for(const x of[-1.1,1.1])mesh(CYL,steel,.14,high?2.7:1.05,.14,x,high?1.35:.52,0,g);
  return g;
}
const icon=e=>new THREE.SpriteMaterial({map:tex(128,128,g=>{g.fillStyle='rgba(8,145,178,.9)';g.beginPath();g.arc(64,64,60,0,7);g.fill();g.fillStyle='#fff';g.font='bold 62px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(e,64,68);})});
const POWERS={magnet:icon('🧲'),shield:icon('🛡️'),double:icon('2×'),jet:icon('🚀')};

/* ---------- runner and police ---------- */
const runner=new THREE.Group(),pivot=new THREE.Group(),body=new THREE.Group(),police=new THREE.Group();
pivot.position.y=.95;body.position.y=-.95;pivot.add(body);runner.add(pivot);scene.add(runner,police);
let mixer,pmix;
function figure(color){
  const g=new THREE.Group(),m=paint(color);
  mesh(BALL,std({color:0xe0a878}),.42,.45,.42,0,1.7,0,g);mesh(CYL,m,.6,.75,.4,0,1.15,0,g);
  for(const x of[-.18,.18]){mesh(CYL,dark,.22,.85,.22,x,.42,0,g);mesh(CYL,m,.16,.65,.16,x*2.3,1.15,0,g);}
  return g;
}
function load(group,tint,done){
  const fail=()=>{group.add(figure(tint||0x22d3ee));done();};
  if(!THREE.GLTFLoader)return fail();
  new THREE.GLTFLoader().load('https://raw.githubusercontent.com/mrdoob/three.js/r128/examples/models/gltf/Soldier.glb',f=>{
    f.scene.rotation.y=FACING;
    f.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;if(tint){o.material=o.material.clone();o.material.color.set(tint);}}});
    group.add(f.scene);const m=new THREE.AnimationMixer(f.scene);
    m.clipAction(THREE.AnimationClip.findByName(f.animations,'Run')).play();done(m);
  },undefined,fail);
}
load(body,null,m=>{mixer=m;load(police,0x3b5bdb,p=>{pmix=p;$('go').disabled=false;$('go').textContent='▶ Play';});});

/* ---------- sound ---------- */
let ac,muted=false;
function beep(f,d=.1,type='square',v=.07,to){
  if(!ac||muted)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;
  o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);
  a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a);a.connect(ac.destination);o.start();o.stop(t+d);
}

/* ---------- game state ---------- */
let state='menu',items=[],lane,px,py,vy,slide,ground,speed,score,coins,shake=0,next,lock,lockRows,powerT,chase,inv,jetCoin,deadT,pow={},best=0;
try{best=+localStorage.getItem('sr3_best')||0;}catch(e){}
function add(type,l,z,len,m,y=0){m.position.set(LX[l],y,z);scene.add(m);const o={type,lane:l,z,len,m,y,v:0};items.push(o);return o;}
function coin(l,z,y){const g=new THREE.Group();mesh(CYL,gold,.7,.1,.7,0,0,0,g).rotation.x=Math.PI/2;add('coin',l,z,.3,g,y);}
function remove(i){scene.remove(items[i].m);items.splice(i,1);}
// one lane is always left free and rows never overlap, so there is always a way through
function row(z){
  const free=Math.random()*3|0;let len=2,oncoming=false;
  if(--lockRows<=0)lock=-1;
  for(let l=0;l<3;l++){
    if(l===free||l===lock||Math.random()>.7)continue;
    const r=Math.random();
    if(r<.22){add('train',l,z,16,train());len=Math.max(len,16);}
    else if(r<.36){
      add('ramp',l,z,6,mesh(rampGeo,rampMat,1,1,1,0,0,0));add('train',l,z-6,16,train());len=22;
      for(let i=0;i<6;i++)coin(l,z-8-i*2,ROOF+1);
    }else if(r<.46&&score>500&&!oncoming){add('train',l,z*1.5,16,train()).v=speed*.5;lock=l;lockRows=3;oncoming=true;}
    else{const t=Math.random()<.5?'low':'high';add(t,l,z,.3,barrier(t));}
  }
  if(powerT<=0){const t=pick(Object.keys(POWERS)),s=new THREE.Sprite(POWERS[t]);s.scale.set(1.1,1.1,1);add(t,free,z,.3,s,1.3);powerT=11;}
  else for(let i=0;i<5;i++)coin(free,z-i*2,1);
  return len;
}
function reset(){
  while(items.length)remove(0);
  lane=1;px=py=vy=slide=score=coins=shake=inv=jetCoin=0;speed=15;chase=3;lock=-1;lockRows=0;powerT=6;
  pow={magnet:0,shield:0,double:0,jet:0};pivot.rotation.set(0,0,0);
  for(let z=-45;z>-110;z-=34)row(z);
  next=speed*.75+20;
}
function start(){
  try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();}catch(e){}
  reset();state='play';$('menu').hidden=true;beep(700,.6,'triangle',.1,900);
}
function die(){state='dead';deadT=1.2;shake=.6;beep(220,.7,'sawtooth',.2,40);if(navigator.vibrate)navigator.vibrate(200);}
function over(){
  state='menu';const s=score|0,record=s>best;
  if(record){best=s;try{localStorage.setItem('sr3_best',best);}catch(e){}}
  $('title').textContent=record?'New best!':'Caught!';$('info').textContent=`Score ${s} · Coins ${coins} · Best ${best}`;
  $('go').textContent='↻ Restart';$('menu').hidden=false;pivot.rotation.set(0,0,0);
}
function stumble(){shake=.35;beep(130,.2,'square',.12,70);if(chase>0)die();else chase=7;}

/* ---------- controls ---------- */
const alongside=(o,l)=>o.lane===l&&o.z>-.35&&o.z-o.len<.35;
function move(d){
  if(state!=='play')return;const to=lane+d;if(to<0||to>2)return;
  const wall=items.some(o=>alongside(o,to)&&pow.jet<=0&&((o.type==='train'&&py<ROOF-.7)||(o.type==='ramp'&&ROOF*o.z/6>py+.8)));
  if(wall)return stumble();
  lane=to;beep(330,.06,'sine',.05);
}
function jump(){if(state==='play'&&ground&&pow.jet<=0){vy=11.5;slide=0;beep(300,.2,'triangle',.15,700);}}
function roll(){if(state!=='play'||pow.jet>0)return;slide=.7;if(!ground)vy=-16;beep(400,.2,'sawtooth',.06,90);}

/* ---------- update ---------- */
function scroll(d){
  for(const o of scenery){o.position.z+=d;if(o.position.z>24)o.position.z-=240;}
  sleepers.position.z=(sleepers.position.z+d)%1.6;gravel.offset.y+=d/3.75;
}
function update(dt){
  speed=Math.min(34,15+score*.004);
  const d=speed*dt,mult=pow.double>0?2:1;
  score+=d*mult;for(const k in pow)pow[k]-=dt;
  powerT-=dt;slide-=dt;chase-=dt;inv-=dt;shake*=Math.pow(.02,dt);scroll(d);
  px+=Math.max(-18*dt,Math.min(18*dt,LX[lane]-px));
  let floor=0;
  for(const o of items){
    o.z+=(speed+o.v)*dt;o.m.position.z=o.z;
    if(Math.abs(px-LX[o.lane])<1.2&&o.z>-.3&&o.z-o.len<.3){
      if(o.type==='ramp')floor=Math.max(floor,ROOF*Math.min(1,Math.max(0,o.z/6)));
      if(o.type==='train'&&py>=ROOF-.7)floor=ROOF;
    }
  }
  if(pow.jet>0){
    py+=(7-py)*Math.min(1,dt*4);vy=0;ground=false;inv=1.5;
    if((jetCoin-=d)<=0){coin(lane,-60,7.9);jetCoin=4;}
  }else{
    vy-=32*dt;py+=vy*dt;
    ground=py<=floor+.02;if(py<=floor){py=floor;vy=0;}
  }
  if((next-=d)<=0)next+=row(-110)+speed*.75+4;
  for(let i=items.length-1;i>=0&&state==='play';i--){
    const o=items[i],pickup=o.type==='coin'||POWERS[o.type];
    if(o.type==='coin'){
      o.m.rotation.y+=dt*5;
      if(pow.magnet>0&&o.z>-14&&o.z<2){const k=Math.min(1,dt*10);o.m.position.x+=(px-o.m.position.x)*k;o.y+=(py+1-o.y)*k;o.m.position.y=o.y;o.z-=o.z*k;}
    }
    const near=Math.abs(px-o.m.position.x)<1.2&&o.z>-.5&&o.z-o.len<.5;
    if(near&&pickup&&Math.abs(py+1-o.y)<1.5){
      if(o.type==='coin'){coins++;score+=10*mult;beep(1100,.07);}
      else{pow[o.type]=o.type==='jet'?6:9;beep(520,.3,'square',.08,1200);}
      remove(i);continue;
    }
    if(near&&!pickup&&inv<=0){
      const hit=(o.type==='train'&&py<ROOF-.7)||(o.type==='low'&&py<.9)||(o.type==='high'&&slide<=0&&py<2.6&&py>-.4);
      if(hit){
        if(pow.shield>0){pow.shield=0;inv=1.2;shake=.3;beep(240,.3);remove(i);continue;}
        die();
      }
    }
    if(o.z-o.len>10)remove(i);
  }
  // animation
  if(slide>0&&ground)pivot.rotation.x-=15*dt;
  else pivot.rotation.x=pow.jet>0?-.9:0;
  pivot.position.y=slide>0&&ground?.55:.95;pivot.scale.setScalar(slide>0&&ground?.65:1);
  if(mixer)mixer.update(dt*(ground?speed/14:.25));
  $('hud').textContent=`Score ${score|0}   🪙 ${coins}   Best ${Math.max(best,score|0)}\n`+
    [['magnet','🧲'],['shield','🛡️'],['double','2×'],['jet','🚀']].filter(([k])=>pow[k]>0).map(([k,i])=>i+' '+Math.ceil(pow[k])+'s').join('   ');
}
function camera(dt){
  const tall=innerWidth<innerHeight;
  cam.fov+=((tall?73:58)+((speed||15)-15)*.6+(pow.jet>0?8:0)-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix();
  cam.position.set((px||0)*.75+rnd(-shake,shake),4.6+(py||0)*.8+rnd(-shake,shake),tall?8.6:7.2);
  cam.lookAt((px||0)*.75,1.5+(py||0)*.85,-8);
  runner.position.set(px||0,py||0,0);runner.rotation.z=((LX[lane]||0)-(px||0))*-.08;
  const gap=state==='menu'||chase>0?2.8:13;
  police.position.x+=((px||0)-police.position.x)*Math.min(1,dt*6);police.position.z+=(gap-police.position.z)*Math.min(1,dt*2);
  police.visible=state!=='menu'&&police.position.z<6;
}

/* ---------- input ---------- */
function pause(){if(state==='play')state='pause';else if(state==='pause')state='play';else return;$('pz').textContent=state==='pause'?'▶':'⏸';}
addEventListener('keydown',e=>{
  const k=e.code;if(k.startsWith('Arrow')||k==='Space')e.preventDefault();
  if(e.repeat)return;
  if(k==='ArrowLeft'||k==='KeyA')move(-1);else if(k==='ArrowRight'||k==='KeyD')move(1);
  else if(k==='ArrowUp'||k==='KeyW'||k==='Space')jump();else if(k==='ArrowDown'||k==='KeyS')roll();
  else if(k==='KeyP')pause();
});
let swipe=null;const cv=$('c');
cv.onpointerdown=e=>swipe={x:e.clientX,y:e.clientY};
cv.onpointermove=e=>{
  if(!swipe)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))<28)return;
  if(Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1);else if(dy<0)jump();else roll();
  swipe=null;
};
cv.onpointerup=e=>{if(swipe)move(e.clientX<innerWidth/2?-1:1);swipe=null;};
cv.onpointercancel=()=>swipe=null;
$('go').onclick=()=>{$('go').blur();start();};
$('pz').onclick=()=>{$('pz').blur();pause();};
$('snd').onclick=()=>{muted=!muted;$('snd').textContent=muted?'🔇':'🔊';$('snd').blur();};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause();});
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();lane=1;px=py=0;

let last=performance.now();
function loop(now){
  const dt=Math.min(.033,Math.max(0,(now-last)/1000));last=now;
  if(state==='play')update(dt);
  else if(state==='dead'){pivot.rotation.x=Math.min(1.5,pivot.rotation.x+5*dt);shake*=.92;if((deadT-=dt)<=0)over();}
  else if(state==='menu'){scroll(6*dt);if(mixer)mixer.update(dt);}
  if(state!=='pause'){camera(dt);if(pmix&&state!=='menu')pmix.update(dt);}
  R.render(scene,cam);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
