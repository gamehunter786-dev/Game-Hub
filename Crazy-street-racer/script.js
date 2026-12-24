"use strict";

(() => {
  const root = document.getElementById("game3d");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const speedEl = document.getElementById("speed");
  const distanceEl = document.getElementById("distance");
  const nitroFill = document.getElementById("nitroFill");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayText = document.getElementById("overlayText");
  const startBtn = document.getElementById("startBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const restartBtn = document.getElementById("restartBtn");
  const pauseIndicator = document.getElementById("pauseIndicator");
  const soundBtn = document.getElementById("soundBtn");

  if (!window.THREE) {
    overlayTitle.textContent = "3D ENGINE NOT LOADED";
    overlayText.textContent = "Internet connection required to load the Three.js 3D engine. Please refresh the page.";
    return;
  }

  const THREE = window.THREE;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bc5e7);
  scene.fog = new THREE.Fog(0x9bc5e7, 42, 185);

  const camera = new THREE.PerspectiveCamera(66, 1, 0.1, 300);
  camera.position.set(0, 5.2, 11.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  root.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight(0xd9edff, 0x46523f, 1.45);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffedcf, 2.1);
  sun.position.set(-28, 42, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -35; sun.shadow.camera.right = 35;
  sun.shadow.camera.top = 45; sun.shadow.camera.bottom = -45;
  scene.add(sun);

  const mat = (color, roughness=0.55, metalness=0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const roadMat = mat(0x252b35, 0.94);
  const lineMat = mat(0xf5f6ef, 0.6);
  const grassMat = mat(0x47764b, 1);
  const curbRed = mat(0xe84b42);
  const curbWhite = mat(0xf1eee4);
  const glassMat = new THREE.MeshStandardMaterial({ color:0x142b3c, metalness:0.55, roughness:0.18 });
  const darkMat = mat(0x10151b, 0.72, 0.12);
  const tireMat = mat(0x090b0e, 0.92);
  const rimMat = mat(0xb6c4ce, 0.28, 0.8);

  function box(parent, w,h,d, material, x=0,y=0,z=0, cast=true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
    mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  function cylinder(parent, radius, depth, material, x,y,z, rotX=0, rotY=0, rotZ=0) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,depth,20),material);
    mesh.position.set(x,y,z); mesh.rotation.set(rotX,rotY,rotZ); mesh.castShadow=true; parent.add(mesh); return mesh;
  }

  // Ground and long highway.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 420), grassMat);
  ground.rotation.x=-Math.PI/2; ground.position.set(0,-0.13,-115); ground.receiveShadow=true; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(13, 260), roadMat);
  road.rotation.x=-Math.PI/2; road.position.set(0,0,-105); road.receiveShadow=true; scene.add(road);
  // Shoulder and guard rails.
  for (const side of [-1,1]) {
    const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(1.0,260), curbWhite);
    shoulder.rotation.x=-Math.PI/2; shoulder.position.set(side*6.9,0.012,-105); scene.add(shoulder);
    const rail = box(scene,0.18,0.65,260,mat(0x9aa8b2,0.32,0.72),side*7.5,0.55,-105,false);
    rail.material=mat(0x8c9ca8,0.3,0.8);
  }

  const laneMarkers=[];
  for(let z=-230;z<25;z+=12){
    for(const x of [-2.17,2.17]){
      const m=box(scene,0.12,0.025,5.3,lineMat,x,0.025,z,false); laneMarkers.push(m);
    }
  }
  // Roadside city: buildings, lamps and trees with depth.
  const cityObjects=[];
  const buildingMats=[0x315b82,0x8c536d,0xad7545,0x4d7774,0x66568c,0x9a5960,0x526b91,0xb18a4e].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.78,metalness:0.08}));
  const windowMats=[
    new THREE.MeshStandardMaterial({color:0xffd58a,emissive:0xffa52f,emissiveIntensity:0.9}),
    new THREE.MeshStandardMaterial({color:0x8beaff,emissive:0x20bfff,emissiveIntensity:0.85}),
    new THREE.MeshStandardMaterial({color:0xff9dc8,emissive:0xff3e91,emissiveIntensity:0.75}),
    new THREE.MeshStandardMaterial({color:0xc3ff9b,emissive:0x65d63b,emissiveIntensity:0.7})
  ];
  for(let side of [-1,1]){
    for(let i=0;i<28;i++){
      const z=-235+i*9.2;
      const h=5+((i*17+(side===1?8:0))%19);
      const w=3.5+((i*7)%4);
      const x=side*(12+w/2+((i*11)%7));
      const b=box(scene,w,h,5+((i*3)%5),buildingMats[(i*3+ (side===1?2:0))%buildingMats.length],x,h/2-0.05,z,false);
      cityObjects.push(b);
      // Bright, varied window grids and colored facade accents.
      const faceX=x-side*(w/2+0.018);
      const facadeAccent=mat([0x32d5ff,0xff8a42,0xff5fa2,0x9cff65,0xa88bff][i%5],0.42,0.18);
      box(scene,0.075,h*0.88,0.16,facadeAccent,faceX, h*0.5, z-w*0.24,false);
      for(let wy=1.35;wy<h-0.8;wy+=2.35){
        for(let wx=-w/2+0.65;wx<w/2-0.25;wx+=1.12){
          const winMat=windowMats[(i+Math.floor(wy)+Math.floor(wx*2))%windowMats.length];
          box(scene,0.06,0.72,0.48,winMat,faceX-side*0.012,wy,z+wx,false);
        }
      }
      // Rooftop colored signage panel.
      const signMat=new THREE.MeshStandardMaterial({color:[0x20cfff,0xff4f9a,0xffbd45,0x8eff65][i%4],emissive:[0x087ba0,0x9a164c,0x9b5b08,0x3a8c19][i%4],emissiveIntensity:0.7});
      box(scene,w*0.55,0.55,0.12,signMat,x,h+0.32,z,false);
    }
  }
  const lampMat=new THREE.MeshStandardMaterial({color:0xffe6ad,emissive:0xffa23a,emissiveIntensity:1.2});
  const lamps=[];
  for(let i=0;i<15;i++){
    const z=-220+i*16;
    for(const side of [-1,1]){
      const x=side*9.1;
      box(scene,0.12,4.7,0.12,darkMat,x,2.35,z,false);
      const arm=box(scene,1.2,0.1,0.1,darkMat,x-side*0.48,4.55,z,false);
      const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.18,12,8),lampMat);
      bulb.position.set(x-side*0.9,4.43,z); scene.add(bulb); lamps.push(bulb);
    }
  }

  function makeCar(color=0xe52d3d, player=false){
    const g=new THREE.Group();
    const paint=new THREE.MeshStandardMaterial({color,metalness:0.72,roughness:0.23});
    const body=box(g,1.78,0.52,3.55,paint,0,0.68,0);
    body.geometry=new THREE.BoxGeometry(1.78,0.52,3.55);
    // sculpted hood and cabin
    box(g,1.56,0.12,1.12,paint,0,0.98,-1.02);
    const cabin=box(g,1.38,0.64,1.55,glassMat,0,1.17,0.12);
    cabin.rotation.x=-0.04;
    box(g,1.48,0.12,0.82,paint,0,1.51,0.13);
    box(g,1.55,0.13,0.62,paint,0,0.99,1.34);
    // front/rear light strips
    const headMat=new THREE.MeshStandardMaterial({color:0xeaf8ff,emissive:0x9edfff,emissiveIntensity:1.8});
    const tailMat=new THREE.MeshStandardMaterial({color:0xff2838,emissive:0xff0018,emissiveIntensity:1.5});
    for(const x of [-0.62,0.62]){
      box(g,0.42,0.12,0.07,player?headMat:tailMat,x,0.77,-1.79,false);
      box(g,0.42,0.12,0.07,tailMat,x,0.77,1.79,false);
      for(const z of [-1.12,1.12]){
        const wheel=cylinder(g,0.39,0.22,tireMat,x*1.08,0.48,z,0,0,Math.PI/2);
        const rim=cylinder(g,0.22,0.235,rimMat,x*1.08,0.48,z,0,0,Math.PI/2);
      }
    }
    // Spoiler and mirrors.
    box(g,1.55,0.08,0.18,darkMat,0,1.25,1.48);
    for(const x of [-1,1]) box(g,0.2,0.13,0.32,paint,x*0.92,1.08,-0.38);
    if(player){
      const glow=new THREE.PointLight(0x37cfff,1.1,7); glow.position.set(0,0.35,2.3); g.add(glow);
    }
    g.userData.paint=paint;
    return g;
  }

  const player=makeCar(0x00a9ff,true);
  player.position.set(0,0,5.2); scene.add(player);
  const traffic=[];
  const colors=[0xf5a623,0xe84b4b,0x43b879,0xe6e9ef,0x9c6bdb,0x232d3b,0xff6b35];
  function spawnTraffic(){
    const lanes=[-4.25,0,4.25];
    const lane=lanes[Math.floor(Math.random()*lanes.length)];
    const car=makeCar(colors[Math.floor(Math.random()*colors.length)],false);
    car.position.set(lane,0,-150-Math.random()*35);
    const scale=0.86+Math.random()*0.13; car.scale.setScalar(scale);
    car.userData.passed=false; car.userData.speed=0.7+Math.random()*0.55;
    scene.add(car); traffic.push(car);
  }

  // Particle streaks for speed and nitro.
  const streaks=[];
  const streakMat=new THREE.MeshBasicMaterial({color:0xbbeeff,transparent:true,opacity:0.48});
  for(let i=0;i<48;i++){
    const s=new THREE.Mesh(new THREE.BoxGeometry(0.025,0.025,1.2+Math.random()*2),streakMat);
    s.position.set((Math.random()-0.5)*34,Math.random()*7-0.3,-Math.random()*180);
    scene.add(s); streaks.push(s);
  }


  // Synthesized driving audio: engine RPM, road rush, nitro and crash effects.
  let audioCtx=null, masterGain=null, engineOsc=null, engineOsc2=null, engineFilter=null, engineGain=null, windGain=null;
  let audioEnabled=true, audioReady=false;
  function initGameAudio(){
    if(audioCtx){ if(audioCtx.state==="suspended") audioCtx.resume(); return; }
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    audioCtx=new AC();
    masterGain=audioCtx.createGain(); masterGain.gain.value=0.55; masterGain.connect(audioCtx.destination);
    engineOsc=audioCtx.createOscillator(); engineOsc.type="sawtooth";
    engineOsc2=audioCtx.createOscillator(); engineOsc2.type="triangle";
    engineFilter=audioCtx.createBiquadFilter(); engineFilter.type="lowpass"; engineFilter.frequency.value=420;
    engineGain=audioCtx.createGain(); engineGain.gain.value=0.0001;
    engineOsc.connect(engineFilter); engineOsc2.connect(engineFilter); engineFilter.connect(engineGain); engineGain.connect(masterGain);
    const buffer=audioCtx.createBuffer(1,audioCtx.sampleRate*2,audioCtx.sampleRate);
    const data=buffer.getChannelData(0); for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*0.25;
    const noise=audioCtx.createBufferSource(); noise.buffer=buffer; noise.loop=true;
    const windFilter=audioCtx.createBiquadFilter(); windFilter.type="lowpass"; windFilter.frequency.value=900;
    windGain=audioCtx.createGain(); windGain.gain.value=0.0001;
    noise.connect(windFilter);windFilter.connect(windGain);windGain.connect(masterGain);
    engineOsc.start();engineOsc2.start();noise.start();audioReady=true;
  }
  function audioToggle(){
    audioEnabled=!audioEnabled;
    if(masterGain&&audioCtx)masterGain.gain.setTargetAtTime(audioEnabled?0.55:0,audioCtx.currentTime,0.08);
    soundBtn.textContent=audioEnabled?"🔊 SOUND ON":"🔇 SOUND OFF";
    if(audioEnabled)initGameAudio();
  }
  function updateCarAudio(){
    if(!audioCtx||!audioReady||!audioEnabled)return;
    const t=audioCtx.currentTime, rpm=THREE.MathUtils.clamp(speed/290,0,1);
    engineOsc.frequency.setTargetAtTime(42+rpm*115+(nitroOn?35:0),t,0.08);
    engineOsc2.frequency.setTargetAtTime(22+rpm*58,t,0.1);
    engineFilter.frequency.setTargetAtTime(280+rpm*1250,t,0.12);
    engineGain.gain.setTargetAtTime(state==="playing"?0.085:0.0001,t,0.16);
    windGain.gain.setTargetAtTime(state==="playing"?(0.012+rpm*0.045+(nitroOn?0.035:0)):0.0001,t,0.18);
  }
  function oneShot(freq,duration,type="sine",volume=0.12,slide=0){
    if(!audioEnabled)return;
    initGameAudio(); if(!audioCtx)return;
    const t=audioCtx.currentTime, osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(freq,t);
    if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(35,freq+slide),t+duration);
    gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(0.001,t+duration);
    osc.connect(gain);gain.connect(masterGain);osc.start(t);osc.stop(t+duration);
  }
  function crashAudio(){oneShot(150,0.42,"sawtooth",0.22,-105);oneShot(75,0.5,"triangle",0.2,-35);}
  function nitroAudio(){oneShot(110,0.18,"sawtooth",0.09,460);}

  let state="menu", score=0, best=Number(localStorage.getItem("csr_best")||0);
  let elapsed=0, distance=0, speed=0, nitro=100, nitroOn=false;
  let playerX=0, steer=0, spawnClock=0, last=performance.now(), crashFlash=0;
  const keys={left:false,right:false,up:false,down:false,nitro:false};
  bestEl.textContent=best;
  soundBtn.textContent="🔊 SOUND ON";
  function resize(){
    const w=root.clientWidth||420, h=root.clientHeight||600;
    renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
  }
  resize(); window.addEventListener("resize",resize);

  function setState(next){state=next; if(next!=="playing") keys.nitro=false;}
  function startGame(){
    initGameAudio();
    traffic.forEach(c=>scene.remove(c)); traffic.length=0;
    score=0; elapsed=0; distance=0; speed=95; nitro=100; playerX=0; steer=0; spawnClock=0;
    player.position.set(0,0,5.2); player.rotation.set(0,0,0);
    scoreEl.textContent="0"; speedEl.textContent="95"; distanceEl.textContent="0 m";
    overlay.classList.add("hidden"); pauseIndicator.hidden=true; pauseBtn.textContent="Ⅱ PAUSE";
    setState("playing"); last=performance.now();
  }
  function pauseGame(){
    if(state==="playing"){setState("paused"); pauseIndicator.hidden=false; pauseBtn.textContent="▶ RESUME";}
    else if(state==="paused"){setState("playing");pauseIndicator.hidden=true;pauseBtn.textContent="Ⅱ PAUSE";last=performance.now();}
  }
  function endGame(){
    setState("over"); keys.left=keys.right=keys.up=keys.down=false;
    best=Math.max(best,score); localStorage.setItem("csr_best",String(best)); bestEl.textContent=best;
    overlayTitle.textContent="RACE OVER";
    overlayText.textContent=`Score: ${score.toLocaleString()} • Distance: ${Math.floor(distance)} m. Ready for another run?`;
    startBtn.textContent="RACE AGAIN"; overlay.classList.remove("hidden");
  }
  startBtn.addEventListener("click",()=>{startGame();});
  restartBtn.addEventListener("click",()=>{overlayTitle.textContent="CRAZY STREET RACER";startGame();});
  pauseBtn.addEventListener("click",pauseGame);
  soundBtn.addEventListener("click",audioToggle);

  function keySet(e,on){
    const k=e.key.toLowerCase();
    if(["arrowleft","arrowright","arrowup","arrowdown"," "].includes(k)) e.preventDefault();
    if(k==="arrowleft"||k==="a")keys.left=on;
    if(k==="arrowright"||k==="d")keys.right=on;
    if(k==="arrowup"||k==="w")keys.up=on;
    if(k==="arrowdown"||k==="s")keys.down=on;
    if(k==="shift")keys.nitro=on;
    if(k==="escape"&&on)pauseGame();
  }
  window.addEventListener("keydown",e=>keySet(e,true),{passive:false});
  window.addEventListener("keyup",e=>keySet(e,false));
  window.addEventListener("blur",()=>{keys.left=keys.right=keys.up=keys.down=keys.nitro=false;});
  function bindHold(id,key){
    const el=document.getElementById(id); if(!el)return;
    el.addEventListener("pointerdown",e=>{e.preventDefault();keys[key]=true;el.setPointerCapture?.(e.pointerId);});
    ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>el.addEventListener(ev,()=>keys[key]=false));
  }
  bindHold("leftBtn","left");bindHold("rightBtn","right");bindHold("nitroBtn","nitro");
  const nitroBtn=document.getElementById("nitroBtn");

  function update(dt){
    elapsed+=dt;
    const targetSpeed= Math.min(245,95+elapsed*3.2);
    speed=keys.down?Math.max(55,speed-150*dt):Math.min(targetSpeed,speed+(keys.up?100:28)*dt);
    const wasNitro=nitroOn;
    nitroOn=keys.nitro&&nitro>0&&!keys.down;
    if(nitroOn&&!wasNitro)nitroAudio();
    if(nitroOn){nitro=Math.max(0,nitro-34*dt);speed=Math.min(295,speed+105*dt);}
    else nitro=Math.min(100,nitro+10*dt);
    nitroFill.style.width=nitro+"%";nitroBtn.classList.toggle("active",nitroOn);
    const steerInput=(keys.right?1:0)-(keys.left?1:0);
    steer+=(steerInput-steer)*Math.min(1,dt*7);
    playerX+=steer*7.8*dt;
    playerX=Math.max(-5.05,Math.min(5.05,playerX));
    player.position.x=THREE.MathUtils.lerp(player.position.x,playerX,Math.min(1,dt*10));
    player.rotation.z=THREE.MathUtils.lerp(player.rotation.z,-steer*0.17,Math.min(1,dt*8));
    player.rotation.y=THREE.MathUtils.lerp(player.rotation.y,-steer*0.12,Math.min(1,dt*6));

    const worldFactor=(speed/125)*dt*25;
    laneMarkers.forEach(m=>{m.position.z+=worldFactor;if(m.position.z>18)m.position.z=-235;});
    lamps.forEach(l=>{});
    cityObjects.forEach(o=>{o.position.z+=worldFactor*0.8;if(o.position.z>20)o.position.z=-235;});
    streaks.forEach(s=>{s.position.z+=worldFactor*(nitroOn?3.4:1.5);if(s.position.z>12){s.position.z=-180-Math.random()*80;s.position.x=(Math.random()-.5)*34;}});
    spawnClock+=dt;
    const interval=Math.max(0.52,1.65-elapsed*0.012);
    if(spawnClock>interval){spawnClock=0;spawnTraffic();if(elapsed>28&&Math.random()<0.32)spawnTraffic();}
    for(let i=traffic.length-1;i>=0;i--){
      const c=traffic[i];
      c.position.z+=worldFactor*(1.12-c.userData.speed*0.25);
      c.position.z+=dt*(nitroOn?12:0);
      if(!c.userData.passed&&c.position.z>7.2){
        c.userData.passed=true;score+=10;scoreEl.textContent=score.toLocaleString();
      }
      if(Math.abs(c.position.z-player.position.z)<2.65&&Math.abs(c.position.x-player.position.x)<1.48){
        crashFlash=0.22;crashAudio();endGame();return;
      }
      if(c.position.z>23){scene.remove(c);traffic.splice(i,1);}
    }
    distance+=speed*dt/3.6;
    score+=Math.floor(dt*speed*0.12);
    scoreEl.textContent=score.toLocaleString();
    speedEl.textContent=Math.round(speed);
    distanceEl.textContent=Math.floor(distance)+" m";
    updateCarAudio();
    // Camera follows steering with damped movement.
    camera.position.x=THREE.MathUtils.lerp(camera.position.x,player.position.x*0.28,Math.min(1,dt*2.7));
    camera.lookAt(player.position.x*0.22,1.1,-10);
    camera.fov=THREE.MathUtils.lerp(camera.fov,nitroOn?73:66,Math.min(1,dt*3));camera.updateProjectionMatrix();
  }

  function render(){
    requestAnimationFrame(render);
    const now=performance.now();const dt=Math.min(0.04,(now-last)/1000);last=now;
    if(state==="playing")update(dt);
    else {
      // Idle showroom movement behind the start screen.
      player.rotation.y=Math.sin(now*0.0005)*0.035;
      camera.lookAt(0,1,-10);
    }
    updateCarAudio();
    renderer.render(scene,camera);
  }
  render();

  // Intro screen starts with a clean, cinematic camera view.
  overlayTitle.textContent="CRAZY STREET RACER";
  overlayText.textContent="A proper 3D highway drive. Steer between traffic, build speed, brake and hit nitro when the road is clear.";
})();
