'use strict';
const $=q=>document.querySelector(q);
const localTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'});
function clock(){const now=new Date();$('time').textContent=localTime.format(now);$('time').dateTime=now.toISOString()}
clock();setInterval(clock,15000);
const projects=[
 {name:'The Still Frame', title:['The Still','Frame.'], accentLine:1, type:'Static design', action:'Explore the stills', media:[0,8,1,4,7,6,13,2,3,5,9,10,12,14,15]},
 {name:'Cut to Motion', title:['Cut to','Motion.'], accentLine:1, type:'Short-form video', action:'Watch the edits', media:['court','ai']},
 {name:'Beyond the Cut', title:['Beyond','the Cut'], accentLine:0, type:'Video portfolio', action:'Watch DNA', media:['dna']}
];
const films={court:'Flying Machine court study',ai:'AI Reel',dna:'DNA'};
const captions={
 0:'A bottle of Supr Water in the centre of a stadium crowd',
 1:'Fire-Boltt Fire Lens eyewear on a bronze background',
 2:'Golden Grain delivery artwork for Blinkit',3:'Supr Water Black Friday sale artwork',
 4:'Golden Grain rice wearing a crown under stadium lights',5:'Golden Grain Ganesh Chaturthi creative',
 6:'A doorway in the dunes for Brand Talk',7:'Kasaya Earth Day artwork with a globe in a dewdrop',
 8:'Golden Grain on the shoreline of the Maldives',9:'Supr Water New Year city lights',
 10:'Nykaaland creator series',12:'A plate of rice beside curved Golden Grain typography',
 13:'Supr Water winter variety pack creative',14:'A purple Supr Water bottle in two landscapes',
 15:'Fruit and three Supr Water bottles in midair',court:'Flying Machine tennis court motion loop'
};
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const names=['Home',...projects.map(p=>p.name),'Contact'],last=names.length-1;
const obj=$('#object'),mesh=$('#mesh'),still=$('#fallback'),shadow=$('#shadow');
const modal=$('#overlay'),panel=$('#panel'),ruler=$('#ruler');
const videoSources={
 ai:'https://abhimmanyu-creative.github.io/abhimmanyu-portfolio/assets/Motion%20%26%20AI/AI%20Reel.mp4',
 dna:'https://abhimmanyu-creative.github.io/abhimmanyu-portfolio/assets/Video%20Portfolio/DNA.mp4'
};
const mediaURL=name=>name==='court.mp4'?'assets/Motion%20%26%20AI/GIF%20FM%20v2.mp4':'portfolio-'+name;
const videoURL=id=>videoSources[id]||mediaURL(id+'.mp4');
const image=(id,cls='')=>`<img draggable="false" class="${cls}" alt="${captions[id]||films[id]}" src="${mediaURL(id+'.webp')}">`;
const scenes=[$('#intro')];
projects.forEach(({name,title,accentLine,type,action,media},index)=>{
 const s=document.createElement('section'),[first,left,right]=media;
 const isFilm=first==='dna';
 s.className='scene project'+(index%2?' flip':'')+(isFilm?' feature':'');s.hidden=true;s.inert=true;
 const face=films[first]?'<video class="front" poster="'+mediaURL(first+'.webp')+'" loop muted playsinline preload="none" aria-label="'+films[first]+'"></video>':image(first,'front');
 const heading=title.map((line,i)=>i===accentLine?`<span class="heading-accent">${line}</span>`:line).join(' <br>');
 s.innerHTML=`<div class="words"><p>${type}</p><h2>${heading}</h2><button class="view" data-show="${index}">${action}</button></div>
 <button class="art" aria-label="Open ${name}" data-show="${index}" tabindex="-1">${left?image(left,'back'):''}${right?image(right,'back b'):''}${face}</button>`;
 $('#contact').before(s);scenes.push(s);
});
scenes.push($('#contact'));
ruler.innerHTML=names.map((n,i)=>`<button aria-label="${n}" data-go="${i}"><span>${n}</span></button>`).join('');
const clips=[...document.querySelectorAll('video.front')],advance=$('#advance'),promptLabel=$('#prompt'),track=$('#track');
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
function smooth(a,b,v){let t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
function distance(){return Math.max(1,(track.offsetHeight-innerHeight)/last)}
let unit=distance(),target=clamp(scrollY/unit,0,last),pos=target,active=-1;
let drawnPosition=-1;
let renderer,latched=false,raf=0,previous=0,elapsed=0,idleFrames=0,slow=0;
let mx=0,my=0,x=0,y=0;
let mousePresent=false,ringHover=0,hoverX=0,hoverY=0;
function initialize(){
 if(renderer||motion.matches||latched)return;
 try{renderer=makeRenderer(mesh,still)}catch(e){renderer=null}
 if(!renderer){mesh.hidden=true;latched=true;still.hidden=false}
}
mesh.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null;latched=true;still.hidden=false;mesh.hidden=true});
mesh.addEventListener('webglcontextrestored',()=>{latched=false;mesh.hidden=false;initialize();wake()});
function wake(){if(!raf&&!modal.open&&!document.hidden)raf=requestAnimationFrame(frame)}
function syncClip(){
 clips.forEach((clip,i)=>{
  if(i===0&&active===i+2&&!motion.matches&&!modal.open&&!document.hidden){
   if(!clip.hasAttribute('src'))clip.src=videoURL(projects[i+1].media[0]);
   clip.play().catch(()=>{});
  }else clip.pause();
 });
}
function select(i){
 if(active===i)return;
 const hadFocus=document.activeElement.closest('.scene');
 active=i;
 scenes.forEach((s,k)=>{s.inert=k!==i});
 document.querySelectorAll('[data-go]').forEach(b=>{
   if(+b.dataset.go===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
 });
 promptLabel.textContent=i===last?'Back to start':i===0?'Scroll to explore':i===last-1?'Contact':'Next project';
 $('.mouse').hidden=i===last;
 $('#status').textContent=names[i];
 if(hadFocus&&!modal.open)advance.focus({preventScroll:true});
 syncClip();
}
// Static rest coordinates come from the same breakpoints as the artwork layout.
let layout;
function measure(){
 const w=innerWidth,h=innerHeight,portrait=w<=h,short=!portrait&&h<=550;
 const scale=portrait?(h<=480?.38*h:h<=650?.45*h:Math.min(w*.89,h*.51))
  :short?(w<=570?w*.44:Math.min(w*.49,h*.76)):Math.min(w*.52,h*.88);
 const cx=portrait?.5:short?.74:.73,cy=portrait?(h<=480?.32:h<=650?.35:.36):.49;
 layout={w,h,portrait,scale,cx,cy,artY:portrait?(h<=480?.32:.36):.5};
}
measure();
let pressTime=3,hit=[0,0],hover=-1,hx=0,hy=0,leanX=0,leanY=0,spread=0;
const prints=projects.map((_,i)=>scenes[i+1].lastElementChild);
function setHover(i,el,e){
 if(motion.matches||e.pointerType!=='mouse'||modal.open)return;
 const box=el.getBoundingClientRect();
 hover=i;hx=clamp((e.clientX-box.left)/box.width*2-1,-1,1);hy=clamp((e.clientY-box.top)/box.height*2-1,-1,1);wake();
}
function releasePrint(){hover=-1;hx=hy=0;wake()}
prints.forEach((art,i)=>{
 art.addEventListener('pointermove',e=>setHover(i,art,e));
 art.addEventListener('pointerleave',releasePrint);
 art.addEventListener('pointercancel',releasePrint);
});
document.addEventListener('pointerdown',e=>{
 if(motion.matches||modal.open||e.target.closest('button,a')||Math.min(pos,last-pos)>.05)return;
 const {cx,cy,w,h,scale}=layout;
 const u=(e.clientX-cx*w)/scale,v=(cy*h-e.clientY)/scale;
 if(Math.hypot(u,v)>.49)return;
 const m=ringMotion(elapsed,active===last,0,x,y).matrix;
 const theta=Math.atan2(v*m[0]-u*m[1],u*m[4]-v*m[3]);
 hit=[Math.cos(theta),Math.sin(theta)];pressTime=0;wake();
},{passive:true});
function optics(p){
 const away=p>last/2,t=away?last-p:p;
 const approach=away?smooth(.04,1,t):smooth(.045,.805,t);
 const move=away?smooth(.01,.75,t):smooth(0,.48,t);
 // Leave the opening through the lens. At the end the form arrives from the distance.
 const distance=away?1.10+3.4*approach*approach:1-1.19*approach;
 const opacity=away?1-smooth(.40,.83,t):1-smooth(.64,.76,t);
 return {away,t,approach,move,distance,opacity};
}
function choreography(t,i){
 const entering=t<0,r=1+t,gate=i===1;
 const out=smooth(0,.72,t);
 // Ease the projected print size, so it keeps approaching as the rim leaves the screen.
 const projected=gate?.145+.855*smooth(.265,.957,r):.23+.77*smooth(.18,.95,r);
 const depth=entering?1000*(1-1/projected):730*out;
 const fan=entering?smooth(gate?.62:.44,.98,r):1-.56*out;
 const artAlpha=entering?smooth(gate?.20:.18,gate?.425:.53,r):1-smooth(.18,.62,t);
 const wordsAlpha=entering?smooth(.56,.91,r):1-smooth(.02,.34,t);
 const side=i%2?1:-1;
 const origin=entering?(gate?1-smooth(.47,.97,r):1-smooth(.21,.97,r)):0;
 return {artAlpha,wordsAlpha,fan,depth,side,origin,out};
}
function place(scene,t,i){
 const d=Math.abs(t),hidden=d>=.991;
 if(scene.hidden!==hidden)scene.hidden=hidden;
 if(hidden)return;
 const words=scene.firstElementChild,project=i!==0&&i!==last;
 if(motion.matches){
  scene.style.opacity=String(1-smooth(.22,.78,d));scene.style.transform='none';
  words.style.transform='none';words.style.opacity='1';
  if(project){
   const art=prints[i-1];art.style.transform='none';art.style.opacity='1';
   fanPrints(art,1,0,0,0,0);
  }
  return;
 }
 if(!project){
  scene.style.opacity=String(i===0?1-smooth(.025,.31,d):1-smooth(.09,.47,d));
  const z=i===0?310*smooth(0,.41,d):-450*smooth(0,.58,d);
  scene.style.transform=`perspective(1050px) translateZ(${z}px)`;
  return;
 }
 scene.style.opacity='1';scene.style.transform='none';
 const {artAlpha,wordsAlpha,fan,depth,side,origin,out}=choreography(t,i);
 const {portrait,w,h,artY}=layout;
 const art=prints[i-1], focus=i===active?smooth(.19,0,d):0;
 const aperture=i===1&&t<0?1-optics(1+t).move:0;
 const xShift=portrait?0:side*w*(-.20*origin+.225*out)+(layout.cx-.5)*w*aperture;
 const yShift=(portrait?h*((.5-artY)*origin-.21*out):0)+(layout.cy-.5)*h*aperture;
 const cant=side*(origin*15-out*23);
 words.style.opacity=String(wordsAlpha);
 words.style.transform=`perspective(900px) translate3d(0,${(t<0?1:-1)*(1-wordsAlpha)*18}px,${(t<0?-95:145)*(1-wordsAlpha)}px)`;
 art.style.opacity=String(artAlpha);
 art.style.transform=`translate3d(${xShift}px,${yShift}px,0) perspective(1000px) translateZ(${depth}px) rotateY(${cant}deg)`;
 fanPrints(art,fan,leanX*focus,leanY*focus,spread*focus,out);
}
function fanPrints(art,fan,u,v,hovering,out){
 for(const el of art.children){
  const back=el.classList.contains('back');
  const dir=back?(el.classList.contains('b')?1:-1):0;
  const dx=back?dir*fan*(31+hovering*6)+u*1.9:-u*1.25;
  const dy=back?(dir>0?4:-3)*fan+v*1.6:-v*.94;
  const rot=back?dir*(12+hovering*3)*fan:0;
  const distance=back?-61-170*(1-fan)-112*out:24*hovering+60*out;
  el.style.transform=`translate3d(${dx}%,${dy}%,${distance}px) rotateX(${-v*(back?5:3)}deg) rotateY(${u*(back?7:4)+dir*fan*5}deg) rotateZ(${rot}deg) scale(${back?.83:1})`;
 }
}
function placeObject(dt){
 const {away,t,approach,move,distance,opacity}=optics(pos);
 const hidden=t>=(motion.matches?.86:away?.84:.77);
 if(obj.hidden!==hidden)obj.hidden=hidden;
 if(hidden){ringHover=0;if(!mesh.hidden)mesh.hidden=true;return false}
 if(motion.matches){
  obj.style.opacity=String(1-smooth(.22,.78,t));still.style.transform='none';
  shadow.style.transform='';shadow.style.opacity='1';still.hidden=false;mesh.hidden=true;return false;
 }
 if(mesh.hidden!==latched)mesh.hidden=latched;
 initialize();
 const {cx,cy,w,h,scale}=layout;
 const state=ringMotion(elapsed,away,approach,x,y);
 // Keep the widest point of the orbit clear of the name while the ring is at rest.
 const orbitScale=1-.055*state.gain;
 const lift=state.breath*state.gain;
 const drift=state.drift*state.gain;
 const dx=.009*drift*scale,dy=-.008*lift*scale;
 const raised=dy/h,side=dx/w;
 const fade=1-smooth(.015,.35,t);
 obj.style.opacity=String(opacity);
 shadow.style.opacity=String(fade*(.9+.1*lift));
 shadow.style.transform=`translateX(${dx*.68}px) scale(${.99+.045*lift},${.78-.045*lift})`;
 if(renderer){
  mesh.style.opacity=String(opacity);
  const pulse=clamp(pressTime/1.55);
  const arc=[hit[0],hit[1],1-Math.cos(pulse*Math.PI),Math.sin(Math.PI*pulse)**2];
  const framing=[orbitScale*scale/w,orbitScale*scale/h,(cx*2-1)*(1-move)+2*side,(1-cy*2)*(1-move)-2*raised];
  const nearRing=mousePresent && Math.hypot((mx-framing[2])*w,(-my-framing[3])*h)<1.6*scale;
  const hoverTarget=nearRing?1-smooth(.035,.22,t):0;
  const response=1-Math.exp(-dt*12);
  if(nearRing){
   hoverX=damp(hoverX,mx,ringHover===0?1:response);
   hoverY=damp(hoverY,-my,ringHover===0?1:response);
  }
  ringHover=damp(ringHover,hoverTarget,response);
  renderer.draw(state,framing,distance,arc,
   (hoverX-framing[2])/(.59*framing[0]),
   (hoverY-framing[3])/(.59*framing[1]),ringHover);
 }else{
  const sway=Math.sin(elapsed*.279);
  const grow=orbitScale*(.982+.036*lift)/Math.max(.11,distance);
  still.style.transform=`translate3d(${(.5-cx)*move*w+dx}px,${(.5-cy)*move*h+dy}px,0) rotate(${(away?90:0)+sway*6+x*5+approach*68-state.rotation*180/Math.PI}deg) scale(${grow})`;
 }
 return true;
}
function damp(current,goal,step){return Math.abs(goal-current)<.0005?goal:current+(goal-current)*step}
let journey=null,sounded=-1;
const roleNames=['Creative Technologist','Creative Designer','Art Director','Artist','Human'];
const roleWord=$('#role-word'), roleDust=$('#role-dust');
let roleTextures=null,roleTime=0,roleIndex=0;
// Colours can change independently of the cached font masks and animation state.
const appearance=matchMedia('(prefers-color-scheme: dark)');
appearance.addEventListener('change',()=>{
 if(roleTextures) roleTextures.color=getComputedStyle(roleWord).color;
});

const holdRole=2.45, morphRole=1.28;
function resetRole(){
 roleTime=0;roleIndex=0;roleWord.textContent=roleNames[0];roleWord.style.opacity='1';roleDust.style.opacity='0';
}
function buildRoleTextures(){
 const style=getComputedStyle(roleWord);
 const size=parseFloat(style.fontSize),pad=size*.85,ratio=Math.min(2,devicePixelRatio||1);
 const mask=document.createElement('canvas');
 const ink=mask.getContext('2d',{willReadFrequently:true});
 const painter=roleDust.getContext('2d');
 if(!ink||!painter)return null;
 const font=`${style.fontWeight} ${size}px ${style.fontFamily}`;
 ink.font=font;
 const width=Math.ceil(Math.max(...roleNames.map(n=>ink.measureText(n).width))+pad*2+4);
 const height=Math.ceil(size*2.85);
 mask.width=width;mask.height=height;
 roleDust.width=Math.ceil(width*ratio);roleDust.height=Math.ceil(height*ratio);
 roleDust.style.width=width+'px';roleDust.style.height=height+'px';
 painter.setTransform(ratio,0,0,ratio,0,0);
 const texture=roleNames.map(name=>{
  ink.clearRect(0,0,width,height);
  ink.font=font;ink.textBaseline='alphabetic';
  if('letterSpacing' in ink)ink.letterSpacing=style.letterSpacing;
  ink.fillText(name,pad,pad+size*.91);
  const pixels=ink.getImageData(0,0,width,height).data;
  const points=[];
  for(let x=0;x<width;x++)for(let y=0;y<height;y++){
   if(pixels[(y*width+x)*4+3]>110)points.push([x+.5,y+.5]);
  }
  return points;
 });
 if(texture.some(p=>!p.length))return null;
 const count=Math.min(2550,Math.max(880,Math.ceil(texture[0].length*.83)));
 return {texture,painter,width,height,pad,count,color:style.color};
}
if(typeof document.fonts?.ready?.then==='function'){
 document.fonts.ready.then(()=>{roleTextures=null});
}
function paintRole(dt,visible){
 if(!visible)return;
 roleTime+=dt;
 while(roleTime>=holdRole+morphRole){
  roleIndex=(roleIndex+1)%roleNames.length;
  roleTime-=holdRole+morphRole;
 }
 const next=(roleIndex+1)%roleNames.length;
 const p=clamp((roleTime-holdRole)/morphRole);
 if(!p){
  if(roleWord.textContent!==roleNames[roleIndex])roleWord.textContent=roleNames[roleIndex];
  if(roleWord.style.opacity!=='1'){roleWord.style.opacity='1';roleDust.style.opacity='0'}
  return;
 }
 if(typeof getComputedStyle!=='function')return;
 roleTextures??=buildRoleTextures();
 if(!roleTextures)return;
 const {texture,painter,width,height,pad,count,color}=roleTextures;
 const before=texture[roleIndex],after=texture[next];
 const q=smooth(.045,.955,p),envelope=Math.sin(Math.PI*p);
 const visibleIndex=p<.5?roleIndex:next;
 if(roleWord.textContent!==roleNames[visibleIndex])roleWord.textContent=roleNames[visibleIndex];
 roleWord.style.opacity=String(p<.5?1-smooth(0,.20,p):smooth(.79,1,p));
 roleDust.style.opacity=String(smooth(0,.085,p)*(1-smooth(.905,1,p)));
 painter.clearRect(0,0,width,height);
 const box=roleWord.getBoundingClientRect();
 const pointerX=(mx+1)*innerWidth*.5-box.left+pad;
 const pointerY=(my+1)*innerHeight*.5-box.top+pad;
 for(let pass=0;pass<2;pass++){
  painter.fillStyle=color;
  painter.globalAlpha=pass?.94:.84;
  for(let i=pass;i<count;i+=pass?9:1){
   if(!pass&&i%9===1)continue;
   const a=before[Math.floor(i/count*before.length)],b=after[Math.floor(i/count*after.length)];
   const f=smooth(0,1,q+(a[0]/width-.5)*envelope*.27);
   const phase=i*2.399963;
   const arc=(.42+.58*Math.sin(phase)**2)*pad*envelope;
   let x=a[0]+(b[0]-a[0])*f+(Math.cos(phase+2.4*p)*arc*.88)+envelope*pad*.32;
   let y=a[1]+(b[1]-a[1])*f+Math.sin(phase+2.4*p)*arc;
   const dx=x-pointerX,dy=y-pointerY,near=Math.max(0,1-(dx*dx+dy*dy)/1700);
   x+=dx*near*.48*envelope;y+=dy*near*.48*envelope;
   const size=(pass?1.40:1.06)+.45*Math.sin(phase)**2;
   painter.fillRect(x,y,size,size);
  }
 }
 painter.globalAlpha=1;
}
function frame(now){
 raf=0;
 if(document.hidden||modal.open)return;
 const raw=previous?now-previous:16,dt=Math.min(55,raw)/1000;previous=now;
 if(!motion.matches)elapsed+=dt;
 pressTime+=dt;
 const f=1-Math.exp(-dt*8);x=damp(x,mx,f);y=damp(y,my,f);
 const responsiveness=1-Math.exp(-dt*13);
 const hovering=hover===active-1&&hover>=0&&!motion.matches;
 const u=hovering?hx:0,v=hovering?hy:0,h=hovering?1:0;
 const interactive=leanX!==u||leanY!==v||spread!==h;
 leanX=damp(leanX,u,responsiveness);leanY=damp(leanY,v,responsiveness);spread=damp(spread,h,responsiveness);
 if(journey&&!motion.matches){
  journey.time+=dt;
  const q=Math.min(1,journey.time/journey.duration);
  const eased=q*q*(3-2*q);
  pos=journey.start+(target-journey.start)*eased;
  if(q>=1){journey=null;pos=target}
 }else{
  journey=null;
  const next=damp(pos,target,motion.matches?1:1-Math.exp(-dt*14));
  const speed=Math.min(pos,target)<1?1.58:2.04;
  const limit=dt*speed*Math.max(1,Math.abs(target-pos));
  pos=motion.matches?target:pos+clamp(next-pos,-limit,limit);
 }
 select(Math.round(pos));
 if(drawnPosition!==pos||interactive){
  scenes.forEach((s,i)=>place(s,pos-i,i));
  ruler.style.setProperty('--travel',pos*100+'%');
  drawnPosition=pos;
 }
 if(Math.abs(pos-active)<.08&&sounded!==active){sounded=active;tone(active)}
 paintRole(dt,pos<.30&&!motion.matches);
 const live=placeObject(dt);
 if(live&&renderer&&idleFrames<100&&raw<100){
  idleFrames++;if(raw>28)slow++;
  if(idleFrames===70&&slow>30)renderer.cheaper();
 }
 if(live||pos!==target||journey||interactive)wake();else previous=0;
}
function go(n){
 const i=clamp(n,0,last);
 if(modal.open)closeOverlay(true);
 releasePrint();
 const gap=Math.abs(i-pos),jump=gap>1.15;
 // Only clicks and key presses use a timed path. A native gesture can interrupt it.
 journey=!motion.matches&&!jump&&gap>.015?{start:pos,time:0,duration:(i===0||active===0?1.14:.86)*Math.sqrt(gap)}:null;
 window.scrollTo({top:i*unit,behavior:'instant'});
 target=i;
 if(jump){
  pos=i;
  animate($('main'),[{opacity:.28,transform:'perspective(1100px) translateZ(-55px)'},{opacity:1,transform:'none'}],430);
 }
 wake();
}
function receiveScroll(){
 if(modal.open)return;
 const next=clamp(scrollY/unit,0,last);
 if(journey&&Math.abs(next-target)<.003)return;
 journey=null;
 target=Math.abs(next-Math.round(next))<.0015?Math.round(next):next;
 wake();
}
window.addEventListener('scroll',receiveScroll,{passive:true});
window.addEventListener('resize',()=>{
 measure();roleTextures=null;unit=distance();journey=null;releasePrint();renderer?.resize();drawnPosition=-1;
 if(!modal.open)receiveScroll();
});
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||motion.matches){mousePresent=false;return}
 mousePresent=true;mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{mousePresent=false;mx=my=0;releasePrint()});
motion.addEventListener('change',()=>{if(motion.matches)resetRole();journey=null;drawnPosition=-1;mesh.hidden=motion.matches||latched;syncClip();wake()});
document.addEventListener('visibilitychange',()=>{
 previous=0;syncClip();if(document.hidden){$('#panel video')?.pause();ctx?.suspend()}else{if(ctx)ctx.resume().catch(()=>{});wake()}
});
const ease='cubic-bezier(.2,.75,.2,1)';
function animate(el,frames,duration,delay=0){
 if(!el?.animate||motion.matches)return null;
 return el.animate(frames,{duration,easing:ease,delay,fill:'backwards'});
}
let view=-1,item=0,returnFocus,closing=false,drag=null,origin,depart,selectedSlide;
function fit(el){
 if(!el?.getBoundingClientRect)return null;
 const rect=el.getBoundingClientRect();
 if(!rect.width||!rect.height)return null;
 const aspect=el.videoWidth&&el.videoHeight?el.videoWidth/el.videoHeight:el.naturalWidth&&el.naturalHeight?el.naturalWidth/el.naturalHeight:.8;
 const w=Math.min(rect.width,rect.height*aspect);
 return {x:rect.left+rect.width/2,y:rect.top+rect.height/2,w,h:w/aspect};
}
function travel(el,source,reverse=false){
 const target=fit(el);
 if(!target||!source)return null;
 const start={transform:`translate3d(${source.x-target.x}px,${source.y-target.y}px,0) scale(${source.w/target.w},${source.h/target.h})`,opacity:.78};
 const end={transform:'none',opacity:1};
 return animate(el,reverse?[end,start]:[start,end],reverse?300:510);
}
function show(kind,id,slot=0){
 if(modal.open||closing)return;
 returnFocus=document.activeElement;releasePrint();
 const about=kind==='about',index=kind==='index';
 view=kind==='project'?id:-1;item=slot;
 modal.classList.toggle('dark',view>=0);
 $('#overlay-title').textContent=about?'About':index?'Selected work':projects[id].name;
 if(about)panel.replaceChildren($('#bio').content.cloneNode(true));
 else if(index)panel.innerHTML='<div class="grid">'+projects.map(({name,type,media},j)=>`<button data-go="${j+1}">${image(media[0])}<strong>${name}</strong><small>${type}</small></button>`).join('')+'</div>';
 else{
  const stack=prints[id],list=projects[view].media;
  const source=slot===1?stack.children[0]:slot===2?stack.children[1]:stack.lastElementChild;
  origin=fit(source);
  const strip=list.length>1&&list.length<=8?list.map((mediaId,j)=>`<button data-pick="${j}" aria-label="Show ${films[mediaId]||'image '+(j+1)}">${image(mediaId)}</button>`).join(''):'';
  panel.innerHTML=`<div class="viewer ${list.length===1?'film':''}"><div class="screen"></div><div class="controls"><button data-step="-1">Previous</button><div class="strip">${strip}</div><span class="count" aria-live="polite"></span><button data-step="1">Next</button></div></div>`;
 }
 modal.showModal();modal.scrollTop=0;$('#close').focus({preventScroll:true});syncClip();
 animate(modal,[{opacity:0},{opacity:1}],view>=0?230:310);
 if(view>=0){
  change(0);
  animate($('.controls'),[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],300,180);
 }else{
  const group=index?'.grid button':'.bio>div';
  document.querySelectorAll(group).forEach((node,k)=>animate(node,[{opacity:0,transform:'perspective(850px) translateZ(-90px) translateY(16px)'},{opacity:1,transform:'none'}],430,k*55));
 }
}
function finishClose(){
 if(!modal.open)return;
 closing=false;drag=null;depart=null;selectedSlide=null;panel.replaceChildren();modal.close();view=-1;previous=0;
 returnFocus?.focus({preventScroll:true});syncClip();drawnPosition=-1;receiveScroll();wake();
}
function closeOverlay(immediate=false){
 if(!modal.open||closing)return;
 if(immediate||motion.matches||!modal.animate){finishClose();return}
 closing=true;
 if(view>=0){
  const stack=prints[view];
  const source=fit(item===1?stack.children[0]:item===2?stack.children[1]:stack.lastElementChild)||origin;
  travel(selectedSlide,source,true);
  animate($('.controls'),[{opacity:1},{opacity:0}],280);
 }
 depart=animate(modal,[{opacity:1},{opacity:0}],view>=0?310:200,view>=0?60:0);
 depart.finished.then(finishClose,finishClose);
}
function change(step){
 if(closing||view<0)return;
 const list=projects[view].media,n=list.length;
 item=(item+step+n)%n;
 const id=list[item],screen=$('.screen');
 const previousSlide=screen.lastElementChild;
 const video=Boolean(films[id]);
 const node=document.createElement(video?'video':'img');
 if(video){
  node.poster=mediaURL(id+'.webp');node.muted=false;node.playsInline=true;
  node.loop=id==='court';node.controls=true;node.autoplay=true;
  node.setAttribute('aria-label',films[id]);node.src=videoURL(id);
 }else{
  node.alt=captions[id];node.draggable=false;node.src=mediaURL(id+'.webp');
 }
 $('.controls').hidden=n===1;
 $('.count').textContent=(item+1)+' / '+n;
 document.querySelectorAll('.strip button').forEach((b,j)=>{
  if(j===item)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
 });
 selectedSlide=node;
 if(!step||!previousSlide){
  screen.replaceChildren(node);
  const open=()=>{if(node===selectedSlide&&!closing)travel(node,origin)};
  if(video||node.complete)open();else node.onload=open;
 
  return;
 }
 const dir=Math.sign(step);
 const swap=()=>{
  if(selectedSlide!==node||closing)return;
  previousSlide.pause?.();
  screen.replaceChildren(previousSlide,node);
  const offset=previousSlide.style.transform||'none';
  previousSlide.style.transform='';
  const fade=animate(previousSlide,[{transform:offset,opacity:1},{transform:`translateX(${-12*dir}%) scale(.93)`,opacity:0}],270);
  const remove=()=>{if(previousSlide!==selectedSlide)previousSlide.remove()};
  if(fade)fade.finished.then(remove,remove);else remove();
  animate(node,[{opacity:0,transform:`perspective(1100px) translateX(${dir*12}%) translateZ(-100px) rotateY(${dir*7}deg)`},{opacity:1,transform:'none'}],365);
 };
 if(node.complete||typeof node.decode!=='function')swap();else node.decode().then(swap,swap);
}
$('#close').onclick=()=>closeOverlay();
modal.oncancel=e=>{e.preventDefault();closeOverlay()};
panel.onpointerdown=e=>{
 if(view<0||e.target.closest('video')||e.button!==0||!e.isPrimary||!e.target.closest('.screen')||projects[view].media.length<2)return;
 drag={x:e.clientX,y:e.clientY,started:e.timeStamp,id:e.pointerId};
 panel.setPointerCapture?.(e.pointerId);
};
panel.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId||motion.matches||!selectedSlide)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.abs(dx)>Math.abs(dy))selectedSlide.style.transform=`translateX(${Math.tanh(dx/280)*88}px) rotate(${clamp(dx/92,-3,3)}deg)`;
};
function endDrag(e,cancel=false){
 if(!drag||drag.id!==e.pointerId||view<0||!selectedSlide)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y,speed=Math.abs(dx)/Math.max(1,e.timeStamp-drag.started);
 drag=null;
 if(!cancel&&Math.abs(dx)>Math.abs(dy)*1.35&&(Math.abs(dx)>46||(speed>.45&&Math.abs(dx)>16)))change(dx<0?1:-1);
 else{
  const old=selectedSlide.style.transform;selectedSlide.style.transform='';
  if(old)animate(selectedSlide,[{transform:old},{transform:'none'}],240);
 }
}
panel.onpointerup=e=>endDrag(e);
panel.onpointercancel=e=>endDrag(e,true);
let copyNotice;
$('#copy').onclick=async function(){
 const email=$('#contact .email');
 let ok=false;
 try{await navigator.clipboard.writeText(email.textContent);ok=true}
 catch(_){
  const selected=window.getSelection(),range=document.createRange();range.selectNodeContents(email);
  selected.removeAllRanges();selected.addRange(range);
  try{ok=document.execCommand('copy')}catch(_){}
  if(ok)selected.removeAllRanges();
 }
 this.dataset.note=ok?'Copied':'Email selected';$('#status').textContent=this.dataset.note;
 clearTimeout(copyNotice);copyNotice=setTimeout(()=>delete this.dataset.note,1600);
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||closing)return;
 const d=b.dataset;
 if(d.go!==undefined)go(+d.go);
 else if(d.open)show(d.open);
 else if(d.show!==undefined){
  const edge=e.target.closest('.back');
  show('project',+d.show,edge?(edge.classList.contains('b')?2:1):0);
 }
 else if(d.step)change(+d.step);
 else if(d.pick!==undefined&&item!==+d.pick)change(+d.pick-item);
 else if(b===advance)go(active===last?0:active+1);
});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 const key=e.key;
 if(modal.open){
  if(e.target.closest('video'))return;
  if(view>=0&&projects[view].media.length>1&&['ArrowLeft','ArrowRight'].includes(key)){
   e.preventDefault();change(key==='ArrowRight'?1:-1)
  }return;
 }
 if(key===' '&&e.target.closest('button,a'))return;
 const step=['ArrowRight','ArrowDown','PageDown',' '].includes(key)?1:['ArrowLeft','ArrowUp','PageUp'].includes(key)?-1:0;
 if(!step&&!['Home','End'].includes(key))return;
 const base=journey?Math.round(target):active;
 e.preventDefault();if(!e.repeat)go(step?base+(e.shiftKey&&key===' '?-step:step):key==='Home'?0:last);
});
// Chapter sound starts on the first eligible browser gesture.
let ctx;
function tone(i){
 if(ctx?.state!=='running')return;
 const t=ctx.currentTime;
 const note=[146.83,174.61,220,196,293.66][i];
 [1,1.5,2.01].forEach((factor,k)=>{
  const osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.frequency.value=note*factor;
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.044/(k+1),t+.14+k*.08);gain.gain.exponentialRampToValueAtTime(.00001,t+2.6);
  osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+2.7);
 });
}
const AudioEngine=window.AudioContext||window.webkitAudioContext;
function startAudio(){
 if(!AudioEngine||ctx?.state==='running')return;
 try{
  ctx??=new AudioEngine();
  ctx.resume().then(()=>{
   document.removeEventListener('click',startAudio,true);
   document.removeEventListener('keydown',startAudio,true);
   if(active>=0)tone(active);
  }).catch(()=>{});
 }catch(_){}
}
document.addEventListener('click',startAudio,true);
document.addEventListener('keydown',startAudio,true);
wake();
