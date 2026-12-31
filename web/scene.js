/* 双街校区 | 场景基础。米制近似坐标，原点在中心路和栋梁大道交会处。 */
'use strict';
const T=THREE, $=s=>document.querySelector(s), pi=Math.PI, tau=pi*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
let seed=1942;
function rnd(a=0,b=1){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return mix(a,b,seed/4294967296) }
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,2150);
const canvas=$('#world');
let renderer;
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
}catch(err){$('#error').hidden=false;throw err}
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
renderer.setClearColor(0x000000,0);
scene.fog=new T.FogExp2(0xe8efef,0.0004);
const sun=new T.DirectionalLight(0xfff7ed,2.42),sky=new T.HemisphereLight(0xf1f7ff,0xfff9ed,1.59);
const fill=new T.DirectionalLight(0xe4f1ff,.28);
fill.position.set(1,.4,-1);sun.target.position.set(16,0,91);
sun.position.set(210,336,372);sun.castShadow=true;
sun.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize,matchMedia('(pointer:coarse)').matches?2048:4096));
Object.assign(sun.shadow.camera,{left:-252,right:252,top:268,bottom:-268,near:100,far:790});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias=.11;sun.shadow.bias=matchMedia('(pointer:coarse)').matches?-.00061:-.00032;
scene.add(sky,sun,sun.target,fill);
const white=0xf9f8f3,plaster=0xebece8,lip=0xfefdf9,slate=0x829697,glass=0x6f898c,
 trim=0xc5ceca,roof=0xd7dcd9,mute=0xa3afab,stone=0xe0e2dc,
 road=0xa4afaf,paper=0xfdfdf9,tile=0x819e9b,grass=0xc1d1bc,ink=0x415958;
const geo={box:new T.BoxGeometry(),cyl:new T.CylinderGeometry(1,1,1,12),round:new T.CylinderGeometry(1,1,1,40),
 rod:new T.CylinderGeometry(1,1,1,6,1,true),twig:new T.CylinderGeometry(.39,1,1,5,1,true),branch:new T.CylinderGeometry(.56,1,1,7),orb:new T.SphereGeometry(1,12,9),rock:new T.DodecahedronGeometry(1,0),
 fir:new T.ConeGeometry(1,1,10),plane:new T.PlaneGeometry(1,1).rotateX(-pi/2)};
for(let k=0;k<4;k++){
 const g=geo['leaf'+k]=new T.IcosahedronGeometry(1,1),pos=g.attributes.position,c=[];
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const f=1+.14*Math.sin(x*8.2+k*5+z*4.4)*Math.cos(7*y+z*3+k);
  pos.setXYZ(i,x*f,y*f,z*f);
  const a=.79+.21*y;c.push(a,a+.015,a);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
}
const matte=new T.MeshLambertMaterial(),leaves=new T.MeshLambertMaterial({vertexColors:true});
const mats=new Map(),batches=new Map(),dummy=new T.Object3D(),tint=new T.Color(),up=v(0,1,0);
const seasons={crown:[],twigs:[]};
const uncertainty=[],blocks=[],footprints=[],trunks=[],mapRoads=[];
let provisional=false,showProxy=false;
const proxyMeshes={westgate:[],zhumeng:[],zhuimeng:[],yuanmeng:[]};
const proxyPosts={yuanmeng:new Set(),zhuimeng:new Set()};
function retireProxy(id){
 for(const m of proxyMeshes[id])m.visible=false;
 // 筑梦楼东门仅在模型载入后才有台阶和两根壁柱。用室外碰撞避开台阶内的
 // 小地图落点，登阶由 BuildingWalk 接管。含 0.35 米余量的范围须在 3.10 米内。
 if(id==='zhumeng'){
  const [x,z]=visitorEntries.buildEast,run=3.095-.35;
  forbid(x+run/2,z,run,6.18);
  for(const s of [-1,1])forbid(x+.21,z+s*3.23,.45,.64)
 }
 // 旧版挑廊立柱比新模型的栏板更靠外，替换模型时一并移除旧柱碰撞。
 if(proxyPosts[id])for(let i=blocks.length-1;i>=0;i--){
  if(proxyPosts[id].has(blocks[i]))blocks.splice(i,1)
 }
}
function batch(type,x,y,z,w,h,d,c,ang=0,cast=true,rot,kind=''){
 if(showProxy&&kind!=='soft')kind=showProxy;
 const key=[type,cast?1:0,provisional?1:0,kind].join('/');
 if(!batches.has(key)) batches.set(key,{type,cast,provisional,kind,trans:[],col:[],surfaces:[]});
 const b=batches.get(key);
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
 if(rot)dummy.quaternion.copy(rot);else dummy.rotation.set(0,ang,0);
 dummy.updateMatrix();
 const instance=dummy.matrix.clone();
 b.trans.push(instance);b.col.push(colorFor(c));b.surfaces.push(surfaceOf(c,type,w,h,d));
 return instance
}
const box=(x,y,z,w,h,d,c=white,ang=0,cast=true)=>batch('box',x,y,z,w,h,d,c,ang,cast);
// 复用场景铺装的顶面高度。略过细线和立面压条，免得猫踩过标线时起伏。
const pavingSurfaces=[];
function pavingSurface(x,z,w,d,y,a){
 if(w<.4||d<.4||y<-.05||y>.09)return;
 pavingSurfaces.push({x,z,u:w/2,v:d/2,y,co:Math.cos(a),si:Math.sin(a)})
}
function pad(x,z,w,d,c,y=.03,a=0){
 pavingSurface(x,z,w,d,y,a);
 return box(x,y-.032,z,w,.064,d,c,a,false)
}
const cyl=(x,y,z,r,h,c=white,radZ=r,ang=0)=>batch('cyl',x,y,z,r,h,radZ,c,ang);
const disc=(x,y,z,r,h,c,rz=r,ang=0)=>batch('round',x,y,z,r,h,rz,c,ang,false);
const ball=(x,y,z,r,c,h=r,d=r)=>batch('orb',x,y,z,r,h,d,c);
function beam(a,b,r,c=white,taper=false){
 const q=v(...b).sub(v(...a)),len=q.length();
 batch(taper?'branch':r<.085?'rod':'cyl',(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,c,0,true,new T.Quaternion().setFromUnitVectors(up,q.normalize()));
}
function strip(x,z,X,Z,w,h,y,c,cast=true){
 let dx=X-x,dz=Z-z;
 const length=Math.hypot(dx,dz)+.015,angle=Math.atan2(-dz,dx);
 pavingSurface((x+X)*.5,(z+Z)*.5,length,w,y+h/2,angle);
 box((x+X)*.5,y,(z+Z)*.5,length,h,w,c,angle,cast)
}
function chain(pts,w,h,y,c,closed=false,cast=true){
 for(let i=0;i<pts.length-(closed?0:1);i++)strip(...pts[i],...pts[(i+1)%pts.length],w,h,y,c,cast)
}
function tintable(mesh,pending=provisional){
 if(!pending)return;
 // Three.js 复制材质时不携带着色回调。保留白模切换和标记前的自发光颜色。
 const source=mesh.material,m=source.clone();
 m.onBeforeCompile=source.onBeforeCompile;
 m.userData.base=m.color.getHex();
 m.userData.baseEmissive=m.emissive?.getHex()??0;
 mesh.material=m;uncertainty.push(m)
}
function draw(g,c,cast=true,receive=true){
 if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:colorFor(c),side:T.DoubleSide}));
 let mesh=new T.Mesh(g,mats.get(c));mesh.castShadow=cast;mesh.receiveShadow=receive;tintable(mesh);dressMaterial(mesh.material,surfaceOf(c,"",0,1,0));scene.add(mesh);return mesh
}
function slab(pts,top,depth,c,bev=0,cast=false){
 const path=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)));
 let g=depth?new T.ExtrudeGeometry(path,{depth,bevelEnabled:!!bev,bevelSize:bev,bevelThickness:bev,bevelSegments:2}):new T.ShapeGeometry(path);
 g.rotateX(-pi/2);g.translate(0,top-depth-bev,0);return draw(g,c,cast)
}
function faces(verts,c){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();return draw(g,c);
}
function graphic(w,h,paint){
 let cv=document.createElement('canvas');cv.width=w;cv.height=h;paint(cv.getContext('2d'),w,h);
 let m=new T.CanvasTexture(cv);m.colorSpace=T.SRGBColorSpace;m.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return m
}
function plaque(text,x,y,z,w,h,dir=0,color='#445958',bg='',font='"Songti SC", "STSong", "SimSun", serif',gilt=false){
 const fs=110,tex=graphic(Math.max(256,Math.round(w/h*140)),140,(ctx,W,H)=>{
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)}
  ctx.fillStyle=color;ctx.font='bold '+fs+'px '+font;ctx.textBaseline='middle';ctx.textAlign='center';
  const glyphs=[...text],step=W/glyphs.length;
  if(gilt){
   // 在原字形内表现题字上沿反光及下沿较暗的金属收口。
   const light=ctx.createLinearGradient(0,H*.12,0,H*.86);
   for(const [t,c] of [[0,'#fff6ad'],[.27,'#ffd55b'],[.46,'#e9a629'],[.51,'#ffdf72'],[.8,color],[1,'#ae6617']])
    light.addColorStop(t,c);
   ctx.fillStyle=light;ctx.strokeStyle='#88531a';ctx.lineWidth=2.6;ctx.lineJoin='round'
  }
  glyphs.forEach((s,i)=>{
   const x=(i+.5)*step;
   if(gilt)ctx.strokeText(s,x+.91,H*.525+1.46,step*.92);
   ctx.fillText(s,x,H*.525,step*.92)
  });
 });
 let obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:!bg,depthWrite:!!bg,polygonOffset:true,polygonOffsetFactor:-1}));
 obj.rotation.y=dir;obj.position.set(x,y,z);scene.add(obj)
}
const soft=graphic(128,128,(ctx,w,h)=>{
 const g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(38,54,52,.49)');g.addColorStop(.44,'rgba(41,56,49,.27)');g.addColorStop(1,'rgba(53,64,62,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
});
const shadowMat=new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
function ao(x,z,w,d,y=.058){batch('plane',x,y,z,w,1,d,0xffffff,0,false,null,'soft')}
// 体量大的实例组分块，允许相机和水面反射分别剔除视锥之外的构件。
function* visibleBlocks(){
 for(const group of batches.values()){
  const {type,cast,provisional,kind,trans,col,surfaces}=group;
  if(trans.length<510||kind==='soft'){yield group;continue}
  let parts=new Map();
  for(let i=0;i<trans.length;i++){
   const e=trans[i].elements,key=Math.floor((e[12]+91)/92)+':'+Math.floor((e[14]+68)/86);
   let b=parts.get(key);
   if(!b)parts.set(key,b={type,cast,provisional,kind,trans:[],col:[],surfaces:[]});
   b.trans.push(trans[i]);b.col.push(col[i]);b.surfaces.push(surfaces[i])
  }
  yield* parts.values()
 }
}
function finishGeometry(){
 bakeContact();
 for(const {type,cast,kind,provisional:approx,trans,col,surfaces} of visibleBlocks()){
  const mesh=new T.InstancedMesh(geo[type],kind==='soft'?shadowMat:(type.startsWith('leaf')?leaves:matte),trans.length);
  tintable(mesh,approx&&kind!=='soft');
  if(kind!=='soft'&&!type.startsWith('leaf')){
   mesh.geometry=mesh.geometry.clone();
   mesh.geometry.setAttribute('surfaceId',new T.InstancedBufferAttribute(new Float32Array(surfaces),1));
   dressMaterial(mesh.material)
  }
  for(let i=0;i<trans.length;i++){mesh.setMatrixAt(i,trans[i]);mesh.setColorAt(i,tint.set(col[i]))}
  if(proxyMeshes[kind])proxyMeshes[kind].push(mesh);
  if(kind==='crown'||kind==='twigs'){
   seasons[kind].push(mesh);mesh.visible=kind==='crown'
  }
  if(type.startsWith('leaf'))enrichCanopy(mesh,type,kind,approx);
  mesh.castShadow=cast;mesh.receiveShadow=kind!=='soft';mesh.frustumCulled=true;scene.add(mesh)
 }
 batches.clear()
}
function highlight(on){
 for(let m of uncertainty){
  m.color.set(on?0xffb560:m.userData.base);
  m.emissive?.set(on?0xae5c10:m.userData.baseEmissive)
 }
}
function forbid(x,z,w,d,map=false){blocks.push([x-w/2,z-d/2,x+w/2,z+d/2]);if(map)footprints.push([x,z,w,d,provisional])}
function approx(fn){provisional=true;fn();provisional=false}
function areaRoad(x,z,w,d){pad(x,z,w,d,road,.042);mapRoads.push([x,z,w,d])}
function row(x,z,X,Z,n,cb){for(let j=0;j<n;j++)cb(mix(x,X,n===1?.5:j/(n-1)),mix(z,Z,n===1?.5:j/(n-1)),j)}
function at(x,z,angle,u,l){return [x+u*Math.cos(angle)+l*Math.sin(angle),z-u*Math.sin(angle)+l*Math.cos(angle)]}
function local(x,z,a){return (u,y,l,w,h,d,c,cast=true)=>{let [px,pz]=at(x,z,a,u,l);box(px,y,pz,w,h,d,c,a,cast)}}

