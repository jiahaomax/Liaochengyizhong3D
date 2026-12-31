/* 校方林荫道照片可见地理园一侧的粉色地被、修剪绿篱、浅色路缘和树下花池。 */
(function planting(){
 const R=motifSeed(46202),petals=[],blades=[];
 // 车道、浅沟、缘石、种植土沿同一条边界放样。基座下沉到旧路面以下。
 function edging(s,a,b){
  const mid=(a+b)*.5,d=b-a,front=5.31,inner=5.65,back=7.51;
  const base=(start,end,y,c,t=mid,len=d)=>box(s*(start+end)/2,(y-.018)*.5,t,end-start,y+.018,len,c,0,false);
  base(avenueEdge,front,.044,0xa9a597);
  base(front,inner,.143,0x898577);
  base(inner,back,.157,grass,mid,d-.28);
  base(back,back+.16,.17,stone);
  for(const sign of [-1,1])base(inner,back,.17,stone,mid+sign*(d-.14)/2,.14);
  const n=Math.ceil(d/1.17),length=d/n;
  for(let j=0;j<n;j++){
   const t=a+(j+.5)*length;
   box(s*(front+inner)*.5,.16,t,inner-front,.044,length-.012,
    [0xc2beb2,0xbbb9b2,0xc7c4ba,0xbdbcb4][(j+Math.floor(b))%4],0,false);
  }
  for(const z of lightStops(s)){
   if(z<=a||z>=b)continue;
   // 安装座与石材贴合，四角螺帽落在底板上。
   base(inner,5.752,.182,0xbdbcb4,z,.43);
   box(s*5.52,.199,z,.365,.034,.371,0x526160);
   cyl(s*5.52,.247,z,.158,.073,0x485e66);
   for(const u of [-.143,.143])for(const t of [-.144,.144])
    cyl(s*5.52+u,.227,z+t,.017,.023,0xb3b3aa);
  }
  // 错开灯脚、树干和入口，箅子落在白线外的浅沟内。
  if(d>5){
   const x=s*(avenueEdge+front)*.5,z=b-1.03;
   box(x,.049,z,.197,.01,.736,0x343f3e,0,false);
   for(const sign of [-1,1]){
    box(x+sign*.089,.056,z,.014,.012,.741,slate,0,false);
    box(x,.056,z+sign*.361,.166,.012,.019,slate,0,false)
   }
   for(let k=-5;k<=5;k++)box(x,.056,z+k*.062,.168,.012,.028,0x727d7b,0,false)
  }
 }
 approx(()=>{for(const [s,a,b] of avenueBeds)edging(s,a,b)});
 // 限定花丛根部和叶尖，避开曲径、主干、路灯和园内长椅。
 const edgePaths=geographyPaths.slice(0,3).map(([w,path])=>[
  w/2+gardenRim,new T.CatmullRomCurve3(path.map(([x,z])=>v(x,0,z))).getPoints(110)
 ]);
 const localTrees=trunks.filter(([x,z])=>Math.abs(x)<14&&z>6&&z<54);
 function clear(x,z,h){
  if(z<7||z>53||Math.abs(x)>14)return true;
  const r=.57*h;
  if(localTrees.some(([u,t,d])=>Math.hypot(x-u,z-t)<d-.21+r))return false;
  if(Math.abs(x)<8.7){
   if(Math.abs(x)<5.752+r&&lightStops(Math.sign(x)).some(t=>Math.abs(z-t)<.215+r))return false;
   if(!avenueBeds.some(([s,a,b])=>x*s>5.65+r&&x*s<7.51-r&&z>a+.14+r&&z<b-.14-r))return false;
  }else{
   if(x> -8.9-r||z<10.95+r||z>49.05-r)return false;
   if(Math.abs(x+9.43)<.37+r&&[18,35,44.2].some(t=>Math.abs(z-t)<1+r))return false;
   if(Math.hypot(x+12.32,z-29.66)<1.6+r)return false;
   for(const [w,pts] of edgePaths)if(pts.some(p=>(p.x-x)**2+(p.z-z)**2<(w+r+.018)**2))return false;
  }
  return true
 }
 const fill=motifSeed(27142);
 function spread(x,z,w,d,n,bloom=0,y=.16,pick=R){
  for(let j=0;j<n;j++){
   const u=x+(pick()-.5)*w,l=z+(pick()-.5)*d,h=.11+.21*pick();
   const a=pick()*pi,flower=pick()<bloom,angle=flower?pick()*pi:0;
   if(!clear(u,l,h))continue;
   blades.push([u,y,l,h*.8,a,[0x567338,0x2e5531,0x799449,0x637230][j%4]]);
   if(flower)petals.push([u,y,l,h,angle,[0xb94279,0xe873a3,0xc6508d,0xf595ae][j%4]])
  }
 }
 for(let s of [-1,1]){
  for(const [start,end] of [[9,20.1],[30.4,39],[44.8,48.1],[117,125]]){
   const h=end-start;
   spread(6.54*s,(start+end)/2,1.65,h,Math.ceil((s<0?74:23)*h),s<0?.88:.04,start<100?.157:.16);
  }
  // 北段新增地被单独取样，保留南庭、校门和地理园原有随机序列。
  for(const [a,b] of [[8.36,9],[20.1,30.4],[39,44.8],[48.1,52.36]])
   spread(6.56*s,(a+b)/2,1.65,b-a,Math.ceil((s<0?65:21)*(b-a)),s<0?.75:.04,.157,fill);
  for(let z=117;z<=125;z+=1.2)box(5.52*s,.151,z,.276,.087,1.175,0xd7d1c5,0,false);
  pad(s*4.41,124.11,.428,.724,0x363c3e,.049);
  for(let k=-4;k<=4;k++)pad(s*4.41,124.11+k*.076,.395,.032,slate,.054);
  spread(s===1?32.3:58.74,119.95,8.9,.46,85,.31);
  for(let z of [25,36,95,123]){
   if(s===-1&&z<38||z===25&&s===1||z===95&&s===-1)continue;
   let x=s*6.44;
   for(let i=-2;i<=2;i++){
    batch('leaf1',x,.43,z+i*.51,.61,.413,.56,i%2?0x365331:0x4d6b30,R()*pi)
   }
  }
 }
 for(let z of [109,114,119,124]){
  for(let x of [-50.24,-30.96]){
   spread(x,z,1.72,4.81,68,.2);
   batch('leaf3',x,.44,z,.96,.44,.81,0x4e6429,R()*pi)
  }
 }
 for(let [x,z,w,d] of [[-9.28,18,1.5,8],[-10.3,36.65,1.7,11],[-31,21.84,9.6,1.12],[-29.6,37.76,3.8,1.8],[-26,28.3,3.1,3.1],[-33.76,29,5.07,4.15],[-6.2,-12.6,5.57,5.6],[4.67,-13,4.93,5.6],[28.1,80.38,4.72,1.55],[60.9,80.33,5.6,1.56],[58,90,6.69,4.88]]){
  spread(x,z,w,d,Math.round(w*d*4),.14)
 }
 for(let i=0;i<15;i++){
  let z=6.02+i*.56;
  spread(-48.97,z,.69,.56,14,.39,.34)
 }
 const gateSeed=motifSeed(106);
 for(let j=0;j<8;j++)spread(-48.6,-13.1+j*.54,.493,.51,10,.05,.18,gateSeed);
 // 花冠、花茎和叶片各自批量绘制，茎和花共用变换，避免单片花瓣悬空。
 function plantShape(name){
  const g=new T.BufferGeometry(),points=[],shades=[],triangles=[];
  function vertex(a,r,y,t,c){
   points.push(r*Math.cos(a)+t*Math.sin(a),y,r*Math.sin(a)-t*Math.cos(a));
   shades.push(...c);
   return points.length/3-1
  }
  if(name==='sprigs'){
   for(let i=0;i<3;i++){
    const a=tau*i/3;
    const p=vertex(a,0,0,-.124,[.3,.38,.26]);
    vertex(a,0,0,.124,[.4,.48,.34]);
    vertex(a,.53,.95,0,[1.35,1.48,1.04]);
    triangles.push(p,p+1,p+2)
   }
  }else if(name==='buds'){
   const p=vertex(0,0,.62,0,[.55,.39,.39]);
   for(let i=0;i<4;i++)vertex(tau*i/4,.226,.95,0,[1.34,1.24,1.24]);
   for(let i=0;i<4;i++)triangles.push(p,p+1+i,p+1+(i+1)%4)
  }else if(name==='blossoms'){
   // 五片稍向上卷的花瓣，根部共用一个花心。
   const center=vertex(0,0,.871,0,[.55,.22,.22]);
   for(let i=0;i<5;i++){
    const a=tau*i/5,r=.174+R()*.061,y=.978+R()*.083;
    const p=vertex(a,.098,.913,-.074,[.78,.58,.66]);
    vertex(a,r*.9,y,-.083,[1.26,1.08,1.16]);
    vertex(a,r,y+.009,.021,[1.54,1.39,1.5]);
    vertex(a,r*.64,y-.027,.092,[1.11,.86,.95]);
    triangles.push(center,p,p+1,center,p+1,p+2,center,p+2,p+3)
   }
  }else if(name==='stems'){
   const dark=[.22,.35,.12],light=[.55,.71,.25];
   for(const a of [0,pi/2]){
    const p=vertex(a,0,0,-.013,dark);
    vertex(a,0,0,.013,dark);
    vertex(a,0,.885,.009,light);
    vertex(a,0,.885,-.009,light);
    triangles.push(p,p+1,p+2,p,p+2,p+3)
   }
   const c=vertex(0,0,.921,0,[1,.84,.21]);
   for(let i=0;i<5;i++)vertex(i*tau/5,.042,.894,0,[.96,.49,.065]);
   for(let i=0;i<5;i++)triangles.push(c,c+1+(i+1)%5,c+1+i);
  }else{
   const base=vertex(0,0,0,0,[.24,.33,.19]);
   for(let i=0;i<7;i++){
    const a=tau*i/7,h=.59+.53*R(),l=.31+.32*R();
    const p=vertex(a,l*.42,h*.64,-.098,[.53,.72,.43]);
    vertex(a,l,h,0,[1.31,1.4,.93]);
    vertex(a,l*.29,h*.59,.081,[.86,.99,.66]);
    triangles.push(base,p,p+1,base,p+1,p+2)
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  g.setIndex(triangles);g.computeVertexNormals();
  return g
 }
 const shapes={};
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 mat.onBeforeCompile=studyPlant;
 function cluster(parent,data,name,share){
  const shape=shapes[name]??=plantShape(name);
  const mesh=new T.InstancedMesh(shape,mat,data.length);
  mesh.name='groundcover-'+name;
  if(share){
   mesh.instanceMatrix=share.instanceMatrix;
   if(name!=='stems')mesh.instanceColor=share.instanceColor
  }else data.forEach(([x,y,z,h,a,c],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(h,h,h);dummy.rotation.set(0,a,0);dummy.updateMatrix();
   mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,tint.set(c))
  });
  mesh.receiveShadow=true;parent.add(mesh);seasons.crown.push(mesh);
  return mesh
 }
 // 以成片花带为单位切换细节。远处每株只画三片叶和一朵简化的花。
 // 两级共用位置、朝向和颜色。分组中心取自种植范围，近处至少保留 9 米的细节。
 const patches=new Map();
 function collect(data,key){
  for(const p of data){
   const [x,,z]=p;
   const sector=z>100?(x< -20?'pool':'south'):x< -14?'west':z>55?'east':z<29?'north':'middle';
   if(!patches.has(sector))patches.set(sector,{green:[],pink:[],box:new T.Box3()});
   const patch=patches.get(sector);
   patch[key].push(p);patch.box.expandByPoint(v(x,0,z))
  }
 }
 collect(blades,'green');collect(petals,'pink');
 for(const [key,{green,pink,box}] of patches){
  const lod=new T.LOD(),near=new T.Group(),far=new T.Group();
  lod.name='planting-'+key;
  box.getCenter(lod.position);
  near.position.copy(lod.position).negate();far.position.copy(near.position);
  const close=box.getSize(v()).length()/2+9;
  const leaves=cluster(near,green,'leaves');
  cluster(far,green,'sprigs',leaves);
  if(pink.length){
   const flowers=cluster(near,pink,'blossoms');
   cluster(near,pink,'stems',flowers);
   cluster(far,pink,'buds',flowers)
  }
  lod.addLevel(near,0);lod.addLevel(far,close,.035);
  lod.addLevel(new T.Group(),close+68,.04);
  scene.add(lod)
 }
})();
