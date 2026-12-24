// Real media and 3D keep independent clocks. Only a deliberate capture binds them.
(() => {
  "use strict";
  const $=id=>document.getElementById(id), media=window.bio3dMedia, film=$("real-video");
  let catalog, library=null, real=null, picked=null, full=false, refSeq=0, realReady=false, example=null;
  let seq=0, clipSeq=0, model=null, preset=null, url="", raf=0, taking=false, pending=null, inline=null, liveSeq=0;
  const say=s=>{$("motion-status").textContent=s;};
  const pair=()=>real&&catalog.pairs.get(real.id);
  const isFilm=()=>!!real?.fps;
  function explainPair(){
    if(!realReady)return;
    const caution=real?.age==="juvenile"?"実写の幼鳥と3Dの成鳥は年齢が異なります。":"";
    const note=real?.id==="vreturn"?"高速度撮影です。映像から実際の速さは分かりません。":
      isFilm()?"実写と3Dは別々に止めて、姿勢を比べましょう。":"";
    $("real-warn").textContent=[caution,note].filter(Boolean).join(" ");
    $("hint").textContent=(real?.note||"別の向きや別の実写でも同じ特徴が見えますか？").replaceAll("嘴","くちばし");
    const title=catalog.models.find(m=>m.id===pair()?.modelId)?.title;
    $("match").textContent=title?"実写に近い姿勢を試す（"+title+"）":"実写に近い姿勢を試す";
  }
  function enable(){
    const disabled=taking||!!inline||!model?.loaded||$("motion-controls").disabled;
    $("take-picture").disabled=disabled||!realReady||!model?.duration;
    $("match").disabled=disabled||!pair()||!realReady;
    $("match").hidden=!pair();
  }
  function filmClock(){
    if(!isFilm())return;
    const frame=media.frameAt(real,film.currentTime);
    $("film-time").textContent=(frame+1)+" / "+real.frameCount+" コマ";
    $("film-seek").value=frame;$("film-play").textContent=film.paused?"再生":"一時停止";
    if(!film.paused)filmAnimation=requestAnimationFrame(filmTick);
  }
  let filmAnimation=0;
  function filmTick(){cancelAnimationFrame(filmAnimation);filmClock();}
  for(const e of ["play","pause","ended","seeked"])film.addEventListener(e,filmTick);
  async function goFrame(n){
    if(!isFilm())return;
    const source=real;
    try{await media.seek(film,source,Math.max(0,Math.min(source.frameCount-1,n)));filmTick();}
    catch(e){if(real===source)$("real-warn").textContent=e.message;}
  }
  $("film-seek").oninput=e=>goFrame(+e.target.value);
  $("film-back").onclick=()=>goFrame(media.frameAt(real,film.currentTime)-1);
  $("film-next").onclick=()=>goFrame(media.frameAt(real,film.currentTime)+1);
  $("film-play").onclick=async()=>{try{if(film.paused)await film.play();else film.pause();}catch{$("real-warn").textContent="再生できませんでした。実写を選び直してください。";}};
  function showCrop(){
    $("real-photo").src=full?picked.src:picked.previewSrc;
    $("crop").textContent=full?"鳥を大きく見る":"元の構図を見る";
  }
  $("crop").onclick=()=>{if(picked){full=!full;showCrop();}};
  async function selectReal(id,external=null){
    const ticket=++refSeq;
    if(external)library=external;
    if(library&&library.id===id)external=library;
    film.pause();cancelAnimationFrame(filmAnimation);film.removeAttribute("src");film.load();
    real=external?null:catalog.items.get(id);picked=null;realReady=false;full=false;enable();
    $("real-select").value=id;
    const msg=$("real-error"),img=$("real-photo");
    msg.hidden=false;msg.textContent="実写を準備中…";
    film.hidden=img.hidden=$("crop").hidden=$("film-controls").hidden=true;
    for(const k of ["real-info","real-warn","source-detail","hint"])$(k).textContent="";
    const p=real;
    $("source-link").hidden=true;
    try{
      if(isFilm()){
        film.src="r17/"+p.src;film.preload="auto";
        await media.seek(film,p,p.focusFrame);
        if(ticket!==refSeq)return;
        $("film-seek").max=p.frameCount-1;filmTick();film.hidden=$("film-controls").hidden=false;
      }else{
        const chosen=external||await media.photo(p);
        if(ticket!==refSeq)return;
        picked=chosen;img.alt=p?.title||chosen.label;showCrop();await img.decode();
        if(ticket!==refSeq)return;
        img.hidden=$("crop").hidden=false;
      }
      msg.hidden=true;realReady=true;
      const age=({juvenile:"幼鳥",adult:"成鳥"})[p?.age]||"成鳥・幼鳥の別は未確認";
      $("real-info").textContent=p?[age,p.author,p.license].join(" ｜ "):picked.credit;
      $("source-link").href=p?"../credits/index.html#"+encodeURIComponent(p.id):"../credits/index.html#photos";
      $("source-link").hidden=false;
      explainPair();
      $("source-detail").textContent=p?[p.ageBasis,p.credit,p.sourceUrl].join("　"):picked.credit+"　"+picked.sourceUrl;

      $("videos").textContent=p?.fps?"写真を見る":"動画を見る";
    }catch(e){if(ticket===refSeq)msg.textContent="この実写を読み込めません。別の写真・動画を選んでください。";}
    enable();
  }
  $("real-select").onchange=e=>selectReal(e.target.value);
  $("videos").onclick=()=>selectReal(isFilm()?catalog.defaultPair:catalog.videos[0].id);
  $("more-photos").onclick=async()=>{
    const p=await window.bio3dCC0.choose(picked?.id);
    if(!p)return;
    $("real-select").querySelector("[data-library]")?.remove();
    const opt=new Option(p.label,p.id);opt.dataset.library="1";$("real-select").add(opt);
    await selectReal(p.id,p);
  };
  function clearModel(){
    detachInline(false);
    ++clipSeq; cancelAnimationFrame(raf); model?.pause(); model?.remove(); model=null;
    if(url) URL.revokeObjectURL(url); url=""; $("motion-controls").disabled=true;
    $("seek").value=0; $("play").textContent="再生"; $("time-display").textContent="0.000 秒";
    $("motion-stage").textContent="モデルは開いていません。";
  }
  function clock(){if(!model?.loaded)return;const t=model.currentTime||0,d=model.duration||0;
    // Some viewer builds clamp a one-shot clip without changing paused.
    if(!model.paused&&d>0&&t>=d-1e-7&&settings().loop===false){model.pause();return;}
    $("seek").value=t; $("time-display").textContent=t.toFixed(3)+" ／ "+d.toFixed(3)+" 秒";$("play").textContent=model.paused?"再生":"一時停止";
    if(inline){inline.seek.max=d||1;inline.seek.value=t;inline.time.textContent=$("time-display").textContent;inline.play.textContent=model.paused?"再生":"一時停止";}
    cancelAnimationFrame(raf);if(!model.paused)raf=requestAnimationFrame(clock);
  }
  function settings(){
    return catalog.clips.find(c=>c.name===$("clip").value)||{};
  }
  function observationSpeed(){return preset.suggestedSpeed;}
  function landmarkButtons(){
    const look=preset.id==="look";
    const points=look?[["始点",0],["右を向く",168],["下を向く",324],["左を向く",432]]:
      [["上端",0],["展開",preset.id==="rise"?113:108],["下端",192],["戻し",288]];
    $("landmarks").replaceChildren(...points.map(([label,n])=>{
      const b=document.createElement("button");b.type="button";b.textContent=label;
      b.onclick=()=>{
        if(!model?.loaded)return;
        const d=model.duration,k=Math.min(3,Math.floor(model.currentTime*4/d));
        seek(look?d*n/720:d*(k*384+n)/1536);
      };
      return b;
    }));
  }
  // The bundled viewer scales mixer.setTime() by the playback rate. A paused
  // selection must refer to clip seconds, including slow motion and JSON restore.
  function setTime(m,time){
    if(m.paused&&m.currentTime>=m.duration-1e-7&&m.duration>0){m.play();m.pause();}
    const speed=m.timeScale;
    m.timeScale=1;
    try{m.currentTime=Math.max(0,Math.min(time,m.duration-.000001));}
    finally{m.timeScale=speed;}
  }
  async function clip(){
    if(!model?.loaded)return;
    const m=model,id=++clipSeq;m.pause();m.animationName=$("clip").value;await m.updateComplete;
    if(model!==m||id!==clipSeq)return;
    m.pause();m.currentTime=0;m.timeScale=observationSpeed(settings().suggestedSpeed||1);$("speed").value=m.timeScale;
    const valid=Number.isFinite(m.duration)&&m.duration>0;$("seek").max=valid?m.duration:1;
    $("play").disabled=$("seek").disabled=$("capture").disabled=!valid;clock();enable();
  }
  async function applyCamera(p){
    const m=model;if(!m?.loaded)return;
    m.cameraTarget=preset.target;
    const dist=p.viewHeight/(2*Math.tan(Math.PI/20));
    m.cameraOrbit=p.azimuth+"deg "+(90-p.elevation)+"deg "+dist+"m";
    m.fieldOfView="18deg";
    await m.updateComplete;if(m===model)m.jumpCameraToGoal();
  }
  const defaultCam={azimuth:-90,elevation:0,viewHeight:.32};
  let modelLoad=null, retryView=null;
  function openModel(modelId,view){
    if(pending&&!pending.signal.aborted&&preset?.id===modelId)return modelLoad;
    modelLoad=loadModel(modelId,view);
    return modelLoad;
  }
  async function loadModel(modelId,view){
    const data=catalog.models.find(i=>i.id===modelId&&i.anchor==="torso");
    if(!data)throw Error("この場所では動く教材を開けません。");
    const id=++seq;pending?.abort();const controller=new AbortController();pending=controller;
    clearModel();preset=data;retryView=view;$("motion-picker").hidden=true;enable();
    $("clip").value=data.name;
    landmarkButtons();
    explainPair();
    const timer=setTimeout(()=>controller.abort(),120000);
    try{
      const loading=data.label+"を読み込んでいます（約"+Math.round(data.bytes/1e6)+" MB）…";
      say(loading);$("motion-stage").textContent=loading;
      const r=await fetch(data.src,{mode:"same-origin",credentials:"omit",redirect:"error",signal:controller.signal});
      if(!r.ok)throw Error("教材の取得に失敗しました。");
      const bytes=await r.arrayBuffer();
      if(bytes.byteLength!==data.bytes)throw Error("教材を最後まで読み込めませんでした。");
      if(id!==seq)return;
      checkBio3dGlb(bytes);
      const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
      if(Array.from(hash,b=>b.toString(16).padStart(2,"0")).join("")!==data.sha256)throw Error("モデルが教材の版と一致しません。");
      if(!customElements.get("model-viewer"))await import("../vendor/model-viewer.min.js");
      if(id!==seq)return;
      controller.signal.throwIfAborted();
      // Every verified file gets a new blob URL. Keep only the current scene
      // for moves between the main viewer and the comparison board.
      customElements.get("model-viewer").modelCacheSize=1;
      const m=document.createElement("model-viewer");model=m;
      for(const [key,value] of Object.entries({alt:"動くカワセミ。ドラッグで回転、ホイールで拡大",loading:"eager","camera-controls":"","camera-orbit":"-90deg 90deg 1m","field-of-view":"18deg","min-camera-orbit":"auto auto 0.04m","max-camera-orbit":"auto auto 6m","min-field-of-view":"5deg","max-field-of-view":"60deg","interaction-prompt":"none","animation-crossfade-duration":"0","touch-action":"pan-y","camera-target":data.target,"disable-tap":""}))m.setAttribute(key,value);
      m.addEventListener("finished",()=>{if(m===model){m.pause();clock();}});
      for(const ev of ["play","pause"])m.addEventListener(ev,()=>{if(m===model)clock();});
      await new Promise((ok,fail)=>{
        const reject=()=>fail(Error("3Dの表示に失敗しました。"));
        controller.signal.addEventListener("abort",reject,{once:true});
        m.addEventListener("error",reject,{once:true});m.addEventListener("load",ok,{once:true});
        url=URL.createObjectURL(new Blob([bytes],{type:"model/gltf-binary"}));m.src=url;$("motion-stage").replaceChildren(m);
      });
      if(m!==model||id!==seq)return;
      const names=m.availableAnimations;
      if(names.length!==1||names[0]!==data.name)throw Error("この教材の動きを確認できませんでした。");
      $("clip").value=data.name;
      await clip();if(m!==model)return;
      if(view&&names.includes(view.clip))await restore(m,view,()=>m===model);
      else await applyCamera({...defaultCam,viewHeight:data.id==="look" ? .21 : .24});
      if(m!==model)return;
      $("motion-controls").disabled=false;enable();say(data.label+" ｜ 胴の位置を固定しています。時間のつまみで姿勢を、ホイールや2本指で大きさを調整できます。");
    }catch(e){
      if(id===seq){clearModel();enable();$("motion-picker").hidden=false;say("3Dを開けませんでした。接続を確認して再試行するか、静止モデルで続けてください。");throw e;}
    }finally{clearTimeout(timer);if(pending===controller)pending=null;}
  }
  async function match(){
    const selected=pair();if(!selected||inline)return;
    const p=selected.preset,wanted=catalog.models.find(m=>m.id===selected.modelId);
    if(preset!==wanted||!model?.loaded)await openModel(wanted.id);
    if(selected!==pair()||preset!==wanted||!model?.loaded||inline)return;
    example=p;$("clip").value=p.clip;await clip();
    if(selected!==pair()||preset!==wanted||!model?.loaded||inline)return;
    setTime(model,p.time);model.timeScale=observationSpeed(p.speed);$("speed").value=model.timeScale;
    await applyCamera(p);clock();
  }
  $("match").onclick=()=>match().catch(()=>say("姿勢を合わせられませんでした。3Dの角度と時刻を手で調整できます。"));
  $("clip").onchange=async()=>{
    if(!model?.loaded||inline||taking){if(preset)$("clip").value=preset.name;return;}
    const next=catalog.models.find(m=>m.name===$("clip").value);
    const prev=viewOf(model),camera={...prev,modelId:next.id,modelSha256:next.sha256,clip:next.name,time:0,speed:next.suggestedSpeed};
    const fromFlight=preset.id!=="look"&&next.id!=="look";
    example=null;
    try{await openModel(next.id,fromFlight?camera:null);}catch{}
  };
  $("play").onclick=()=>{if(!model?.loaded)return;
    if(model.paused){
      if(model.currentTime>=model.duration-.001)setTime(model,0);
      model.play({repetitions:settings().loop===false?1:Infinity});
    }else model.pause();
    clock();
  };
  $("speed").onchange=e=>{model.timeScale=Number(e.target.value);};
  function seek(t){if(!model?.loaded)return;model.pause();setTime(model,t);clock();}
  $("seek").oninput=e=>seek(+e.target.value);
  $("prev").onclick=()=>seek(model.currentTime-model.duration/(preset.id==="look"?120:96));
  $("next").onclick=()=>seek(model.currentTime+model.duration/(preset.id==="look"?120:96));
  $("near").onclick=()=>stepCamera(0,.8);$("far").onclick=()=>stepCamera(0,1.25);
  let cameraSteps=Promise.resolve();
  function stepCamera(degrees=0,factor=1){const m=model,session=inline;if(!m?.loaded)return;
    // Rapid clicks must compose the rotation and zoom, not use a stale orbit.
    cameraSteps=cameraSteps.then(async()=>{if(model!==m||session!==inline)return;
      const o=m.getCameraOrbit();m.cameraOrbit=(o.theta+degrees*Math.PI/180)+"rad "+o.phi+"rad "+Math.max(.04,o.radius*factor)+"m";
      await m.updateComplete;if(model===m&&session===inline)m.jumpCameraToGoal();
    }).catch(()=>{});
  }
  function orbit(d){stepCamera(d);}
  $("angle-left").onclick=()=>orbit(-15);$("angle-right").onclick=()=>orbit(15);$("reset-view").onclick=()=>applyCamera(example||defaultCam);
  function poseText(m){const o=m.getCameraOrbit(),deg=r=>(r*180/Math.PI).toFixed(1);
    return [$("clip").selectedOptions[0].text,m.currentTime.toFixed(3)+"秒","見る向き：方位 "+deg(o.theta)+"°／真上から "+deg(o.phi)+"°／モデルまで "+o.radius.toPrecision(4)+" m"].join(" ｜ ");}
  const painted=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  function viewOf(m){const o=m.getCameraOrbit(),p=m.getCameraTarget();return {
    modelId:preset.id,modelSha256:preset.sha256,speed:m.timeScale,clip:m.animationName,time:m.currentTime,theta:o.theta,phi:o.phi,radius:o.radius,fov:m.getFieldOfView(),target:{x:p.x,y:p.y,z:p.z}
  };}
  function recoverView(m,v){
    if(!v||!m.availableAnimations.includes(v.clip)||![v.time,v.theta,v.phi,v.radius].every(Number.isFinite)||v.time<0||v.phi<0||v.phi>Math.PI+.0001||v.radius<=0||v.radius>10)throw Error("この図の時刻・向きを復元できません。元の比較図は残したまま、上のモデルで新しい瞬間を撮ってください。");
    return v;
  }
  async function restore(m,v,stillCurrent){
    m.pause();$("clip").value=v.clip;m.animationName=v.clip;await m.updateComplete;if(!stillCurrent())return;
    m.pause();m.timeScale=v.speed||1;$("speed").value=m.timeScale;setTime(m,v.time);
    const p=v.target;
    m.cameraTarget=p&&[p.x,p.y,p.z].every(x=>Number.isFinite(x)&&Math.abs(x)<10)?p.x+"m "+p.y+"m "+p.z+"m":preset.target;
    m.cameraOrbit=v.theta+"rad "+v.phi+"rad "+v.radius+"m";
    m.fieldOfView=Number.isFinite(v.fov)&&v.fov>0&&v.fov<179?v.fov+"deg":"auto";
    await m.updateComplete;if(!stillCurrent())return;m.jumpCameraToGoal();$("seek").max=m.duration||1;clock();
  }
  function moveViewer(host,m){if(host.moveBefore&&m.isConnected&&host.isConnected)host.moveBefore(m,null);else host.append(m);}
  function detachInline(restoreMain=true){
    const token=++liveSeq,old=inline;inline=null;if(!old)return;
    const m=old.m;m.pause();old.placeholder.remove();moveViewer($("motion-stage"),m);old.root.remove();
    if(!restoreMain||model!==m)return;
    $("motion-controls").disabled=false;enable();
    restore(m,old.prior,()=>model===m&&token===liveSeq).catch(()=>{if(model===m&&token===liveSeq)say("モデルの表示位置を再設定するには「向きを戻す」を選んでください。");});
  }
  async function frame(m,stillCurrent){
    m.pause();clock();await cameraSteps;await painted();if(!stillCurrent())throw Error("モデルの表示が切り替わりました。");
    const pose=poseText(m),label=preset.label,view=viewOf(m),im=new Image();im.src=m.toDataURL("image/png");await im.decode();
    if(!stillCurrent()||!im.naturalWidth||!im.naturalHeight)throw Error("モデルの画像を読み取れませんでした。");
    const c=document.createElement("canvas"),scale=Math.min(1,1200/Math.max(im.naturalWidth,im.naturalHeight));c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));
    const ctx=c.getContext("2d");ctx.fillStyle="#e8f0eb";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);return {image:c.toDataURL("image/png"),label,pose,view};
  }
  window.bio3dLiveMotion={
    async mount(host,view){
      detachInline();let token=++liveSeq;
      if(pending)await modelLoad;
      if(token!==liveSeq)throw Error("比較する図が切り替わりました。");
      const wanted=view?.modelId;if(!wanted)throw Error("旧版の図はここでは動かせません。上のモデルで新しい比較図を作ってください。");
      if(!catalog)throw Error("教材の準備中です。少し待ってもう一度お試しください。");
      if(preset?.id!==wanted||!model?.loaded){await openModel(wanted,view);token=liveSeq;}
      const m=model;if(!m?.loaded||!m.availableAnimations?.length||$("motion-controls").disabled)throw Error("飛行モデルの読み込みが完了してから、もう一度お試しください。元の比較図はそのままです。");
      const desired=recoverView(m,view),prior=viewOf(m);
      const root=document.createElement("div");root.className="flight-inline";root.innerHTML=`
        <div class="flight-inline-stage" data-flight-stage></div>
        <div class="flight-inline-actions"><button type="button" data-flight-play>再生</button><output data-flight-time></output></div>
        <label>見たい瞬間を選ぶ<input type="range" data-flight-seek min="0" step="0.00001" aria-label="比較中のモデルの時刻"></label>
        <div class="flight-inline-actions"><button type="button" data-flight-left>左に回す</button><button type="button" data-flight-right>右に回す</button><button type="button" data-flight-near>拡大</button><button type="button" data-flight-far>縮小</button></div>
        <small>ドラッグで上下左右に回せます。ホイールや2本指でも拡大できます。</small>`;
      const q=s=>root.querySelector("[data-flight-"+s+"]");
      const placeholder=document.createElement("p");placeholder.className="empty";placeholder.textContent="モデルは下の比較図で操作中です。";
      inline={m,prior,root,placeholder,play:q("play"),time:q("time"),seek:q("seek")};
      try{
        host.append(root);$("motion-stage").append(placeholder);m.pause();moveViewer(q("stage"),m);$("motion-controls").disabled=true;enable();
        q("play").onclick=()=>$("play").onclick();
        q("seek").oninput=()=>{m.pause();setTime(m,Number(q("seek").value));clock();};
        q("left").onclick=()=>orbit(-15);q("right").onclick=()=>orbit(15);
        q("near").onclick=()=>stepCamera(0,.8);q("far").onclick=()=>stepCamera(0,1.25);
        await painted();if(token!==liveSeq)throw Error("比較する図が切り替わりました。");
        await restore(m,desired,()=>m===model&&token===liveSeq);await painted();
        if(token!==liveSeq)throw Error("比較する図が切り替わりました。");
        const speed=$("speed").cloneNode(true);
        speed.removeAttribute("id");speed.setAttribute("aria-label","比較中の3Dの再生速度");
        speed.value=m.timeScale;
        speed.onchange=()=>{if(inline?.m===m)m.timeScale=Number(speed.value);};
        q("play").after(speed);
      }catch(e){if(token===liveSeq)detachInline();throw e;}
    },
    async snapshot(){const session=inline;if(!session?.m.loaded)throw Error("比較するモデルがまだ開いていません。");return frame(session.m,()=>session===inline&&session.m===model);},
    unmount(){detachInline();}
  };
  $("capture").onclick=()=>{if(!model?.loaded)return;model.pause();clock();
    const line=[preset.label,poseText(model)].join(" ｜ ");
    const box=$("memo"),next=(box.value?box.value+"\n\n":"")+line+"\n見えたこと：";
    if(next.length>box.maxLength){$("memo-status").textContent="先にテキスト保存して、メモ欄に空きを作ってください。";return;}
    box.value=next;$("memo-status").textContent="動き・時刻・向きを記録しました。";};
  $("take-picture").onclick=async()=>{
    const m=model,btn=$("take-picture"),status=$("picture-status");if(!m?.loaded||taking)return;
    if(typeof window.bio3dCaptureBoard?.openCapture!=="function"){status.textContent="比較の画面を開けません。時刻と向きは下の観察メモに記録できます。";return;}
    taking=true;btn.disabled=true;
    try{
      const version=refSeq,framing=full?"full":"crop";
      m.pause();film.pause();clock();status.textContent="この瞬間を撮っています…";
      const left=isFilm()?await media.film(real,media.frameAt(real,film.currentTime),film):picked;
      if(version!==refSeq||!left)throw Error("実写が切り替わりました。");
      const shot=await frame(m,()=>m===model&&m.loaded&&!inline);
      if(version!==refSeq)throw Error("実写が切り替わりました。");
      await window.bio3dCaptureBoard.openCapture({...shot,kind:"motion",real:left,framing});
      status.textContent="撮った姿勢を比較図に開きました。";
    }catch{status.textContent="比較図を開けませんでした。この瞬間で止めたまま、もう一度撮影できます。";}
    finally{taking=false;enable();}
  };
  $("download-note").onclick=()=>{const note=$("memo").value.trim();if(!note){$("memo-status").textContent="先に観察を記録してください。";return;}
    const a=document.createElement("a"),u=URL.createObjectURL(new Blob([note],{type:"text/plain;charset=utf-8"}));a.href=u;a.download="Bio3D_飛行観察メモ.txt";a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);$("memo-status").textContent="メモをテキストで保存しました。";};
  document.addEventListener("visibilitychange",()=>{if(document.hidden){model?.pause();film.pause();}});
  addEventListener("pagehide",()=>{++seq;pending?.abort();clearModel();});
  async function start(){
    try{
      catalog=await media.catalog();
      const select=$("real-select");select.replaceChildren();
      for(const [label,items] of [["実写写真",catalog.photos],["実写動画",catalog.videos]]){
        const group=document.createElement("optgroup");group.label=label;
        for(const p of items)group.append(new Option((p.fps?"動画　":"")+p.title.replaceAll("嘴","くちばし"),p.id));
        select.append(group);
      }
      select.disabled=$("videos").disabled=$("more-photos").disabled=false;
      const params=new URLSearchParams(location.search);
      const chosen=params.get("photo"),explicit=catalog.models.find(m=>m.id===params.get("motion"));
      $("clip").replaceChildren(...catalog.models.map(m=>new Option(m.title,m.name)));
      const p=catalog.pairs.get(chosen)||catalog.pairs.get(explicit?.photo||catalog.defaultPair);
      if(!explicit||p.modelId===explicit.id)await Promise.all([selectReal(p.id),match()]);
      else await Promise.all([selectReal(p.id),openModel(explicit.id)]);
    }catch(e){$("motion-picker").hidden=false;say(!window.isSecureContext?"モデルを開くには、HTTPS または localhost でこのページを開いてください。":"動く教材を開けません。読み直すか、静止3Dで続けてください。");}
  }
  $("retry").onclick=async()=>{
    const button=$("retry");
    if(button.disabled||pending)return;
    button.disabled=true;
    try{
      // Preserve the chosen photo/video, the notes and any unsaved figure.
      if(!catalog||!preset){await start();return;}
      if(!retryView&&pair()?.modelId===preset.id)await match();
      else await openModel(preset.id,retryView);
    }catch{say("3Dを開けませんでした。通信環境を確認し、もう一度お試しください。");}
    finally{button.disabled=false;}
  };
  addEventListener("pageshow",e=>{if(e.persisted)start();});start();
})();
