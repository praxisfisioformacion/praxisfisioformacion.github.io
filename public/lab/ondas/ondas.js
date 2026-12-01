'use strict';

const $ = id => document.getElementById(id);
const fmt = (n, digits = 2) => n.toLocaleString('es-ES', { maximumFractionDigits: digits });
let step = 0, time = 0, running = false, previous = null, frame = 0;
let prediction = null, observed = false;
const acquired = new Map();
const reflectorCm = () => s.depth + .6*Math.sin((s.lane-1)*Math.PI/6);
const memoryKey='praxis-ondas-eco5';
let memory={};
try { memory=JSON.parse(sessionStorage.getItem(memoryKey)||'{}')||{}; } catch {}
let active=false, verified=false, scanTab='image';
const waits=['Emite el pulso y mira dónde termina el punto naranja.','Observa dos segundos físicos de emisión.','Espera a que la onda llene la regla.','Espera a registrar un periodo completo en el receptor.','Observa al menos un ciclo de la sonda.','Espera al regreso del eco a la sonda.'];
function syncCheck(){
  $('check').disabled=prediction===null||!observed;
  $('wait-note').textContent=!observed?waits[step]:prediction===null?'Elige una respuesta.':'';
}
function remember(){
  if(!active)return;
  memory[step]={s:{...s},time,prediction,observed,verified,lines:[...acquired],scanTab,
    feedback:$('feedback').textContent,transfer:$('case-result').textContent,cause:$('cause-result').textContent};
  try {sessionStorage.setItem(memoryKey,JSON.stringify(memory));}catch{}
}
function progress(){
  [...$('steps').children].forEach((b,i)=>{
    const done=i===step?verified:memory[i]?.verified;
    b.dataset.state=done?'Comprobado':i===step||memory[i]?'Visitado':'';
    b.setAttribute('aria-label',[course[i].tab,b.dataset.state].filter(Boolean).join(', '));
  });
}
let audioContext;
async function hearPulse(){
  const Audio = window.AudioContext || window.webkitAudioContext;
  if(!Audio){$('tone-info').textContent='Este navegador no dispone de reproducción sonora.';return;}
  try {
    audioContext ??= new Audio();
    await audioContext.resume();
    const audible=s.f*100;
    for(let i=0;i<3;i++){
      const oscillator=audioContext.createOscillator(), envelope=audioContext.createGain();
      const start=audioContext.currentTime+.03+i*.25;
      oscillator.frequency.value=audible;
      envelope.gain.setValueAtTime(0,start);
      envelope.gain.linearRampToValueAtTime(.09,start+.01);
      envelope.gain.linearRampToValueAtTime(0,start+.10);
      oscillator.connect(envelope).connect(audioContext.destination);
      oscillator.start(start);oscillator.stop(start+.11);
    }
    $('tone-info').textContent=fmt(s.f)+' MHz representados por '+audible+' Hz. Tres ráfagas audibles con duración y pausas ilustrativas.';
  }catch{ $('tone-info').textContent='El navegador no ha podido reproducir el ejemplo sonoro.'; }
}
let s = {};
const names = ['Hz','kHz','MHz'];
const factors = [1,1000,1e6];
const x0=68;
let x1=715,W=x1-x0;
function resizeCharts(){
  const width=Math.max(330,Math.min(760,$('medium').clientWidth||760));
  x1=width-35;W=x1-x0;
  $('medium').setAttribute('viewBox','0 0 '+width+' 228');
  $('plot').setAttribute('viewBox','0 0 '+width+' 130');
  const mobile=matchMedia('(max-width:780px)').matches;
  $('scan').setAttribute('viewBox',mobile?(scanTab==='signal'?'8 0 360 200':'404 0 352 200'):'0 0 760 215');
  $('signal-tab').setAttribute('aria-pressed',String(scanTab==='signal'));
  $('image-tab').setAttribute('aria-pressed',String(scanTab==='image'));
  draw();
}
const dotX = .42;
const tau = 2*Math.PI;
const line = (x,y,u,v,color,extra='') => `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" ${extra}/>`;
const text = (x,y,label,anchor='start') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${label}</text>`;
const circle = (x,y,r,color) => `<circle cx="${x.toFixed(2)}" cy="${y}" r="${r}" fill="${color}"/>`;
function physics(){
  const ultra = step===4, echo = step===5;
  const f = s.f * (ultra ? factors[s.band] : 1);
  const c = ultra || echo ? 1540 : s.speed;
  const span = echo ? .16 : ultra ? 1540*4/(5*factors[s.band]) : 8;
  const rate = echo ? .00004 : ultra ? .7/(5*factors[s.band]) : 1;
  return {f,c,span,rate,lambda:c/f};
}
function distance(m){
  if(step===5) return fmt(m*100)+' cm';
  if(step===4 && s.band===2) return fmt(m*1000,3)+' mm';
  return fmt(m,3)+' m';
}
function duration(t){
  if(step===5 || (step===4 && s.band===2)) return fmt(t*1e6,2)+' µs';
  if(step===4 && s.band===1) return fmt(t*1000,2)+' ms';
  return fmt(t,2)+' s';
}
function motion(x,t,p){
  const age=t-x/p.c;
  if(age<0) return 0;
  if(step===0) return age<.65 ? Math.sin(tau*age/.65)*Math.sin(Math.PI*age/.65)**2 : 0;
  return Math.sin(tau*p.f*age);
}
function stop(){running=false;previous=null;cancelAnimationFrame(frame);}
function transport(){
  $('play').textContent=running?'Pausar':time===0||time>=endTime()?(step===0||step===5?'Emitir un pulso':'Iniciar'):'Continuar';
}
function endTime(){
  const p=physics();
  if(step===0)return p.span/p.c+.7;
  if(step===5)return Math.max(.16,2*reflectorCm()/100)/p.c+.000021;
  return Infinity;
}
function advance(dt){
  time=Math.min(endTime(),time+dt);
  const p=physics();
  const threshold=[dotX*p.span/p.c+.65,2,p.span/p.c,dotX*p.span/p.c+1/p.f,1/p.f,2*reflectorCm()/100/p.c][step];
  if(time+1e-10>=threshold && !observed){observed=true;syncCheck();}
  if(time>=endTime())stop();
  draw();
}
function tick(now){
  if(!running)return;
  if(previous!==null)advance(Math.min(.1,(now-previous)/1000)*physics().rate);
  previous=now;
  if(running)frame=requestAnimationFrame(tick);
}
function rewind(){stop();time=0;observed=false;syncCheck();draw();}
const packetWidth = 3e-6;
function packet(t) {
  return Math.exp(-.5*(t/packetWidth)**2);
}
function echoProfile(arrival, amplitude, target) {
  const returns = [{time:arrival, amplitude}];
  if(target) returns.push({time:arrival+9e-6, amplitude:amplitude*.68});
  return returns;
}
function envelope(t, returns) {
  return returns.reduce((sum, echo)=>sum+echo.amplitude*packet(t-echo.time),0);
}
function drawEcho(p){
  const d=reflectorCm()/100, z1=1.5, z2=s.high?7.5:1.6;
  const R=((z2-z1)/(z2+z1))**2;
  const arrival=2*d/p.c;
  const pos=x=>x0+x/p.span*W;
  let svg=line(pos(d),32,pos(d),172,'#fef2da','stroke-dasharray="4 5"')+text(pos(d),23,'Interfaz','middle');
  const target=s.target && Math.abs(s.lane-7)<=2;
  if(target)svg+=circle(pos(d),82,5,'#ff8150');
  const received=R*10**(-s.loss*2*d*100/10);
  const returns=echoProfile(arrival,Math.sqrt(received),target);
  const paths=[
    ['Incidente',55,1,'#f86e41'],
    ['Reflejado',101,R,'#ffd3ab'],
    ['Transmitido',147,1-R,'#8bd2cc']
  ];
  for(const [name,y,fraction,color] of paths){
    const reverse=name==='Reflejado';
    const direction=reverse?-1:1;
    const arrow=reverse?x0+12:x1-10;
    svg+=line(x0,y+8,x1,y+8,color,reverse?'stroke-dasharray="5 5"':'opacity=".48"')+text(x0+3,y-8,name);
    svg+='<path d="M'+(arrow-6*direction)+' '+(y+3)+' l'+(6*direction)+' 5 l'+(-6*direction)+' 5" fill="none" stroke="'+color+'" stroke-width="2"/>';
    if(time===0)continue;
    const points=[];
    for(let i=0;i<=200;i++){
      const distance=p.span*i/200;
      if(reverse ? distance>d : name==='Transmitido' ? distance<d : distance>d)continue;
      const t=reverse?time+distance/p.c:time-distance/p.c;
      const shape=reverse?envelope(t,returns):Math.sqrt(fraction)*packet(t);
      const carrier=reverse?Math.sin((t-arrival)*1.8e6):Math.sin(t*1.8e6);
      points.push(pos(distance)+','+(y+8-24*Math.sqrt(Math.min(1,shape))*carrier));
    }
    svg+='<polyline points="'+points.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2"/>';
  }
  drawAcquisition(d, arrival, returns);
  $('metric').textContent=duration(arrival)+(time>=arrival?' · tiempo de retorno':' · retorno previsto');
  $('probe-status').textContent=time===0?'Sonda preparada':time>=arrival?'Eco recibido':time<.000005?'Emitiendo':'Escuchando';
  $('reading').textContent=`En la interfaz: ${fmt(100*R,2)} % reflejado · ${fmt(100*(1-R),2)} % transmitido. Profundidad: ${fmt(100*d)} cm · Intensidad de retorno: ${fmt(100*received,3)} % de la inicial.`;
  return svg;
}
function drawAcquisition(d,arrival,returns){
  const hasEcho=time>=arrival;
  if(hasEcho)acquired.set(s.lane,{returns,until:time});
  const maxTime=2*.16/1540;
  const x=t=>42+300*t/maxTime;
  const baseline=133;
  let svg=text(42,27,'Receptor · envolvente del eco')+text(425,27,'Modo B · líneas de exploración');
  svg+=line(42,baseline,342,baseline,'#849593')+text(42,167,'0 µs')+text(342,167,'208 µs','end');
  const samples=[];
  for(let i=0;i<=400;i++){
    const t=maxTime*i/400;
    if(t>time)break;
    samples.push(x(t)+','+(baseline-80*Math.sqrt(Math.min(1,hasEcho?envelope(t,returns):0))));
  }
  svg+='<polyline points="'+samples.join(' ')+'" fill="none" stroke="#f86e41" stroke-width="2"/>';
  svg+='<rect x="427" y="46" width="247" height="139" fill="#060a0c"/>';
  svg+=text(683,58,'0 cm')+text(683,185,'16 cm');
  for(const [lane,sample] of acquired){
    if(!sample.returns)continue;
    for(let row=0;row<139;row++){
      const t=maxTime*row/139;
      if(t>sample.until)break;
      const amplitude=envelope(t,sample.returns);
      if(amplitude<.003)continue;
      const gray=Math.round(255*Math.sqrt(Math.min(1,amplitude)));
      svg+='<rect x="'+(427+(lane-1)*19)+'" y="'+(46+row)+'" width="19" height="1" fill="rgb('+gray+','+gray+','+gray+')"/>';
    }
  }
  const pos=436+(s.lane-1)*19;
  svg+=line(pos,36,pos,45,'#ff8150','stroke-width="4"');
  $('scan').innerHTML=svg;
  const status='Línea '+s.lane+' de 13 · '+(hasEcho?'Eco recibido':'Esperando el eco')+' · '+acquired.size+(acquired.size===1?' línea adquirida':' líneas adquiridas');
  if($('scan-status').textContent!==status)$('scan-status').textContent=status;
}
function probeFace(){
  return '<path d="M1 83 L15 81 25 64 Q31 57 42 57 H54 Q60 57 60 65 V136 Q60 144 54 144 H36 Q28 144 23 136 L14 119 1 116Z" fill="#a8bdbe"/><rect x="57" y="58" width="7" height="85" rx="3" fill="#f86e41"/><path d="M66 49v104" stroke="#92d7cf" stroke-width="3"/>';
}
function draw(){
  const p=physics();
  let svg='';
  if(step===5)svg=drawEcho(p);
  else{
    svg+=text(x0,26,'Cara de la sonda')+text(x1,26,'Partículas del medio','end');

    const amplitude=Math.min(20,.10*p.lambda/p.span*W)*s.amp;
    for(let i=0;i<=80;i++){
      const u=i/80;
      const x=x0+W*u+motion(p.span*u,time,p)*amplitude;
      for(let j=0;j<5;j++)svg+=circle(x,67+j*16,2.4,'#a5c1bd');
    }
    const tracked=x0+W*dotX;
    svg+=line(tracked,48,tracked,151,'#ead2ae','stroke-dasharray="3 4"')+circle(tracked+motion(p.span*dotX,time,p)*amplitude,99,5,'#ff8150');
    svg+=line(x0+motion(0,time,p)*amplitude,60,x0+motion(0,time,p)*amplitude,137,'#f86e41','stroke-width="5"');
    if(step===2)for(const [id,color] of [['a','#ff875b'],['b','#fef2da']]){
      const x=x0+W*s[id]/p.span;
      svg+=line(x,40,x,164,color)+text(x,39,id.toUpperCase(),'middle');
    }
    const count=Math.floor(time*p.f+1e-8);
    const readings=[
      'El punto naranja identifica la misma partícula durante todo el recorrido.',
      `Emisor: ${count} ciclos completos · Frecuencia: ${fmt(p.f)} Hz · Periodo: ${duration(1/p.f)}`,
      `Separación entre A y B: ${distance(Math.abs(s.a-s.b))} · Velocidad del medio: ${p.c} m/s`,
      `Velocidad: ${p.c} m/s · Longitud de onda: ${distance(p.lambda)} · Periodo: ${duration(1/p.f)}`,
      `${fmt(p.f,0)} ciclos por segundo · λ = ${distance(p.lambda)} · ${p.f>20000?'Ultrasonido':'Por debajo del umbral de ultrasonido'} · 1 s de reproducción = ${duration(p.rate)} físicos`
    ];
    $('metric').textContent=['Partícula en observación',count+' ciclos en '+duration(time),distance(Math.abs(s.a-s.b))+' · distancia A–B',distance(p.lambda)+' · longitud de onda',fmt(p.f,0)+' Hz · frecuencia física'][step];
    $('probe-status').textContent=time===0?'Sonda preparada':step===0&&time>.65?'Pulso emitido':'Emitiendo';
    $('reading').textContent=readings[step];
  }
  svg+=probeFace();
  svg+=line(x0,180,x1,180,'#c7d7d4');
  for(let i=0;i<=4;i++){
    if(W<400 && i%2)continue;
    const x=x0+W*i/4;
    svg+=line(x,176,x,187,'#c7d7d4')+text(x,212,distance(p.span*i/4),'middle');
  }
  $('medium').innerHTML=svg;
  $('clock').textContent='Tiempo físico · '+duration(time);
  if(step===3)drawPlot(p);
  transport();
}
function drawPlot(p){
  const windowSize=2, start=Math.max(0,time-windowSize);
  let points=[];
  for(let i=0;i<=320;i++){
    const t=start+windowSize*i/320, age=t-p.span*dotX/p.c;
    if(t>time)break;
    const pressure=age<0?0:s.amp*Math.cos(tau*p.f*age);
    points.push((x0+W*i/320)+','+(58-34*pressure));
  }
  $('plot').innerHTML=line(x0,58,x1,58,'#80928f')+line(x0,12,x0,100,'#80928f')+text(x0-8,28,'+1','end')+text(x0-8,96,'−1','end')+text(x0,121,duration(start))+text(x1,121,duration(start+windowSize),'end')+`<polyline points="${points.join(' ')}" fill="none" stroke="#f86e41" stroke-width="3"/>`;
}
function slider(key,label,min,max,inc,unit){
  const row=document.createElement('label');
  const name=document.createElement('span');name.textContent=label;
  const out=document.createElement('output');
  const input=document.createElement('input');
  Object.assign(input,{type:'range',min,max,step:inc,value:s[key],id:'ctl-'+key});
  input.setAttribute('aria-label',label);
  const update=()=>{out.value=fmt(s[key])+unit;input.setAttribute('aria-valuetext',out.value);};
  input.oninput=()=>{
    s[key]=Number(input.value);update();

    if(key==='a'||key==='b')draw();
    else rewind();
  };
  update();row.append(name,out,input);$('knobs').append(row);
}
function select(label,values,selected,onSelect){
  const box=document.createElement('fieldset'),legend=document.createElement('legend'),options=document.createElement('div');
  legend.textContent=label;options.className='options';
  values.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v;b.setAttribute('aria-pressed',String(i===selected));b.onclick=()=>{onSelect(i);controls();rewind();};options.append(b);});
  box.append(legend,options);$('knobs').append(box);
}
function controls(){
  $('knobs').replaceChildren();
  $('sound').hidden=step!==4 || s.band!==2;
  $('tone-info').textContent='';
  if(step>0 && step<4)slider('f','Frecuencia',1,4,1,' Hz');
  if(step===2){slider('a','Cursor A',0,8,.05,' m');slider('b','Cursor B',0,8,.05,' m');}
  if(step===3){slider('amp','Amplitud relativa',.25,1,.05,'');slider('speed','Velocidad',2,6,.5,' m/s');}
  if(step===4){
    select('Unidad de frecuencia',names,s.band,i=>s.band=i);
    slider('f','Frecuencia',1,10,1,' '+names[s.band]);}
  if(step===5){
    select('Estructura naranja',['Superficie simple','Dos caras reflectantes'],Number(s.target),i=>s.target=Boolean(i));
    slider('lane','Línea de la sonda',1,13,1,'');
    slider('depth','Profundidad central de la interfaz',2,12,.5,' cm');
    slider('loss','Atenuación del medio',0,1,.05,' dB/cm');
    select('Impedancias a ambos lados (MRayl)',['Similares · 1,5 y 1,6','Diferentes · 1,5 y 7,5'],Number(s.high),i=>s.high=Boolean(i));
  }
}
function enter(){
  stop();
  const index=course.findIndex(l=>l.id===location.hash.slice(1));
  step=index<0?0:index;time=0;
  s={f:step===4?5:1,amp:.8,speed:4,band:2,a:2,b:5,lane:7,depth:5,loss:.15,high:false,target:true};
  const {id,title,task,question,answers,right,paragraphs,feedback}=course[step];
  const saved=memory[step];
  if(saved){s={...s,...saved.s};time=saved.time;}
  acquired.clear();for(const [lane,sample] of saved?.lines||[])acquired.set(lane,sample);
  prediction=saved?.prediction??null;observed=Boolean(saved?.observed);verified=Boolean(saved?.verified);
  scanTab=saved?.scanTab||'image';active=true;syncCheck();progress();
  document.body.dataset.lesson=id;
  $('repeat').hidden=step!==5;$('reset').textContent=step===5?'Nueva adquisición':'Reiniciar';
  $('opening').textContent=paragraphs[0];
  document.querySelector('.lesson-notes').open=!matchMedia('(max-width:780px)').matches;
  $('teaching').replaceChildren(...paragraphs.slice(1).map(body=>{const p=document.createElement('p');p.textContent=body;return p;}));
  $('acquisition').hidden=step!==5;$('transfer').hidden=step!==5;$('case-result').textContent='';$('cause-result').textContent='';
  $('scene').textContent=step===5?'Recorrido del pulso':'Onda longitudinal';
  $('number').textContent='Experimento '+(step+1)+' de 6';
  $('title').textContent=title;$('task').textContent=task;$('question').textContent=question;
  $('feedback').textContent='';$('answers').replaceChildren();
  answers.forEach((answer,i)=>{const b=document.createElement('button');b.textContent=answer;b.onclick=()=>{
    for(const other of $('answers').children)other.setAttribute('aria-pressed',String(other===b));
    prediction=i;verified=false;progress();
    
    $('feedback').textContent='';
    syncCheck();
  };$('answers').append(b);});
  if(saved){
    $('feedback').textContent=saved.feedback;$('case-result').textContent=saved.transfer;$('cause-result').textContent=saved.cause||'';
    if(prediction!==null)$('answers').children[prediction].setAttribute('aria-pressed','true');
  }
  $('check').onclick=()=>{
    verified=prediction===right;progress();remember();
    $('feedback').textContent=feedback[prediction];
    remember();
  };
  [...$('steps').children].forEach((b,i)=>{if(step===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
  $('next').hidden=step===5;$('next').textContent='Siguiente experimento →';$('console').hidden=step!==5;
  $('plotbox').hidden=step!==3;controls();resizeCharts();
}
course.forEach(l=>{const b=document.createElement('button');b.textContent=l.tab;b.onclick=()=>location.hash=l.id;$('steps').append(b);});
$('next').onclick=()=>{if(step<5)location.hash=course[step+1].id;};
$('play').onclick=()=>{if(running)stop();else{if(time>=endTime())time=0;running=true;previous=null;frame=requestAnimationFrame(tick);}transport();};
$('frame').onclick=()=>{stop();if(time>=endTime())time=0;advance(physics().rate/20);};
$('repeat').onclick=()=>{rewind();$('play').click();};
$('reset').onclick=()=>{
  if(step===5){acquired.clear();rewind();remember();return;}
  delete memory[step];enter();
};
for(const tab of ['signal','image'])$(tab+'-tab').onclick=()=>{scanTab=tab;resizeCharts();};
let cursor=null;
const chart=$('medium');
function positionCursor(e){
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(chart.getScreenCTM().inverse());
  const value=Math.max(0,Math.min(8,(pt.x-x0)/W*8));
  if(!cursor){
    const distA=Math.abs(value-s.a),distB=Math.abs(value-s.b);
    if(Math.min(distA,distB)*W/8>25)return;
    cursor=distA<=distB?'a':'b';
    chart.setPointerCapture(e.pointerId);
  }
  const input=$('ctl-'+cursor);input.value=String(Math.round(value*20)/20);input.dispatchEvent(new Event('input'));
}
chart.onpointerdown=e=>{if(step===2 && e.isPrimary)positionCursor(e);};
chart.onpointermove=e=>{if(cursor && chart.hasPointerCapture(e.pointerId))positionCursor(e);};
chart.onlostpointercapture=()=>{cursor=null;};
window.addEventListener('pagehide',remember);
window.addEventListener('resize',resizeCharts);
$('listen').onclick=hearPulse;
$('transfer').addEventListener('click',event=>{
  const {cm,cause}=event.target.dataset;
  if(cm){
    const comments={4:'Cuatro centímetros corresponden al eco de 52 µs. El segundo tarda el doble; a la misma velocidad ha recorrido el doble de distancia tanto al ir como al volver.',8:'Sí. Si el primer eco vuelve desde 4 cm, el doble de tiempo en el mismo tejido corresponde a 8 cm. Los dos tiempos incluyen la ida y la vuelta.',16:'A 8 cm de profundidad, el sonido recorre 8 cm al ir y 8 cm al volver. Los 16 cm son el camino completo; el punto se dibuja a 8 cm de la sonda.'};
    $('case-result').textContent=comments[cm];
  }
  if(cause)$('cause-result').textContent=cause==='loss'?'Sí. Se pierde más energía tanto al ir como al volver. La fracción que se refleja al alcanzar la frontera sigue siendo la misma.':'La frontera sigue siendo la misma. Observa el porcentaje reflejado mientras mueves «Atenuación»: se mantiene, aunque llega menos energía a la sonda. Cambia ahora las impedancias y verás variar ese porcentaje.';

});
window.addEventListener('hashchange',()=>{remember();enter();$('title').scrollIntoView({block:'start'});});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();transport();}});
enter();
