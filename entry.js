'use strict';
const entry = $('#home');
const root = document.documentElement;
const categories = all('.choices a');
categories.slice(1).forEach(link => {
  const separator = document.createElement('i');
  separator.setAttribute('aria-hidden','true');
  link.before(separator);
});

// The intro is the team's logo video. A portrait screen gets the mobile cut, any other screen the PC cut.
// When it ends, the transparent logo takes the video's place, holds, then gets smaller and moves into place in one step.
const introVideo = $('.intro-video');
const heroLogo = $('#home h1 .logo');
const cuts = {
  pc: {src:'assets/intro-pc.mp4', w:1920, h:1080, box:[369.8,304.5,1179.7]},
  mobile: {src:'assets/intro-mobile.mp4', w:1080, h:1920, box:[100,784,879.5]}
};
const HOLD = 800;   // the finished logo shows for about 0.3 s at the end of the video, plus this = about 1.1 s
const MOVE = 700;
const portraitScreen = matchMedia('(max-aspect-ratio: 1/1)');
let finishTimer, landTimer, logoMove, introRun = 0;
function finishIntro() {
  clearTimeout(finishTimer);
  clearTimeout(landTimer);
  introRun++;
  introVideo.pause();
  if (logoMove) logoMove.cancel();
  root.classList.remove('entering','landed');
}
// Where the logo sits in the video frame, on screen, while the video covers the intro.
function videoLogoRect(cut) {
  const home = entry.getBoundingClientRect();
  const s = Math.max(home.width/cut.w, home.height/cut.h);
  const [bx,by,bw] = cut.box;
  return {left:home.left + (home.width - cut.w*s)/2 + bx*s, top:home.top + (home.height - cut.h*s)/2 + by*s, width:bw*s};
}
function land(run,cut) {
  if (run !== introRun || !root.classList.contains('entering') || root.classList.contains('landed')) return;
  clearTimeout(landTimer);
  root.classList.add('landed');
  if (logoMove) logoMove.cancel();
  if (cut) {
    // In the 794 x 324 symbol the logo is drawn from x 5, y 5, and is 783.8 wide.
    const r = heroLogo.getBoundingClientRect();
    const from = videoLogoRect(cut);
    const k = from.width/(r.width*783.8/794);
    const tx = from.left - r.left - k*r.width*5/794;
    const ty = from.top - r.top - k*r.height*5/324;
    const start = 'translate('+tx+'px,'+ty+'px) scale('+k+')';
    logoMove = heroLogo.animate([
      {transform:start},
      {transform:start,offset:HOLD/(HOLD+MOVE),easing:'cubic-bezier(.65,0,.25,1)'},
      {transform:'none'}
    ],{duration:HOLD+MOVE});
  } else {
    logoMove = heroLogo.animate([{opacity:0},{opacity:1}],{duration:400,delay:HOLD,fill:'backwards'});
  }
  clearTimeout(finishTimer);
  finishTimer = setTimeout(finishIntro,HOLD+MOVE+800);
}
function playIntro() {
  const run = ++introRun;
  const cut = portraitScreen.matches ? cuts.mobile : cuts.pc;
  if (logoMove) logoMove.cancel();
  root.classList.remove('landed');
  introVideo.onended = () => land(run,cut);
  introVideo.onerror = () => land(run);
  introVideo.muted = true;
  introVideo.preload = 'auto';
  if (introVideo.getAttribute('src') !== cut.src) introVideo.src = cut.src;
  introVideo.pause();
  try { introVideo.currentTime = 0; } catch {}
  // If the video cannot play, the logo still appears, and the intro never waits forever.
  clearTimeout(landTimer);
  landTimer = setTimeout(() => land(run),12000);
  const started = introVideo.play();
  if (started) started.catch(() => land(run));
}
function startIntro() {
  finishIntro();
  if (reduced.matches) return;
  if (location.hash && location.hash !== '#home') history.replaceState(null,'','#home');
  window.scrollTo({top:0,behavior:'instant'});
  void entry.offsetWidth;
  root.classList.add('entering');
  playIntro();
}
if(root.classList.contains('entering')) playIntro();
$('#again').onclick = startIntro;
document.addEventListener('keydown', e => {
  if (['Tab','Enter','Escape',' '].includes(e.key)) finishIntro();
});
entry.addEventListener('pointerdown',e => {
  if(root.classList.contains('entering')) {
    e.preventDefault();
    finishIntro();
  }
});
window.addEventListener('pageshow',e => {if(e.persisted) finishIntro()});
window.addEventListener('hashchange',finishIntro);
let navigating = false;
let pendingLink;
async function goToSection(link) {
  if(navigating) {
    pendingLink=link;
    return;
  }
  navigating = true;
  finishIntro();
  setMenu(false);
  const target = $(link.hash);
  const cover = document.createElement('div');
  cover.className = 'wipe';
  cover.setAttribute('aria-hidden','true');
  const timing = {duration:310,easing:'cubic-bezier(.67,0,.22,1)',fill:'both'};
  try {
    if(!reduced.matches) {
      document.body.append(cover);
      await cover.animate([{transform:'scaleY(0)'},{transform:'scaleY(1)'}],timing).finished;
    }
    if(location.hash !== link.hash) history.pushState(null,'',link.hash);
    target.scrollIntoView({behavior:'instant'});
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    if(cover.isConnected) {
      cover.style.pointerEvents='none';
      await cover.animate([{clipPath:'inset(0 0)'},{clipPath:'inset(50% 0)'}],timing).finished;
    }
  } finally {
    cover.remove();
    navigating = false;
    onScroll();
    const next=pendingLink;
    pendingLink=null;
    if(next && next.hash!==location.hash) goToSection(next);
  }
}
all('.choices a, #nav a, .brand, .foot a').forEach(link => {
  link.addEventListener('click',e => {
    if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    goToSection(link);
  });
});

// One curve per pair. A pulse travels along each of the three incident edges.
const valueWords = all('.values .value');
const definitions = all('#definition p');
const svg = $('.threads');
svg.replaceChildren();
const connections = [];
for (let a=0; a<4; a++) {
  for(let b=a+1; b<4; b++) {
    const from = a*100+50, to = b*100+50;
    const x = 56 - (b-a)*23;
    const track = document.createElementNS(svg.namespaceURI,'path');
    track.setAttribute('d','M56 '+from+'C'+x+' '+from+' '+x+' '+to+' 56 '+to);
    track.setAttribute('pathLength',1);
    const signal = track.cloneNode();
    signal.classList.add('signal');
    svg.append(track,signal);
    connections.push({a,b,signal});
  }
}
let reactions = [];
function chooseValue(index) {
  reactions.forEach(effect=>effect.cancel());
  reactions = [];
  valueWords.forEach((word,i)=>{
    word.dataset.active = String(i === index);
    definitions[i].dataset.active = String(i === index);
  });
  if(reduced.matches) return;
  connections.forEach(({a,b,signal}) => {
    if(index!==a && index!==b) return;
    const duration = 375+115*(b-a);
    const offsets = index===a ? [.25,-1.02] : [-1.02,.25];
    reactions.push(signal.animate(offsets.map(offset => ({strokeDashoffset:String(offset)})),{duration,easing:'ease-in-out'}));
    const receiver = valueWords[index===a ? b : a];
    reactions.push(receiver.animate([
      {transform:'translate(-50%,-50%) scale(1)'},
      {transform:'translate(-50%,-50%) scale(1.7)',backgroundColor:'#ff5014',offset:.32},
      {transform:'translate(-50%,-50%) scale(1)'}
    ],{pseudoElement:'::before',duration:450,delay:duration*.7,easing:'ease-out'}));
  });
}
let valueIndex = 0;
let cycleTimer;
let valuesVisible = false;
function syncCycle() {
  clearInterval(cycleTimer);
  if (!valuesVisible || document.hidden) return;
  chooseValue(valueIndex);
  cycleTimer = setInterval(() => {
    valueIndex = (valueIndex + 1) % valueWords.length;
    chooseValue(valueIndex);
  }, 3000);
}
new IntersectionObserver(([event]) => {
  valuesVisible = event.intersectionRatio >= .5;
  syncCycle();
}, {threshold:.5}).observe($('.values'));
document.addEventListener('visibilitychange',syncCycle);

// Draw two complementary bundles of continuously varying cubic curves.
// The portrait variant weaves across the free space above and below the menu.
const canvas = $('#ribbons');
const ctx = canvas.getContext('2d');
let width,height,dpr,portrait,running=false,frame,lastTime=0,phase=0;
let aim=0,intensity=0,mode=0,desiredMode=0;
function resizeArt() {
  width=entry.clientWidth;
  height=entry.clientHeight;
  portrait=width<=height;
  dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(width*dpr);
  canvas.height=Math.round(height*dpr);
  paint();
}
function ribbon(side) {
  const t=phase+side*1.7;
  const {sin,cos}=Math;
  const span=height;
  const depth=width*(width<=1020 ? .205 : .251);
  ctx.save();
  if(side) {ctx.translate(width,height);ctx.rotate(Math.PI)}
  const count=portrait ? Math.round(Math.min(52,height*.046)) : Math.round(Math.min(80,Math.max(46,depth*.202)));
  ctx.lineWidth=portrait ? .82 : .88;
  ctx.strokeStyle='rgba(15,10,8,.78)';
  const sweep=.055*sin(t*.9)+aim*.038*(side?-1:1);
  const beat=.07*sin(t*1.1)+intensity*.06;
  const bend=.05*cos(t*.7+mode*.6);
  ctx.beginPath();
  for(let i=0; i<count; i++) {
    const u=i/(count-1), k=u-.5;
    const curl=sin(3.65*u+t*.52+.4*mode);
    const warp=cos(u*3.4-t*.66);
    if(portrait) {
      const inset=Math.max(.13*height,70);
      const gap=Math.max(24,.345*height-inset-.065*width);
      const y=inset+gap*(.53+.3*k+.125*curl+beat);
      ctx.moveTo(-width*.15,inset+gap*(.19+.86*u+sweep));
      ctx.bezierCurveTo(
        width*(.15+.05*warp),inset+gap*(.18+.92*u+beat),
        width*(.19+.26*u),inset+gap*(1-.98*u+bend),
        width*.5,y
      );
      ctx.bezierCurveTo(
        width*(.81-.26*u),2*y-(inset+gap*(1-.98*u+bend)),
        width*(.82+.08*curl),inset+gap*(.08+.79*u+sweep),
        width*1.15,inset+gap*(.18+.88*u+beat)
      );
      continue;
    }
    ctx.moveTo(-depth*.32,span*(.18+.37*u+sweep));
    ctx.bezierCurveTo(
      depth*(.24+.16*curl),span*(.16+.6*u+sweep),
      depth*(.86+.31*warp),span*(.06+.26*u+beat),
      depth*(.91-.25*u+.085*curl),span*(.35+.25*u+sweep)
    );
    ctx.bezierCurveTo(
      depth*(.97-.5*u+.16*curl),span*(.63+.25*u+sweep),
      depth*(.51+.28*warp),span*(.98-.56*u+bend),
      -depth*.32,span*(.72+.25*k+beat)
    );
  }
  ctx.stroke();
  ctx.restore();
}
function paint() {
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,width,height);
  ribbon(0);
  ribbon(1);
}
function tick(now) {
  if(!running) return;
  const dt=Math.min(50,now-lastTime);
  lastTime=now;
  phase+=dt*(.00044+.00055*intensity);
  const blend=1-Math.exp(-dt/290);
  intensity+=((hovered?1:0)-intensity)*blend;
  mode+=(desiredMode-mode)*blend;
  aim+=(pointer-aim)*blend;
  paint();
  frame=requestAnimationFrame(tick);
}
let hovered=false, pointer=0, inView=false;
function updatePlayback() {
  cancelAnimationFrame(frame);
  running=inView && !document.hidden && !reduced.matches;
  if(running) frame=requestAnimationFrame(tick);
  else if(reduced.matches) {finishIntro();paint()}
}
categories.forEach((link,i)=>{
  link.onpointerenter=link.onfocus=()=>{desiredMode=i+1;hovered=true};
  link.onpointerleave=link.onblur=()=>{hovered=false};
});
entry.onpointermove=e=>{pointer=portrait?e.clientX/width-.5:e.clientY/height-.5};
entry.onpointerleave=()=>pointer=0;
new IntersectionObserver(([e])=>{inView=e.isIntersecting;updatePlayback()}).observe(entry);
new ResizeObserver(resizeArt).observe(entry);
reduced.addEventListener('change',updatePlayback);
document.addEventListener('visibilitychange',updatePlayback);
resizeArt();
