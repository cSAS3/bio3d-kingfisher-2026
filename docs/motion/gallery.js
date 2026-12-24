'use strict';
(()=>{
const $=id=>document.getElementById(id),can=$('view'),T=THREE,clamp=(a,l,h)=>Math.min(h,Math.max(a,l)),query=new URL(location.href);
const modeBtns=[...document.querySelectorAll('[data-mode]')],angleBtns=[...document.querySelectorAll('[data-view]')];
const hints={rise:'横から止めて、翼を折り返すときに長い羽がどう重なるか見てみましょう。',level:'背側から翼を広げた姿と引いた姿を比べてみましょう。',hover:'水平飛行と比べると、嘴の向きと尾の開きはどう違いますか？',look:'頭を左右に向ける間、胸や足指はどう動いていますか？'};
let gl,cam,models,active,b,signal,look=false,duration,phase=0,max=1536,playing=false,auto=false,last=0,az=63,alt=14,zoom=1,dx=0,dy=0,visible=true;
const less=matchMedia('(prefers-reduced-motion: reduce)').matches;
function markSpin(v){auto=v;$('spin').setAttribute('aria-pressed',v);if(v)angleBtns.forEach(e=>e.setAttribute('aria-pressed',false))}
function play(v){playing=v;last=0;$('play').textContent=v?'一時停止':'再生'}
function reset(){az=63;alt=14;zoom=1;dx=dy=0;angleBtns.forEach(e=>e.setAttribute('aria-pressed',false));markSpin(false);draw()}
function draw(){
 if(!b)return;
 const w=can.clientWidth,h=can.clientHeight;if(!w||!h)return;
 const dpr=Math.min(devicePixelRatio||1,1.8);
 if(can.width!==Math.floor(w*dpr)||can.height!==Math.floor(h*dpr)){gl.setPixelRatio(dpr);gl.setSize(w,h,false)}
 const px=Math.max((look?.224:.292)/Math.max(100,w-74),(look?.168:.215)/Math.max(110,h-(w<570?91:68)))/zoom;
 cam.right=w*px/2;cam.left=-cam.right;cam.top=h*px/2;cam.bottom=-cam.top;
 cam.rotation.set(-alt*Math.PI/180,az*Math.PI/180,0,'YXZ');
 cam.position.set(-dx*px,(dy+(w<570?0:18))*px,1).applyQuaternion(cam.quaternion).add(new T.Vector3(0,look?.008:.004,.011));
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
 const t=duration*phase/max;b.set(active.clip,t);gl.render(b.scene,cam);
 $('pos').value=Math.round(phase);$('stamp').value=look?t.toFixed(2)+' / 6 秒':Math.min(4,1+Math.floor(phase/384))+'/4拍　'+(t*1000).toFixed(1)+' ms';
}
function frame(now){
 if(b&&visible&&!document.hidden&&(playing||auto)){
  const dt=last?Math.min(.15,(now-last)/1000):0;last=now;
  if(playing)phase=(phase+dt*max*Number($('speed').value)/duration)%max;
  if(auto)az=(az+dt*13)%360;
  draw();
 }else last=0;
 requestAnimationFrame(frame)
}
function seek(n){play(false);markSpin(false);phase=clamp(n,0,max);draw()}
function step(dir){const d=look?1:4;seek((dir>0?Math.floor(phase/d)+1:Math.ceil(phase/d)-1)*d)}
function fail(e){$('status').hidden=false;$('message').textContent=location.protocol==='file:'?'このフォルダーの外にある起動用ファイルから開いてください。':'3Dを表示できません。WebGL 2 対応のブラウザーと接続をご確認ください。';$('retry').hidden=false;console.error(e)}
async function change(m,first=false){
 signal?.abort();const controller=signal=new AbortController();play(false);markSpin(false);
 b?.dispose();b=null;gl.clear();active=m;look=m.id==='look';max=look?720:1536;phase=look?0:108;
 $('play').disabled=$('save').disabled=true;
 $('status').hidden=false;$('retry').hidden=true;$('message').textContent=m.title+' を読み込み中　約'+Math.round(m.bytes/1e6)+' MB';
 $('action').textContent=m.title;$('hint').textContent=hints[m.id];$('rev').textContent=m.rev;
 $('compare').href='lab/flight3d.html?motion='+m.id;
 for(const el of modeBtns)el.setAttribute('aria-pressed',el.dataset.mode===m.id);
 $('speed').replaceChildren(...(look?[.125,.25,.5,1,2]:[1/64,1/32,1/16,1/8,1/4,1]).map(r=>new Option(r===1?'等速':r===2?'2 倍速':'1/'+1/r+' 倍速',r,r===m.rate,r===m.rate)));
 $('pos').max=max;$('poses').replaceChildren();
 for(const [label,at] of (look?[['正面',0],['右',168],['下',324],['左',432]]:[['上端',0],['展開',m.id==='rise'?113:108],['下端',192],['戻し',288]])){
  const btn=document.createElement('button');btn.textContent=label;btn.onclick=()=>seek(look?at:Math.min(3,Math.floor(phase/384))*384+at);$('poses').append(btn)
 }

 if(!first){query.searchParams.set('motion',m.id);history.replaceState(null,'',query)}
 reset();
 try{
  const res=await fetch('motion/'+m.file,{signal:controller.signal});if(!res.ok)throw Error('HTTP '+res.status);
  const bytes=new Uint8Array(await res.arrayBuffer());if(bytes.length!==m.bytes)throw Error('File size mismatch');
  if(signal!==controller)return;
  const model=await bird(T,bytes,async(data,type)=>{
   const url=URL.createObjectURL(new Blob([data],{type}));try{return await new T.TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
  });
  if(controller!==signal){model.dispose();return}
  duration=model.clips[m.clip].duration;b=model;
  $('status').hidden=true;$('play').disabled=$('save').disabled=false;
  play(!less);markSpin(!less&&first);draw()
 }catch(e){if(signal===controller)fail(e)}
}
$('retry').onclick=()=>location.reload();
$('play').onclick=()=>{if(playing)markSpin(false);play(!playing);draw()};
$('spin').onclick=()=>markSpin(!auto);$('pos').oninput=e=>seek(+e.target.value);
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await $('experience').requestFullscreen()};
function mag(v){zoom=clamp(v*zoom,.45,7);draw()}
$('plus').onclick=()=>mag(1.25);$('minus').onclick=()=>mag(.8);$('reset').onclick=reset;
for(const e of angleBtns)e.onclick=()=>{markSpin(false);[az,alt]=e.dataset.view.split(',').map(Number);dx=dy=0;angleBtns.forEach(x=>x.setAttribute('aria-pressed',e===x));draw()};
can.ondblclick=reset;can.onwheel=e=>{e.preventDefault();markSpin(false);mag(Math.exp(-e.deltaY*.0013))};
const pts=new Map(),dist=()=>{const [p,q]=pts.values();return Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY)};
can.onpointerdown=e=>{can.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);markSpin(false)};
can.onpointerup=can.onpointercancel=can.onlostpointercapture=e=>pts.delete(e.pointerId);
can.onpointermove=e=>{
 const p=pts.get(e.pointerId);if(!p)return;
 const x=e.clientX-p.clientX,y=e.clientY-p.clientY,prev=pts.size===2?dist():0;pts.set(e.pointerId,e);
 if(prev){dx+=x/2;dy+=y/2;mag(dist()/prev)}
 else if(e.shiftKey){dx+=x;dy+=y}
 else{az-=x*.38;alt=clamp(alt+y*.38,-90,90);angleBtns.forEach(a=>a.setAttribute('aria-pressed',false))}
 draw()
};
can.onkeydown=e=>{if(['Space','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();if(e.code==='Space')$('play').click();else step(e.code==='ArrowRight'?1:-1)}};
$('save').onclick=()=>{if(!b)return;seek(phase);const link=document.createElement('a');link.download=active.clip+'-'+Math.round(phase)+'.png';link.href=can.toDataURL('image/png');link.click()};
new ResizeObserver(draw).observe(can);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=0}).observe(can);
(async()=>{
 gl=new T.WebGLRenderer({canvas:can,alpha:true,antialias:true,preserveDrawingBuffer:true});gl.toneMapping=T.NeutralToneMapping;
 cam=new T.OrthographicCamera(-1,1,1,-1,.01,4);
 models=await (await fetch('motion/models.json')).json();
 for(const btn of modeBtns)btn.onclick=()=>{const m=models.find(x=>x.id===btn.dataset.mode);if(m!==active)change(m)};
 requestAnimationFrame(frame);
 await change(models.find(m=>m.id===query.searchParams.get('motion'))||models[0],true)
})().catch(fail)
})();
