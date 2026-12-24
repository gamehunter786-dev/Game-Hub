(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const W = 960, H = 380, GROUND = 292, PLAYER_X = 150, LEVEL_DISTANCE = 650;
  const bestKey = 'gamehub_neondash_best';
  let best = Number(localStorage.getItem(bestKey) || 0);
  $('best').textContent = `${best}m`;
  let state = 'ready', last = 0, distance = 0, totalDistance = 0, level = 1, speed = 280, playerY = GROUND - 34, velocityY = 0;
  let obstacles = [], particles = [], trail = [], audioOn = true, audioCtx = null, soundCooldown = 0;
  let jumpQueued = false, shake = 0, hue = 174;

  function makeLevel() {
    obstacles = [];
    const patterns = {
      1: [[900,'spike'],[1580,'spike'],[2290,'spike'],[3020,'spike'],[3740,'block'],[4260,'spike'],[4770,'double'],[5250,'block'],[5700,'double'],[6120,'spike'],[6500,'double']],
      2: [[820,'spike'],[1320,'double'],[1840,'block'],[2290,'double'],[2740,'spike'],[3160,'double'],[3590,'block'],[4000,'double'],[4410,'double'],[4800,'block'],[5180,'double'],[5540,'double'],[5890,'block'],[6210,'double'],[6500,'double']],
      3: [[760,'double'],[1190,'block'],[1580,'double'],[1950,'double'],[2310,'block'],[2670,'double'],[3010,'double'],[3350,'block'],[3680,'double'],[4000,'double'],[4320,'block'],[4620,'double'],[4910,'double'],[5200,'double'],[5480,'block'],[5750,'double'],[6020,'double'],[6280,'double'],[6500,'double']]
    };
    (patterns[level] || patterns[3]).forEach(([x,type]) => obstacles.push({x,type,passed:false}));
  }
  makeLevel();

  function audio(type) {
    if (!audioOn) return;
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.connect(gain); gain.connect(audioCtx.destination);
      if (type === 'jump') { osc.type='square'; osc.frequency.setValueAtTime(520,now); osc.frequency.exponentialRampToValueAtTime(760,now+.09); gain.gain.setValueAtTime(.045,now); gain.gain.exponentialRampToValueAtTime(.001,now+.12); osc.start(now); osc.stop(now+.13); }
      if (type === 'hit') { osc.type='sawtooth'; osc.frequency.setValueAtTime(180,now); osc.frequency.exponentialRampToValueAtTime(45,now+.25); gain.gain.setValueAtTime(.09,now); gain.gain.exponentialRampToValueAtTime(.001,now+.27); osc.start(now); osc.stop(now+.28); }
      if (type === 'win') { osc.type='triangle'; osc.frequency.setValueAtTime(440,now); osc.frequency.setValueAtTime(554,now+.12); osc.frequency.setValueAtTime(659,now+.24); gain.gain.setValueAtTime(.055,now); gain.gain.exponentialRampToValueAtTime(.001,now+.48); osc.start(now); osc.stop(now+.5); }
    } catch (_) { /* Audio is optional; gameplay continues if unavailable. */ }
  }
  function reset() {
    distance=0; totalDistance=0; level=1; speed=280; playerY=GROUND-34; velocityY=0; particles=[]; trail=[]; shake=0; makeLevel();
    $('distance').textContent='0m'; $('progressText').textContent='0%'; $('progressBar').style.width='0%';
    const label=document.querySelector('.progress-label span'); if(label) label.textContent='LEVEL 1 • EASY';
  }
  function start() { reset(); state='running'; $('overlay').classList.add('hidden'); last=performance.now(); }
  function beginNextLevel() {
    level++; distance=0; speed=level===2?330:390; playerY=GROUND-34; velocityY=0; particles=[]; trail=[]; shake=0; makeLevel();
    $('distance').textContent='0m'; $('progressText').textContent='0%'; $('progressBar').style.width='0%';
    const label=document.querySelector('.progress-label span'); if(label) label.textContent=`LEVEL ${level} • ${level===2?'HARDER':'EXPERT'}`;
    state='running'; $('overlay').classList.add('hidden'); last=performance.now();
  }
  function jump() {
    if (state !== 'running') return;
    if (playerY >= GROUND-34-1) { velocityY=-690; burst(PLAYER_X+16,playerY+28,7,'#b7ff3c'); audio('jump'); }
  }
  function action() {
    if (state === 'ready' || state === 'dead' || state === 'won') { start(); return; }
    if(state==='running') jumpQueued=true;
  }
  function die() {
    if (state !== 'running') return;
    state='dead'; shake=13; audio('hit'); burst(PLAYER_X+16,playerY+16,28,'#63e6e2');
    const score=Math.floor(totalDistance);
    if(score>best){best=score;localStorage.setItem(bestKey,String(best));$('best').textContent=`${best}m`;}
    $('overlayKicker').textContent='RUN OVER'; $('overlayTitle').innerHTML='ONE MORE<br><span>TRY?</span>';
    $('overlayText').textContent=`You made it ${score} metres. Your best is ${best}m.`; $('startBtn').innerHTML='TRY AGAIN <span>↻</span>';
    $('overlay').classList.remove('hidden');
  }
  function win() {
    state='won'; audio('win');
    const score=Math.floor(totalDistance); if(score>best){best=score;localStorage.setItem(bestKey,String(best));$('best').textContent=`${best}m`;}
    $('overlayKicker').textContent=level<3?'LEVEL COMPLETE':'ALL LEVELS COMPLETE';
    $('overlayTitle').innerHTML=level<3?`LEVEL ${level}<br><span> CLEARED!</span>`:'YOU ARE<br><span>THE CHAMPION!</span>' ;
    $('overlayText').textContent=level<3?`Amazing! Level ${level+1} ka cutscene tayyar hai. Agla level aur zyada challenging hoga.`:'You conquered all 3 levels! Your total distance is '+score+'m. Play again?';
    $('startBtn').innerHTML=level<3?`ENTER LEVEL ${level+1} <span>→</span>`:'PLAY AGAIN <span>↻</span>' ;
    $('overlay').classList.remove('hidden');
  }
  function burst(x,y,count,color){for(let i=0;i<count;i++)particles.push({x,y,vx:(Math.random()-.5)*360,vy:(Math.random()-.7)*330,life:.35+Math.random()*.45,max:.8,size:2+Math.random()*5,color});}
  function update(dt) {
    if(state==='running'){
      distance += speed*dt/10;
      totalDistance += speed*dt/10;
      const baseSpeed = level===1?280:level===2?330:390;
      speed = Math.min(level===1?500:level===2?560:620, baseSpeed + distance * (level===1?0.34:level===2?0.38:0.42));
      hue=(hue+.15)%360;
      if(jumpQueued){jump();jumpQueued=false;}
      velocityY += 1900*dt; playerY += velocityY*dt;
      if(playerY>GROUND-34){playerY=GROUND-34;velocityY=0;}
      const scroll=speed*dt;
      obstacles.forEach(o=>{o.x-=scroll;if(!o.passed&&o.x<PLAYER_X){o.passed=true;}});
      obstacles=obstacles.filter(o=>o.x>-100);
      const px=PLAYER_X+8, py=playerY+8, pw=18, ph=18;
      for(const o of obstacles){
        const width=o.type==='double'?66:o.type==='block'?38:34;
        const height=o.type==='block'?44:34;
        const ox=o.x, oy=GROUND-height;
        if(px<ox+width-5&&px+pw>ox+5&&py<oy+height-3&&py+ph>oy+5){die();break;}
      }
      if(distance>=LEVEL_DISTANCE)win();
      $('distance').textContent=`${Math.floor(distance)}m`;
      const stage = level===1?(distance<220?'LEVEL 1 • EASY START':distance<430?'LEVEL 1 • WARMING UP':'LEVEL 1 • FINAL RUN'):level===2?'LEVEL 2 • HARD MODE':'LEVEL 3 • EXPERT MODE';
      const stageLabel = document.querySelector('.progress-label span');
      if (stageLabel) stageLabel.textContent = stage;
      const pct=Math.min(100,distance/LEVEL_DISTANCE*100);$('progressText').textContent=`${Math.floor(pct)}%`;$('progressBar').style.width=`${pct}%`;
      trail.push({x:PLAYER_X,y:playerY+17,life:.22}); if(trail.length>12)trail.shift();
    }
    particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=700*dt;p.life-=dt;});particles=particles.filter(p=>p.life>0);
    trail.forEach(t=>t.life-=dt);trail=trail.filter(t=>t.life>0);
    shake=Math.max(0,shake-40*dt);
  }
  function draw() {
    ctx.save(); if(shake)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
    const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#142137');bg.addColorStop(1,'#101a2b');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    // Distant neon skyline and parallax stars
    for(let i=0;i<48;i++){const x=(i*197-(distance*1.8)%W+W*2)%W,y=(i*67)%220;ctx.fillStyle=`rgba(139,167,255,${.12+(i%4)*.045})`;ctx.fillRect(x,y,2,2);}
    ctx.strokeStyle='rgba(95,132,205,.12)';ctx.lineWidth=1;
    for(let x=0;x<W;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=30;y<GROUND;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    // Ground
    ctx.fillStyle='#142137';ctx.fillRect(0,GROUND,W,H-GROUND);ctx.fillStyle='#b7ff3c';ctx.shadowColor='#b7ff3c';ctx.shadowBlur=13;ctx.fillRect(0,GROUND,W,3);ctx.shadowBlur=0;
    ctx.fillStyle='rgba(71,244,231,.13)';for(let x=-(distance*4%60);x<W;x+=60)ctx.fillRect(x,GROUND+18,28,3);
    // Obstacles
    obstacles.forEach(o=>{const x=o.x;if(o.type==='block'){ctx.save();ctx.shadowColor='#63e6e2';ctx.shadowBlur=17;ctx.fillStyle='#63e6e2';ctx.fillRect(x,GROUND-44,38,44);ctx.fillStyle='#1b2b40';ctx.fillRect(x+6,GROUND-38,26,32);ctx.restore();}
      else {const n=o.type==='double'?2:1;for(let j=0;j<n;j++){const sx=x+j*32;ctx.save();ctx.shadowColor='#63e6e2';ctx.shadowBlur=17;ctx.fillStyle='#63e6e2';ctx.beginPath();ctx.moveTo(sx,GROUND);ctx.lineTo(sx+17,GROUND-34);ctx.lineTo(sx+34,GROUND);ctx.closePath();ctx.fill();ctx.fillStyle='#1b2b40';ctx.beginPath();ctx.moveTo(sx+9,GROUND-4);ctx.lineTo(sx+17,GROUND-22);ctx.lineTo(sx+25,GROUND-4);ctx.closePath();ctx.fill();ctx.restore();}}});
    // Player trail
    trail.forEach(t=>{ctx.globalAlpha=Math.max(0,t.life/.22)*.25;ctx.fillStyle='#b7ff3c';ctx.fillRect(t.x-8,t.y-8,16,16);});ctx.globalAlpha=1;
    // Player cube
    ctx.save();ctx.translate(PLAYER_X+16,playerY+17);const rot=state==='running'&&playerY<GROUND-35?Math.sin(performance.now()/100)*.35:0;ctx.rotate(rot);ctx.shadowColor='#b7ff3c';ctx.shadowBlur=22;ctx.fillStyle='#b7ff3c';ctx.fillRect(-16,-16,32,32);ctx.shadowBlur=0;ctx.fillStyle='#101a2b';ctx.fillRect(-10,-10,20,20);ctx.fillStyle='#fff';ctx.fillRect(-6,-5,4,5);ctx.fillRect(3,-5,4,5);ctx.fillStyle='#b7ff3c';ctx.fillRect(-5,5,10,3);ctx.restore();
    // Particles
    particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);});ctx.globalAlpha=1;
    // Decorative title watermark
    ctx.fillStyle='rgba(220,230,255,.12)';ctx.font='900 12px Outfit';ctx.fillText(`NEON DASH // LEVEL 0${level}`,22,25);
    ctx.restore();
  }
  function frame(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);draw();requestAnimationFrame(frame);}
  $('startBtn').addEventListener('click',()=>{if(state==='won'&&level<3){beginNextLevel();return;}if(state==='dead'||state==='won'||state==='ready')start();});
  $('soundBtn').addEventListener('click',()=>{audioOn=!audioOn;$('soundBtn').textContent=audioOn?'♫ SOUND ON':'♫ SOUND OFF';$('soundBtn').setAttribute('aria-pressed',String(audioOn));if(audioOn)audio('jump');});
  canvas.addEventListener('pointerdown',e=>{e.preventDefault();action();});
  document.addEventListener('keydown',e=>{if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();if(!e.repeat)action();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='running'){state='ready';$('overlayKicker').textContent='PAUSED';$('overlayTitle').innerHTML='TAKE A<br><span>BREATHER.</span>';$('overlayText').textContent='The run was paused when you left the tab. Start a fresh run when you are ready.';$('startBtn').innerHTML='START AGAIN <span>→</span>';$('overlay').classList.remove('hidden');}});
  requestAnimationFrame(frame);
})();
