// GLB reader scoped to the locally produced Kingfisher display files.
async function bird(T,bytes,decode){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.length),n=dv.getUint32(12,true);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(8,true)!==bytes.length)throw Error('Invalid payload');
 const j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+n)));
 if(j.animations.length!==1||!['AlcedoLevel49','AlcedoHover49','AlcedoRise48','AlcedoLook49'].includes(j.animations[0].name))throw Error('モデルの入力を確認してください');
 const isLook=j.animations[0].name==='AlcedoLook49';
 if(j.meshes.length!==1||j.meshes[0].primitives.length!==(isLook?13:16)||j.animations[0].channels.length!==(isLook?3:10)||j.skins[0].joints.length!==23||[...j.images,...j.buffers].some(it=>it.uri))throw Error('読み込み対象と形式が異なります');
 const offset=n+28;
 const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}, types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
 const buffers=new Map();
 function attr(i){
  if(buffers.has(i))return buffers.get(i);
  const a=j.accessors[i],v=j.bufferViews[a.bufferView],N=widths[a.type],C=types[a.componentType];
  if(a.sparse||v?.byteStride)throw Error('Unsupported format');
  const data=v?new C(bytes.buffer,bytes.byteOffset+offset+(v.byteOffset||0)+(a.byteOffset||0),N*a.count):new C(a.count*N);
  const result=new T.BufferAttribute(data,N,!!a.normalized);buffers.set(i,result);return result;
 }
 const tex=[];
 for(const t of j.textures){
  const im=j.images[t.source],v=j.bufferViews[im.bufferView],p=offset+(v.byteOffset||0);
  const map=await decode(bytes.subarray(p,p+v.byteLength),im.mimeType);
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.wrapS=map.wrapT=T.RepeatWrapping;tex.push(map);
 }
 const scene=new T.Scene(),skin=j.skins[0],skinned=j.nodes.find(o=>o.skin===0);
 const bones=j.nodes.map(d=>{
  const b=new T.Bone();b.name=d.name;
  if(d.translation)b.position.fromArray(d.translation);
  if(d.rotation)b.quaternion.fromArray(d.rotation);
  if(d.scale)b.scale.fromArray(d.scale);
  return b;
 });
 j.nodes.forEach((d,i)=>{for(const k of d.children||[])bones[i].add(bones[k])});
 scene.add(bones[skin.skeleton]);scene.updateMatrixWorld(true);
 const ibm=attr(skin.inverseBindMatrices).array;
 const rig=new T.Skeleton(skin.joints.map(i=>bones[i]),skin.joints.map((_,i)=>new T.Matrix4().fromArray(ibm,16*i)));
 const meshes=[];
 for(const p of j.meshes[0].primitives){
  const g=new T.BufferGeometry();
  for(const [k,q] of Object.entries({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',TEXCOORD_1:'uv1',COLOR_0:'color',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'})){
   if(p.attributes[k]!=null)g.setAttribute(q,attr(p.attributes[k]));
  }
  g.setIndex(attr(p.indices));
  g.morphTargetsRelative=true;
  g.morphAttributes.position=p.targets.map(t=>attr(t.POSITION));
  if(p.targets.every(t=>t.NORMAL!=null))g.morphAttributes.normal=p.targets.map(t=>attr(t.NORMAL));
  const m=j.materials[p.material],f=m.pbrMetallicRoughness,e=m.extensions||{};
  const mat=new T.MeshPhysicalMaterial({name:m.name,roughness:f.roughnessFactor??1,metalness:f.metallicFactor??1,
   vertexColors:!!g.attributes.color,side:m.doubleSided?T.DoubleSide:T.FrontSide,
   map:f.baseColorTexture?tex[f.baseColorTexture.index]:null});
  if(m.normalTexture){
    const normals=tex[m.normalTexture.index];normals.colorSpace=T.NoColorSpace;
    normals.channel=m.normalTexture.texCoord||0;
    mat.normalMap=normals;mat.normalScale.setScalar(m.normalTexture.scale);
  }
  if(f.baseColorFactor)mat.color.fromArray(f.baseColorFactor);
  if(f.metallicRoughnessTexture){
   const packed=tex[f.metallicRoughnessTexture.index];
   packed.colorSpace=T.NoColorSpace;
   mat.roughnessMap=packed;mat.metalnessMap=packed;
  }
  if(e.KHR_materials_specular)mat.specularIntensity=e.KHR_materials_specular.specularFactor??1;
  if(e.KHR_materials_sheen){
   mat.sheen=1;mat.sheenColor.fromArray(e.KHR_materials_sheen.sheenColorFactor);
   mat.sheenRoughness=e.KHR_materials_sheen.sheenRoughnessFactor;
  }
  const mesh=new T.SkinnedMesh(g,mat);mesh.frustumCulled=false;
  
  scene.add(mesh);mesh.bind(rig,new T.Matrix4());meshes.push(mesh);
 }
 const clips={};
 for(const a of j.animations){
  let duration=0;
  const tracks=a.channels.map(ch=>{
   const s=a.samplers[ch.sampler],{node,path}=ch.target;
   const cubic=s.interpolation==='CUBICSPLINE';if(!cubic && s.interpolation!=='LINEAR')throw Error('Unsupported interpolation');
   const times=attr(s.input).array,values=attr(s.output).array;
   duration=Math.max(duration,times[times.length-1]);
   const width=values.length/times.length/(cubic?3:1),output=new Float64Array(width);
   let interpolate;
   if(!cubic)interpolate=path==='rotation'?new T.QuaternionLinearInterpolant(times,values,width,output):new T.LinearInterpolant(times,values,width,output);
   function hermite(t){
     let l=0,r=times.length-1;
     while(r-l>1){const m=(r+l)>>1;if(t<times[m])r=m;else l=m}
     const h=times[r]-times[l],u=(t-times[l])/h,a=1-u,idx=(l*3+1)*width;
     let n=0;
     for(let k=0;k<width;k++){
       const i=idx+k;
       const p=(1+2*u)*a*a*values[i]+h*u*a*a*values[i+width]-h*u*u*a*values[i+width*2]+u*u*(3-2*u)*values[i+width*3];
       output[k]=p;n+=p*p;
     }
     if(path==='rotation'){n=Math.sqrt(n);for(let k=0;k<4;k++)output[k]/=n}
     return output;
   }
   return t=>{
    const v=cubic?hermite(t):interpolate.evaluate(t);
    if(path==='weights')for(const m of meshes)for(let k=0;k<v.length;k++)m.morphTargetInfluences[k]=v[k];
    else bones[node][{translation:'position',rotation:'quaternion',scale:'scale'}[path]].fromArray(v);
   };
  });
  clips[a.name]={duration,tracks};
 }
 const rest=skinned.weights||j.meshes[0].weights;
 function set(name,t){
  j.nodes.forEach((d,i)=>{
   bones[i].position.fromArray(d.translation||[0,0,0]);bones[i].quaternion.fromArray(d.rotation||[0,0,0,1]);bones[i].scale.fromArray(d.scale||[1,1,1]);
  });
  for(const m of meshes)for(let k=0;k<rest.length;k++)m.morphTargetInfluences[k]=rest[k];
  for(const fn of clips[name].tracks)fn(t);
  scene.updateMatrixWorld(true);rig.update();
 }
 scene.add(new T.HemisphereLight(0xf8fbff,0xffeee5,1.95));
 for(const [x,y,z,I] of [[-3,3,-2,1.47],[2,3,3,1.23],[-1,-3,2,.84]]){
  const l=new T.DirectionalLight(0xfffcf7,I);l.position.set(x,y,z);scene.add(l);
 }
 return {scene,bones,meshes,clips,set,dispose(){for(const m of meshes){m.geometry.dispose();m.material.dispose()} rig.dispose();for(const t of tex)t.dispose();scene.clear()}};
}
