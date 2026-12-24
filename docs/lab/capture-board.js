/* One comparison sheet, shared by the two viewers on this browser. No uploads. */
(() => {
  "use strict";
  const mount=document.querySelector("main");if(!mount)return;
  const FMT="bio3d-capture-figure/1", DB="bio3d-lab-figures-v1", STORE="figures",W=720,H=520;
  const shell=document.createElement("section");shell.id="capture-board";shell.tabIndex=-1;
  const before=document.querySelector("#evidence-tools");if(before)before.before(shell);else mount.append(shell);
  shell.innerHTML=`
    <h2>比較図を作る</h2>
    <p data-empty>上の画面で向きや瞬間を選んで比較図を作ると、ここで印やメモを付けられます。</p>
    <div class="cb-library"><label>このブラウザーにある比較図<select data-shelf><option value="">図を選ぶ</option></select></label><button type="button" data-open>選んだ図を開く</button></div>
    <div data-editor hidden>
      <label>図のタイトル <input data-title maxlength="100" placeholder="例：後ろから見ると模様の境目はどう見える？"></label>
      <div class="cb-actions"><button type="button" data-photo>別の実写写真を選ぶ</button><button type="button" data-framing>写真の元の構図を見る</button><button type="button" data-model>モデルに戻って別の向きを試す</button></div>
      <div class="cb-tools" role="group" aria-label="図に付ける印"><b>印の種類</b><button type="button" data-tool="ring" aria-pressed="true">丸</button><button type="button" data-tool="rect" aria-pressed="false">四角枠</button><button type="button" data-tool="arrow" aria-pressed="false">矢印</button><button type="button" data-undo>最後の印を戻す</button></div>
      <p class="cb-note" data-how>印を付けたいところを押してください。</p>
      <div class="cb-pair"><figure><figcaption data-plabel>実写写真</figcaption><canvas data-side="photo" width="720" height="520" tabindex="0" aria-label="左の実写に印を付ける"></canvas></figure>
      <figure data-model-panel><figcaption data-mlabel>モデルから選んだ画像</figcaption><div data-live-slot hidden></div><canvas data-side="model" width="720" height="520" tabindex="0" aria-label="右のモデル画像に印を付ける"></canvas>
      <div data-live-actions hidden><button type="button" data-live-open>この場で3Dを動かす</button><div data-live-decide hidden><button type="button" class="cb-primary" data-live-use>この瞬間を比較図に使う</button><button type="button" data-live-cancel>変更せず戻る</button></div><p data-live-help class="cb-note"></p></div></figure></div>
      <p class="cb-note" data-pose></p><p class="cb-note" data-credit></p>
      <label>見つけたこと・まだ分からないこと <textarea data-note rows="2" maxlength="1200" placeholder="後で書き足せます。"></textarea></label>
      <div class="cb-actions"><button type="button" data-png class="cb-primary">印とメモを入れた比較図をPNGで保存</button><button type="button" data-copy>この図を複製して試す</button></div>
    </div>
    <div class="cb-actions"><button type="button" data-project-png>保存したPNGを発表表示</button><span class="cb-note">複数選ぶとファイル名順。左右キーで送り、Escで閉じます。</span></div>
    <details><summary>別のPCで編集を続ける・図を整理する</summary><p>この比較図はこのブラウザーに保存されます。観察スタジオのメモとは別です。他のPCで続けるには、下の編集用ファイルを持っていってください。記録を外部へ送信する機能はありません。</p>
    <button type="button" data-export disabled>この比較図の編集用ファイルを保存</button><label>比較図の編集用ファイルを開く<input type="file" data-import accept=".json,application/json"></label><button type="button" data-delete disabled>開いている図をこのブラウザーから削除</button></details>
    <p data-status role="status" aria-live="polite"></p>`;
  const $=q=>shell.querySelector(q), $$=q=>[...shell.querySelectorAll(q)], status=s=>$("[data-status]").textContent=s;
  const id=()=>crypto.randomUUID(), now=()=>Date.now();let current=null,photo=null,imgs={},edition=0,tool="ring",gesture=null,busy=false;
  const rows=new Map(),versions=new Map(),pending=new Map();let db=null,chain=Promise.resolve();
  let live=false,liveEpoch=0;
  const inlineAvailable=()=>!!document.getElementById("motion-stage")&&!!window.bio3dLiveMotion;
  function cleanView(v){
    if(!v||typeof v.clip!=="string"||v.clip.length>100||!["time","theta","phi","radius","fov"].every(k=>Number.isFinite(v[k]))||v.time<0||v.radius<=0||v.fov<=0||!v.target||!["x","y","z"].every(k=>Number.isFinite(v.target[k])))return null;
    const {clip,time,theta,phi,radius,fov,target:{x,y,z}}=v;const out={clip,time,theta,phi,radius,fov,target:{x,y,z}};
    if(v.modelId!=null){
      if(!["rise","level","hover","look"].includes(v.modelId)||!/^[a-f0-9]{64}$/.test(v.modelSha256))throw Error("モデルの情報を確認できません。");
      Object.assign(out,{modelId:v.modelId,modelSha256:v.modelSha256,speed:[1/64,1/32,.0625,.125,.25,.5,1].includes(v.speed)?v.speed:1});
    }
    return out;
  }
  function showLive(){
    const motion=current?.kind==="motion",available=inlineAvailable();
    $("[data-live-actions]").hidden=!motion;$("[data-live-open]").hidden=live;$("[data-live-decide]").hidden=!live;
    $("[data-model-panel]").classList.toggle("cb-live-on",live);$("[data-live-slot]").hidden=!live;
    $('[data-side="model"]').hidden=live;$("[data-model]").hidden=motion;
    $("[data-live-open]").textContent=available?"この場で3Dを動かす":"動くモデルの画面でこの図を開く";
    $("[data-live-help]").textContent=live?"左の実写と見比べて、右の3Dをドラッグ・拡大・再生できます。採用するまでモデルの画像は変わりません。":"";
    if(live)$("[data-mlabel]").textContent="動くモデル：向きと動きを試す";
    for(const q of ["[data-copy]","[data-png]","[data-export]","[data-delete]","[data-import]"])$(q).disabled=live||(!current&&q!=="[data-import]");
  }
  function leaveLive(){
    if(!live)return;++liveEpoch;
    try{window.bio3dLiveMotion?.unmount();}finally{live=false;$("[data-live-slot]").replaceChildren();showLive();}
  }
  // Pre-R19 files and existing browser entries always used the original static model.
  const modelName=r=>r.staticModel==="r19"?"R19":"R2O";
  const modelCredit=r=>r.staticModel==="r19"
    ?"静止3D R19：新谷正嶺 ／ R2Oを参考に再制作。隠れた形は推定。自作部分 CC BY 4.0 https://creativecommons.org/licenses/by/4.0/"
    :"静止3D R2O：新谷正嶺（Seine A. Shintani）／ CC BY 4.0　https://creativecommons.org/licenses/by/4.0/";
  function shelf(){
    const s=$("[data-shelf]"),prior=s.value;s.replaceChildren(new Option("図を選ぶ",""));
    for(const r of [...rows.values()].sort((a,b)=>b.created-a.created))s.add(new Option((r.kind==="static"?modelName(r)+"　":"")+(r.title.trim()||r.label)+" ／ "+r.photoId+"・"+new Date(r.created).toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit"}),r.id));
    s.value=current?.id||prior;$("[data-open]").disabled=!rows.size;
  }
  const ready=new Promise(resolve=>{try{
    const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:"id"});
    req.onsuccess=()=>{db=req.result;db.onversionchange=()=>{db.close();db=null;};const q=db.transaction(STORE).objectStore(STORE).getAll();
      q.onsuccess=()=>{for(const v of q.result){rows.set(v.id,v);versions.set(v.id,v.rev||0);}shelf();resolve();};q.onerror=()=>{db=null;resolve();};};
    req.onerror=req.onblocked=()=>resolve();
  }catch{resolve();}});
  const localOnly="このブラウザーには保存できません。閉じる前に編集用ファイルを保存してください。";
  function save(r){
    r.updated=now();rows.set(r.id,r);shelf();pending.set(r.id,{...r,marks:r.marks.map(m=>({...m}))});
    if(!db){status(localOnly);return Promise.resolve();}
    status("このブラウザーに保存中…");
    chain=chain.then(async()=>{const v=pending.get(r.id);if(!v)return;pending.delete(r.id);
      await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite"),st=tx.objectStore(STORE),read=st.get(v.id),base=versions.get(v.id)||0;let conflict=false;
        read.onsuccess=()=>{if((read.result?.rev||0)!==base){conflict=true;tx.abort();return;}v.rev=base+1;st.put(v);};
        tx.oncomplete=()=>{versions.set(v.id,v.rev);if(current?.id===v.id&&!pending.has(v.id))status("このブラウザーに保存済み。あとから印やメモを編集できます。");resolve();};
        tx.onabort=tx.onerror=()=>reject(Error(conflict?"別のタブでこの図が変更されました。上書きはしていません。「この図を複製して試す」で今の編集を別の図に残せます。":localOnly));});
    }).catch(e=>status(e.message||localOnly));return chain;
  }
  function photoAPI(){if(!window.bio3dCC0)throw Error("写真一覧をまだ開けません。ページを読み直してください。");return window.bio3dCC0;}
  const load=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error("画像を開けませんでした。写真かモデルを選び直してください。"));i.src=src;});
  const normal=(n,a,b)=>Math.max(a,Math.min(b,n));
  // Focus coordinates and marks share the original, fitted 720×520 canvas. A
  // change of viewport never rewrites marks, including marks outside the crop.
  const focusLevels=[1,1.5,2,3,4,6];let focusPicking=null;
  const focusHome=()=>({x:.5,y:.5,z:1});
  function focusGet(row,side){return row?.focus?.[side]||focusHome();}
  function focusClean(raw){const out={};if(raw==null)return out;
    if(typeof raw!=="object"||Array.isArray(raw))throw Error("拡大範囲を読み込めません。");
    for(const side of ["photo","model"]){const f=raw[side];if(f==null)continue;
      if(![f.x,f.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||!focusLevels.includes(f.z))throw Error("拡大範囲を読み込めません。");
      out[side]=f.z===1?focusHome():{x:f.x,y:f.y,z:f.z};}return out;}
  function focusReset(row,side){row.focus={...row.focus,[side]:focusHome()};if(focusPicking?.side===side)focusPicking=null;}
  function focusPoint(side,x,y,inverse=false){const f=focusGet(current,side);
    return inverse?[(x-.5)/f.z+f.x,(y-.5)/f.z+f.y]:[(x-f.x)*f.z+.5,(y-f.y)*f.z+.5];}
  function focusMark(m,inverse=false){const [x,y]=focusPoint(m.side,m.x,m.y,inverse),[u,v]=focusPoint(m.side,m.u,m.v,inverse);
    return {...m,x,y,u,v};}
  function focusSuffix(side){const f=focusGet(current,side);return f.z>1?` ／ 部分拡大 ${f.z}倍`:'';}
  function focusControls(){for(const panel of $$('[data-focus-panel]')){const side=panel.dataset.focusPanel,f=focusGet(current,side),pick=focusPicking?.side===side;
    panel.querySelector('[data-focus-point]').setAttribute('aria-pressed',String(pick));
    panel.querySelector('[data-focus-point]').textContent=pick?'中心選びをやめる':'場所を指定して拡大';
    panel.querySelector('[data-focus-less]').disabled=f.z===1;panel.querySelector('[data-focus-more]').disabled=f.z===focusLevels.at(-1);panel.querySelector('[data-focus-reset]').disabled=f.z===1;
    panel.querySelector('[data-focus-scale]').textContent=f.z+'倍';panel.querySelector('[data-focus-hint]').hidden=!pick;
    const canvas=$('[data-side="'+side+'"]');canvas.classList.toggle('cb-choosing-center',pick);
  }}
  function focusSelect(side,x,y,z){if(!current)return;current.focus={...current.focus,[side]:z===1?focusHome():{x:normal(x,0,1),y:normal(y,0,1),z}};
    focusPicking=null;gesture=null;refresh();save(current);}
  function focusLeave(){const side=focusPicking?.side;if(!side)return;focusPicking=null;focusControls();draw(side);}
  function focusUsePoint(side,x,y){const p=focusPoint(side,x,y,true),f=focusGet(current,side);
    focusSelect(side,p[0],p[1],f.z===1?2:f.z);}
  for(const side of ['photo','model']){
    const c=$('[data-side="'+side+'"]'),panel=document.createElement('div');panel.className='cb-focus';panel.dataset.focusPanel=side;
    const name=side==='photo'?'実写':'モデル画像';panel.setAttribute('role','group');panel.setAttribute('aria-label',name+'の部分拡大');
    panel.innerHTML=`<button type="button" data-focus-point aria-pressed="false">場所を指定して拡大</button><div class="cb-focus-step"><button type="button" data-focus-less aria-label="${name}を縮小">−</button><output data-focus-scale>1倍</output><button type="button" data-focus-more aria-label="${name}を拡大">＋</button><button type="button" data-focus-reset>全体に戻す</button></div><p class="cb-note" data-focus-hint id="cb-focus-${side}" hidden>中心にしたい場所をクリック／タップ。キーボードは矢印で照準を移動し、Enterで決定、Escで取り消し。</p>`;
    c.after(panel);c.setAttribute('aria-describedby','cb-focus-'+side);
    panel.querySelector('[data-focus-point]').onclick=()=>{if(!current)return;const old=focusPicking?.side;
      focusPicking=old===side?null:{side,x:.5,y:.5};gesture=null;focusControls();if(old)draw(old);draw(side);
      if(focusPicking)c.focus({preventScroll:true});};
    for(const [selector,step] of [['[data-focus-less]',-1],['[data-focus-more]',1]])panel.querySelector(selector).onclick=()=>{const f=focusGet(current,side),i=normal(focusLevels.indexOf(f.z)+step,0,focusLevels.length-1);focusSelect(side,f.x,f.y,focusLevels[i]);};
    panel.querySelector('[data-focus-reset]').onclick=()=>focusSelect(side,.5,.5,1);
    c.addEventListener('pointerdown',e=>{if(focusPicking?.side!==side||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();const r=c.getBoundingClientRect();focusUsePoint(side,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);},true);
    c.addEventListener('keydown',e=>{if(focusPicking?.side!==side)return;const p=focusPicking,dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!dir&&!['Enter',' ','Escape'].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();
      if(dir){const step=e.shiftKey?.1:.02;p.x=normal(p.x+dir[0]*step,0,1);p.y=normal(p.y+dir[1]*step,0,1);draw(side);}else if(e.key==='Escape'){focusPicking=null;focusControls();draw(side);}else focusUsePoint(side,p.x,p.y);},true);
  }
  function focusCursor(ctx,side){if(focusPicking?.side!==side)return;const {x,y}=focusPicking;ctx.save();ctx.beginPath();ctx.moveTo(W*x-14,H*y);ctx.lineTo(W*x+14,H*y);ctx.moveTo(W*x,H*y-14);ctx.lineTo(W*x,H*y+14);
    for(const [lw,col] of [[5,'white'],[2,'#104f43']]){ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.stroke();}ctx.restore();}
  function validImage(s){return typeof s==="string"&&s.length<=4_000_000&&/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(s);}
  function validMark(m){return m&&["photo","model"].includes(m.side)&&["ring","rect","arrow"].includes(m.tool)&&["x","y","u","v"].every(k=>Number.isFinite(m[k])&&m[k]>=0&&m[k]<=1);}
  function drawMark(ctx,m){
    let x=m.x*W,y=m.y*H,u=m.u*W,v=m.v*H;
    function path(){ctx.beginPath();if(m.tool==="ring")ctx.arc(x,y,20,0,2*Math.PI);
      else if(m.tool==="rect")ctx.rect(x,y,u-x,v-y);
      else{const a=Math.atan2(v-y,u-x);ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineTo(u-16*Math.cos(a-.48),v-16*Math.sin(a-.48));ctx.moveTo(u,v);ctx.lineTo(u-16*Math.cos(a+.48),v-16*Math.sin(a+.48));}}
    ctx.save();ctx.lineCap="round";ctx.lineJoin="round";for(const [width,color] of [[8,"white"],[4,"#a43813"]]){ctx.lineWidth=width;ctx.strokeStyle=color;path();ctx.stroke();}ctx.restore();
  }
  function draw(side){
    const c=$('[data-side="'+side+'"]'),ctx=c.getContext("2d"),img=imgs[side];ctx.fillStyle="#edf2ee";ctx.fillRect(0,0,W,H);
    if(!img)return;const s=Math.min(W/img.naturalWidth,H/img.naturalHeight),f=focusGet(current,side);
    const [a,b]=focusPoint(side,(1-img.naturalWidth*s/W)/2,(1-img.naturalHeight*s/H)/2);
    ctx.drawImage(img,a*W,b*H,img.naturalWidth*s*f.z,img.naturalHeight*s*f.z);
    for(const m of current?.marks||[])if(m.side===side)drawMark(ctx,focusMark(m));if(gesture?.side===side)drawMark(ctx,gesture);focusCursor(ctx,side);
  }
  function refresh(){if(!current)return;
    focusControls();
    $("[data-plabel]").textContent="実写："+(photo?.label||current.photoId)+(photo?.video?"":current.framing==="crop"?"（鳥を拡大）":"（元の構図）");
    $("[data-framing]").textContent=current.framing==="crop"?"写真の元の構図を見る":"写真のカワセミを拡大する";
    $("[data-mlabel]").textContent=current.kind==="motion"?"動くモデル：止めた瞬間":"静止3D "+modelName(current)+"：選んだ向き";
    $("[data-pose]").textContent=current.label+" ｜ "+current.pose;
    $("[data-framing]").hidden=!!photo?.video;
    $("[data-credit]").textContent=(photo?.video?"実写動画：":"写真：")+(photo?.credit||"")+"　"+(photo?.sourceUrl||"")+(current.kind==="static"?"　"+modelCredit(current):current.view?.modelId?"　"+window.bio3dMedia.modelCredit(current.view):"");
    $("[data-title]").value=current.title;$("[data-note]").value=current.note;$("[data-undo]").disabled=!current.marks.length;
    draw("photo");draw("model");shelf();showLive();
  }
  async function activate(r,add=false,presetPhoto=null,plateFocus=null,plateMarks=[]){const seq=++edition;
    if(r.view?.modelId){
      const model=(await window.bio3dMedia.catalog()).models.find(p=>p.id===r.view.modelId);
      if(!model||model.name!==r.view.clip||model.sha256!==r.view.modelSha256)throw Error("同じ版の3Dモデルがありません。保存済みのPNGを開いてください。");
    }
    const chosen=presetPhoto||await window.bio3dMedia.resolve(r.photoId,r.media);if(!chosen)throw Error("この写真を一覧で確認できませんでした。");
    const [p,m]=await Promise.all([load(r.framing==="crop"?chosen.previewSrc:chosen.src),load(r.image)]);if(seq!==edition)return;
    if(m.naturalWidth<2||m.naturalHeight<2||m.naturalWidth*m.naturalHeight>16000000)throw Error("モデルの画像サイズを確認してください。");
    // The starting SVG fits its image in a 1000×760 plate. Convert its chosen
    // point through intrinsic pixels into the comparison canvas (720×520).
    if(chosen.media)r.media=chosen.media;
    if(plateFocus||plateMarks.length)for(const [side,img] of [["photo",p],["model",m]]){
      const f=plateFocus?.[side];
      const fit0=Math.min(1000/img.naturalWidth,760/img.naturalHeight),fit1=Math.min(W/img.naturalWidth,H/img.naturalHeight);
      for(const point of plateMarks.filter(p=>p.side===side)){
        const x=normal(.5+(point.x-.5)*1000*fit1/fit0/W,0,1),y=normal(.5+(point.y-.5)*760*fit1/fit0/H,0,1);
        const mark={side,tool:"ring",x,y,u:x,v:y};if(validMark(mark))r.marks.push(mark);
      }
      if(!f||!Number.isFinite(f.x)||!Number.isFinite(f.y))continue;
      const x=.5+(f.x-.5)*1000*fit1/fit0/W,y=.5+(f.y-.5)*760*fit1/fit0/H;
      r.focus={...r.focus,[side]:{x:normal(x,0,1),y:normal(y,0,1),z:2}};
    }
    leaveLive();photo=chosen;current=r;imgs={photo:p,model:m};gesture=null;focusPicking=null;
    $("[data-empty]").hidden=true;$("[data-editor]").hidden=false;refresh();if(add)await save(r);else status("保存した比較図を開きました。");
    shell.focus({preventScroll:true});shell.scrollIntoView({block:"start"});
  }
  window.bio3dCaptureBoard={showSaved(){shell.scrollIntoView({block:"start"});$("[data-shelf]").focus({preventScroll:true});},async openCapture({image,kind,staticModel="r2o",label,pose,photoHint,view,plateFocus,plateMarks,real,framing}){
    await ready;if(!validImage(image)||!["static","motion"].includes(kind))throw Error("この向きの画像を取り込めませんでした。別の倍率で試してください。");
    const picked=real||await photoAPI().get(photoHint||"R01");if(!picked)throw Error("比較する写真を読み込めませんでした。");
    await activate({id:id(),image,kind,staticModel:kind==="static"?staticModel:undefined,label:String(label||"カワセミのモデル").slice(0,120),pose:String(pose||"").slice(0,350),view:cleanView(view),photoId:picked.id,framing:framing==="full"||picked.video?"full":"crop",title:"",note:"",marks:[],created:now()},true,picked,plateFocus,plateMarks);
  }};
  const run=(el,fn)=>el.addEventListener("click",async()=>{if(busy)return;busy=true;try{await fn();}catch(e){status(e.message||"操作できませんでした。");}finally{busy=false;}});
  run($("[data-live-open]"),async()=>{
    if(!current||current.kind!=="motion")return;
    if(!inlineAvailable()){
      if(!document.getElementById("motion-stage")){await chain;location.href="flight3d.html#figure="+encodeURIComponent(current.id);return;}
      throw Error("動くモデルをまだ開けません。ページを再読み込みしてください。");
    }
    const row=current,epoch=++liveEpoch;live=true;if(focusPicking?.side==="model")focusPicking=null;showLive();
    try{await window.bio3dLiveMotion.mount($("[data-live-slot]"),cleanView(row.view)||{pose:row.pose});
      if(epoch!==liveEpoch||current!==row)return;
      status("実写と並べたまま、動きと向きを試せます。");
    }catch(e){if(epoch===liveEpoch){leaveLive();refresh();}throw e;}
  });
  run($("[data-live-cancel]"),async()=>{leaveLive();refresh();status("元の比較図に戻りました。");$("[data-live-open]").focus({preventScroll:true});});
  run($("[data-live-use]"),async()=>{
    if(!live||!current)return;const row=current,epoch=liveEpoch;
    const shot=await window.bio3dLiveMotion.snapshot();
    if(epoch!==liveEpoch||current!==row)return;
    if(!shot||!validImage(shot.image)||!cleanView(shot.view))throw Error("瞬間を取り込めませんでした。元の比較図はそのままです。");
    const image=await load(shot.image);if(epoch!==liveEpoch||current!==row)return;
    const fork=row.marks.some(m=>m.side==="model");
    const next={...row,image:shot.image,label:String(shot.label).slice(0,120),pose:String(shot.pose).slice(0,350),view:cleanView(shot.view),
      marks:row.marks.filter(m=>m.side!=="model").map(m=>({...m})),...(fork?{id:id(),created:now(),rev:0}:{})};
    focusReset(next,"model");leaveLive();current=next;imgs.model=image;gesture=null;refresh();await save(next);
    if(fork&&db)status("別の図として保存しました。元の図とその印は一覧に残っています。写真側の印とメモは引き継ぎました。");
    $("[data-live-open]").focus({preventScroll:true});
  });
  run($("[data-open]"),async()=>{await ready;const r=rows.get($("[data-shelf]").value);if(r)await activate(r);else status("開きたい図を一覧から選んでください。");});
  run($("[data-photo]"),async()=>{const row=current;const next=await photoAPI().choose(row.photoId);if(!next||current!==row||next.id===row.photoId)return;
    const img=await load(row.framing==="crop"?next.previewSrc:next.src);if(current!==row)return;
    if(row.marks.some(m=>m.side==="photo")&&!confirm("写真を替えると、左の写真に付けた印だけを消します。右のモデルの印とメモは残ります。写真を替えますか？"))return;
    row.photoId=next.id;delete row.media;row.marks=row.marks.filter(m=>m.side!=="photo");focusReset(row,'photo');photo=next;imgs.photo=img;refresh();await save(row);});
  run($("[data-framing]"),async()=>{const row=current;if(!row)return;const mode=row.framing==="crop"?"full":"crop";
    const img=await load(mode==="crop"?photo.previewSrc:photo.src);if(current!==row)return;
    if(row.marks.some(m=>m.side==="photo")&&!confirm("表示範囲を変えると、左の印の位置がずれるため、左の印だけを外します。切り替えますか？"))return;
    row.framing=mode;row.marks=row.marks.filter(m=>m.side!=="photo");focusReset(row,'photo');imgs.photo=img;refresh();await save(row);});
  for(const key of ["title","note"])$("[data-"+key+"]").oninput=e=>{if(current){current[key]=e.target.value;save(current);}};
  for(const b of $$("[data-tool]"))b.onclick=()=>{focusLeave();tool=b.dataset.tool;for(const x of $$("[data-tool]"))x.setAttribute("aria-pressed",String(x===b));$("[data-how]").textContent=tool==="ring"?"印を付けたいところを押してください。":"枠の対角、または矢印の始点から終点へドラッグしてください。";};
  function add(m){if(!current||!validMark(m))return;if(current.marks.length>=120){status("1枚の図の印は120個までです。必要なら複製できます。");return;}
    const anchored=focusMark(m,true);if(!validMark(anchored)){draw(m.side);status('図の範囲内に印を付けてください。');return;}
    current.marks.push(anchored);draw(m.side);$("[data-undo]").disabled=false;save(current);}
  for(const c of $$("canvas[data-side]")){
    const side=c.dataset.side,pos=e=>{const r=c.getBoundingClientRect();return [normal((e.clientX-r.left)/r.width,0,1),normal((e.clientY-r.top)/r.height,0,1)];};
    let pointer=null,keyboard=[.5,.5],start=null;
    c.onpointerdown=e=>{if(!current||pointer!==null||e.button!==0)return;pointer=e.pointerId;const [x,y]=pos(e);gesture={side,tool,x,y,u:x,v:y};c.setPointerCapture(pointer);draw(side);};
    c.onpointermove=e=>{if(e.pointerId===pointer&&gesture){[gesture.u,gesture.v]=pos(e);draw(side);}};
    c.onpointerup=e=>{if(e.pointerId!==pointer||!gesture)return;const g=gesture;[g.u,g.v]=pos(e);pointer=null;gesture=null;if(g.tool!=="ring"&&Math.hypot((g.u-g.x)*W,(g.v-g.y)*H)<5){draw(side);status("始点から少し離れた位置までドラッグしてください。");return;}add(g);};
    c.onpointercancel=()=>{gesture=null;pointer=null;draw(side);};
    c.onkeydown=e=>{const move={ArrowLeft:[-.025,0],ArrowRight:[.025,0],ArrowUp:[0,-.025],ArrowDown:[0,.025]}[e.key];
      if(move){e.preventDefault();keyboard=[normal(keyboard[0]+move[0],0,1),normal(keyboard[1]+move[1],0,1)];gesture={side,tool:start?tool:"ring",x:start?.[0]??keyboard[0],y:start?.[1]??keyboard[1],u:keyboard[0],v:keyboard[1]};draw(side);}
      if(e.key==="Enter"){e.preventDefault();if(tool!=="ring"&&!start){start=[...keyboard];status("矢印キーで終点を選び、Enterで確定します。");return;}
        gesture=null;add({side,tool,x:start?.[0]??keyboard[0],y:start?.[1]??keyboard[1],u:keyboard[0],v:keyboard[1]});start=null;}};
    c.onblur=()=>{if(pointer===null){if(gesture?.side===side)gesture=null;start=null;draw(side);}};
    c.title="クリックまたはドラッグ。キーボードは矢印キーで移動し、Enterで印を付けます。";
  }
  $("[data-undo]").onclick=()=>{if(!current?.marks.length)return;current.marks.pop();refresh();save(current);};
  run($("[data-copy]"),async()=>{if(current)await activate({...current,id:id(),title:(current.title?current.title+"（別案）":"別の見方").slice(0,100),marks:current.marks.map(m=>({...m})),created:now()},true,photo);});
  $("[data-model]").onclick=async()=>{if(!current)return;const there=current.kind==="motion"?"flight3d.html":"./";
    const dest=document.getElementById(current.kind==="motion"?"motion-stage":"static-stage");
    if(!dest){location.href=there;return;}
    if(current.kind==="static"&&window.bio3dReturnStatic){
      await window.bio3dReturnStatic(current.staticModel||"r2o",current.photoId);
      return;
    }
    if(dest.hidden)document.getElementById("static-toggle")?.click();
    dest.scrollIntoView({block:"center"});};
  function download(blob,name){const a=document.createElement("a"),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),8000);}
  function filename(){return (current.title||"カワセミ比較図").replace(/[<>:"/\\|?*\u0000-\u001f]/g,"_").slice(0,48)+"_"+current.photoId+(current.kind==="static"?"_"+modelName(current):current.view?.modelId?"_"+current.view.modelId:"");}
  function wrapped(ctx,str,max){const arr=[];for(const para of str.split("\n")){let line="";for(const ch of para){if(line&&ctx.measureText(line+ch).width>max){arr.push(line);line="";}line+=ch;}arr.push(line);}return arr;}
  const renderPNG=async()=>{if(!current||live)throw Error("使う画像を確定してください。");focusLeave();gesture=null;draw("photo");draw("model");
    const ex=document.createElement("canvas");ex.width=1512;ex.height=800;const ctx=ex.getContext("2d"),font=s=>ctx.font=s+"px 'Yu Gothic',Meiryo,sans-serif";
    font(32);const title=wrapped(ctx,current.title||"カワセミの比較図",1464);font(23);const notes=wrapped(ctx,current.note,1464);font(18);
    const creditModel=current.kind==="static"?modelCredit(current):current.view?.modelId?window.bio3dMedia.modelCredit(current.view):"動くモデル：元ファイルにモデルの識別情報がありません。出典は作成元で確認してください。";
    const credits=wrapped(ctx,[current.label+" ｜ "+current.pose,(photo.video?"実写動画：":"実写写真：")+photo.credit.replace("　https://","\nhttps://")+"\n"+photo.sourceUrl,creditModel,"比較・トリミング・印・注記はこの図で追加。"].join("\n"),1464);
    const top=58+title.length*42;ex.height=top+H+48+notes.length*31+credits.length*26+24;
    ctx.fillStyle="white";ctx.fillRect(0,0,ex.width,ex.height);ctx.fillStyle="#143d36";font(32);title.forEach((s,i)=>ctx.fillText(s,24,42+i*42));
    font(21);ctx.fillText((photo.video?"動画  "+photo.label:"実写写真  "+photo.id+(current.framing==="crop"?" ／ 鳥を拡大":" ／ 元の構図"))+focusSuffix('photo'),24,top-9,718);ctx.fillText((current.kind==="motion"?"動くモデルから選んだ瞬間":"静止3D "+modelName(current)+"から選んだ向き")+focusSuffix('model'),768,top-9,718);
    ctx.drawImage($('[data-side="photo"]'),24,top);ctx.drawImage($('[data-side="model"]'),768,top);
    font(23);notes.forEach((s,i)=>ctx.fillText(s,24,top+H+36+i*31));font(18);ctx.fillStyle="#416356";credits.forEach((s,i)=>ctx.fillText(s,24,top+H+47+notes.length*31+i*26));
    const blob=await new Promise(r=>ex.toBlob(r,"image/png"));if(!blob)throw Error("画像を保存できませんでした。");return blob;};run($("[data-png]"),async()=>{const blob=await renderPNG();download(blob,filename()+".png");status("印・メモ・出典を入れたPNGを保存しました。図の下に出典が入っています。");});
  run($("[data-export]"),async()=>{if(!current)return;download(new Blob([JSON.stringify({format:FMT,figure:current})],{type:"application/json"}),filename()+".json");});
  $("[data-import]").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
    try{await ready;if(f.size>4500000)throw Error();const v=JSON.parse(await f.text()),r=v.figure;
      if(v.format!==FMT||!r||(r.staticModel!=null&&!["r2o","r19"].includes(r.staticModel))||!validImage(r.image)||!["static","motion"].includes(r.kind)||!Array.isArray(r.marks)||r.marks.length>120||!r.marks.every(validMark))throw Error();
      for(const [k,max] of Object.entries({title:100,note:1200,photoId:160,label:120,pose:350}))if(typeof r[k]!=="string"||r[k].length>max)throw Error();
      await activate({id:id(),created:now(),kind:r.kind,staticModel:r.kind==="static"?(r.staticModel||"r2o"):undefined,image:r.image,title:r.title,note:r.note,photoId:r.photoId,media:r.photoId.startsWith("r17-")?r.media:null,framing:r.framing==="crop"?"crop":"full",label:r.label,pose:r.pose,view:r.kind==="motion"?cleanView(r.view):null,focus:focusClean(r.focus),marks:r.marks.map(({side,tool,x,y,u,v})=>({side,tool,x,y,u,v}))},true);
    }catch{status("この比較図の編集用ファイルを読み込めません。作業中の図は変更していません。");}};
  run($("[data-delete]"),async()=>{if(!current||!confirm("このブラウザーから、この比較図だけを削除しますか？　必要なら先に編集用ファイルを保存してください。"))return;await chain;const key=current.id;
    if(db)await new Promise((resolve,reject)=>{const t=db.transaction(STORE,"readwrite");t.objectStore(STORE).delete(key);t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(Error("削除できませんでした。"));});
    rows.delete(key);versions.delete(key);current=null;gesture=null;imgs={};$("[data-empty]").hidden=false;$("[data-editor]").hidden=true;$("[data-export]").disabled=$("[data-delete]").disabled=true;shelf();status("選んだ図を削除しました。他の図は残っています。");});
  window.addEventListener("focus",async()=>{await ready;await chain;if(!db)return;
    const q=db.transaction(STORE).objectStore(STORE).getAll();q.onsuccess=()=>{const stored=new Set(q.result.map(v=>v.id));for(const key of rows.keys())if(key!==current?.id&&!stored.has(key))rows.delete(key);for(const r of q.result)if(r.id!==current?.id){rows.set(r.id,r);versions.set(r.id,r.rev||0);}shelf();};});
  // Projection is intentionally independent of IndexedDB and team accounts.
  // Keep only one decoded PNG at a time, never request a file from the network.
  const screen=document.createElement("dialog");
  screen.className="bio3d-projection";screen.setAttribute("aria-label","比較図の発表");
  screen.innerHTML=`<img alt="選んだ比較図"><div class="slide-tools">
    <button type="button" data-prev>← 前へ</button><span aria-live="polite"></span>
    <button type="button" data-next>次へ →</button><button type="button" data-close>閉じる</button>
    </div>`;
  document.body.append(screen);
  const filePicker=document.createElement("input");filePicker.type="file";filePicker.accept="image/png,.png";filePicker.multiple=true;filePicker.hidden=true;
  document.body.append(filePicker);
  let deck=[],position=0,projectionURL="";
  const slide=screen.querySelector("img"),counter=screen.querySelector("span");
  const unproject=()=>{slide.removeAttribute("src");if(projectionURL)URL.revokeObjectURL(projectionURL);projectionURL="";};
  function project(i){
    if(i<0||i>=deck.length)return;
    unproject();position=i;
    counter.textContent=(i+1)+" / "+deck.length;
    screen.querySelector("[data-prev]").disabled=i===0;
    screen.querySelector("[data-next]").disabled=i===deck.length-1;
    projectionURL=URL.createObjectURL(deck[i]);slide.src=projectionURL;
  }
  slide.onerror=()=>{if(screen.open)counter.textContent="この図を開けません";};
  screen.querySelector("[data-prev]").onclick=()=>project(position-1);
  screen.querySelector("[data-next]").onclick=()=>project(position+1);
  screen.querySelector("[data-close]").onclick=()=>screen.close();
  screen.onclose=()=>{deck=[];unproject();};
  document.addEventListener("keydown",e=>{
    if(!screen.open)return;
    if(["ArrowLeft","ArrowRight"].includes(e.key)){
      e.preventDefault();e.stopPropagation();project(position+(e.key==="ArrowLeft"?-1:1));
    }
  },true);
  document.querySelectorAll("[data-project-png]").forEach(button=>button.onclick=()=>filePicker.click());
  filePicker.onchange=async()=>{
    const files=[...filePicker.files];filePicker.value="";
    if(!files.length)return;
    try{
      if(files.length>30)throw Error("一度に選べる図は30枚までです。");
      for(const file of files){
        const data=new DataView(await file.slice(0,24).arrayBuffer());
        if(data.byteLength<24||data.getUint32(0)!==0x89504e47||data.getUint32(4)!==0x0d0a1a0a||
           data.getUint32(12)!==0x49484452||file.size>16000000||data.getUint32(16)*data.getUint32(20)>16000000)
          throw Error("比較図のPNGを選んでください。編集用ファイルは下の欄で開けます。");
      }
      deck=files.sort((a,b)=>a.name.localeCompare(b.name,"ja",{numeric:true}));
      screen.showModal();project(0);screen.querySelector("[data-close]").focus();
    }catch(e){status(e.message);$("[data-status]").scrollIntoView({block:"center"});}
  };
  shelf();
  if(document.getElementById("motion-stage")&&/^#figure=[\da-f-]{36}$/i.test(location.hash)){
    const key=location.hash.slice(8);ready.then(()=>{const row=rows.get(key);if(row)return activate(row);status("この図はこのブラウザーに見つかりません。編集用ファイルから開いてください。");}).catch(e=>status(e.message));
  }
})();
