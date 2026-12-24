const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d');
const SPEED=10.4,COLORS=['#7cff4d','#20e6ff','#ffd23d','#ff2e9a'];
const LEVELS=[
  {name:'Neon Start',code:'11B1P1B2S1B12',gap:7,hue:225},
  {name:'Pulse Drive',code:'12BOP2SG1F2OP12',gap:6,hue:280},
  {name:'Overdrive',code:'23SOGP3F2OSG3P2O23',gap:5.5,hue:340},
  {name:'Endless',code:null,gap:6,hue:190}
];
let W,H,T,GY,state='menu',lv=0,objs=[],len=0,p={},parts=[],trail=[],hold=false,buffer=false,
  practice=false,color=COLORS[0],attempts=1,checkpoint=0,deadTime=0,shake=0,muted=false,best=[0,0,0,0];
try{best=JSON.parse(localStorage.getItem('nd_best'))||best;}catch(e){}

/* level builder */
function build(L){
  objs=[];let x=14;
  const code=L.code||Array.from({length:250},()=>'12BSGPO1B2F'[Math.random()*11|0]).join('');
  const add=(t,dx,y=0,w=1,h=1)=>objs.push({t,x:x+dx,y,w,h});
  for(const c of code){
    let size=+c;
    if(size){for(let i=0;i<size;i++)add('spike',i);}
    else if(c==='B'){add('block',0,0,3,1);size=3;}
    else if(c==='S'){[1,2,3].forEach((h,i)=>add('block',i*4,0,2,h));size=10;}
    else if(c==='G'){add('block',0,0,3,1);[3,4,5].forEach(i=>add('spike',i));add('block',6,0,3,1);size=9;}
    else if(c==='P'){add('pad',0,0,1,.3);add('block',3,0,1,3);size=4;}
    else if(c==='O'){for(let i=1;i<=5;i++)add('spike',i);add('orb',3,1.5);size=6;}
    else if(c==='F'){
      add('ship',0,0,1,8);
      [1.5,3.5,1,3].forEach((a,i)=>{add('block',10+i*8,0,1.5,a);add('block',10+i*8,a+3.5,1.5,4.5-a);});
      add('cube',42,0,1,8);size=43;
    }
    x+=size+L.gap;
  }
  len=x+6;
}

/* sound */
let ac,nextNote=0,step=0;
function tone(f,t,d,v,type='square',to){
  const o=ac.createOscillator(),a=ac.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);
  if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);
  a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(a);a.connect(ac.destination);o.start(t);o.stop(t+d);
}
function music(){
  if(!ac||muted)return;
  if(nextNote<ac.currentTime)nextNote=ac.currentTime;
  const bass=[110,110,131,98],lead=[440,523,659,784,659,523,587,494];
  while(nextNote<ac.currentTime+.1){
    if(step%4===0)tone(150,nextNote,.15,.3,'sine',40);
    if(step%2===0)tone(bass[(step>>4)%4],nextNote,.12,.06,'sawtooth');
    tone(lead[(step*3+lv)%8],nextNote,.07,.02);
    step++;nextNote+=60/140/4;
  }
}

/* game flow */
function reset(){
  const x=practice?checkpoint:0;
  p={x,y:0,vy:0,ship:false,ground:true,a:0};
  objs.forEach(o=>o.used=false);parts=[];trail=[];step=0;buffer=false;state='play';
}
function start(i){
  lv=i;build(LEVELS[i]);attempts=1;checkpoint=0;
  try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();}catch(e){}
  $('menu').hidden=true;$('pz').textContent='Ⅱ';reset();
}
const progress=()=>lv===3?Math.floor(p.x):Math.min(100,Math.floor(p.x/len*100));
const unit=i=>i===3?' m':'%';
function save(){
  if(practice||progress()<=best[lv])return;
  best[lv]=progress();try{localStorage.setItem('nd_best',JSON.stringify(best));}catch(e){}
}
function burst(n,c){
  for(let i=0;i<n;i++)parts.push({x:p.x+.5,y:p.y+.5,vx:(Math.random()-.5)*14,vy:(Math.random()-.3)*14,life:.7,c});
}
function die(){
  if(state!=='play')return;
  state='dead';deadTime=.7;shake=14;save();burst(40,color);
  if(ac&&!muted)tone(200,ac.currentTime,.4,.2,'sawtooth',40);
}
function menu(){
  state='menu';$('menu').hidden=false;
  $('levels').innerHTML='';
  LEVELS.forEach((L,i)=>{
    const b=document.createElement('button');
    b.textContent=`${L.name}  (best ${best[i]}${unit(i)})`;
    b.onclick=()=>{b.blur();start(i);};
    $('levels').appendChild(b);
  });
}

/* physics */
function update(dt){
  const prev=p.y;
  p.x+=SPEED*dt;
  if(p.ship)p.vy=Math.max(-11,Math.min(11,p.vy+(hold?45:-45)*dt));
  else p.vy=Math.max(-28,p.vy-94*dt);
  p.y+=p.vy*dt;p.ground=false;
  if(p.y<=0){p.y=0;p.vy=0;p.ground=true;}
  if(p.ship&&p.y>7){p.y=7;p.vy=0;}
  for(const o of objs){
    if(o.x>p.x+2||o.x+o.w<p.x-1)continue;
    const touch=p.x+.9>o.x&&p.x+.1<o.x+o.w&&p.y<o.y+o.h&&p.y+1>o.y;
    if(o.t==='spike'){
      if(p.x+.9>o.x+.3&&p.x+.1<o.x+.7&&p.y<o.y+.6&&p.y+1>o.y)die();
    }else if(o.t==='block'){
      if(!touch)continue;
      if(prev>=o.y+o.h-.3){p.y=o.y+o.h;p.vy=0;p.ground=true;}
      else if(p.ship&&prev+1<=o.y+.3){p.y=o.y-1;p.vy=0;}
      else die();
    }else if(o.used)continue;
    else if(o.t==='pad'){if(touch){o.used=true;p.vy=28;p.ground=false;burst(8,'#ffd23d');}}
    else if(o.t==='orb'){
      if(buffer&&Math.hypot(p.x-o.x,p.y-o.y)<1.3){o.used=true;buffer=false;p.vy=20;burst(10,'#ffd23d');}
    }else if(p.x+1>o.x){o.used=true;p.ship=o.t==='ship';p.vy*=.5;burst(20,'#fff');}
  }
  if(!p.ship&&p.ground&&hold){p.vy=20;p.ground=false;buffer=false;}
  if(p.ship)p.a=-p.vy*.04;
  else if(!p.ground)p.a+=7.4*dt;
  else p.a+=(Math.round(p.a/(Math.PI/2))*Math.PI/2-p.a)*Math.min(1,dt*30);
  if(practice&&p.ground&&!p.ship&&p.x-checkpoint>20&&!objs.some(o=>o.x+o.w>p.x-1&&o.x<p.x+6))checkpoint=p.x;
  if(state==='play'&&p.x>=len&&lv!==3){
    save();menu();$('title').textContent=practice?'Practice run complete!':'Level complete!';
  }
}

/* drawing */
const sx=x=>(x-p.x+3.5)*T,sy=y=>GY-y*T;
function neon(c,fill){g.strokeStyle=g.shadowColor=c;g.shadowBlur=12;g.lineWidth=2.5;g.fillStyle=fill||'#0a1024';g.fill();g.stroke();g.shadowBlur=0;}
function draw(){
  const L=LEVELS[lv],beat=1-(p.x/SPEED*140/60%1||0);
  g.save();
  g.fillStyle=`hsl(${L.hue} 60% ${9+beat*5}%)`;g.fillRect(0,0,W,H);
  g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  g.strokeStyle=`hsl(${L.hue} 90% 65% / .2)`;g.lineWidth=2;
  for(let i=0;i<18;i++){
    const s=30+i*37%90,x=((i*211-p.x*(8+i%4*5))%(W+200)+W+200)%(W+200)-100;
    g.strokeRect(x,(i*137)%GY,s,s);
  }
  g.fillStyle=`hsl(${L.hue} 60% 6%)`;g.fillRect(-20,GY,W+40,H);
  g.beginPath();
  for(let x=-((p.x%2)*T);x<W;x+=2*T){g.moveTo(x,GY);g.lineTo(x-T,H);}
  g.stroke();
  g.fillStyle='#fff';g.fillRect(-20,GY,W+40,2);
  if(p.ship)g.fillRect(-20,sy(8),W+40,2);
  for(const o of objs){
    const x=sx(o.x);
    if(x>W+T||x+o.w*T<-T)continue;
    g.beginPath();
    if(o.t==='spike'){g.moveTo(x,GY);g.lineTo(x+T/2,sy(1));g.lineTo(x+T,GY);g.closePath();neon('#ff2e9a');}
    else if(o.t==='block'){g.rect(x,sy(o.y+o.h),o.w*T,o.h*T);neon('#20e6ff');}
    else if(o.t==='pad'){g.rect(x,sy(.25),T,T*.25);neon('#ffd23d','#ffd23d');}
    else if(o.t==='orb'){g.arc(x+T/2,sy(o.y+.5),T*(.35+beat*.08),0,7);neon('#ffd23d',o.used?'#0a1024':'#ffd23d88');}
    else{g.ellipse(x+T/2,sy(4),T*.5,T*4,0,0,7);neon(o.t==='ship'?'#ff2e9a':'#7cff4d','#ffffff18');}
  }
  if(lv!==3){g.fillStyle='#fff';g.fillRect(sx(len),0,4,GY);}
  g.fillStyle=color;
  trail.forEach((t,i)=>{g.globalAlpha=i/trail.length*.4;const s=T*.4*i/trail.length;g.fillRect(sx(t.x),sy(t.y+.5)-s/2,s,s);});
  g.globalAlpha=1;
  if(state!=='dead'&&state!=='menu'){
    g.save();g.translate(sx(p.x+.5),sy(p.y+.5));g.rotate(p.a);g.beginPath();
    if(p.ship){g.moveTo(T*.65,0);g.lineTo(-T*.5,-T*.45);g.lineTo(-T*.25,0);g.lineTo(-T*.5,T*.45);g.closePath();neon('#fff',color);}
    else{
      g.rect(-T/2,-T/2,T,T);neon('#fff',color);
      g.fillStyle='#080d19';g.fillRect(-T*.28,-T*.2,T*.18,T*.18);g.fillRect(T*.1,-T*.2,T*.18,T*.18);g.fillRect(-T*.28,T*.15,T*.56,T*.12);
    }
    g.restore();
  }
  for(const q of parts){g.globalAlpha=Math.max(0,q.life);g.fillStyle=q.c;g.fillRect(sx(q.x),sy(q.y),T*.18,T*.18);}
  g.restore();
}

/* controls */
function press(){if(state!=='play')return;hold=true;buffer=true;}
function release(){hold=false;buffer=false;}
function pause(){
  if(state!=='play'&&state!=='pause')return;
  state=state==='play'?'pause':'play';release();
  $('pz').textContent=state==='pause'?'▶':'Ⅱ';
}
const JUMP=['Space','ArrowUp','KeyW'];
addEventListener('keydown',e=>{
  if(e.code==='KeyP'||e.code==='Escape'){if(!e.repeat)pause();}
  else if(JUMP.includes(e.code)&&state!=='menu'){e.preventDefault();if(!e.repeat)press();}
});
addEventListener('keyup',e=>{if(JUMP.includes(e.code))release();});
cv.onpointerdown=press;
addEventListener('pointerup',release);addEventListener('pointercancel',release);addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause();});
$('pz').onclick=()=>{$('pz').blur();pause();};
$('home').onclick=()=>{$('home').blur();menu();};
$('snd').onclick=()=>{muted=!muted;$('snd').textContent=muted?'🔇':'🔊';$('snd').blur();};
$('practice').onclick=()=>{practice=!practice;$('practice').textContent='Practice: '+(practice?'On':'Off');};
COLORS.forEach((c,i)=>{
  const b=document.createElement('button');b.style.background=c;b.ariaLabel='Cube colour '+(i+1);
  if(!i)b.className='on';
  b.onclick=()=>{color=c;document.querySelectorAll('#colors button').forEach(x=>x.className='');b.className='on';};
  $('colors').appendChild(b);
});
function resize(){
  const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;
  cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);
  T=Math.min(W/14,H/11);GY=H/2+T*4.3;
}
addEventListener('resize',resize);resize();build(LEVELS[0]);p={x:0,y:0,a:0};menu();

/* loop */
let last=performance.now();
function loop(now){
  const dt=Math.min(.033,Math.max(0,(now-last)/1000));last=now;
  if(state==='play'){
    for(let i=0;i<4&&state==='play';i++)update(dt/4);
    music();trail.push({x:p.x,y:p.y});if(trail.length>18)trail.shift();
  }else if(state==='dead'&&(deadTime-=dt)<=0){attempts++;reset();}
  if(state!=='pause'){
    for(const q of parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy-=25*dt;q.life-=dt;}
    parts=parts.filter(q=>q.life>0);shake*=Math.pow(.01,dt);
  }
  draw();
  const shown=state!=='menu';
  $('bar').hidden=!shown||lv===3;
  $('fill').style.width=(lv===3?0:progress())+'%';
  $('info').textContent=shown?`${state==='pause'?'Paused. ':''}${progress()}${unit(lv)}  Attempt ${attempts}`:'';
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
