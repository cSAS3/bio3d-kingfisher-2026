// Resolve known media IDs only. Imported files cannot specify a URL.
(() => {
  "use strict";
  // A saved figure identifies its original model by ID and content hash.
  let ready;
  async function catalog() {
    if(!ready) ready=Promise.all(["manifest","photos","videos","pairs"].map(async name=>{
      const r=await fetch("r17/"+name+".json",{mode:"same-origin",redirect:"error"});
      if(!r.ok) throw Error("教材一覧が開けません。接続を確認して再読み込みしてください。");
      return r.json();
    })).then(([manifest,photos,videos,pairs])=>{
      if(manifest.release!=="adult-motion-2026"||photos.length+videos.length!==pairs.length)throw Error("教材の版を確認してください。");
      return {...manifest,photos,videos,items:new Map([...photos,...videos].map(p=>[p.id,p])),pairs:new Map(pairs.map(p=>[p.id,p]))};
    }).catch(e=>{ready=null;throw e;});
    return ready;
  }
  function info(p,frame=null) {
    const isMovie=!!p.fps;
    if(isMovie&&(!Number.isInteger(frame)||frame<0||frame>=p.frameCount))throw Error("動画のコマを確認してください。");
    return {id:"r17-"+p.id,media:{id:p.id,sha256:p.sha256,frame:isMovie?frame:null},
      label:p.title+(isMovie?" ／ "+(frame+1)+"コマ目（"+(frame/p.fps).toFixed(3)+"秒付近）":""),
      credit:p.credit+"　"+p.licenseUrl,sourceUrl:p.sourceUrl,video:isMovie};
  }
  function rendered(image,x,y,w,h) {
    const c=document.createElement("canvas"),k=Math.min(1,1440/Math.max(w,h));
    c.width=Math.round(w*k);c.height=Math.round(h*k);
    c.getContext("2d").drawImage(image,x,y,w,h,0,0,c.width,c.height);
    return c.toDataURL("image/jpeg",.96);
  }
  async function photo(p) {
    const img=new Image(),src="r17/"+p.src;img.src=src;await img.decode();
    const [x,y,w,h]=p.focusBox,W=img.naturalWidth,H=img.naturalHeight;
    const x0=Math.max(0,x-w*.12),y0=Math.max(0,y-h*.12);
    const previewSrc=rendered(img,W*x0,H*y0,W*(Math.min(1,x+1.12*w)-x0),H*(Math.min(1,y+1.12*h)-y0));
    return {...info(p),src,previewSrc};
  }
  // Switching sources queues an emptied event for the old clip. The caller
  // checks the selection ticket, so only the new clip’s error counts here.
  function waitOn(v,event) {
    return new Promise((resolve,reject)=>{
      const end=ok=>{clearTimeout(timer);v.removeEventListener(event,done);v.removeEventListener("error",fail);
        if(ok)resolve();else reject(Error("実写動画を読み込めません。別の実写を選ぶか、もう一度お試しください。"));};
      const done=()=>end(true),fail=()=>end(false),timer=setTimeout(fail,25000);
      v.addEventListener(event,done);v.addEventListener("error",fail);
    });
  }
  const frameAt=(p,time)=>Math.max(0,Math.min(p.frameCount-1,Math.floor(time*p.fps+1e-6)));
  async function seek(v,p,n) {
    info(p,n);v.pause();
    if(v.readyState<1)await waitOn(v,"loadedmetadata");
    const t=(n+.5)/p.fps;
    if(Math.abs(v.currentTime-t)>.00001||v.seeking){
      const done=waitOn(v,"seeked");v.currentTime=t;await done;
    }
    if(v.readyState<2)await waitOn(v,"loadeddata");
  }
  async function film(p,n,existing) {
    const meta=info(p,n),v=existing||document.createElement("video");
    if(!existing){v.muted=true;v.preload="auto";v.src="r17/"+p.src;}
    try{
      await seek(v,p,n);
      if(frameAt(p,v.currentTime)!==n||!v.videoWidth)throw Error("コマが変わりました。もう一度止めてください。");
      const src=rendered(v,0,0,v.videoWidth,v.videoHeight);
      return {...meta,src,previewSrc:src};
    }finally{if(!existing){v.removeAttribute("src");v.load();}}
  }
  async function resolve(id,media) {
    if(!id.startsWith("r17-"))return window.bio3dCC0.get(id);
    const p=(await catalog()).items.get(media?.id);
    if(!p||id!=="r17-"+p.id||p.sha256!==media.sha256)throw Error("この比較図と同じ実写教材が見つかりません。保存したPNGを確認してください。");
    return p.fps?film(p,media.frame):photo(p);
  }
  function modelCredit(v) {
    const link=new URL("../credits/index.html#models",location.href);
    return [
      "動く3D "+v.clip+"：新谷正嶺・NIBB-CU Bio3D Hackathon Organizing Team",
      "独自部分 CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/",
      "羽模様等：谷崎かおる（PD）、葉子・renshuchu（CC0）の写真を加工。原素材には各出典の条件が適用されます。",
      ...(link.protocol==="https:"&&link.hostname==="csas3.github.io"?["出典と加工内容："+link.href]:[])
    ].join("\n");
  }
  window.bio3dMedia=Object.freeze({catalog,resolve,photo,film,seek,frameAt,modelCredit});
})();
