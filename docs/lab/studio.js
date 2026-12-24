(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg", KEY = "bio3d.lab.static.v1", SCHEMA = "bio3d-observation-studio/1";
  const photos = {
    R01:{label:"右向き", observer:"renshuchu", pid:"350405908"},
    R06:{label:"左向き", observer:"leaf0605", pid:"462123097"},
    R03:{label:"背面", observer:"leaf0605", pid:"368458609"}
  };
  const views = {"07":"右向き","03":"左向き","05":"背面"};
  const conditions = {
    a:{photo:"R01",view:"07",name:"最初の比較：右向き",note:"右向きに近い実写とモデル"},
    "model-left":{photo:"R01",view:"03",name:"3Dの向きだけ変更",note:"同じ写真を残し、モデルだけ反対側から見ます。左右が逆なのは、その違いを調べるためです。"},
    "photo-left":{photo:"R06",view:"07",name:"実写だけ変更",note:"モデルはそのまま、左の写真だけを替えます。鳥の向きのほか、個体・姿勢・光も違うかもしれません。"},
    "matched-left":{photo:"R06",view:"03",name:"両方を左向きに変更",note:"方向をそろえるため、実写もモデルの視点も替えました。違いの原因は一つに決められません。"},
    "matched-back":{photo:"R03",view:"05",name:"両方を背面に変更",note:"写真もモデルも後ろ向きです。写真のぼやけたところや、隠れて見えない部位は無理に判断しなくてかまいません。"}
  };
  const variants=Object.keys(conditions).filter(k=>k!=="a"), parts=[...$("part").options].map(o=>o.value), outcomes=[...$("outcome").options].map(o=>o.value);
  const marks=()=>({pmark:null,mmark:null}), trial=()=>({...marks(),reason:"",finding:"",outcome:""});
  function empty(){return {schema:SCHEMA, step:"a",variant:"matched-left",part:parts[0],team:"",initial:"",prediction:"",conclusion:"",limit:"",peer:"",motionSource:"",motionNote:"",motion:[],r11:[],a:marks(),trials:Object.fromEntries(variants.map(k=>[k,trial()]))};}
  const isObject = x=>x!==null && typeof x==="object" && !Array.isArray(x);
  function fail(){throw Error("このスタジオの続き用ファイルではないか、内容を確認できませんでした。");}
  function str(x,max){if(typeof x!=="string" || x.length>max)fail();return x;}
  function choice(x,opts){if(!opts.includes(x))fail();return x;}
  function mark(x){
    if(x===null)return null;
    if(!isObject(x)||![x.x,x.y].every(n=>Number.isFinite(n)&&n>=0&&n<=1))fail();
    return {x:x.x,y:x.y};
  }
  function motionRows(rows){
    if(!Array.isArray(rows)||rows.length>4)fail();
    const ids=new Set();return rows.map(row=>{
      if(!isObject(row))fail();const clean={};
      for(const [key,max] of Object.entries({id:150,label:200,source:600,observation:1800,uncertainty:1800}))clean[key]=str(row[key],max);
      if(!clean.id.trim()||ids.has(clean.id))fail();ids.add(clean.id);return clean;
    });
  }
  function flightRows(rows){
    if(!Array.isArray(rows)||rows.length>3)fail();
    return rows.map(r=>{if(!isObject(r))fail();const clean={};
      for(const [k,max] of Object.entries({task:120,source:350,view:160,note:1200}))clean[k]=str(r[k],max);
      if(!clean.task.trim()||!clean.source.trim()||!clean.note.trim())fail();return clean;
    });
  }
  function freeRows(rows){
    if(!Array.isArray(rows)||rows.length>8)fail();
    return rows.map(row=>{if(!isObject(row))fail();return {source:str(row.source,200),note:str(row.note,1200)};});
  }
  function normalize(raw){
    if(!isObject(raw)||raw.schema!==SCHEMA||!isObject(raw.a)||!isObject(raw.trials))fail();const s=empty();
    s.step=choice(raw.step,["a","b","c"]);s.variant=choice(raw.variant,variants);s.part=choice(raw.part,parts);
    for(const [key,max] of Object.entries({team:60,initial:1200,prediction:1200,conclusion:1200,limit:1200,motionSource:200,motionNote:1200}))s[key]=str(raw[key],max);
    s.peer=Object.hasOwn(raw,"peer")?str(raw.peer,1200):"";s.motion=motionRows(raw.motion);s.r11=Object.hasOwn(raw,"r11")?flightRows(raw.r11):[];s.a={pmark:mark(raw.a.pmark),mmark:mark(raw.a.mmark)};
    for(const k of variants){const v=raw.trials[k];if(!isObject(v))fail();s.trials[k]={pmark:mark(v.pmark),mmark:mark(v.mmark),reason:str(v.reason,1200),finding:str(v.finding,1200),outcome:choice(v.outcome,outcomes)};}
    s.freeChecks=Object.hasOwn(raw,"freeChecks")?freeRows(raw.freeChecks):[];
    if(raw.figureSelection!=null){
      if(!Array.isArray(raw.figureSelection)||raw.figureSelection.length>5)fail();
      s.figureSelection=[...new Set(raw.figureSelection.map(k=>choice(k,Object.keys(conditions))))];
    }
    return s;
  }
  let data=empty(), storagePaused=false, storageFault=false, storageSnapshot=null;
  try {
    storageSnapshot=localStorage.getItem(KEY);if(storageSnapshot!==null)data=normalize(JSON.parse(storageSnapshot));
  } catch { storagePaused=true;$("autosave").textContent="端末の記録を読み込めません。現在の作業はJSONに保存してください。"; }
  data.freeChecks??=[];
  const hasB = d=>Boolean(d.reason.trim()||d.finding.trim()||d.outcome||d.pmark||d.mmark);
  const activeData=()=>data.step==="b"?data.trials[data.variant]:data.a;
  function persist(){
    if(!storagePaused){
      try{
        if(localStorage.getItem(KEY)!==storageSnapshot){storagePaused=true;$("autosave").textContent="別タブの変更を検出。上書きを止めました。続き用JSONを保存してください。";}
        else{const serialized=JSON.stringify(data);localStorage.setItem(KEY,serialized);storageSnapshot=serialized;storageFault=false;$("autosave").textContent="このPCのブラウザーに保存済み";}
      } catch {storageFault=true;$("autosave").textContent="端末には保存できません。閉じる前にJSONを保存してください。";}
    }
    document.dispatchEvent(new Event("studio-changed"));
  }
  window.addEventListener("storage",e=>{if(e.key!==KEY&&e.key!==null)return;try{if(localStorage.getItem(KEY)===storageSnapshot)return;}catch{}storagePaused=true;$("autosave").textContent="別タブの変更を検出。現在の作業はJSONに保存してください。";});
  window.addEventListener("beforeunload",e=>{if((storageFault||storagePaused)&&(hasWork()||hasFreeWork())){e.preventDefault();e.returnValue="";}});
  const hasFreeWork=()=>data.figureSelection!=null||data.freeChecks.some(r=>r.source.trim()||r.note.trim());
  function hasWork(){return Boolean(data.initial||data.prediction||data.conclusion||data.limit||data.peer||data.team||data.motionSource||data.motionNote||data.motion.length||data.r11.length||data.a.pmark||data.a.mmark||variants.some(k=>hasB(data.trials[k])));}
  const sEl=(tag,attrs)=>{const el=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));return el;};
  const el=(tag,text="",cls="")=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  const sourceURL=k=>"https://www.inaturalist.org/photos/"+photos[k].pid;
  const partName=()=>data.part;
  let zoom={p:false,m:false}, freePhoto=null, freeSeq=0;
  const defaultPairHelp=$("pair-help").textContent,plateLabels={p:$("pplate").getAttribute("aria-label"),m:$("mplate").getAttribute("aria-label")};
  const photoFor=key=>freePhoto?.id||conditions[key].photo;
  function chosenFocus(includeModel=false){return {photo:zoom.p?.mode==="zoomed"?zoom.p:null,model:includeModel&&zoom.m?.mode==="zoomed"?zoom.m:null};}
  let displayedKey=null;
  // Free comparisons are drafts until a figure is made. Never write their pins into a preset.
  const photoDrafts=new Map(), viewsInTab=new Map();
  function visibleMarks(){
    if(!freePhoto)return activeData();
    const id=displayedKey+":"+freePhoto.id;
    if(!photoDrafts.has(id))photoDrafts.set(id,marks());
    return photoDrafts.get(id);
  }
  function chosenMarks(includeModel=false){
    const {pmark,mmark}=visibleMarks(),result=[];
    if(pmark)result.push({side:"photo",...pmark});
    // A pin on the preset image has no known 3D location. It must not follow a changed camera.
    if(includeModel&&mmark)result.push({side:"model",...mmark});
    return result;
  }
  for(const b of document.querySelectorAll(".show-saved")){
    b.onclick=async()=>{
      try{
        if(typeof window.bio3dCaptureBoard?.showSaved!=="function")throw Error();
        await window.bio3dCaptureBoard.showSaved();
      }catch{
        const status=$("saved-status");
        b.after(status);status.textContent="保存した比較図を開けませんでした。画面の下にある比較図の一覧をご確認ください。";
      }
    };
  }
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  function firstHint(){const marked=!!(data.a.pmark||data.a.mmark),written=!!data.initial.trim();
    $("first-hint").textContent=marked&&written?"最初の観察を記録しました。次は、別の見方ならどうなるか考えよう。":marked?"印を置きました。そこで何が見えたか、一言残そう。":written?"一言を記録しました。他の人にも伝わるよう、気になった場所を指せます。":"左右のうち、片方の画像に印を置くだけでも始められます。";
  }
  function paintMark(side){
    const v=visibleMarks()[side+"mark"], plate=$(side+"plate"), pin=$(side+"pin"), z=zoom[side];
    const x=v?v.x*1000:500,y=v?v.y*760:380;
    const enlarged=z?.mode==="zoomed",picking=z?.mode==="pick",w=enlarged?500:1000,h=enlarged?380:760;
    plate.setAttribute("viewBox",enlarged?[z.x*1000-w/2,z.y*760-h/2,w,h].join(" "):"0 0 1000 760");
    const cursor=plate.querySelector("[data-aim]");
    if(cursor){cursor.setAttribute("visibility",picking?"visible":"hidden");if(picking)cursor.setAttribute("transform","translate("+z.x*1000+" "+z.y*760+")");}
    plate.style.cursor=picking?"zoom-in":"";
    pin.setAttribute("visibility",v?"visible":"hidden");pin.setAttribute("transform","translate("+x+" "+y+")");$(side+"clear").hidden=!v||(side==="m"&&!$("static-stage").hidden);
    $(side+"zoom").textContent=enlarged?"全体に戻す":picking?"中心選びをやめる":"場所を指定して拡大";$(side+"zoom").setAttribute("aria-pressed",String(!!z));
    $(side+"focus-hint").hidden=!picking;
  }
  for(const side of ["p","m"]){
    const plate=$(side+"plate");
    const cursor=sEl("g",{"data-aim":"","aria-hidden":"true","pointer-events":"none",visibility:"hidden"});
    for(const [stroke,width] of [["white",7],["#165749",3]])cursor.append(sEl("path",{d:"M -18 0 H 18 M 0 -18 V 18",stroke,"stroke-width":width}));
    plate.append(cursor);
    const hint=el("span","中心にしたい場所を押してください。矢印キーとEnterでも選べます。");hint.id=side+"focus-hint";hint.hidden=true;hint.setAttribute("role","status");$(side+"zoom").after(hint);
    const chooseZoom=(x,y)=>{zoom[side]={mode:"zoomed",x:clamp(x,0,1),y:clamp(y,0,1)};paintMark(side);};
    function put(x,y){
      visibleMarks()[side+"mark"]={x:clamp(x,0,1),y:clamp(y,0,1)};
      paintMark(side);
      if(!freePhoto){firstHint();persist();}
    }
    plate.addEventListener("click",e=>{if(zoom[side]?.mode!=="pick")return;e.preventDefault();e.stopImmediatePropagation();const mat=plate.getScreenCTM();if(!mat)return;const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(mat.inverse());chooseZoom(point.x/1000,point.y/760);},true);
    plate.addEventListener("keydown",e=>{const z=zoom[side];if(z?.mode!=="pick")return;
      const shift=e.shiftKey?.1:.025,step={ArrowLeft:[-shift,0],ArrowRight:[shift,0],ArrowUp:[0,-shift],ArrowDown:[0,shift]}[e.key];
      if(!step&&!["Enter"," ","Escape"].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();
      if(step){z.x=clamp(z.x+step[0],0,1);z.y=clamp(z.y+step[1],0,1);paintMark(side);}
      else if(e.key==="Escape"){zoom[side]=false;paintMark(side);}else chooseZoom(z.x,z.y);},true);

    plate.addEventListener("click",e=>{if(!e.detail)return;const matrix=plate.getScreenCTM();if(!matrix)return;const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());if(pt.x>=0&&pt.x<=1000&&pt.y>=0&&pt.y<=760)put(pt.x/1000,pt.y/760);});
    plate.addEventListener("keydown",e=>{const xy=visibleMarks()[side+"mark"]||(zoom[side]||{x:.5,y:.5});const moves={ArrowLeft:[-.025,0],ArrowRight:[.025,0],ArrowUp:[0,-.025],ArrowDown:[0,.025],Enter:[0,0]," ":[0,0]};if(Object.hasOwn(moves,e.key)){e.preventDefault();const [dx,dy]=moves[e.key];put(xy.x+dx,xy.y+dy);}});
    $(side+"zoom").onclick=()=>{const mark=visibleMarks()[side+"mark"];zoom[side]=zoom[side]?false:{mode:"pick",x:mark?.x??.5,y:mark?.y??.5};paintMark(side);if(zoom[side])plate.focus({preventScroll:true});};
    $(side+"clear").onclick=()=>{visibleMarks()[side+"mark"]=null;paintMark(side);if(!freePhoto){firstHint();persist();}};
  }
  function trialPresence(){
    let noted=0;
    for(const option of $("variant").options){
      option.dataset.base??=option.textContent;
      const hasNote=!!data.trials[option.value].finding.trim();if(hasNote)noted++;
      const label=option.dataset.base+(hasNote?"（メモあり）":"");if(option.textContent!==label)option.textContent=label;
    }
    const msg=noted?"「メモあり」は、気づきを書き留めた組の目印です。":"気になる組から始めてみよう。書き残したい組だけ、メモできます。";
    if($("trial-count").textContent!==msg)$("trial-count").textContent=msg;
  }
  function updatePair(keepModel=false){
    const b=data.step==="b",item=conditions[b?data.variant:"a"],p=photos[item.photo];
    const key=orbitKey();
    if(!keepModel&&displayedKey!==null){
      viewsInTab.set(displayedKey,{freePhoto,zoom,model:$("static-model").value,rotating:!$("static-stage").hidden});
    }
    const saved=keepModel?null:viewsInTab.get(key);
    if(!keepModel)zoom=saved?.zoom||{p:false,m:false};
    displayedKey=key;
    if(!keepModel)closeStaticView();
    $("free-next").hidden=true;
    freePhoto=null;++freeSeq;$("free-photo-back").hidden=true;$("free-photo-info").hidden=true;$("pair-help").textContent=defaultPairHelp;
    for(const side of ["p","m"])$(side+"plate").setAttribute("aria-label",plateLabels[side]);
    $("desk-tag").textContent=b?"写真と静止3D　/　別の向き・別の写真":"写真と静止3D　/　最初の観察";$("desk-title").textContent=b?"別の向き・別の写真では、どう見える？":"右を向いたカワセミ。何が気になる？";
    $("pair-id").textContent="写真 "+item.photo+" ／ "+($("static-stage").hidden?"モデルは"+views[item.view]:"回転中");$("plabel").textContent=p.label+"（写真 "+item.photo+"）";if($("static-stage").hidden)$("mlabel").textContent=views[item.view];$("pimg").setAttribute("href","basic/"+item.photo+".webp");$("mimg").setAttribute("href","basic/view-"+item.view+".webp");$("credit").textContent="写真 "+item.photo+"："+p.observer+"／CC0（iNaturalist）";$("credit").href=sourceURL(item.photo);
    $("choose").hidden=!b;$("anotes").hidden=b;$("quick-note").hidden=b;$("bnotes").hidden=!b;$("variant").value=data.variant;$("condition").textContent=conditions[data.variant].note;
    $("recall").textContent=data.prediction.trim()?"最初の問い・予想："+data.prediction:"問いがまだ決まっていなくても、先に図を比べてみてください。";
    trialPresence();
    for(const id of ["part","initial","prediction"])$(id).value=data[id];
    for(const id of ["reason","finding","outcome"])$(id).value=data.trials[data.variant][id];
    paintMark("p");paintMark("m");firstHint();
    if(saved?.freePhoto)showPhoto(saved.freePhoto);
    describeComparison();
    if(saved?.rotating)void openStaticView(saved.model);
    placeFree(data.step);
  }
  $("free-photo-back").onclick=()=>{zoom.p=false;updatePair(true);$("free-photo-pick").focus();};
  $("free-photo-pick").onclick=async()=>{
    const start=++freeSeq, key=orbitKey(), info=$("free-photo-info");
    try{
      if(!window.bio3dCC0)throw Error();
      const next=await window.bio3dCC0.choose(photoFor(key));if(!next||start!==freeSeq||$("desk").hidden||next.id===photoFor(key))return;
      if(next.id===conditions[key].photo){$("free-photo-back").click();return;}
      // Decode first, so an unavailable picture never changes a shared sheet.
      const preview=new Image();preview.src=next.previewSrc;await preview.decode();if(start!==freeSeq||$("desk").hidden)return;
      zoom.p=false;showPhoto(next);placeFree(data.step);
    }catch{if(start===freeSeq){info.hidden=false;info.textContent="写真を開けませんでした。今の組を残しています。もう一度選んでください。";}}
  };
  function showPhoto(next){
    const info=$("free-photo-info");
    freePhoto=next;
    $("desk-tag").textContent="自由な組み合わせ";$("desk-title").textContent="選んだ実写とモデルを比べよう";
    $("pair-help").textContent="クリックで印を置けます。写真を替えても、3Dの向きはそのままです。";
    $("pair-id").textContent="選んだ写真 "+next.id;$("pimg").setAttribute("href",next.previewSrc);$("plabel").textContent="実写 "+next.label+"（鳥を拡大）";
    $("credit").textContent="写真 "+next.id+"："+next.observer+"／CC0（iNaturalist）";$("credit").href=next.sourceUrl;
    for(const id of ["choose","quick-note","anotes","bnotes"])$(id).hidden=true;
    for(const side of ["p","m"])paintMark(side);
    describeComparison();
    $("free-photo-back").hidden=false;info.hidden=false;info.textContent="この写真と印を残すには、今の向きで比較図を作ってください。元の写真の印とメモは別に残ります。";
  }
  function roundEvidence(all=false){
    const a={...data.a,key:"a",photo:"R01",view:"07",note:data.initial,condition:"最初の比較：右向き",reason:"",outcome:""};
    return [a,...variants.filter(k=>all||hasB(data.trials[k])).map(k=>({...data.trials[k],key:k,photo:conditions[k].photo,view:conditions[k].view,note:data.trials[k].finding,condition:conditions[k].name}))];
  }
  window.studioEvidence={
    get:()=>JSON.parse(JSON.stringify({question:partName()+"についての問い・予想："+data.prediction,prediction:data.prediction,conclusion:data.conclusion,rounds:roundEvidence(),motion:data.motion,r11:data.r11})),
    setMotion(rows){const clean=motionRows(rows);data.motion=clean;persist();if(data.step==="c")report();return true;}
  };
  const restoreFlight=()=>window.r11Workshop?.restore?.(data.r11.map(r=>({...r})));
  document.addEventListener("r11-ready",restoreFlight);
  document.addEventListener("r11-change",e=>{
    try{data.r11=flightRows(e.detail);}catch{ $("file-msg").textContent="飛行の記録を読み取れません。元の記録を残しました。";return;}
    persist();if(data.step==="c")report();
  });
  document.querySelectorAll("[data-common]").forEach(link=>link.onclick=e=>{e.preventDefault();page("a",true);});

  // Keep R2O's preset pictures lightweight. The other mesh is requested only on selection.
  let staticViewer=null, staticTicket=0, staticKey=null;
  const savedOrbits=new Map(), capture=$("static-capture"), stage=$("static-stage"), selector=$("static-model");
  const orbitKey=()=>data.step==="b"?data.variant:"a";
  const models={
    r2o:{src:"../assets/r2o-contestops-advanced-v1.glb",name:"R2O：AIで作ったモデル",label:"静止3D R2O（新谷正嶺・CC BY 4.0）"},
    r19:{src:"r19/models/Kingfisher_R19_static.glb",name:"R19：形を見直したモデル",label:"静止3D R19（新谷正嶺・自作部分 CC BY 4.0）"}
  };
  function describeComparison(){
    const revised=!stage.hidden&&selector.value==="r19", b=data.step==="b";
    $("static-name").textContent=models[selector.value].name;
    $("pair-help").textContent=revised
      ?"R19は写真とR2Oを参考に作った教材です。隠れた足などは推定です。同じ写真で見比べると、どこが変わった？"
      :!stage.hidden?"写真はそのまま、3Dを回して見比べよう。同じ向きでR19にも切り替えられます。"
      :freePhoto?"クリックで印を置けます。写真を替えても、3Dの向きはそのままです。":defaultPairHelp;
    $("desk-title").textContent=freePhoto?"選んだ実写とモデルを比べよう":b?"別の向き・別の写真では、どう見える？":stage.hidden?"右を向いたカワセミ。何が気になる？":"写真と3D、どこに注目する？";
    if(!freePhoto)$("pair-id").textContent="写真 "+conditions[orbitKey()].photo+" ／ "+(stage.hidden?"モデルは"+views[conditions[orbitKey()].view]:"向きを調整");
    // Printed observation sheets pair their notes with the preset R2O views only.
    // R19 notes belong to a captured figure; don't attach them to those R2O sheets.
    $("quick-note").hidden=b||!!freePhoto||revised;
    $("bnotes").hidden=!b||!!freePhoto||revised;
    $("free-next").hidden=!freePhoto&&!revised;
    $("condition").hidden=!stage.hidden;
  }
  function storeOrbit(){
    if(staticKey===null||!staticViewer?.loaded||stage.hidden||stage.getAttribute("aria-busy")==="true")return;
    const {theta,phi,radius}=staticViewer.getCameraOrbit(),fov=staticViewer.getFieldOfView();
    // The meshes use different scales. Store distance relative to model size, not in metres.
    const {x,y,z}=staticViewer.getDimensions(), size=Math.hypot(x,y,z);
    if([theta,phi,radius,size,fov].every(Number.isFinite)&&radius>0&&size>0&&fov>0){
      savedOrbits.set(staticKey,{theta,phi,distance:radius/size,fov});
    }
  }
  function closeStaticView(message=""){
    storeOrbit();staticKey=null;capture.hidden=true;capture.disabled=true;
    ++staticTicket;
    selector.value="r2o";stage.hidden=true;stage.removeAttribute("aria-busy");
    $("mplate").removeAttribute("hidden");$("mzoom").hidden=false;
    $("fixed-figure").hidden=false;$("mclear").hidden=!visibleMarks().mmark;$("angle-tools").hidden=true;$("static-toggle").setAttribute("aria-expanded","false");
    $("static-toggle").textContent="3Dを回す";$("static-status").textContent=message;
    $("mlabel").textContent=views[conditions[orbitKey()].view];describeComparison();
  }
  for(const angle of $("angle-tools").querySelectorAll("[data-angle]")){
    angle.onclick=async()=>{
      const model=staticViewer,ticket=staticTicket;
      if(!model?.loaded||stage.hidden)return;
      // Distinguish repeated resets after a manual drag even if the attribute is unchanged.
      const theta=Number(angle.dataset.angle);
      const orbit=theta+"deg 75deg 105%";
      model.setAttribute("camera-orbit",model.getAttribute("camera-orbit")===orbit ? theta+".0deg 75deg 105%" : orbit);
      model.removeAttribute("field-of-view");
      await model.updateComplete;
      if(ticket===staticTicket){model.jumpCameraToGoal();storeOrbit();}
    };
  }
  $("static-toggle").onclick=()=>stage.hidden?openStaticView("r2o"):closeStaticView();
  selector.onchange=()=>openStaticView(selector.value);
  async function openStaticView(id){
    storeOrbit();
    const token=++staticTicket,spec=models[id];
    staticKey=orbitKey();selector.value=id;
    const preset=conditions[staticKey],saved=savedOrbits.get(staticKey);
    const initial=({"07":270,"03":90,"05":180})[preset.view]+"deg 75deg 105%";
    capture.hidden=false;capture.disabled=true;$("fixed-figure").hidden=true;$("angle-tools").hidden=true;
    $("static-toggle").setAttribute("aria-expanded","true");$("static-toggle").textContent=id==="r19"?"R2Oの固定画像に戻る":"固定の向きに戻る";
    stage.hidden=false;stage.setAttribute("aria-busy","true");
    $("mplate").setAttribute("hidden","");$("mzoom").hidden=true;$("mclear").hidden=true;
    if(zoom.m?.mode==="pick"){zoom.m=false;paintMark("m");}
    describeComparison();$("mlabel").textContent="読み込み中";$("static-status").textContent=spec.name+"を読み込み中…";
    const failed=()=>{
      if(token!==staticTicket)return;
      staticViewer=null;stage.replaceChildren();
      closeStaticView(id.toUpperCase()+"を開けませんでした。写真はそのまま、R2Oの固定画像で比較できます。");
    };
    try{
      if(!customElements.get("model-viewer"))await import("../vendor/model-viewer.min.js");
      if(token!==staticTicket)return;
      // Isolate pending loads so a late event cannot label or capture a previous model.
      if(!staticViewer?.loaded||staticViewer.dataset.staticModel!==id){
        staticViewer=document.createElement("model-viewer");staticViewer.dataset.staticModel=id;
        for(const [key,value] of Object.entries({"camera-controls":"","max-camera-orbit":"auto auto 135%","disable-pan":"","alt":spec.name+"。好きな向きに回せます。","touch-action":"pan-y","interaction-prompt":"none","shadow-intensity":"0.5","loading":"eager"}))staticViewer.setAttribute(key,value);
        stage.replaceChildren(staticViewer);
      }
      const model=staticViewer;
      const ready=async()=>{
        if(token!==staticTicket)return;
        try{
          if(saved){
            const {x,y,z}=model.getDimensions();
            model.setAttribute("camera-orbit",saved.theta+"rad "+saved.phi+"rad "+(saved.distance*Math.hypot(x,y,z))+"m");
            model.setAttribute("field-of-view",saved.fov+"deg");
          }
          await model.updateComplete;
          if(token!==staticTicket)return;
          model.jumpCameraToGoal();
          await new Promise(requestAnimationFrame);
          if(token!==staticTicket)return;
          stage.removeAttribute("aria-busy");capture.disabled=false;$("angle-tools").hidden=false;
          $("mlabel").textContent="自由に回転";
          $("static-status").textContent="ドラッグで回転、ホイールで拡大・縮小。向きを決めたら比較図に印とメモを残そう。";
        }catch{failed();}
      };
      if(!saved){model.setAttribute("camera-orbit",initial);model.removeAttribute("field-of-view");}
      if(model.loaded){await ready();return;}
      const removeListeners=()=>{model.removeEventListener("load",loaded);model.removeEventListener("error",error);};
      const loaded=()=>{removeListeners();void ready();};
      const error=()=>{removeListeners();failed();};
      model.addEventListener("load",loaded);model.addEventListener("error",error);
      model.setAttribute("src",spec.src);
    }catch{failed();}
  }
  window.bio3dReturnStatic=async(id,photoId)=>{
    if(id!=="r19"&&id!=="r2o")id="r2o";
    if(data.step==="c"){page(displayedKey&&displayedKey!=="a"?"b":"a");persist();}
    const key=orbitKey(), seq=++freeSeq;
    if(photoId&&photoFor(key)!==photoId){
      if(photoId===conditions[key].photo){zoom.p=false;updatePair(true);}
      else{
        try{
          const next=await window.bio3dCC0.get(photoId);
          if(!next)throw Error();
          const preview=new Image();preview.src=next.previewSrc;await preview.decode();
          if(seq!==freeSeq||$("desk").hidden)return;
          zoom.p=false;showPhoto(next);placeFree(data.step);
        }catch{
          if(seq!==freeSeq||$("desk").hidden)return;
          $("free-photo-info").hidden=false;
          $("free-photo-info").textContent="保存された実写は読み込めませんでした。左の写真を確認してください。";
        }
      }
    }
    if(stage.hidden||selector.value!==id)await openStaticView(id);
    $("desk").focus({preventScroll:true});$("desk").scrollIntoView({block:"start"});
  };
  capture.onclick=async()=>{
    const m=staticViewer, key=staticKey, token=staticTicket, photoId=key===null?null:photoFor(key);
    const current=()=>token===staticTicket&&key===staticKey&&photoId===photoFor(key)&&!$("static-stage").hidden&&!$("desk").hidden;
    if(capture.disabled||!m?.loaded||key===null||!current())return;
    capture.disabled=true;
    try{
      const board=window.bio3dCaptureBoard;
      if(typeof board?.openCapture!=="function")throw Error("比較図の道具を開けません。PCの作業画面を更新し、もう一度お試しください。");
      // Freeze this rendered frame and its pose together, before asynchronous sizing.
      const {theta,phi}=m.getCameraOrbit(),raw=m.toDataURL("image/png");
      if(!raw.startsWith("data:image/png;base64,"))throw Error("画面の画像を取得できません。少し向きを動かして、もう一度お試しください。");
      const pic=new Image();pic.src=raw;await pic.decode();
      if(!current())return;
      const ratio=Math.min(1,960/Math.max(pic.naturalWidth,pic.naturalHeight)),cv=document.createElement("canvas");
      cv.width=Math.max(1,Math.round(pic.naturalWidth*ratio));cv.height=Math.max(1,Math.round(pic.naturalHeight*ratio));
      const ctx=cv.getContext("2d");if(!ctx)throw Error("このブラウザーでは比較図を作れません。");
      ctx.fillStyle="#edf1eb";ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(pic,0,0,cv.width,cv.height);
      const horizontal=(Math.round(theta*180/Math.PI)%360+360)%360,vertical=Math.round(phi*180/Math.PI);
      await board.openCapture({image:cv.toDataURL("image/jpeg",.9),kind:"static",staticModel:m.dataset.staticModel,label:models[m.dataset.staticModel].label,pose:`水平方向 ${horizontal}° ／ 真上から ${vertical}°`,photoHint:photoId,plateFocus:chosenFocus(),plateMarks:chosenMarks()});
      if(current())$("static-status").textContent="この向きの画像を比較図に渡しました。別の向きでも試せます。";
    }catch(err){if(current())$("static-status").textContent=err instanceof Error&&/[ぁ-んァ-ン一-龯]/.test(err.message)?err.message:"この向きの画像を読み取れません。3Dを少し動かして、もう一度お試しください。";}
    finally{if(token===staticTicket&&key===staticKey)capture.disabled=false;}
  };
  const fixed=$("fixed-figure");
  fixed.onclick=async()=>{
    const key=orbitKey(),item=conditions[key],photoId=photoFor(key),seq=freeSeq;
    if(fixed.disabled||!$("static-stage").hidden)return;fixed.disabled=true;
    try{
      const board=window.bio3dCaptureBoard;if(!board)throw Error("比較図を開けません。観察画面を読み直してください。");
      const pic=new Image();pic.src="basic/view-"+item.view+".webp";await pic.decode();
      if(seq!==freeSeq||key!==orbitKey()||$("desk").hidden||!$("static-stage").hidden)return;
      const cv=document.createElement("canvas");cv.width=900;cv.height=684;
      const ctx=cv.getContext("2d"),sc=Math.min(1000/pic.naturalWidth,760/pic.naturalHeight),w=pic.naturalWidth*sc,h=pic.naturalHeight*sc;
      ctx.fillStyle="#edf1eb";ctx.fillRect(0,0,900,684);ctx.scale(.9,.9);ctx.drawImage(pic,(1000-w)/2,(760-h)/2,w,h);
      await board.openCapture({image:cv.toDataURL("image/jpeg",.92),kind:"static",staticModel:"r2o",label:models.r2o.label,pose:views[item.view]+"（固定視点 "+item.view+"）",photoHint:photoId,plateFocus:chosenFocus(true),plateMarks:chosenMarks(true)});
    }catch(e){$("static-status").textContent=e instanceof Error&&/[ぁ-んァ-ン一-龯]/.test(e.message)?e.message:"比較図を作れませんでした。元の組は変えていません。もう一度お試しください。";}
    finally{fixed.disabled=false;}
  };

  function reportFigure(path,label,markData){
    const f=el("figure"),cap=el("figcaption",label),svg=sEl("svg",{viewBox:"0 0 1000 760",class:"reportplate",role:"img","aria-label":label+(markData?"（注目点に輪印）":"")});
    svg.append(sEl("image",{href:"basic/"+path+".webp",width:1000,height:760}));
    if(markData){const g=sEl("g",{class:"pin",transform:"translate("+markData.x*1000+" "+markData.y*760+")"});g.append(sEl("circle",{r:44}),sEl("circle",{r:39}));svg.append(g);}f.append(cap,svg);return f;
  }
  function line(block,label,value){if(!value)return;const p=el("p");p.append(el("b",label+"　"),document.createTextNode(value));block.append(p);}
  function report(){
    const card=el("article","","reportcard"),rounds=roundEvidence();
    const staticSeen=!!(data.initial.trim()||data.a.pmark||data.a.mmark||rounds.length>1);
    $("progress").textContent="最初の予想を裏づけたり、考えを変えたりした図を選びましょう。決められない理由も大切な記録です。";
    card.append(el("h3",(data.team.trim()?data.team.trim()+"の":"")+"カワセミ観察レポート"),el("p","テーマ："+data.part));
    line(card,"最初の問い・予想",data.prediction);
    const selected=data.figureSelection??(staticSeen?rounds.map(r=>r.key):[]);
    for(const box of figBox.querySelectorAll("input"))box.checked=selected.includes(box.value);
    const showRounds=roundEvidence(true).filter(r=>selected.includes(r.key));
    showRounds.forEach(r=>{
      const block=el("section","","reportblock");block.append(el("h4",r.key!=="a"?"比べ直した組："+r.condition:"最初の比較：右向き"));
      const pair=el("div","","reportpair");pair.append(reportFigure(r.photo,"実写 "+r.photo+"・"+photos[r.photo].label,r.pmark),reportFigure("view-"+r.view,"静止3D R2O："+views[r.view]+"（視点 "+r.view+"）",r.mmark));block.append(pair);
      line(block,"この組で確かめたこと",r.reason);line(block,"見えたこと",r.note);line(block,"予想との関係",r.outcome);
      const src=el("p","実写：","source"),link=el("a",photos[r.photo].observer+"／CC0 "+sourceURL(r.photo));link.href=sourceURL(r.photo);src.append(link);block.append(src);card.append(block);
    });
    if(data.motionSource||data.motionNote){line(card,"選んだ資料",data.motionSource);line(card,"試したこと・見えたこと",data.motionNote);}
    for(const r of data.freeChecks){if(!r.source.trim()&&!r.note.trim())continue;const block=el("section","","reportblock");block.append(el("h4","選んだ比較"));line(block,"使った資料・向き",r.source);line(block,"試したこと・見えたこと",r.note);card.append(block);}
    for(const m of data.motion){const block=el("section","","reportblock");block.append(el("h4","発展の証拠："+m.label));line(block,"資料・時点",m.source);line(block,"観察",m.observation);line(block,"未確認",m.uncertainty);card.append(block);}
    for(const [i,m] of data.r11.entries()){const block=el("section","","reportblock");block.append(el("h4","飛行の観察 "+(i+1)+"｜"+m.task));line(block,"資料",m.source);line(block,"視点・場面",m.view);line(block,"読み取ったこと",m.note);card.append(block);}
    line(card,"仲間の別の見方",data.peer);line(card,"分かったこと・変わったこと",data.conclusion);line(card,"限界・次に確かめたいこと",data.limit);
    if(showRounds.length)card.append(el("p","モデル：新谷正嶺（Seine A. Shintani）「Reference-to-One カワセミ3Dデジタル標本」／CC BY 4.0（creativecommons.org/licenses/by/4.0/）。図は固定視点の教材画像と観察用の切り抜き。大きさは実寸比較ではありません。","source"));
    $("preview").replaceChildren(card);$("printout").replaceChildren(card.cloneNode(true));
    $("peer-summary").textContent=data.peer?"仲間からの見方："+data.peer:"メモは任意です。";
    $("peer-show").disabled=!staticSeen;
    if(!staticSeen&&!data.peer.trim())$("peer-summary").textContent="写真や3Dの画像に印やメモを残すと、仲間に図だけを見せられます。";
  }
  $("peer-show").onclick=()=>{
    const pics=$("peer-pictures");pics.replaceChildren();
    for(const r of roundEvidence()){pics.append(el("h3",r.condition));const pair=el("div","","reportpair");pair.append(reportFigure(r.photo,"実写 "+r.photo+"・"+photos[r.photo].label,r.pmark),reportFigure("view-"+r.view,"静止3D R2O："+views[r.view]+"（視点 "+r.view+"）",r.mmark));pics.append(pair);}
    $("peer-field").value=data.peer;$("peer-box").showModal();$("peer-box").scrollTop=0;
  };
  $("peer-field").oninput=()=>{data.peer=$("peer-field").value;persist();};
  $("peer-done").onclick=()=>{report();$("peer-box").close();};
  $("peer-box").addEventListener("close",()=>{report();$("peer-show").focus();});
  function page(step,scroll=false){

    data.step=step;document.querySelectorAll("[data-step]").forEach(b=>{if(b.dataset.step===step)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");});
    $("desk").hidden=step==="c";$("summary").hidden=step!=="c";
    if(step!=="c"){
      if(displayedKey!==orbitKey())updatePair();
      $("prediction").value=data.prediction;
      $("recall").textContent=data.prediction.trim()?"最初の問い・予想："+data.prediction:"先に図を比べてから、問いを決めても構いません。";
    }else{
      ++freeSeq;
      $("back-to-pair").dataset.go=displayedKey&&displayedKey!=="a"?"b":"a";
      for(const k of ["team","conclusion","limit","motionSource","motionNote"])$(k).value=data[k];
      $("report-question").value=data.prediction;report();
    }
    placeFree(step);
    if(scroll){const dest=$(step==="c"?"summary":"desk"); dest.focus({preventScroll:true});dest.scrollIntoView({block:"start"});}
  }
  document.querySelectorAll("[data-step],[data-go]").forEach(b=>b.addEventListener("click",()=>{page(b.dataset.step||b.dataset.go,true);persist();}));
  $("variant").onchange=()=>{data.variant=$("variant").value;updatePair();persist();};
  for(const id of ["part","initial","prediction","team","conclusion","limit","motionSource","motionNote","reason","finding","outcome"]){
    $(id).addEventListener("input",()=>{if(["reason","finding","outcome"].includes(id))data.trials[data.variant][id]=$(id).value;else data[id]=$(id).value;if(id==="initial")firstHint();if(id==="finding")trialPresence();persist();if(data.step==="c")report();});
  }
  $("report-question").oninput=()=>{data.prediction=$("report-question").value;persist();report();};
  window.addEventListener("beforeprint",report);$("print").onclick=()=>{report();window.print();};
  $("backup").onclick=()=>{
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=url;a.download="Bio3D_studio_"+new Date().toISOString().replace(/[:.]/g,"-")+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    $("file-msg").textContent="続き用JSONを書き出しました。移動する端末へファイルを持っていってください。比較図の画像や編集データは別に保存してください。";
  };
  $("restore").onchange=async(e)=>{
    const file=e.target.files[0];if(!file)return;
    const before=JSON.stringify(data);
    try{
      if(file.size>320000)fail();const imported=normalize(JSON.parse(await file.text()));
      if(JSON.stringify(data)!==before)throw Error("読込中に作業が更新されました。現在の記録を残しました。");
      if((hasWork()||hasFreeWork())&&!window.confirm("このスタジオの作業を、選んだファイルの内容に置き換えます。必要な作業は先にJSONを保存してください。進めますか？")){$("file-msg").textContent="読み込みを中止しました。元の記録は変わりません。";return;}
      if(staticKey!==null)closeStaticView();savedOrbits.clear();photoDrafts.clear();viewsInTab.clear();displayedKey=null;freePhoto=null;data=imported;renderFree();page(data.step);restoreFlight();persist();$("file-msg").textContent="続き用ファイルを読み込みました。上の作業に戻れます。";
    }catch{$("file-msg").textContent="読み込めませんでした。元の記録は変更していません。このスタジオの続き用JSONを選んでください。";}finally{e.target.value="";}
  };
  if(!storagePaused)$("autosave").textContent=storageSnapshot===null?"作業はこのブラウザーに自動保存":"このPCの作業を再開しました";
  // Keep a team's open-ended comparisons in the same autosave, backup and printout as the figures.
  const freePanel=$("motionNote").closest("details"), freeList=el("div"), addCheck=el("button","比較メモをもう1枚追加"), freeStatus=el("p","","tip");
  const freeHome=document.createComment("optional comparisons"),freeDesk=document.createComment("optional comparisons during observation");
  freePanel.before(freeHome);$("bnotes").after(freeDesk);
  function placeFree(step){
    const anchor=step==="b"||(step==="a"&&freePhoto)?freeDesk:freeHome;
    if(anchor.nextSibling!==freePanel)anchor.after(freePanel);
    for(const key of ["motionNote","motionSource"])$(key).value=data[key];
  }
  addCheck.type="button";freeStatus.setAttribute("role","status");freePanel.append(freeList,addCheck,freeStatus);
  function renderFree(){
    freeList.replaceChildren();addCheck.disabled=data.freeChecks.length>=8;
    freeStatus.textContent=addCheck.disabled?"追加できるメモは8枚までです。":"";
    data.freeChecks.forEach((row,idx)=>{
      const box=el("fieldset","","free-check"),legend=el("legend","追加の比較メモ "+(idx+1));
      box.append(legend);freeList.append(box);
      for(const [key,caption,tag,limit] of [["source","何を使った？（写真の番号、見る向きなど）","input",200],["note","何を試して、どう見えた？","textarea",1200]]){
        const lab=el("label",caption),field=el(tag);field.maxLength=limit;field.value=row[key];field.dataset.checkField=key;
        field.oninput=()=>{row[key]=field.value;persist();if(data.step==="c")report();};lab.append(field);box.append(lab);
      }
      const remove=el("button","このメモを外す");remove.type="button";remove.onclick=()=>{
        if((row.source.trim()||row.note.trim())&&!window.confirm("この比較メモだけを外しますか？"))return;
        data.freeChecks.splice(idx,1);renderFree();persist();report();addCheck.focus();
      };box.append(remove);
    });
  }
  addCheck.onclick=()=>{if(data.freeChecks.length>=8)return;data.freeChecks.push({source:"",note:""});renderFree();persist();freeList.lastElementChild?.querySelector("input")?.focus();};
  const figBox=el("details","","extension figure-choices");figBox.id="figure-choices";
  figBox.append(el("summary","メモの印刷に使う固定画像を選ぶ"),el("p","話したい図だけに絞れます。チェックを外しても、その図に付けた印や観察メモは消えません。"));
  for(const r of roundEvidence(true)){
    const label=el("label"),box=el("input");box.type="checkbox";box.value=r.key;
    label.append(box,document.createTextNode(r.condition));figBox.append(label);
    box.onchange=()=>{data.figureSelection=[...figBox.querySelectorAll("input:checked")].map(b=>b.value);persist();report();};
  }
  $("preview").before(figBox);
  renderFree();page(data.step,false);restoreFlight();
})();

document.getElementById("reset-memo").onclick=()=>{if(confirm("このブラウザーの観察メモをすべて消します。元には戻せません。比較図は別に残ります。消してよいですか？")){try{localStorage.removeItem("bio3d.lab.static.v1");location.reload();}catch{alert("端末の記録にアクセスできません。");}}};
