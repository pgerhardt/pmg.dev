'use strict';
const $ = id => document.getElementById(id);
const chapters = [...$('chapters').children];
const start = [0, 19, 43, 65, 90, 120];
const hints = ['Drag to rotate','Drag to spread the bars','Drag to inspect the pin','Drag to replay the opening','Drag to scrub the moves'];
const descriptions = [
  'A diamond-shaped puzzle with a red key near the top.',
  'Exploded view. Three sets of perpendicular bars interlock at their notches.',
  'The short red key has two square ends joined by a thin round pin at one corner.',
  'The key slides upward, the next bars follow and a side piece pulls free.',
  'One verified disassembly, following a group at a time as the puzzle separates.'
];
const scenes = [
  [0, $('title').innerHTML, $('text').innerHTML],
  [8, 'Could you <br>build it?', 'Imagine placing every bar at once. They all fit. But your hands need a sequence of moves. To find one, start with the finished puzzle and work <b>backwards</b>.'],
  [19, 'Inside the <br>puzzle', 'The wood tones show the three directions the bars run. Look at the notches. At a crossing, each bar leaves room for the other. We’ve spread them out so you can see the cuts.'],
  [31, 'Ten hidden <br>switches', 'For now, replace the red key with a regular bar. The longest notched spokes can run in any of three directions. Ten bars can each flip, like <b>ten independent bits</b>. That gives <b>3,072 layouts</b>, counting rotations only once.'],
  [43, 'Meet the key', 'A thin pin joins the two red ends. See how it sits off to one side? The key can replace any of <b>18 short bars</b>. In each spot the pin can sit nearer the center or farther out.'],
  [54, '36 ways <br>to fit', 'Those 18 spots and two pin positions give <b>36 choices</b> per layout. Across all 3,072 layouts that makes <b>110,592</b> perfect fits. Now try to move something.'],
  [65, 'One small <br>slide', 'Watch the red key at the top. Here the pin faces inward. The key slides up just enough for the next bar to follow. The gap travels down the puzzle until a side piece can slip out.'],
  [77, 'What blocks <br>a move?', 'Pick a direction. Draw an edge from each bar to every bar in its way. A cycle forces them to move together. Trace those dependencies in every direction and only <b>five spots</b> let the key unlock the puzzle.'],
  [90, '15,360 <br>slide apart', 'Each layout has <b>five</b> working choices out of 36, all with the pin inward. A second solver, BurrTools, tested every fit and confirmed the count. Watch one disassembly in fast forward. As groups split, we follow one at a time.'],
  [106, 'What if the <br>key turns?', 'At those same five spots, an outward pin needs a quarter-turn first. Shave a little wood off the sides of the key’s ends and the turn clears. That doubles the count to <b>30,720</b> in the paper’s model.'],
  [116, '15,360 <br>slide apart', 'Of the <b>110,592</b> ways the bars fit, about <b>one in seven</b> can be built by sliding alone. Every successful disassembly is also a set of building instructions. Just play it backwards.']
];
const img = $('frame'), model = $('model'), seek = $('seek'), play = $('play');
let t = 0, chapter = -1, scene = -1, playing = false, last = 0, current = 0, drag = null, offset = 0;
const clamp = (x,a,b) => Math.max(a, Math.min(x,b));
const wrap = (x,n) => ((x%n)+n)%n;
const url = i => 'frames/'+String(i).padStart(3,'0')+'.webp';
const fmt = s => Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function frameAt(s) {
  if (s < 19) return wrap(Math.floor(s*72/19)+offset,72);
  if (s < 43) return 72+Math.round(35*Math.min(1,(s-19)/6,(43-s)/5));
  if (s < 65) return 108+wrap(Math.floor((s-43)*96/22)+offset,48);
  if (s < 90) return 156+Math.min(59,Math.floor((s-65)%12.5*6));
  if (s < 106) return 216+Math.min(233,Math.floor((s-90)*234/16+1e-8));
  if (s < 116) return 450+clamp(Math.floor((s-107)*5),0,31);
  return 0;
}
// Keep only a short look-ahead window in memory on mobile.
const cache = new Map();
function warm(i) {
  if (cache.has(i)) return;
  const preload = new Image();
  preload.src = url(i);
  cache.set(i,preload);
  if (cache.size>26) cache.delete(cache.keys().next().value);
}
function show(i) {
  if(i!==current) {
    current=i;
    img.src=url(i);
  }
  if(playing) for(let j=1;j<=18;j++) warm(frameAt(Math.min(120,t+j/16)));
}
function controls() {
  play.querySelector('span').textContent=playing?'Pause':t===120?'Replay':t===0?'Play story':'Resume';
  play.querySelector('path').setAttribute('d',playing?'M4 3h4v14H4zM12 3h4v14h-4z':'M4 2.8v14.4L17 10Z');
  $('restart').hidden=t===0&&!playing;
}
function update() {
  const c = Math.min(4,start.findLastIndex(s=>s<=t));
  if(c!==chapter) {
    chapter=c;offset=0;
    chapters.forEach((b,i)=>i===c?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
    img.alt=descriptions[c];
  }
  const next=scenes.findLastIndex(([s])=>s<=t);
  if(next!==scene) {
    scene=next;
    $('label').textContent=scene===0?'Interactive essay':chapters[c].querySelector('span').lastChild.textContent;
    $('title').innerHTML=scenes[scene][1];
    $('title').classList.toggle('inner',scene!==0);
    $('text').innerHTML=scenes[scene][2];
    $('hint').querySelector('span').textContent=t>=106&&t<116?'Drag to turn the key':hints[c];
    img.alt=t>=116?descriptions[0]:t>=106?'A close-up of the red key turning around its pin with trimmed ends.':descriptions[c];
    model.setAttribute('aria-label',$('hint').querySelector('span').textContent+' or use the left and right keys');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) $('copy').animate([{opacity:.3,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:280});
  }
  seek.value=t;
  seek.style.setProperty('--pct',t/1.2+'%');
  seek.setAttribute('aria-valuetext',fmt(t)+' of 2:00');
  $('clock').textContent=t===0&&!playing?'2 min':fmt(t)+' / 2:00';
  show(frameAt(t));
}
let raf;
function tick(now) {
  if(!playing) return;
  if(now-last>=50) {
    t=Math.min(120,t+(now-last)/1000);last=now;
    update();
  }
  if(t===120) return run(false);
  raf=requestAnimationFrame(tick);
}
function run(on) {
  cancelAnimationFrame(raf);
  if(on&&t===120) {t=0;offset=0;}
  playing=on;last=performance.now();
  controls();update();
  if(on) raf=requestAnimationFrame(tick);
}
function jump(s,on=false) {t=clamp(s,0,120);offset=0;run(on);}
play.onclick=()=>run(!playing);
$('restart').onclick=()=>jump(0);
seek.oninput=()=>jump(+seek.value);
chapters.forEach((b,i)=>b.onclick=()=>jump(start[i],true));
function move(dx) {
  if(chapter===0||chapter===2) {
    offset=drag.offset+Math.round(dx*(chapter===0?72:48));update();
  } else {
    const [lo,hi]=chapter===1?[72,107]:chapter===3?[156,215]:drag.frame>=450?[450,481]:[216,449];
    const f=clamp(drag.frame+Math.round(dx*(hi-lo)),lo,hi);
    t=chapter===1?19+(f-lo)*6/35:chapter===3?65+(f-lo)/6:lo===450?107+(f-lo)/5:90+(f-lo)*16/234;
    update();show(f);controls();
  }
}
function grab() {run(false);drag={frame:t>=116?449:current,offset};}
model.onpointerdown=e=>{
  if(e.button!==0)return;
  grab();drag.x=e.clientX;model.setPointerCapture(e.pointerId);
};
model.onpointermove=e=>{if(drag&&model.hasPointerCapture(e.pointerId)) move((e.clientX-drag.x)/model.clientWidth);};
model.onlostpointercapture=()=>drag=null;
model.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();grab();move((e.key==='ArrowLeft'?-1:1)*.035);drag=null;
  }
};
function enlarge(){
  const big=$('stage').classList.toggle('large');
  $('expand').title=big?'Close enlarged view':'Enlarge illustration';
  $('expand').setAttribute('aria-label',$('expand').title);
  $('expand').querySelector('path').setAttribute('d',big?'M5 5l14 14M5 19 19 5':'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6');
  for(const el of document.querySelectorAll('header,#copy,footer')) el.inert=big;
}
$('expand').onclick=enlarge;
document.addEventListener('keydown',e=>{
  if($('info').open)return;
  if(e.key==='Escape'&&$('stage').classList.contains('large'))enlarge();
  if(e.code==='Space'&&!e.target.closest('button,a,input')){e.preventDefault();run(!playing);}
});
$('about').onclick=()=>{run(false);$('info').showModal();};
$('close').onclick=()=>$('info').close();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)run(false);});
update();
