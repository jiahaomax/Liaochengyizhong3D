// 全校鸟瞰和远处用与精模同位置的简模。只在接近时加载一次，切换时留出缓冲距离。
let gateRequested=false, gateDetail=null;
function updateWestGate(eye){
 const range=Math.hypot(eye.x+45,eye.y-3,eye.z);
 if(!gateRequested&&range<165){
  gateRequested=true;
  loadWestGate().then(group=>{
   gateDetail=group;
   group.visible=false;
   changed=true
  }).catch(error=>{
   console.error('西门精模未加载',error);
   toast('西门精模加载失败，保留室外简模')
  })
 }
 if(!gateDetail)return;
 const detailed=range<(gateDetail.visible?150:136);
 if(gateDetail.visible===detailed)return;
 gateDetail.visible=detailed;
 for(const mesh of proxyMeshes.westgate)mesh.visible=!detailed;
 renderer.shadowMap.needsUpdate=true
}

/* 西门沿用教学楼的 GLB 和离线包入口。Blender 已导出校园世界坐标，
   此处保留各节点的局部变换，按图元绑定内嵌的颜色、法线和金属粗糙度贴图。 */
async function loadWestGate(){
 const {data,buffer,g,bin,attr}=await loadModelData('westgate');
 if(data.bytes!==buffer.byteLength)throw Error('请同步更新西门模型和清单');
 const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const maps=new Map();
 function texture(slot,color=false){
  if(!slot)return null;
  const item=g.textures[slot.index];
  const source=item.extensions?.EXT_texture_webp?.source??item.source;
  const key=source+':'+color;
  if(maps.has(key))return maps.get(key);
  const image=g.images[source],view=g.bufferViews[image.bufferView];
  if(!view||view.buffer!==0||slot.texCoord)throw Error('西门仅支持 GLB 内嵌贴图和首套 UV');
  const bytes=new Uint8Array(buffer,bin+(view.byteOffset||0),view.byteLength);
  const url=URL.createObjectURL(new Blob([bytes],{type:image.mimeType}));
  const ready=new T.TextureLoader().loadAsync(url).then(map=>{
   map.flipY=false;
   map.wrapS=map.wrapT=T.RepeatWrapping;
   map.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
   map.anisotropy=anisotropy;
   return map
  }).finally(()=>URL.revokeObjectURL(url));
  maps.set(key,ready);
  return ready
 }
 const materials=new Map();
 async function material(index,a){
  const def=g.materials[index],p=def.pbrMetallicRoughness;
  const rgba=p.baseColorFactor||[1,1,1,1];
  const pane=def.name==='guardWest'||def.name==='guardSouth';
  const transparent=pane||def.alphaMode==='BLEND';
  const [map,normalMap,orm]=await Promise.all([
   texture(p.baseColorTexture,true),texture(def.normalTexture),texture(p.metallicRoughnessTexture)
  ]);
  const strength=def.normalTexture?.scale??1;
  const m=new T.MeshStandardMaterial({
   name:def.name,color:new T.Color().fromArray(rgba),map,vertexColors:a.COLOR_0!=null,
   normalMap,normalScale:new T.Vector2(strength,a.TANGENT==null?-strength:strength),
   roughness:p.roughnessFactor??1,roughnessMap:orm,metalness:p.metallicFactor??1,metalnessMap:orm,
   transparent,opacity:rgba[3],depthWrite:!transparent,
   side:def.doubleSided&&!pane?T.DoubleSide:T.FrontSide
  });
  // 玻璃有厚度，只绘制迎向相机的一面。正看能透进值班室，掠视时天光变强。
  if(pane)m.defines.GATE_PANE=1;
  if(def.name==='schoolGold'||def.name==='schoolBronze')m.defines.GATE_NAME=1;
  if(def.name==='schoolGold')m.defines.GATE_GOLD=1;
  m.onBeforeCompile=westGateFinish;
  return m
 }
 const fields={POSITION:'position',NORMAL:'normal',TANGENT:'tangent',TEXCOORD_0:'uv',COLOR_0:'color'};
 const meshes=await Promise.all(g.meshes.map(async mesh=>{
  const pieces=await Promise.all(mesh.primitives.map(async p=>{
   const a=p.attributes,geometry=new T.BufferGeometry();
   if((p.mode??4)!==4||a.POSITION==null||a.NORMAL==null)throw Error('西门构件格式错误 '+mesh.name);
   for(const [key,name] of Object.entries(fields))if(a[key]!=null)geometry.setAttribute(name,attr(a[key]));
   if(p.indices!=null)geometry.setIndex(attr(p.indices));
   const key=[p.material,a.COLOR_0!=null,a.TANGENT!=null].join('/');
   if(!materials.has(key))materials.set(key,material(p.material,a));
   const m=await materials.get(key);
   const part=new T.Mesh(geometry,m);
   part.name=mesh.name;
   part.castShadow=!m.transparent;
   part.receiveShadow=true;
   return part
  }));
  return pieces.length===1?pieces[0]:new T.Group().add(...pieces)
 }));
 function node(index){
  const n=g.nodes[index],obj=n.mesh==null?new T.Group():meshes[n.mesh].clone();
  obj.name=n.name||obj.name;
  if(n.matrix)obj.applyMatrix4(new T.Matrix4().fromArray(n.matrix));
  else{
   if(n.translation)obj.position.fromArray(n.translation);
   if(n.rotation)obj.quaternion.fromArray(n.rotation);
   if(n.scale)obj.scale.fromArray(n.scale)
  }
  for(const child of n.children||[])obj.add(node(child));
  return obj
 }
 const group=new T.Group();
 group.name='westgate';
 group.userData.manifest=data;
 for(const i of g.scenes[g.scene??0].nodes)group.add(node(i));
 scene.add(group);
 renderer.shadowMap.needsUpdate=true;
 return group
}

// 沿用校园的天空和雾色，在现有灯光上补足金属与窗面的近似环境反射。
// 三种模式共用材质和顶点色，不再为倒影重绘一次校园。
function westGateFinish(shader){
 const {modelStudy,mistColor,skyTint}=styleUniforms;
 Object.assign(shader.uniforms,{modelStudy,mistColor,skyTint});
 shader.fragmentShader='uniform float modelStudy;\nuniform vec3 mistColor,skyTint;\n'+shader.fragmentShader
 .replace('#include <metalnessmap_fragment>',`
  #include <metalnessmap_fragment>
  float tone=dot(diffuseColor.rgb,vec3(.213,.715,.072));
  #ifdef GATE_NAME
   // 白模用深浅两级灰区分字面与铜边，避免字和砖墙同亮。
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052+.32*tone),modelStudy);
  #else
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.816,.832,.815)*(.78+.22*tone),modelStudy);
  #endif
  metalnessFactor*=1.-modelStudy;
  roughnessFactor=mix(roughnessFactor,.88,modelStudy);`)
 .replace('#include <opaque_fragment>',`
  vec3 eye=normalize(vViewPosition);
  vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
  vec3 air=mix(mistColor,skyTint,smoothstep(.02,.76,ray.y));
  vec3 ambient=mix(vec3(.24,.22,.17),air,smoothstep(-.12,.28,ray.y));
  float edge=pow(1.-saturate(abs(dot(eye,normal))),4.);
  #ifdef GATE_PANE
   diffuseColor.a=.26+.13*roughnessFactor+.49*edge;
   outgoingLight+=ambient*(.26+.43*edge)*(1.-roughnessFactor*.88);
   outgoingLight+=air*.18*smoothstep(.12,.72,ray.y)*(1.-modelStudy);
  #else
   outgoingLight+=ambient*(1.-modelStudy)*(1.-roughnessFactor*.8)*
     (metalnessFactor*diffuseColor.rgb*.66+vec3(.025+.084*edge));
   #ifdef GATE_GOLD
    // 只给抛光字面补天空、檐影和地面反射。视线变化时亮带顺着笔锋移动。
    float overhang=smoothstep(.08,.31,ray.y);
    float sky=smoothstep(-.08,.09,ray.y)*(1.-overhang);
    float road=1.-smoothstep(-.42,-.09,ray.y);
    outgoingLight+=diffuseColor.rgb*metalnessFactor*(1.-modelStudy)*
      (.11+sky*vec3(.76,.71,.55)+road*vec3(.32,.24,.13));
   #endif
  #endif
  #include <opaque_fragment>`)
}
