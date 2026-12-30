/* 水面只在近看且可见时做镜面渲染。水面下使用斜裁剪，廊柱和假山随视角移动。 */
const mirrorView=new T.PerspectiveCamera(),wetAreas=[];
let reflecting;
function addWater(geo,y){
 const shine={...styleUniforms,reflected:{value:null},projection:{value:new T.Matrix4()},nearby:{value:0}};
 const surface=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:shine,side:T.DoubleSide,
  vertexShader:`
   varying vec3 point;
   varying vec4 ray;
   uniform mat4 projection;
   void main(){
    point=(modelMatrix*vec4(position,1.)).xyz;
    ray=projection*vec4(point,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
   }`,
  fragmentShader:`
   varying vec3 point;
   varying vec4 ray;
   uniform sampler2D reflected,grains;
   uniform float nearby,warm,modelStudy;
   uniform vec3 mistColor,keyLight;
   void main(){
    vec3 view=normalize(cameraPosition-point);
    vec2 p=point.xz*vec2(.082,.28);
    vec2 wave=texture2D(grains,p).gb*.7+texture2D(grains,p.yx*2.95).gb*.3-.5;
    vec3 water=vec3(.039,.158,.133)+wave.x*.054;
    vec3 light=mix(mistColor,vec3(1.,.71,.37),warm);
    float f=clamp(.23+.63*pow(1.-max(0.,view.y),2.),.2,.92);
    vec3 refl=light*.52;
    if(nearby>0. && ray.w>.00001){
     vec2 uv=(ray.xy/ray.w)*.5+.5;
     refl=mix(refl,texture2D(reflected,uv+wave*vec2(.007,.022)).rgb,nearby);
    }
    vec3 col=mix(water,refl,f);
    vec3 normal=normalize(vec3(wave.x*.12,1.,wave.y*.21));
    col+=light*pow(max(dot(normal,normalize(keyLight+view)),0.),390.)*2.;
    gl_FragColor=vec4(mix(col,vec3(.415,.57,.56),modelStudy),1.);
    #include <colorspace_fragment>
   }`
 }));
 scene.add(surface);
 const bounds=new T.Box3().setFromObject(surface);
 wetAreas.push({surface,shine,bounds,y,clipped:[],count:0})
}
// 运河是斜向的折线带，外接矩形还覆盖了部分校园。逐个三角形裁到当前
// 视锥内，连只有一条边入镜、或近处三角形完全包住视口的情况也要保留。
const waterFrustum=new T.Frustum(),waterMatrix=new T.Matrix4();
const clipA=Array.from({length:10},()=>v()),clipB=clipA.map(()=>v());
function clipWater(a,view){
 const geometry=a.surface.geometry,points=geometry.attributes.position,index=geometry.index;
 let size=0;
 for(let i=0,n=index?index.count:points.count;i<n;i+=3){
  let src=clipA,dst=clipB,count=3;
  for(let j=0;j<3;j++)src[j].fromBufferAttribute(points,index?index.getX(i+j):i+j);
  for(const plane of view.planes){
   let out=0,last=src[count-1],d0=plane.distanceToPoint(last)+.0001;
   for(let j=0;j<count;j++){
    const next=src[j],d1=plane.distanceToPoint(next)+.0001;
    if((d0<0)!==(d1<0))dst[out++].lerpVectors(last,next,d0/(d0-d1));
    if(d1>=0)dst[out++].copy(next);
    d0=d1;last=next
   }
   count=out;if(!count)break;
   const t=src;src=dst;dst=t
  }
  for(let j=0;j<count;j++){
   if(!a.clipped[size])a.clipped[size]=v();
   a.clipped[size++].copy(src[j])
  }
 }
 a.count=size;
 return size>0
}
// 保持反射贴图的像素密度，只绘制水面可能采样的区域。水平、垂直各留出
// 最大波纹偏移量和两个像素，覆盖线性过滤及轮廓边缘。
const cropMatrix=new T.Matrix4(),waterPoint=v();
function cropReflection(a,m,target){
 const {width:W,height:H}=target;
 let l=1,r=-1,b=1,t=-1;
 for(let i=0;i<a.count;i++){
  const p=waterPoint.copy(a.clipped[i]).applyMatrix4(a.shine.projection.value);
  l=Math.min(l,p.x);r=Math.max(r,p.x);b=Math.min(b,p.y);t=Math.max(t,p.y)
 }
 const dx=Math.ceil(.0035*W)+2,dy=Math.ceil(.011*H)+2;
 const x=Math.max(0,Math.floor((l+1)*W*.5)-dx),y=Math.max(0,Math.floor((b+1)*H*.5)-dy);
 const w=Math.min(W,Math.ceil((r+1)*W*.5)+dx)-x,h=Math.min(H,Math.ceil((t+1)*H*.5)+dy)-y;
 if(!(w>0&&h>0))return false;
 target.viewport.set(x,y,w,h);
 target.scissor.copy(target.viewport);target.scissorTest=true;
 // 只缩小反射相机的水平和垂直范围，原投影仍用来寻址，近裁剪面保持不动。
 cropMatrix.set(W/w,0,0,(W-w-2*x)/w,0,H/h,0,(H-h-2*y)/h,0,0,1,0,0,0,0,1);
 m.projectionMatrix.premultiply(cropMatrix);
 m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
 return true
}
function reflectWater(){
 for(const a of wetAreas)a.shine.nearby.value=0;
 if(seasonLight===2)return;
 const forward=waterFrustum.setFromProjectionMatrix(waterMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 let nearest=null,range=76;
 for(const a of wetAreas){
  const d=a.bounds.distanceToPoint(camera.position);
  if(d>=range||camera.position.y<=a.y+.14||!forward.intersectsBox(a.bounds))continue;
  if(clipWater(a,forward)){nearest=a;range=d}
 }
 if(!nearest)return;

 if(!reflecting){
  const px=matchMedia('(pointer:coarse)').matches?384:768;
  reflecting=new T.WebGLRenderTarget(px,Math.round(px*.71),{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 }
 const {shine,y}=nearest,m=mirrorView;
 m.copy(camera,false);m.position.y=2*y-camera.position.y;
 let dir=camera.getWorldDirection(v());dir.y*=-1;
 m.up.set(0,-1,0);m.lookAt(dir.add(m.position));m.updateMatrixWorld();
 const clip=new T.Plane(v(0,1,0),-y+.013).applyMatrix4(m.matrixWorldInverse);
 const c=new T.Vector4(...clip.normal.toArray(),clip.constant),P=m.projectionMatrix.elements;
 const q=new T.Vector4((Math.sign(c.x)+P[8])/P[0],(Math.sign(c.y)+P[9])/P[5],-1,(1+P[10])/P[14]);
 c.multiplyScalar(2/c.dot(q));
 P[2]=c.x;P[6]=c.y;P[10]=c.z+1;P[14]=c.w;
 shine.projection.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);
 if(!cropReflection(nearest,m,reflecting))return;
 for(let a of wetAreas)a.surface.visible=false;
 try{
  renderer.setRenderTarget(reflecting);
  renderer.render(scene,m)
 }finally{
  renderer.setRenderTarget(null);
  for(const a of wetAreas)a.surface.visible=true
 }
 shine.reflected.value=reflecting.texture;shine.nearby.value=1.-T.MathUtils.smoothstep(range,42,76)
}
// 校外仅搭一层朦胧远景，不作为实地信息，回到总图时隐藏。
const horizon=new T.Group();
scene.add(horizon);
function scenery(){
 const R=motifSeed(3224);
 const n=137,g=new T.BoxGeometry(1,1,1),skyline=new T.InstancedMesh(g,new T.MeshLambertMaterial(),n);
 for(let j=0;j<n;j++){
  const a=j*tau/n+(R()-.5)*.021,r=siteRadius+111+R()*72;
  const x=siteCenter.x+Math.cos(a)*r,z=siteCenter.y+Math.sin(a)*r,h=10+13*R()+(j%8<3?21*R():0);
  dummy.position.set(x,h*.5-6,z);dummy.scale.set(14+R()*32,h,16+R()*18);dummy.rotation.set(0,0,0);
  dummy.updateMatrix();skyline.setMatrixAt(j,dummy.matrix);skyline.setColorAt(j,tint.set([0x9ca9aa,0xb2b6bb,0xb1b9bc,0xb0aaa5][j%4]))
 }
 horizon.add(skyline);
 const grassland=new T.Mesh(new T.PlaneGeometry(1900,1900).rotateX(-pi/2),new T.MeshLambertMaterial({color:0x6d825a}));
 dressMaterial(grassland.material,finish.lawn);
 grassland.position.y=-5.84;horizon.add(grassland);
 // 只在底座外做背景。用同一组树干、树心和两簇交错的枝叶，低空绕行时也能侧看。
 const count=428,ground=grassland.position.y;
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.65,1,1,5,1,true),new T.MeshLambertMaterial({color:0x766b58}),count);
 const hearts=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({color:0xe6ecdb,emissive:0x12190c}),count);
 const fringe=new T.InstancedMesh(sprays[1].geo,sprays[1].mat,count*2);
 const shade=new T.InstancedMesh(geo.plane,shadowMat,count);
 const palettes=[0x6e885e,0x657f5d,0x708357,0x869461,0x5f7757];
 function put(mesh,i,x,y,z,w,h,d,yaw=0){
  dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(w,h,d);
  dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
 }
 for(let j=0;j<count;j++){
  const a=j*tau/count+(R()-.5)*.015,r=siteRadius+32+12*Math.cos(7*a)+R()*52;
  const x=siteCenter.x+Math.cos(a)*r,z=siteCenter.y+Math.sin(a)*r;
  const h=9+R()*12,w=h*(.265+R()*.126),y=ground+h*.61,yaw=R()*tau;
  const color=tint.set(palettes[j%palettes.length]);
  put(trunks,j,x,ground+h*.295,z,.021*h,.59*h,.021*h);
  put(hearts,j,x,y,z,w*.564,h*.232,w*.56,yaw);
  hearts.setColorAt(j,color);
  for(let k=0;k<2;k++){
   const t=k?1:-1;
   put(fringe,2*j+k,x+t*w*.23,y+t*h*.065,z+t*w*.14,w*.78,h*.295,w*.76,yaw+k*1.7);
   fringe.setColorAt(2*j+k,color)
  }
  put(shade,j,x,ground+.04,z,w*3.23,1,w*2.76,yaw)
 }
 horizon.add(trunks,hearts,fringe,shade)
}
