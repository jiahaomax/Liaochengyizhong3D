/* 校园 GLB 共用加载与校验。教学楼按构件实例装配，西门按节点及内嵌材质装配。
   网站按相对路径加载相同的文件，离线版由 build.mjs 注入二进制。 */
const INDOOR_PACK=null;
// 离线版直接解码到字节数组。旧版浏览器也只分配目标缓冲区，避免构造上百万项的普通数组。
function decodeModelBuffer(bin){
 if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(bin).buffer;
 const raw=atob(bin),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes.buffer
}

// 只使用 room_frame 的两面连续侧墙、地板和顶板。前后两面全部视为开口，
// 透过门窗可以看见其他楼层和对面的楼。矩形伸入墙芯，开口向室内略放宽。
function classroomEnclosures(group){
 const walls=group.getObjectByName('room.plaster'),rooms=[];
 const matrix=new T.Matrix4();
 for(let i=0;i<walls.count;i++){
  walls.getMatrixAt(i,matrix);
  const box=new T.Box3(v(.06,-.08,.18),v(9.94,3.54,7.74)).applyMatrix4(matrix).translate(group.position);
  rooms.push({box,inside:box.clone().expandByScalar(-.18)})
 }
 return point=>rooms.find(r=>r.inside.containsPoint(point))?.box
}
function visibleFromClassroom(room,eye,box){
 if(room.intersectsBox(box))return true;
 // 取物体包围盒在开口外的最远深度。此处的视野截面最宽，若仍不相交，
 // 整个物体都会被侧墙或楼板挡住。教室朝向只会绕 Y 轴转半圈。
 const k=Math.max((box.max.z-eye.z)/(room.max.z-eye.z),(box.min.z-eye.z)/(room.min.z-eye.z));
 return k>=1&&box.max.x-eye.x>=k*(room.min.x-eye.x)&&box.min.x-eye.x<=k*(room.max.x-eye.x)&&
   box.max.y-eye.y>=k*(room.min.y-eye.y)&&box.min.y-eye.y<=k*(room.max.y-eye.y)
}

// Three.js 默认按整组实例的包围球裁剪。人在走廊内时，背后的教室也会随整楼绘制。
// 在主相机绘制前把视锥内的实例排到前面。所有变换仍在原缓冲中，阴影和倒影可用整组。
function indoorVisibility(group){
 const batches=[],frustum=new T.Frustum(),projection=new T.Matrix4();
 let main=null;
 for(const mesh of group.children){
  if(!mesh.isInstancedMesh||mesh.count<2||mesh.material.transparent||
     !/^(room|stairs[013]|windowWall|upperHall|upper|wash|lift|wc)\./.test(mesh.name))continue;
  const total=mesh.count,items=[];
  mesh.geometry.computeBoundingBox();
  mesh.computeBoundingSphere();
  for(let i=0;i<total;i++){
   const matrix=new T.Matrix4();
   mesh.getMatrixAt(i,matrix);
   const box=mesh.geometry.boundingBox.clone().applyMatrix4(matrix).translate(group.position);
   items.push({matrix,box:box.expandByScalar(.001),seen:true,index:i})
  }
  const batch={mesh,items,count:total};
  batches.push(batch);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // r160 刷新阴影后，下一次绘制可能沿用前一帧的实例缓冲。此时新排列的
  // 开头和旧排列不对应。等上传完成再缩短绘制范围，旧缓冲始终含完整实例。
  let uploaded=-1;
  mesh.instanceMatrix.onUpload(()=>{uploaded=mesh.instanceMatrix.version});
  // 保持整批包围球不变。透明玻璃和其他有绘制顺序要求的构件不参与重排。
  mesh.onBeforeRender=(_renderer,_scene,view)=>{
   mesh.count=view===main&&uploaded===mesh.instanceMatrix.version?batch.count:total
  };
  mesh.onAfterRender=()=>{mesh.count=total}
 }
 return (view,room)=>{
  if(!view&&!main)return;
  main=view;
  if(view)frustum.setFromProjectionMatrix(projection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
  for(const batch of batches){
   let count=0,dirty=false;
   for(const item of batch.items){
    const seen=!view||(frustum.intersectsBox(item.box)&&(!room||visibleFromClassroom(room,view.position,item.box)));
    if(item.seen!==seen){item.seen=seen;dirty=true}
    if(seen)count++
   }
   if(!dirty)continue;
   batch.count=count;
   let first=0,last=count,moved=false;
   for(const item of batch.items){
    const index=item.seen?first++:last++;
    if(index===item.index)continue;
    batch.mesh.setMatrixAt(index,item.matrix);
    item.index=index;moved=true
   }
   if(moved)batch.mesh.instanceMatrix.needsUpdate=true
  }
 }
}

// 筑梦楼梯间。局部坐标与 facilities.py 中的双跑楼梯一致，两侧楼梯共用一套材质。
const stairFinish=`
  float across=abs(p.x-5.);
  float edge=abs(across-1.3);
  float run=p.x<5.?p.z-1.70:5.70-p.z;
  float grain=(p.z>1.65&&p.z<5.75)||(across>2.32&&p.z>=5.75&&p.z<7.71)?p.x:p.z;
  grain+=.006*sin(13.*p.y+2.*p.x+2.*p.z);
  float fine=1.-smoothstep(.001,.009,fwidth(grain));
  float detail=1.-smoothstep(.018,.14,fwidth(run));
  if(diffuseColor.r>.17 && diffuseColor.r>2.6*diffuseColor.g){
    // 木扶手。顶部较亮，远处渐隐细纹。
    diffuseColor.rgb*=.76+.40*n.y+fine*(.053*sin(grain*311.)+.032*sin(grain*554.));
    diffuseColor.rgb+=vec3(.049,.035,.023)*smoothstep(.82,.99,n.y);
  }else if(diffuseColor.g>.29){
    float shade=1.;
    if(run>0.&&run<4.&&edge<1.16){
      // 每跑十二级。在踏板内缘与立板底部加接触阴影，避免平直斜板也出现条纹。
      float root=n.y>.97?1./3.-mod(run,1./3.):n.z>.97?mod(p.y,.155):1.;
      shade-=detail*.32*(1.-smoothstep(.0,.09,root));
      shade*=.79+.21*smoothstep(.0,.18,abs(edge-1.095));
    }else if(p.z>5.70&&n.y>.97){
      float dist=min(abs(p.z-7.72),abs(across-2.395));
      shade=.69+.31*smoothstep(.0,.33,dist);
    }
    diffuseColor.rgb*=shade*(.87+.19*smoothstep(2.,7.5,p.z));
  }
`;

// 筑梦楼盥洗区。墙砖已有实体勾缝，地面的方砖纹理不能再叠到墙面、台盆和皂液器上。
function washroomFinish(part,key){
 if(key==='tile'&&part!=='basin')return `
  float foot=smoothstep(.0,.36,p.y);
  diffuseColor.rgb*=.78+.22*foot;
  if(p.x<.91&&p.z>1.12&&p.z<5.98){
   // 台面沿墙、龙头底圈和陶瓷翻边的接触阴影，间距与 _vanity 一致。
   float offset=mod(p.z-1.15,1.2)-.60;
   vec2 edge=abs(vec2(p.x-.613,offset))-vec2(.161,.265);
   float rim=1.-smoothstep(.045,.077,length(max(edge,vec2(0.))));
   float tap=1.-smoothstep(.045,.095,length(vec2(p.x-.343,offset)));
   float seam=1.-smoothstep(.0,.11,abs(p.x-.246));
   if(p.y>.834&&p.y<.840)diffuseColor.rgb*=1.-.28*rim-.29*tap-.21*seam;
   if(p.y<.75)diffuseColor.rgb*=.92-.20*smoothstep(.64,.75,p.y);
   if(p.x<.154)diffuseColor.rgb*=.82+.18*smoothstep(.0,.17,abs(p.y-2.21));
  }
 `;
 if(key==='tile')return `
  vec2 q=vec2(p.x-.613,p.z);
  float drain=1.-smoothstep(.035,.085,length(q));
  float shade=1.-smoothstep(.01,.095,length(q-vec2(-.074,.008)));
  diffuseColor.rgb*=1.-.27*drain-.095*shade;
 `;
 if(part==='basin')return `
  vec3 ray=reflect(-normalize(washEye),normalize(cross(dFdx(p),dFdy(p))));
  float band=1.-smoothstep(.0,.18,abs(ray.y-.16));
  float strip=1.-smoothstep(.0,.13,abs(abs(ray.z)-.56));
  vec3 finish=mix(vec3(.29,.32,.35),vec3(1.12,1.18,1.22),smoothstep(-.38,.35,ray.y));
  diffuseColor.rgb*=mix(finish*(.90+.9*band+.58*strip),vec3(1.),study);
 `;
 // 镜中按 5 × 8 米开间近似投影对面隔板、墙裙和灯带。只绘制模糊轮廓，
 // 不复制场景，也不启动额外相机。投影距离与 facilities.py 的 _stalls 同步。
 const male=part==='men';
 return `
  if(p.x>.251&&n.x>.98){
   vec3 ray=normalize(washEye)*vec3(1.,-1.,-1.);
   float tx=(4.84-p.x)/max(.001,ray.x);
   float tz=(ray.z>0.?7.79-p.z:p.z-.14)/max(.001,abs(ray.z));
   vec3 wall=p+min(tx,tz)*ray;
   vec3 tint=${male?'vec3(.195,.327,.311)':'vec3(.412,.256,.220)'};
   vec3 shade=mix(vec3(.32,.39,.40),vec3(.69,.74,.72),smoothstep(-.6,2.82,wall.y));
   shade=mix(shade,tint,.43*(1.-smoothstep(.015,.16,abs(wall.y-.76))));
   float distanceToDoor=(2.99-p.x)/max(.001,ray.x);
   vec2 door=p.zy+distanceToDoor*ray.zy;
   float ends=smoothstep(-.09,.09,min(door.x-${male?'3.78':'1.22'},7.62-door.x));
   float surface=ends*smoothstep(.05,.23,door.y)*(1.-smoothstep(1.88,2.05,door.y));
   // 同一条反射光线跨过镜框时，隔断、门扇上沿和门缝仍保持连续。
   float leaf=mod(door.x-1.22,1.28)-.64;
   float shadow=1.-smoothstep(.0,.092,abs(abs(leaf)-.447));
   float trim=1.-smoothstep(.0,.069,abs(door.y-1.79));
   float rail=1.-smoothstep(.0,.055,abs(door.y-1.96));
   float lock=1.-smoothstep(.025,.128,length(door-vec2(door.x-leaf+.36,1.04)));
   vec3 screen=tint*(.84+.17*clamp(door.y*.55,0.,1.)-.27*shadow-.27*lock);
   screen+=vec3(.091,.12,.12)*trim*(1.-smoothstep(.32,.48,abs(leaf)));
   shade=mix(shade,mix(screen,vec3(.26,.33,.33),rail),surface);
   float ceiling=(3.39-p.y)/max(.001,ray.y);
   vec2 lamp=p.xz+ceiling*ray.xz;
   float dz=min(abs(lamp.y-2.1),abs(lamp.y-5.9));
   float glow=(1.-smoothstep(.03,.25,dz))*(1.-smoothstep(.50,.86,abs(lamp.x-2.5)));
   shade+=vec3(.32,.28,.20)*glow;
   float edge=min(.553-abs(mod(p.z-1.15,1.2)-.6),.556-abs(p.y-1.616));
   shade*=.84+.16*smoothstep(.0,.038,edge);
   shade=mix(shade,vec3(.55,.66,.69),.18+.23*pow(1.-clamp(ray.x,0.,1.),3.));
   diffuseColor.rgb=mix(shade,diffuseColor.rgb,study);
  }
 `
}

async function unpackModel(pack){
 const bytes=decodeModelBuffer(pack.bin);
 if(!pack.gzip)return bytes;
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream).arrayBuffer()
}

// 同一批模型共用一个后台解码器，最后一个任务结束后释放 WebAssembly 内存。
const decodePublishedModel=(()=>{
 let worker,next=0,idle;
 const jobs=new Map();
 function close(reason){
  clearTimeout(idle);
  worker?.terminate();worker=null;
  for(const job of jobs.values()){clearTimeout(job.timer);job.reject(reason)}
  jobs.clear()
 }
 function launch(){
  const current=new Worker('indoor/brotli.js',{type:'module'});
  current.onmessage=({data:{key,buffer,error}})=>{
   const job=jobs.get(key);
   if(!job)return;
   jobs.delete(key);clearTimeout(job.timer);
   if(error)job.reject(Error(error));else job.resolve(buffer);
   if(!jobs.size)idle=setTimeout(()=>close(),5000)
  };
  current.onerror=current.onmessageerror=()=>{
   if(worker===current)close(Error('无法启动 Brotli 解码器'))
  };
  return current
 }
 return (input,data)=>new Promise((resolve,reject)=>{
  clearTimeout(idle);
  worker??=launch();
  const key=++next,timer=setTimeout(()=>close(Error('Brotli 解码超时')),30000);
  jobs.set(key,{resolve,reject,timer});
  try{worker.postMessage({key,input,bytes:data.bytes,crc:data.brotli.crc},[input])}
  catch(err){close(err)}
 })
})();

async function loadModelData(id){
 const path='assets/'+id+'/',pack=INDOOR_PACK?.[id];
 async function read(file,json=false){
  const res=await fetch(path+file);
  if(!res.ok)throw Error(file+' '+res.status);
  return json?res.json():res.arrayBuffer()
 }
 const data=pack?pack.meta:await read('manifest.json',true);
 let buffer;
 if(pack)buffer=await unpackModel(pack);
 else{
  // 只有发布目录的清单带 brotli。本机预览和旧版清单仍用原路径。
  const br=data.brotli;
  if(br&&typeof Worker==='function'&&typeof WebAssembly==='object'){
   try{
    if(br.file!==id+'.'+data.sha256.slice(0,16)+'.br.bin')throw Error('压缩文件名与版本不符');
    const input=await read(br.file);
    if(input.byteLength!==br.bytes)throw Error('压缩模型长度不符');
    buffer=await decodePublishedModel(input,data);
    if(buffer.byteLength!==data.bytes)throw Error('还原长度不符')
   }catch(error){
    console.warn(id+' 压缩资源不可用，改读原始 GLB',error);
    buffer=null
   }
  }
  if(!buffer)buffer=await read(id+'.glb')
 }
 const view=new DataView(buffer),word=i=>view.getUint32(i,true);
 if(word(0)!==0x46546c67||word(4)!==2||data.schema!==1||word(8)!==buffer.byteLength||(data.id||'zhumeng')!==id)throw Error(id+' 资源版本不符');
 const bin=28+word(12),g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,word(12))));
 const arrays={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 function attr(index){
  const a=g.accessors[index],b=g.bufferViews[a.bufferView],Type=arrays[a.componentType],w=widths[a.type];
  if(!Type||!w||b.byteStride||a.sparse||b.buffer!==0)throw Error('不支持压缩或交错的顶点格式');
  return new T.BufferAttribute(new Type(buffer,bin+(b.byteOffset||0)+(a.byteOffset||0),w*a.count),w,!!a.normalized)
 }
 return {data,buffer,g,bin,attr}
}

async function loadBuilding(id){
 const {data,g,attr}=await loadModelData(id);
 const nav=id==='zhumeng'?new BuildingWalk(data):new WingWalk(data);
 const group=new T.Group(),materials=new Map(),furniture=[],lights=[],doors=[];
 const [ox,,oz]=sitePlan[{zhumeng:'build',zhuimeng:'chase',yuanmeng:'yuanN'}[id]];
 group.name=data.name||'筑梦楼';group.position.set(ox,0,oz);
 const fade={value:0};
 function material(key,part){
  const hall=key==='terrazzo';
  const brushed=key==='metal'&&(part==='lift'||part==='wc');
  const wet=(part==='men'||part==='women'||part==='basin')&&(key==='tile'||key==='metal');
  const stairs=key==='matte'&&/^stairs[013]$/.test(part);
  const id=stairs?'stairMatte':brushed?'wingSteel':(wet||part==='desks'||part==='room'||hall)?part+'_'+key:key;
  if(materials.has(id))return materials.get(id);
  const pane=key==='glass',lit=key==='light';
  const m=lit?new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}):new T.MeshLambertMaterial({
   vertexColors:true,transparent:pane,opacity:pane?.88:1,depthWrite:!pane
  });
  if(!lit){
   const contact=hall?hallContact(data.size,nav.blocks[part==='ground'?0:1]):null;
   m.customProgramCacheKey=()=>'zhumeng_'+id;
   m.onBeforeCompile=s=>{
    s.uniforms.study=styleUniforms.modelStudy;
    s.uniforms.indoor=fade;
    if(hall){
     s.uniforms.hallContact={value:contact};
     s.uniforms.hallSize={value:new T.Vector2(...data.size)};
    }
    s.uniforms.dusk=styleUniforms.warm;
    const eye=wet&&key==='metal'?'varying vec3 washEye;\n':'';
    s.vertexShader=eye+'varying vec3 roomP;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nroomP=position;'+(eye?`
      mat4 mount=modelMatrix*instanceMatrix;
      washEye=(cameraPosition-(mount*vec4(position,1.)).xyz)*mat3(mount);`:''));
    s.fragmentShader=`varying vec3 roomP;
     uniform float study,indoor,dusk;
     ${hall?'uniform sampler2D hallContact; uniform vec2 hallSize;':''}
     float grout(vec2 uv,float width){
       vec2 deriv=max(fwidth(uv),vec2(.0001));
       vec2 r=abs(fract(uv-.5)-.5)/deriv;
       return (1.-smoothstep(.0,width,min(r.x,r.y)))*(1.-smoothstep(.19,.74,max(deriv.x,deriv.y)));
     }
     `+eye+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=roomP;
      vec3 n=abs(normalize(cross(dFdx(p),dFdy(p))));
      vec2 uv=n.y>.7?p.xz:vec2(n.x>n.z?p.z:p.x,p.y);
      float noise=fract(52.982*fract(dot(floor(uv*240.),vec2(.06711,.00583))))-.5;
      diffuseColor.rgb*=1.+noise*.036;
      `+(brushed?`
       // 两座楼的走廊金属件。用视线方向近似窗带和地面漫反光，不增加反射相机。
       vec3 ray=reflect(-normalize(vViewPosition)*mat3(viewMatrix),normalize(cross(dFdx(p),dFdy(p))));
       float band=1.-smoothstep(.0,.29,abs(ray.x+.36));
       float streak=1.-smoothstep(.0,.125,abs(ray.x-.18));
       float brush=.027*sin(uv.y*931.+sin(uv.x*13.))*(1.-smoothstep(.001,.005,fwidth(uv.y)));
       vec3 sheen=mix(vec3(.70,.68,.65),vec3(.93,.99,1.04),smoothstep(-.28,.37,ray.y));
       float edgeBand=1.-smoothstep(.0,.125,abs(abs(ray.x)-.77));
       sheen*=.92+.33*band+.23*streak+.29*edgeBand+brush;
       diffuseColor.rgb*=mix(sheen,vec3(1.),study);
      `:'')+(stairs?stairFinish:wet?washroomFinish(part,key):{
       floor:`diffuseColor.rgb*=1.-.20*grout(uv/.60,1.13);
         diffuseColor.rgb*=.8+.2*smoothstep(0.,.64,min(min(p.x,10.-p.x),min(p.z,8.-p.z)));
         diffuseColor.rgb+=.105*smoothstep(4.5,8.,p.z);`,
       terrazzo:`diffuseColor.rgb*=1.-.24*grout(uv/.65,1.05);
        diffuseColor.rgb+=.034*noise;
        float occlusion=texture2D(hallContact,p.xz/hallSize).r;
        diffuseColor.rgb*=1.-.42*occlusion;`,
       ceramic:`diffuseColor.rgb*=1.-.15*grout(uv/vec2(.6,.36),.84);
        diffuseColor.rgb*=.77+.23*smoothstep(.0,.64,min(p.y,abs(3.66-p.y)));`,
       ceiling:`diffuseColor.rgb*=.965-.085*grout(uv/.67,.83);`,
       tile:`diffuseColor.rgb*=1.-.32*grout(uv/vec2(.32,.28),1.33);`,
       mosaic:`diffuseColor.rgb*=1.-.19*grout(uv/vec2(.054,.094),.91);`,
       wood:`// 门扇沿局部 Z 展开。远看时淡出细纹，避免沿走廊移动时出现明暗条带。
        float grain=p.z+.009*sin(12.*p.z+3.7*p.y)+.002*sin(42.*p.z-9.*p.y);
        float fine=1.-smoothstep(.0008,.005,fwidth(grain));
        float broad=1.-smoothstep(.004,.021,fwidth(grain));
        float tone=.958+broad*(.049*sin(107.*grain)+.026*sin(65.*grain+1.8*p.y));
        tone+=fine*(.032*sin(637.*grain)+.021*sin(933.*grain+7.*p.y));
        // 门锁背板与玻璃压条靠近木面时的接触阴影，尺寸与 classroom_door 同步。
        vec2 plate=abs(p.zy-vec2(1.226,.976))-vec2(.039,.0795);
        vec2 bead=abs(p.zy-vec2(.745,1.7315))-vec2(.433,.3395);
        float hardware=1.-smoothstep(.0,.024,length(max(plate,vec2(0.))));
        float surround=1.-smoothstep(.0,.021,length(max(bead,vec2(0.))));
        float wear=1.-smoothstep(.02,.23,p.y);
        diffuseColor.rgb*=tone*(1.-.19*hardware-.12*surround-.16*wear);`,
       glass:`diffuseColor.rgb=mix(vec3(.22,.34,.37),vec3(.085,.16,.18),smoothstep(.8,2.98,p.y));`,
       plaster:`diffuseColor.rgb*=.84+.16*smoothstep(.0,.59,min(p.y,abs(3.57-p.y)));`
      }[key]||'')+`
      `+((part==='room'||part==='desks')?`
       // 窗前的间接光和窗框投影。局部坐标里，教室外窗总在 z=8 一侧。
       float distanceToWindow=clamp(7.84-p.z,0.,7.84);
       float projectedX=p.x-mix(.62,1.11,dusk)*distanceToWindow;
       float projectedY=p.y+mix(.93,.36,dusk)*distanceToWindow;
       float dx=abs(mod(projectedX,3.3333)-1.6667);
       float sash=1.-smoothstep(1.08,1.23,dx);
       float mullion=smoothstep(.0,.085,abs(dx-.622));
       float litArea=smoothstep(.0,.1,projectedX)*(1.-smoothstep(9.9,10.,projectedX));
       float direct=litArea*sash*(.4+.6*mullion)*smoothstep(.89,1.12,projectedY)*(1.-smoothstep(2.96,3.11,projectedY));
       diffuseColor.rgb*=.82+.32*exp(-distanceToWindow*.39);
       diffuseColor.rgb+=mix(vec3(.40,.30,.16),vec3(.52,.21,.064),dusk)*direct*indoor;
       diffuseColor.rgb*=.80+.20*smoothstep(.0,.8,p.y+.26);
      `:'')+`
      if(study>0.){
       // 白模保留顶面、立面与材质原有的明暗关系，室外仍沿用校园底色。
       float value=clamp(dot(diffuseColor.rgb,vec3(.213,.715,.072)),0.,1.);
       float shade=.49+.36*value+.15*n.y;
       vec3 neutral=vec3(.845,.862,.847)*mix(1.,shade,indoor);
       diffuseColor.rgb=mix(diffuseColor.rgb,neutral,study*.9);
      }
     `).replace('#include <opaque_fragment>',`
       outgoingLight+=diffuseColor.rgb*indoor*(1.-.48*study)*mix(vec3(.292,.278,.248),vec3(.46,.38,.31),dusk);
       #include <opaque_fragment>`)
   }
  }
  materials.set(id,m);return m
 }
 const appearances=g.meshes.map(()=>[]);
 for(const node of g.nodes){
  if(node.mesh==null)continue;
  if(node.children||node.matrix)throw Error('需导出使用平移、旋转和缩放的平级节点');
  appearances[node.mesh].push(node)
 }
 const marker=new T.Object3D();
 g.meshes.forEach(({name,primitives},i)=>{
  const [part,finish]=name.split('.'),item=primitives[0],a=item.attributes;
  if(primitives.length!==1||!data.parts[part]||a.COLOR_0==null)throw Error('请同步构建模型和清单 '+name);
  let geo=new T.BufferGeometry().setIndex(attr(item.indices));
  geo.setAttribute('position',attr(a.POSITION));geo.setAttribute('normal',attr(a.NORMAL));geo.setAttribute('color',attr(a.COLOR_0));
  const mounted=part==='clock'||part==='speaker';
  if(part==='desks'||mounted)geo=shareDeskGeometry(geo);
  const kit=mounted||['desks','men','women','basin'].includes(part),all=appearances[i];
  const m=new T.InstancedMesh(geo,material(finish,part),all.length);
  m.name=name;
  m.castShadow=!kit&&finish!=='glass'&&finish!=='light'&&!part.startsWith('stairs');
  m.receiveShadow=finish!=='light';
  const slots=[];
  for(const [j,node] of all.entries()){
   marker.position.fromArray(node.translation||[0,0,0]);
   marker.quaternion.fromArray(node.rotation||[0,0,0,1]);
   marker.scale.fromArray(node.scale||[1,1,1]);
   marker.updateMatrix();m.setMatrixAt(j,marker.matrix);
   if(kit){
    // 墙上挂件的原点是安装轴，先取墙内侧一点定位所属教室。
    const point=(mounted?v(1,1.6,0):v(part==='desks'?5:2.5,1.6,4)).applyMatrix4(marker.matrix);
    if(part==='basin'){
     // 四只台盆和台面使用同一个显隐距离，防止从走廊看到没有盆的留孔。
     const anchor=marker.position;
     const wash=data.parts.wash.at.find(([x,h,z,s])=>Math.abs(x-anchor.x)<.001&&
      Math.abs(h-anchor.y)<.001&&(anchor.z-z)*s>0&&(anchor.z-z)*s<8);
     if(!wash)throw Error('洗手盆缺少对应的盥洗区');
     point.z=wash[2]+4*wash[3]
    }
    slots.push({point,matrix:marker.matrix.clone(),part})
   }
  }
  if(kit){furniture.push([m,slots]);m.frustumCulled=false;m.visible=false}
  if(finish==='light'){m.renderOrder=-1;lights.push(m)}
  group.add(m)
 });
 // 入口用窄框玻璃门扇。靠近时让出门洞，避免固定玻璃挡住视线。
 const steel=new T.MeshLambertMaterial({color:0xb5b7b1});
 const handle=new T.MeshLambertMaterial({color:0xdfc493});
 const glazing=new T.MeshBasicMaterial({color:0x467173,transparent:true,opacity:.42,depthWrite:false});
 for(const [x,z,angle,w] of data.doors||[[.18,9.65,westFace,.85],[70.82,9.65,east,.85],[35.5,19.235,0,1.44]]){
  const pair=new T.Group();pair.position.set(x,data.base,z);pair.rotation.y=angle;
  group.add(pair);
  for(const side of [-1,1]){
   const door=new T.Group(),hinged=!!data.doors;
   // 两处转角的玻璃门按近照外开，靠近时自动让行是漫游交互。
   const height=hinged?2.22:2.68,mid=height/2+.01;
   pair.add(door);
   if(hinged)door.position.x=side*w;
   function piece(material,u,y,l,W,H,D){
    const p=new T.Mesh(new T.BoxGeometry(W,H,D),material);
    p.position.set(hinged?u-side*w/2:u,y,l);door.add(p)
   }
   piece(glazing,0,mid,0,w-.052,height-.04,.025);
   for(const s of [-1,1]){
    piece(steel,(w/2-.025)*s,mid,0,.05,height,.062);
    piece(steel,0,mid+s*(height/2-.03),0,w,.057,.064)
   }
   piece(handle,0,hinged?1.132:1.155,0,w,.043,.042);
   piece(handle,-side*(w*.5-.135),1.28,.069,.035,.87,.052);
   doors.push({door,x,z,w,side})
  }
 }
 const selectInstances=indoorVisibility(group);
 studyDetails(data.parts.desks.at,furniture,group);
 const chooseRooms=classroomVisibility(data.parts.desks.at,furniture,ox,oz,data.level);
 const batches=furniture.map(([mesh,slots])=>({mesh,slots,shown:[]}));
 let lastMix;
 if(data.signs&&typeof wingSigns==='function')wingSigns(group,data);
 scene.add(group);retireProxy(id);
 renderer.shadowMap.needsUpdate=true;
 return {data,group,nav,roomAt:classroomEnclosures(group),update(pos,inside,showKit,foot,view=null,room=null){
  selectInstances(view,room);
  const X=pos.x-ox,Z=pos.z-oz;
  const t=inside?nav.entranceMix(X,Z,foot):0;
  if(t!==lastMix){
   lastMix=fade.value=t;
   materials.get('glass').opacity=.89-.74*t;
   materials.get('room_glass').opacity=.85-.72*t;
   for(const lamp of lights){
    lamp.visible=t>0;
    lamp.material.opacity=t
   }
  }
  for(const {door,x,z,w,side} of doors){
   const dist=Math.hypot(X-x,Z-z,pos.y-data.base-1.64);
   const open=clamp((3.65-dist)*.66,0,1);
   if(data.doors)door.rotation.y=side*pi*.5*open*open*(3-2*open);
   else door.position.x=side*w*(.5+open)
  }
  if(inside&&showKit)chooseRooms(X,Z,pos.y,view||camera);
  for(const {mesh:m,slots,shown} of batches){
   let count=0,dirty=false;
   if(inside&&showKit)for(const slot of slots){
    const {point,matrix,room}=slot;
    if(room&&!room.visible||Math.abs(point.y-pos.y)>2.7||Math.hypot(point.x-X,point.z-Z)>17)continue;
    if(shown[count]!==slot){
     shown[count]=slot;m.setMatrixAt(count,matrix);dirty=true
    }
    count++
   }
   m.visible=count>0;m.count=count;
   if(dirty)m.instanceMatrix.needsUpdate=true
  }
 }}
}

/* 用导出的墙、栏板、立柱碰撞范围计算廊下的接触阴影。每栋只生成首层与标准层
   两张单通道图。网格有真实开口，门槛处按距离自然变淡。桌椅另有可关闭的软影。 */
function hallContact(size,blocks){
 const [w,d]=size,cols=Math.ceil(w*12),rows=Math.ceil(d*12);
 const sx=cols/w,sz=rows/d,pixels=new Uint8Array(cols*rows);
 const radius=.91;
 for(const [a,b,c,e,furniture] of blocks){
  if(furniture)continue;
  const minU=Math.max(0,Math.floor((a-radius)*sx)),maxU=Math.min(cols,Math.ceil((c+radius)*sx));
  const minV=Math.max(0,Math.floor((b-radius)*sz)),maxV=Math.min(rows,Math.ceil((e+radius)*sz));
  for(let v=minV;v<maxV;v++){
   const z=(v+.5)/sz,dz=Math.max(0,b-z,z-e);
   for(let u=minU;u<maxU;u++){
    const x=(u+.5)/sx,dx=Math.max(0,a-x,x-c);
    const t=Math.max(0,1-Math.sqrt(dx*dx+dz*dz)/radius);
    const k=v*cols+u;
    pixels[k]=Math.max(pixels[k],Math.round(255*t*t*(.47+.53*t*t*t)))
   }
  }
 }
 const map=new T.DataTexture(pixels,cols,rows,T.RedFormat,T.UnsignedByteType);
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map
}
