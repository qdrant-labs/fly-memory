/* One verified event log drives the maze, retrieved images, and neural activity. */
const $ = id => document.getElementById(id);
const COLORS = {mint:'#8ce5c0',pink:'#ff527d',purple:'#b49aff',blue:'#83ccff',muted:'#b7b4ca',white:'#f5f2fa'};
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let seed=300, focusIndex=5;
let flyButtons=[];
let mode='none', bundle=null, world=null, busy=false, playing=false, elapsed=0, lastTime=0, speed=2;
let disconnected=false;
let savedVersion=null, checkingVersion=false;
let sourceReplay=null, predicting=false;
let positions=null, brainBackground=null, projectNeuron=null, lastEvidence='';
function playbackSource(){const source=bundle?.failed?'Interrupted computation':bundle?.streaming?'Live computation':'Computed now';return source+(bundle?.disconnected?' · Steering disconnected':'');}

function canvas(id){
  const element=$(id), box=element.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
  const width=Math.max(1,Math.round(box.width*dpr)),height=Math.max(1,Math.round(box.height*dpr));
  if(element.width!==width||element.height!==height){element.width=width;element.height=height;}
  const g=element.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  g.clearRect(0,0,box.width,box.height);
  return {g,w:box.width,h:box.height,dpr};
}
function label(g,value,x,y,size=14,color=COLORS.muted,align='left'){
  g.fillStyle=color;g.font=`${size>20?650:500} ${size}px Mona,system-ui`;g.textAlign=align;g.fillText(value,x,y);
}
function frameAt(run,time){
  if(!run?.frames.length)return null;
  let lo=0,hi=run.frames.length-1;
  while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(run.frames[mid].ms<=time)lo=mid;else hi=mid-1;}
  return run.frames[lo];
}
function latestDecision(){return bundle?.hero.decisions.findLast(d=>d.time<=elapsed);}
function currentMemories(){
  if(!bundle)return [];
  return [...bundle.initial_memories,...bundle.hero.observations.filter(o=>{
    const event=bundle.hero.events.find(e=>e.kind==='observed'&&e.snapshot===o.payload.snapshot&&e.observed_at_ms===o.payload.observed_at_ms);
    return event&&event.time<=elapsed;
  })];
}
function viewRotation(bearing){
  return Number.isFinite(bearing)?Math.atan2(Math.sin(bearing+Math.PI/2),Math.cos(bearing+Math.PI/2)):0;
}
function imageInto(id,url,matched=false,bearing=null){
  const target=$(id);target.classList.toggle('matched',matched);
  if(url){const img=document.createElement('img');img.src=url;img.style.transform=`rotate(${viewRotation(bearing)}rad)`;img.alt=id==='stored-view'?'The entrance from a completed observation.':id.endsWith('-capture')?id.split('-')[0]+' opening at the displayed junction.':'The captured query view at the displayed junction.';target.replaceChildren(img);}
  else {const empty=document.createElement('span');empty.textContent='—';target.replaceChildren(empty);}
}
// Keep the returned evidence, the applied policy, and the neural choice distinct.
// Fork evidence belongs to the selected decision frame.
function junctionEvidence(decision){
  const rates=decision?.decision_input;
  const candidateViews=decision?.candidates?.map(i=>decision.views[i])||decision?.views;
  const applied=candidateViews?.find((v,i)=>v?.applied&&v.selected&&(!rates||rates[i]===0));
  const view=applied||decision?.views.find(v=>v.hits.length)||decision?.views[decision.choice];
  const hit=view?.selected||view?.hits?.[0];
  const option=decision?.candidates?.indexOf(decision.views.indexOf(view));
  const choice=decision?.candidates?.indexOf(decision.choice);
  return {applied,view,hit,option,choice,rates};
}
const forkHoldMs=3000;
let holdUntil=0;
function shownDecision(){
  return bundle?.hero.decisions.find(d=>d.time===elapsed) || bundle?.hero.decisions.findLast(d=>(d.capture_time??d.time)<=elapsed && elapsed<=d.time);
}
function openingReport(capture,applied){
  const hit=(capture===applied && capture?.selected)||capture?.hits?.[0];
  if(!hit)return mode==='none'?'Memory off':capture?.search_ms==null?'No query':'No match';
  const outcome={returned:'returned to START',dead_end:'hit a dead end',open:'found an opening'}[hit.payload.outcome];
  return hit.payload.source_fly+' '+outcome;
}
function evidence(){
  if(!bundle)return;
  const decision=shownDecision(),{applied,view,hit,option,choice,rates}=junctionEvidence(decision);
  const resolved=!!decision && elapsed>=decision.time;
  const signature=`${bundle.hero.owner}:${mode}:${decision?.time}:${resolved}`;
  const count=mode==='shared'?bundle.initial_memories.length:currentMemories().length;
  $('memory-count').textContent=mode==='none'?'Off':mode==='personal'?`${bundle.hero.owner} · ${count} stored`:`A group · ${count} stored`;
  $('spike-source').textContent='Computed spikes';
  $('brain-owner').textContent=bundle.hero.owner;
  const current=frameAt(bundle.hero,elapsed);
  $('brain-time').textContent=`Now · ${((current?.ms||0)/1000).toFixed(1)} s`;
  $('retrieval-flow').classList.toggle('synchronized',!!decision&&current?.ms===decision.time);
  const recent=!!applied&&elapsed-decision.time<1800;
  $('retrieval-flow').classList.toggle('fresh-match',recent);
  $('retrieval-flow').classList.toggle('retrieved',!!hit);
  $('input-panel').classList.toggle('empty',!decision);
  $('junction-time').textContent=decision?'Fork '+(bundle.hero.decisions.indexOf(decision)+1)+' · '+(Math.min(elapsed,decision.time)/1000).toFixed(1)+' s':current?.deliberating?'Choosing at a fork':bundle.hero.complete!==false&&elapsed>=bundle.hero.summary.time_ms?'Run finished':'Between forks';
  if(signature===lastEvidence)return;
  lastEvidence=signature;
  $('trace-source').hidden=!sourceTraversal(decision);
  const record=hit&&currentMemories().find(o=>o.id===hit.id||o.payload.snapshot===hit.payload.snapshot);
  imageInto('current-view',view?.image_url,!!applied,view?.camera_bearing);imageInto('stored-view',record?.image_url,!!applied,hit?.payload.camera_bearing);
  const side=option===0?'left':option===1?'right':'entrance';
  $('current-caption').textContent=view?`${side==='entrance'?'':side[0].toUpperCase()+side.slice(1)+' '}view`:'View';
  $('stored-caption').textContent=hit?`Memory · ${hit.payload.source_fly}`:'Memory';
  $('comparison-heading').textContent=option===0?'Left opening and earlier visit':option===1?'Right opening and earlier visit':'Opening and earlier visit';
  for(const [index,name] of ['left','right'].entries()){
    const capture=decision?.views[decision.candidates?.[index]];
    imageInto(name+'-capture',capture?.image_url,!predicting && !!capture && capture===applied,capture?.camera_bearing);
    $(name+'-finding').textContent=capture?openingReport(capture,applied):'—';
  }
  const searched=view?.search_ms!=null;
  $('returned-count').textContent=searched?String(view.hits.length):'—';
  $('cosine-score').textContent=hit?Number(hit.score).toFixed(3):'—';
  $('search-time').textContent=searched?`${view.search_ms<.01?'<0.01':view.search_ms.toFixed(2)}`:'—';
  $('memory-title').textContent=mode==='none'?'Retrieval is off.':!decision?'Search the visible entrance.':applied?'Past experience changes the input.':hit?'Similar views returned.':searched?'No match ≥ 0.90.':'No usable view.';
  $('provenance').textContent=hit?`${hit.payload.source_fly} observed it. ${applied?`${bundle.hero.owner} uses it.`:'The input stays unchanged.'}`:'';
  $('input-panel').classList.toggle('applied',!!applied);
  const suppressed=rates?.map(rate=>rate===0)||[false,false];
  $('policy').textContent=!decision?'Waiting for a junction.':suppressed.every(Boolean)?'Both sensory channels are suppressed.':suppressed[0]?'Memory suppresses the left option.':suppressed[1]?'Memory suppresses the right option.':'Both options enter the brain.';
  for(const [i,side] of ['left','right'].entries()){
    $(`${side}-input`).textContent=rates?String(Math.round(rates[i])):'—';
    $(`${side}-option`).classList.toggle('suppressed',suppressed[i]);
  }
  $('decision-choice').textContent=!resolved?'—':choice===0?'←':choice===1?'→':'—';
  $('decision-choice').setAttribute('aria-label',!resolved?'Waiting for a neural decision.':choice===0?'The brain chose left.':choice===1?'The brain chose right.':'Waiting for a neural decision.');
}

// A shared run carries the actual earlier trajectories for every A donor.
function sourceTraversal(decision){
  if(!bundle||!decision)return null;
  const evidence=junctionEvidence(decision);
  if(!evidence.applied)return null;
  const payload=evidence.hit.payload;
  const source=mode==='personal'?bundle.hero:bundle.comparisons.find(run=>run.owner===payload.source_fly);
  if(source?.owner!==payload.source_fly)return null;
  const event=(source.events||source.observations||[]).find(e=>
    e.kind==='observed'&&e.trial===payload.trial&&e.snapshot===payload.snapshot&&
    e.captured_at_ms===payload.captured_at_ms&&e.observed_at_ms===payload.observed_at_ms);
  if(!event)return null;
  // Record timestamps include a publication-clock offset. Frames use run time.
  const end=event.time,start=end-(event.observed_at_ms-event.captured_at_ms);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return null;
  const frames=source.frames.filter(frame=>frame.ms>=start&&frame.ms<=end);
  if(frames.length<2)return null;
  return {frames,start,end,payload,recipient:bundle.hero.owner,decision,evidence};
}
function renderSourceReplay(){
  const r=sourceReplay;if(!r)return;
  const {g,w,h}=canvas('source-map');
  const [x0,y0,x1,y1]=world.bounds,scale=Math.min((w-28)/(x1-x0),(h-28)/(y1-y0));
  const ox=(w-(x1-x0)*scale)/2-x0*scale,oy=(h-(y1-y0)*scale)/2-y0*scale;
  g.save();g.translate(ox,oy);g.scale(scale,scale);
  g.fillStyle='#ded8c1';
  for(const [a,b,c,d] of world.rectangles)g.fillRect(a,c,b-a,d-c);
  const [gateLeft,gateRight,gateY]=world.start_line;
  g.beginPath();g.moveTo(gateLeft,gateY);g.lineTo(gateRight,gateY);
  g.strokeStyle='#54485e';g.lineWidth=2/scale;g.stroke();
  label(g,'START',(gateLeft+gateRight)/2,gateY+18/scale,12/scale,'#413449','center');
  const first=r.frames[0];let current=first;
  g.beginPath();g.moveTo(first.x,first.y);
  for(const frame of r.frames){if(frame.ms>r.time)break;g.lineTo(frame.x,frame.y);current=frame;}
  g.strokeStyle='#794098';g.lineWidth=5/scale;g.lineJoin='round';g.stroke();
  g.beginPath();g.arc(first.x,first.y,7/scale,0,Math.PI*2);g.strokeStyle='#087767';g.lineWidth=3/scale;g.stroke();
  g.translate(current.x,current.y);
  if(typeof drawSpecimen==='function')drawSpecimen(g,20/scale,current.heading,0,'#ae3764');
  g.restore();
  $('source-time').value=String(r.time);
  $('source-clock').textContent=(r.time/1000).toFixed(2)+' s';
  const complete=r.time>=r.end;
  const outcome={returned:'crossed START',dead_end:'reached a dead end',open:'reached another opening or the exit'}[r.payload.outcome]||r.payload.outcome;
  const status=complete?r.payload.source_fly+' '+outcome+'. Observation complete.':'Entrance captured. Traversal in progress.';
  if($('source-outcome').textContent!==status)$('source-outcome').textContent=status;
  $('source-play').textContent=complete?'Replay again':r.playing?'Pause replay':'Resume replay';
}
function openSourceReplay(){
  const traversal=sourceTraversal(shownDecision());if(!traversal)return;
  predicting=false;lastEvidence='';playing=false;lastTime=0;
  // Return to the exact use of this record, even if the retained card is older.
  elapsed=traversal.decision.time;update();
  sourceReplay={...traversal,time:traversal.start,playing:!reducedMotion,last:0};
  $('source-title').textContent=traversal.payload.source_fly+'’s earlier visit';
  $('source-context').textContent='Recorded path · '+traversal.recipient+' used this observation at '+(elapsed/1000).toFixed(2)+' s.';
  $('source-time').min=String(traversal.start);$('source-time').max=String(traversal.end);
  $('source-replay').showModal();renderSourceReplay();
}
function selectFly(index){
  holdUntil=0;
  if(!bundle)return;
  predicting=false;
  focusIndex=Math.min(index,bundle.flies.length-1);
  bundle.hero=bundle.flies[focusIndex];bundle.ghost=bundle.comparisons[focusIndex]||null;
  $('hero-name').textContent=`Fly ${bundle.hero.owner||'A'}`;
  $('playback-source').textContent=playbackSource();
  $('ghost-key').hidden=!bundle.ghost;
  $('ghost-label').replaceChildren(Object.assign(document.createElement('i'),{className:'ghost-dot'}),document.createTextNode(bundle.disconnected?' Compare connected run':mode==='shared'?' Compare personal run':' Compare no-memory run'));
  lastEvidence='';update();
}
$('compare-run').addEventListener('change',()=>update());
function groupControls(){
  $('compare-run').checked=false;
  flyButtons=bundle.flies.map((run,index)=>{
    const button=document.createElement('button');button.textContent=run.owner||`A${index+1}`;
    button.setAttribute('aria-label',`Inspect fly ${button.textContent}`);
    button.addEventListener('click',()=>selectFly(index));return button;
  });
  $('fly-selector').replaceChildren(...flyButtons);
}
function playbackEnd(){return Math.max(...bundle.flies.map(r=>r.summary.time_ms),bundle.ghost?.summary.time_ms||0);}

function drawWorld(){
  const {g,w,h}=canvas('world');if(!world)return;
  const [x0,y0,x1,y1]=world.bounds,pad=44,scale=Math.min((w-pad*2)/(x1-x0),(h-pad*2)/(y1-y0));
  const ox=(w-(x1-x0)*scale)/2-x0*scale,oy=(h-(y1-y0)*scale)/2-y0*scale;
  const point=(x,y)=>[ox+x*scale,oy+y*scale];
  g.save();g.translate(ox,oy);g.scale(scale,scale);
  g.shadowColor='#03040b99';g.shadowBlur=20/scale;g.shadowOffsetY=8/scale;
  g.beginPath();for(const [a,b,c,d] of world.rectangles)g.rect(a,c,b-a,d-c);
  g.fillStyle='#ded8c1';g.fill();g.shadowBlur=0;g.shadowOffsetY=0;
  g.lineWidth=3/scale;g.strokeStyle='#8a91a4';g.lineCap='round';
  g.beginPath();for(const [a,b,c,d] of world.walls){g.moveTo(a,b);g.lineTo(c,d);}g.stroke();
  for(const [x,y,color,radius] of world.landmarks){
    g.fillStyle=`rgb(${color.join(',')})`;g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fill();
    g.strokeStyle='#ffffff25';g.lineWidth=1.2/scale;
    for(const a of [0,1.8,3.9]){g.beginPath();g.ellipse(x+Math.cos(a)*radius*.3,y+Math.sin(a)*radius*.3,radius*.6,radius*.25,a,0,Math.PI*2);g.stroke();}
  }
  g.restore();
  const heroColor=mode==='shared'?COLORS.pink:COLORS.mint;
  const [ex,ey]=point(...world.exit);
  g.fillStyle='#07352d';g.strokeStyle=COLORS.mint;g.lineWidth=1.5;
  g.beginPath();g.roundRect(ex-36,ey-58,72,34,5);g.fill();g.stroke();label(g,'EXIT',ex,ey-35,18,COLORS.mint,'center');
  const [gx,gy]=point(world.exit[0]-20,world.exit[1]);g.strokeStyle=COLORS.mint;g.lineWidth=3;g.beginPath();g.moveTo(gx,gy-35*scale);g.lineTo(gx,gy+35*scale);g.stroke();
  const [sx,sy]=point(world.start[0],world.start_line?.[2]||world.start[1]);
  g.strokeStyle='#5b506d';g.lineWidth=3;g.beginPath();g.moveTo(sx-40*scale,sy);g.lineTo(sx+40*scale,sy);g.stroke();
  label(g,'START',sx,sy+26,14,'#43394f','center');
  const [lx,ly]=point(150,430);label(g,'LOOP',lx,ly,19,COLORS.muted,'center');
  function trail(run,color,ghost){
    if(!run)return;
    g.beginPath();let started=false;
    for(let i=0;i<run.frames.length;i+=5){const f=run.frames[i];if(f.ms>elapsed)break;const [x,y]=point(f.x,f.y);if(!started){g.moveTo(x,y);started=true;}else g.lineTo(x,y);}
    g.lineWidth=ghost?2:3;g.strokeStyle=color;g.globalAlpha=ghost?.35:.85;g.setLineDash(ghost?[4,6]:[]);g.stroke();g.setLineDash([]);g.globalAlpha=1;
  }
  if($('compare-run').checked)trail(bundle?.ghost,'#7e7b94',true);
  for(const run of bundle?.flies||[])if(run!==bundle.hero)trail(run,heroColor,true);
  trail(bundle?.hero,heroColor,false);
  // The outline and rotated thumbnails share the maze's orientation.
  const shown=shownDecision();
  for(const [option,index] of (shown?.candidates||[]).entries()){
    const capture=shown.views[index];
    if(!capture?.image_url||!Number.isFinite(capture.camera_bearing))continue;
    const f=frameAt(bundle.hero,shown.capture_time??shown.time),a=capture.camera_bearing;
    const corners=[[-70,-15],[70,-15],[70,145],[-70,145]].map(([cross,forward])=>point(f.x+forward*Math.cos(a)-cross*Math.sin(a),f.y+forward*Math.sin(a)+cross*Math.cos(a)));
    g.beginPath();corners.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
    const used=junctionEvidence(shown).applied===capture;
    const color=used&&!predicting?COLORS.pink:COLORS.blue;
    g.fillStyle=used&&!predicting?'#ff527d18':'#83ccff18';g.fill();g.strokeStyle=color;g.lineWidth=3;g.setLineDash([8,5]);g.stroke();g.setLineDash([]);
    const [x,y]=point(f.x+100*Math.cos(a),f.y+100*Math.sin(a));
    if(!playing && elapsed===shown.time && mode!=='none'){
      const text=(option===0?'Left · ':'Right · ')+openingReport(capture,junctionEvidence(shown).applied);
      const font=w<520?12:16;
      g.font='600 '+font+'px Mona,system-ui';
      const width=Math.min(w-12,(g.measureText(text)?.width||text.length*font*.55)+16);
      const height=font+12;
      const cx=Math.max(width/2+5,Math.min(w-width/2-5,x));
      const cy=Math.max(height/2+5,Math.min(h-height/2-5,y+(option===0?-1:1)*(height/2+64)));
      g.beginPath();g.moveTo(x,y);g.lineTo(cx,cy);g.strokeStyle=color;g.lineWidth=2;g.stroke();
      g.fillStyle='#151523';g.beginPath();g.roundRect(cx-width/2,cy-height/2,width,height,5);g.fill();
      label(g,text,cx,cy+font*.33,font,COLORS.white,'center');
    }else label(g,option===0?'L':'R',x,y,18,color,'center');
  }
  function actor(frame,focused=false,ghost=false){
    if(!frame)return;const [x,y]=point(frame.x,frame.y);g.save();g.translate(x,y);
    if(ghost)g.globalAlpha=.3;
    if(focused){
      g.shadowColor=heroColor;g.shadowBlur=22;g.strokeStyle=heroColor;g.lineWidth=3;
      g.beginPath();g.arc(0,0,45,0,Math.PI*2);g.stroke();g.shadowBlur=0;
      g.fillStyle='#101423b0';g.beginPath();g.arc(0,0,39,0,Math.PI*2);g.fill();
    }
    if(typeof drawSpecimen==='function')drawSpecimen(g,focused?32:25,frame.heading,reducedMotion?0:elapsed*.009,ghost?'#aaa8c4':heroColor);
    g.restore();
  }
  if($('compare-run').checked)actor(frameAt(bundle?.ghost,elapsed),false,true);
  for(const run of bundle?.flies||[])if(run!==bundle.hero)actor(frameAt(run,elapsed));
  actor(frameAt(bundle?.hero,elapsed)||{x:world.start[0],y:world.start[1],heading:world.start[2]},true);
  const decision=latestDecision();
  if(!predicting&&decision&&elapsed-decision.time<2500){
    const f=frameAt(bundle.hero,decision.capture_time??decision.time), [x,y]=point(f.x,f.y);
    for(const v of decision.views){
      const a=f.heading+v.bearing,used=junctionEvidence(decision).applied===v;
      if(!used&&v!==decision.views[decision.choice])continue;
      const [tx,ty]=point(f.x+Math.cos(a)*65,f.y+Math.sin(a)*65);
      g.strokeStyle=used?COLORS.pink:COLORS.mint;g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke();
      if(used){g.lineWidth=3;g.beginPath();g.moveTo(tx-5,ty-5);g.lineTo(tx+5,ty+5);g.moveTo(tx-5,ty+5);g.lineTo(tx+5,ty-5);g.stroke();}
      else {g.fillStyle=COLORS.mint;g.save();g.translate(tx,ty);g.rotate(a);g.beginPath();g.moveTo(7,0);g.lineTo(-5,-5);g.lineTo(-5,5);g.closePath();g.fill();g.restore();}
    }
  }
}

function prepareBrain(){
  if(!positions)return;const {w,h,dpr}=canvas('brain');
  const xs=[],ys=[];for(let i=0;i<positions.length;i+=2){if(Number.isFinite(positions[i])&&Number.isFinite(positions[i+1])){xs.push(positions[i]);ys.push(positions[i+1]);}}
  xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);
  const loX=xs[Math.floor(xs.length*.001)],hiX=xs[Math.floor(xs.length*.999)],loY=ys[Math.floor(ys.length*.001)],hiY=ys[Math.floor(ys.length*.999)];
  const scale=Math.min((w-14)/(hiX-loX),(h-12)/(hiY-loY));
  projectNeuron=i=>[(positions[i*2]-(loX+hiX)/2)*scale+w/2,((loY+hiY)/2-positions[i*2+1])*scale+h/2];
  brainBackground=document.createElement('canvas');brainBackground.width=Math.round(w*dpr);brainBackground.height=Math.round(h*dpr);
  const g=brainBackground.getContext('2d');g.scale(dpr,dpr);g.fillStyle='#8c83bd';g.globalAlpha=.12;
  for(let i=0;i<positions.length/2;i++){const [x,y]=projectNeuron(i);g.fillRect(x,y,.65,.65);}
}
function drawBrain(){
  const {g,w,h}=canvas('brain');if(brainBackground)g.drawImage(brainBackground,0,0,w,h);
  const current=frameAt(bundle?.hero,elapsed);
  if(bundle&&projectNeuron){
    const frames=bundle.hero.frames,fired=new Set();
    for(let i=Math.max(0,Math.floor(elapsed/20)-5);i<frames.length&&i<=Math.floor(elapsed/20);i++){
      const f=frames[i];if(f.ms>elapsed||f.ms<elapsed-100)continue;
      g.globalAlpha=Math.max(.1,1-(elapsed-f.ms)/120);g.fillStyle=COLORS.mint;
      for(const id of f.neural.ids){fired.add(id);const [x,y]=projectNeuron(id);g.fillRect(x-1,y-1,2,2);}
    }
    g.globalAlpha=1;
    for(const [side,color] of [['left',COLORS.purple],['right',COLORS.pink]]){
      g.strokeStyle=color;g.fillStyle=color;
      for(const id of bundle.brain.readout[side]){const [x,y]=projectNeuron(id),active=fired.has(id);g.beginPath();g.arc(x,y,active?3.5:2,0,Math.PI*2);if(active)g.fill();else g.stroke();}
    }
  }
  const neural=current?.neural;
  const calibration=bundle?.brain.calibration,scale=100/((calibration?.reference||250)*1.6);
  $('left-bar').style.width=`${Math.min(100,(neural?.rateL||0)*(calibration?.gainL||1)*scale)}%`;
  $('right-bar').style.width=`${Math.min(100,(neural?.rateR||0)*(calibration?.gainR||1)*scale)}%`;
  const yaw=current?.applied_yaw||0;
  $('turn').textContent=bundle?.disconnected?'×':'↑';
  $('turn').style.transform=`rotate(${bundle?.disconnected?0:Math.max(-70,Math.min(70,yaw*35))}deg)`;
  $('turn').setAttribute('aria-label',bundle?.disconnected?'Steering disconnected':current?.deliberating?'The brain is choosing':yaw<-.08?'Turning left':yaw>.08?'Turning right':'Moving straight');
  $('input').classList.toggle('choosing',!!current?.deliberating);
  $('input').textContent=`${current?.deliberating?'Choice input':'Steering input'}: ${Math.round(current?.left_input||0)} / ${Math.round(current?.right_input||0)} Hz`;
}
function update(){
  document.body.dataset.predicting=String(predicting);
  $('reveal-turn').hidden=!predicting;
  drawWorld();drawBrain();evidence();
  $('timer').replaceChildren(document.createTextNode((Math.min(elapsed,bundle?.hero.summary.time_ms??elapsed)/1000).toFixed(1)),Object.assign(document.createElement('span'),{textContent:'s'}));
  if(!bundle)return;
  const done=bundle.hero.complete!==false&&elapsed>=bundle.hero.summary.time_ms;
  const exited=bundle.flies.filter(r=>r.summary.exit&&elapsed>=r.summary.time_ms).length;
  if($('fork-link'))$('fork-link').hidden=mode==='none';
  $('group-result').textContent=`${exited}/${bundle.flies.length}`;
  flyButtons.forEach((button,index)=>{
    const run=bundle.flies[index],finished=run.complete!==false&&elapsed>=run.summary.time_ms;
    button.setAttribute('aria-pressed',String(index===focusIndex));
    button.classList.toggle('finished',finished&&run.summary.exit);
    button.classList.toggle('timeout',finished&&!run.summary.exit);
    button.setAttribute('aria-label',`Inspect ${run.owner}. ${finished?(run.summary.exit?'Reached exit':'Time expired'):'Exploring'}.`);
  });
  const decisions=bundle.hero.decisions;
  $('previous-fork').disabled=!decisions.some(d=>d.time<elapsed);
  $('next-fork').disabled=!decisions.some(d=>d.time>elapsed);
  $('replay-memory').hidden=!bundle.hero.decisions.some(d=>d.time<=elapsed&&junctionEvidence(d).applied);
  $('result').textContent=done?(bundle.hero.summary.exit?`Exit found in ${(bundle.hero.summary.time_ms/1000).toFixed(1)} s`:(bundle.hero.summary.no_decision?'No neural decision.':`No exit within 65 s.`)):'';
  $('pause').textContent=playing?'Pause':'Resume';
  $('playback-source').textContent=playbackSource();
}
function tick(time){
  if(sourceReplay?.playing){
    const r=sourceReplay;
    r.time=Math.min(r.end,r.time+(r.last?Math.min(100,time-r.last)*4:0));
    r.last=time;if(r.time===r.end)r.playing=false;
    renderSourceReplay();
  }
  if(playing&&bundle){
    const delta=lastTime?Math.min(80,time-lastTime):0;lastTime=time;
    const end=playbackEnd(),available=bundle.streaming||bundle.failed?Math.min(end,bundle.buffer_ms):end;
    if(!$('pause-at-forks').checked)holdUntil=0;
    const nextTime=time<holdUntil?elapsed:Math.min(available,elapsed+delta*speed);
    const crossing=$('pause-at-forks').checked && bundle.hero.decisions.find(d=>d.time>elapsed && d.time<=nextTime);
    elapsed=crossing?crossing.time:nextTime;
    if(crossing){
      holdUntil=time+forkHoldMs;
    }
    if(elapsed>=end&&!bundle.streaming){playing=false;$('pause').disabled=true;$('message').textContent=mode==='none'?'Build personal memory in memory.py.':mode==='personal'?'Share the observed experience in pipeline.py.':'The new group used completed A-group experience.';}
    update();
  }
  requestAnimationFrame(tick);
}
function begin(data,streaming=false){
  bundle={...data,flies:data.flies||[data.hero],comparisons:data.comparisons||(data.ghost?[data.ghost]:[]),disconnected,streaming,buffer_ms:0};
  if(streaming)for(const fly of bundle.flies)fly.complete=false;
  seed=data.cohort?.seeds?.[0]??data.seed??bundle.flies[0]?.seed??seed;
  world=data.world;elapsed=0;lastEvidence='';lastTime=0;playing=true;
  groupControls();selectFly(focusIndex);
  document.body.dataset.mode=mode;
  $('chapter').textContent=mode==='none'?'EIGHT INDEPENDENT BRAINS':mode==='personal'?'EACH FLY STARTS EMPTY':'COMPLETED A-GROUP EXPERIENCE';
  $('headline').textContent=mode==='none'?'Find the exit.':mode==='personal'?'Remember the last visit.':'Use another fly’s experience.';
  $('message').textContent=`${data.code||'Completed code'}. ${playbackSource()}.`;
  $('run').textContent=mode==='none'?'New group':'Run again';$('pause').disabled=false;update();
}
function receive(message){
  if(message.type==='error')throw Error(message.detail);
  if(message.type==='begin'){
    if(message.data.mode!=='none')$('code-update').hidden=true;
    begin(message.data,true);return;
  }
  if(!bundle?.streaming)throw Error('The live run sent data before its starting state.');
  if(message.type==='batch'){
    for(const item of message.flies){
      const fly=bundle.flies[item.index];
      for(const key of ['frames','decisions','events','observations'])fly[key].push(...item[key]);
      if(item.summary){fly.summary=item.summary;fly.complete=true;}
    }
    bundle.buffer_ms=message.ms;
    $('computing').hidden=true;
    if(!playing)update();
  }else if(message.type==='complete'){
    bundle.streaming=false;bundle.cohort.summary=message.summary;
    if(!disconnected)(bundle.cohort.stages??={})[mode]=message.summary;
    if(playing)$('message').textContent=`${bundle.code}. Computed now. All eight runs are available.`;
    update();
  }else throw Error('The live run sent an unknown event.');
}
async function readLive(response){
  if(!response.body?.getReader)throw Error('The browser cannot read the live run.');
  const reader=response.body.getReader(),decoder=new TextDecoder();
  let pending='',complete=false;
  try{
    while(true){
      const {value,done}=await reader.read();
      pending+=decoder.decode(value,{stream:!done});
      let newline;
      while((newline=pending.indexOf('\n'))!==-1){
        const line=pending.slice(0,newline).trimEnd();pending=pending.slice(newline+1);
        if(line.startsWith('data: ')){const message=JSON.parse(line.slice(6));receive(message);complete=message.type==='complete';}
      }
      if(done)break;
    }
    if(pending.trim()||!complete)throw Error('The live connection ended before the group finished. Run again to retry.');
  }finally{await reader.cancel();reader.releaseLock();}
}
function selectStage(next){
  if(busy)return;
  mode=next;for(const button of document.querySelectorAll('.stage')){const selected=button.dataset.mode===mode;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));}
  start();
}
async function start({newGroup=false}={}){
  if(busy)return;
  const previousBundle=bundle;
  busy=true;playing=false;$('run').disabled=true;$('pause').disabled=true;$('computing').hidden=false;
  for(const button of document.querySelectorAll('.stage'))button.disabled=true;
  $('message').textContent='Starting eight independent brains…';
  try{
    await ready;
    const requestedSeed=newGroup&&mode==='none'&&bundle?Math.floor(Math.random()*1000000):seed;
    $('computing-label').textContent='Starting eight independent brains…';
    const response=await fetch('/api/live',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,seed:requestedSeed,count:8,disconnect:disconnected})});
    if(!response.ok){const error=await response.json();throw Error(typeof error.detail==='string'?error.detail:'The run request failed.');}
    await readLive(response);
  }catch(error){
    playing=false;
    if(bundle&&bundle!==previousBundle){bundle.failed=true;bundle.streaming=false;}
    disconnected=bundle?.disconnected??false;
    $('disconnect').setAttribute('aria-pressed',String(disconnected));
    if(bundle===previousBundle&&bundle){
      mode=bundle.mode;
      for(const button of document.querySelectorAll('.stage')){button.classList.toggle('selected',button.dataset.mode===mode);button.setAttribute('aria-pressed',String(button.dataset.mode===mode));}
    }
    $('pause').disabled=true;update();$('message').textContent=error.message;
  }finally{
    busy=false;$('run').disabled=false;$('computing').hidden=true;
    for(const button of document.querySelectorAll('.stage'))button.disabled=false;
  }
}
const ready=(async()=>{
  const responses=await Promise.all([fetch('/assets/brain-positions.bin'),fetch('/api/status')]);if(responses.some(r=>!r.ok))throw Error('The display could not load. Restart the workshop.');positions=new Float32Array(await responses[0].arrayBuffer());const status=await responses[1].json();savedVersion=status.code_version;world=status.world;seed=status.default_seed??300;$('message').textContent=`${status.code}. Start with No memory.`;
  prepareBrain();update();
})();
async function checkSavedCode(){
  if(document.hidden || !savedVersion || checkingVersion)return;
  checkingVersion=true;
  try{
    const response=await fetch('/api/code-version',{cache:'no-store'});
    if(!response.ok)return;
    const version=await response.json();
    if(version && version!==savedVersion){
      savedVersion=version;
      $('code-update').hidden=false;
    }
  }catch{
    // A later focus event retries if the local server was temporarily unavailable.
  }finally{
    checkingVersion=false;
  }
}
window.addEventListener('focus',checkSavedCode);
document.addEventListener('visibilitychange',checkSavedCode);
ready.catch(error=>$('message').textContent=error.message);
$('run').addEventListener('click',()=>start({newGroup:mode==='none'}));
for(const button of document.querySelectorAll('.stage'))button.addEventListener('click',()=>selectStage(button.dataset.mode));
$('pause').addEventListener('click',()=>{if(!bundle)return;holdUntil=0;predicting=false;lastEvidence='';playing=!playing;lastTime=0;update();});
$('speed').addEventListener('click',()=>{speed=speed===2?1:speed===1?4:2;$('speed').textContent=`${speed}× speed`;$('speed').setAttribute('aria-label',`Simulation display speed ${speed} times. Change speed.`);});
async function toggleSteering(){if(busy)return;disconnected=!disconnected;$('disconnect').setAttribute('aria-pressed',String(disconnected));$('inspector').close();if(bundle)await start();}
$('disconnect').addEventListener('click',toggleSteering);
$('fullscreen').addEventListener('click',()=>{const request=document.documentElement.requestFullscreen?.();request?.catch?.(()=>$('message').textContent='Use the browser’s full-screen control.');});
$('trace-source').addEventListener('click',openSourceReplay);
for(const id of ['close-source','back-to-choice'])$(id).addEventListener('click',()=>$('source-replay').close());
$('source-replay').addEventListener('close',()=>{sourceReplay=null;});
$('source-play').addEventListener('click',()=>{
  const r=sourceReplay;if(!r)return;
  if(r.time>=r.end)r.time=r.start;
  r.playing=!r.playing;r.last=0;renderSourceReplay();
});
$('source-time').addEventListener('input',()=>{
  if(!sourceReplay)return;
  sourceReplay.time=Number($('source-time').value);sourceReplay.playing=false;renderSourceReplay();
});
$('inspect').addEventListener('click',()=>{const decision=shownDecision();
  const rows=(decision?.views||[]).flatMap((view,option)=>(view.hits||[]).map((hit,rank)=>`<tr><td>${['Left opening','Right opening'][decision.candidates?.indexOf(option)] || 'Other opening'}</td><td>${rank+1}</td><td>${String(hit.payload.source_fly).replace(/[^A-Za-z0-9]/g,'')}</td><td>${hit.payload.outcome}</td><td>${Number(hit.score).toFixed(4)}</td><td>${view.search_ms?.toFixed(3)} ms</td><td>${view.applied&&view.selected?.id===hit.id?'Used':'Retrieved only'}</td></tr>`));
  $('retrieval-table').innerHTML=rows.length?`<table><thead><tr><th>View</th><th>Rank</th><th>Source</th><th>Outcome</th><th>Cosine</th><th>Search</th><th>Policy</th></tr></thead><tbody>${rows.join('')}</tbody></table>`:'No records returned at this decision.';
  $('details').textContent=JSON.stringify(bundle?{source:playbackSource(),mode,seed:bundle.hero.seed,summary:bundle.hero.summary,group:bundle.cohort,comparison:bundle.ghost?.summary,current_decision:latestDecision(),displayed_decision:shownDecision(),neural_frame:frameAt(bundle.hero,elapsed),memory_protocol:bundle.initial_memories[0]?.payload.protocol} :{status:'Run the demo to inspect its evidence.'},null,2);$('inspector').showModal();});
function inspectFork(next){
  if(!bundle)return;
  const decisions=bundle.hero.decisions;
  const d=next?decisions.find(f=>f.time>elapsed):decisions.findLast(f=>f.time<elapsed);
  if(!d)return;
  predicting=true;elapsed=d.time;playing=false;lastTime=0;lastEvidence='';
  $('pause').disabled=false;update();
  $('message').textContent=bundle.hero.owner+' · Fork '+(decisions.indexOf(d)+1)+' · '+(elapsed/1000).toFixed(2)+' s';
}
$('previous-fork').addEventListener('click',()=>inspectFork(false));
$('next-fork').addEventListener('click',()=>inspectFork(true));
function replayMemory(){const decision=bundle?.hero.decisions.find(d=>d.time<=elapsed&&junctionEvidence(d).applied);if(!decision)return;predicting=true;lastEvidence='';elapsed=decision.time;playing=false;lastTime=0;$('pause').disabled=false;update();$('message').textContent='Paused at the first use of retrieved experience.';}
$('reveal-turn').addEventListener('click',()=>{
  predicting=false;lastEvidence='';update();
  $('message').textContent='Neural choice at this fork. Resume to follow the turn.';
});
$('replay-memory').addEventListener('click',replayMemory);
$('close-inspector').addEventListener('click',()=>$('inspector').close());
window.addEventListener('resize',()=>{prepareBrain();update();});
document.addEventListener('keydown',event=>{if(['INPUT','TEXTAREA'].includes(event.target.tagName)||$('inspector').open||$('source-replay').open)return;if(event.code==='Space'){event.preventDefault();$('pause').click();}else if(event.key==='r')start({newGroup:mode==='none'});else if(['1','2','3'].includes(event.key))selectStage(['none','personal','shared'][Number(event.key)-1]);});
requestAnimationFrame(tick);
