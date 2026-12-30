/* 对照 A 00:30、B 03:44 / 03:58 / 04:15。按照片估计曲线、柱距和标高。
   横向为东西，朝南为正 Z。路径由连贯的带状面生成，避免折角与草地穿插。 */
const timber=0x99503d,woodTop=0xbf7354,clay=0xc37e48,greenTrim=0x729c8d;
function ribbonVertices(pts,width,y,closed=false,bottom){
 const path=new T.CatmullRomCurve3(pts.map(([x,z])=>v(x,y,z)),closed);
 const steps=pts.length*8,vs=[];
 let a,b;
 for(let i=0;i<=steps;i++){
  const q=path.getPoint(i/steps),t=path.getTangent(i/steps);
  const left=[q.x+t.z*width/2,y,q.z-t.x*width/2],right=[q.x-t.z*width/2,y,q.z+t.x*width/2];
  if(i){
   vs.push(...a,...b,...left,...left,...b,...right);
   // 园路跨过两块绿地之间的低铺面，沿实际曲线把两侧封至下方铺装。
   if(bottom!==undefined)for(const [u,w] of [[a,left],[right,b]]){
    const p=[u[0],bottom,u[2]],q=[w[0],bottom,w[2]];
    vs.push(...u,...w,...p,...p,...w,...q)
   }
  }
  a=left;b=right
 }
 return vs
}
function pathRibbon(pts,width,y,color,closed=false){
 faces(ribbonVertices(pts,width,y,closed),color).castShadow=false
}
function crag(x,z,h,r,col){
 // 切面不同的上下石块叠成一峰，底座略沉入地面
 const n=11,phase=rnd(0,pi),tilt=rnd(-.32,.32);
 const source=motifSeed(Math.round(x*983+z*647)),stoneRnd=(a,b)=>a+(b-a)*source();
 for(let j=0;j<60;j++)rnd();
 const rings=[[0,1],[.17,1.12],[.28,1.15],[.38,.94],[.55,.92],[.66,.68],[.72,.84],[.89,.72],[.92,.5],[1,.22]].map(([y,s])=>
  Array.from({length:n},(_,i)=>{
   const a=i*tau/n+phase+y*.44,d=r*s*stoneRnd(.7,1.15);
   return [x+d*Math.cos(a)+tilt*r*y,.15+h*y*stoneRnd(.94,1.04),z+d*Math.sin(a)]
  }));
 let vs=[];
 for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
  let j=(i+1)%n,p=rings[k-1],q=rings[k];
  vs.push(...p[i],...q[i],...p[j],...p[j],...q[i],...q[j]);
  if(k===rings.length-1)vs.push(...q[i],x,.15+h,z,...q[j])
 }
 faces(vs,col)
}
function woodPost(x,z,h=2.74,r=.105){
 cyl(x,h/2+.12,z,r,h,timber);
 cyl(x,.33,z,r*1.65,.4,stone);cyl(x,.56,z,r*1.42,.09,slate);
 cyl(x,.322,z,r*1.92,.086,stone);
 cyl(x,h,z,r*1.55,.21,woodTop);forbid(x,z,r*2,r*2)
}
// 廊座按柱间净距分段。坐面、背板、支承形制及高度为示意，背靠外侧。
function gardenBench(x,z,X,Z,out){
 const span=Math.hypot(X-x,Z-z),b=local(x,z,Math.atan2(z-Z,X-x));
 for(let k of [-1,0,1])b(span/2,.64,k*.15,span-.14,.084,.138,k?0xad5c46:woodTop);
 for(let y of [.85,1.075])b(span/2,y,out*.147,span-.14,.171,.073,timber);
 for(let t of [.17,.83]){
  b(span*t,.556,0,.098,.099,.42,timber);
  b(span*t,.869,out*.197,.075,.585,.061,timber)
 }
 // 直廊用整框。弧廊的斜座分段设阻挡，避免方形包围盒侵入弧形步道。
 if(x===X)forbid(x,(z+Z)/2,.44,span);
 else row(x,z,X,Z,Math.ceil(span/.42)+1,(u,v)=>forbid(u,v,.22,.22))
}
// 曲径的控制点同时供地面铺装、小地图和沿线试走使用。
const gardenEntry=i=>[[-gardenJoin,gardenMouths[i][0]],[-8.67,gardenMouths[i][0]]];
const geographyPaths=[
  [gardenMouths[0][1],[...gardenEntry(0),[-12,12.47],[-16,15],[-19.59,19.86],[-22.42,21.74],[-22.47,23.22],[-21.37,24.15]]],
  [gardenMouths[1][1],[...gardenEntry(1),[-11,26.7],[-13.56,27.75],[-14.77,30.34],[-16.49,32.21],[-16.65,35.68]]],
  [gardenMouths[2][1],[[-14.49,38.72],[-13.35,40.18],[-11.65,41.95],...gardenEntry(2).reverse()]],
  [1.64,[[-24.8,33.7],[-24.8,37],[-26,41],[-24,45],[-24,50]]]
 ];
// 以大道为零点，依铺面升高视线。横向离开园路时在半米内过渡至地面。
function gardenWalkHeight(x,z){
 const lawn=.16*clamp(Math.min(x+43.52,-8.54-x,z-10.56,49.44-z)/.76,0,1);
 if(x<=-9.3||x>=-avenueEdge)return lawn;
 for(const [t,w] of gardenMouths){
  const inset=(w/2+.57-Math.abs(z-t))/.57;
  if(inset<=0)continue;
  const grade=.144*clamp((-x-avenueEdge)/(gardenJoin-avenueEdge),0,1);
  return Math.max(lawn,grade*Math.min(1,inset))
 }
 return lawn
}
// 整块浅色石板由车道缓升到园路，两侧深色收边与曲径相接。
function gardenApproaches(){
 const run=gardenJoin-avenueEdge;
 const plank=(z,w,y0,y1,color)=>{
  const angle=-Math.atan((y1-y0)/run),q=new T.Quaternion().setFromAxisAngle(v(0,0,1),angle);
  const half=.086;
  batch('box',-(avenueEdge+gardenJoin)/2+half*Math.sin(angle),
   (y0+y1)/2-half*Math.cos(angle),z,run/Math.cos(angle),2*half,w,color,0,false,q)
 };
 for(const [z,w] of gardenMouths){
  plank(z,w,.043,.186,0xe3ddce);
  for(const sign of [-1,1])plank(z+sign*(w+gardenRim)/2,gardenRim,.043,.174,slate);
  mapRoads.push([-(avenueEdge+gardenJoin)/2,z,run,w]);
 }
}
function geographyGarden(){
 gardenApproaches();
 const cx=-25.1,cz=28.4,loc=(a,r)=>[cx+r*Math.cos(a),cz+r*Math.sin(a)];
 bed(-26,30,34.2,38.1);
 avenue(-39,15,-39,44,6,8.1,2.8);avenue(-36,46,-16,46,5,7,2.2);
 for(let [x,z] of [[-12,14],[-13,21],[-11,37],[-11,44],[-29,13],[-35,19]])tree(x,z,8,2.35);
 // A 00:30 的浅色曲径有深色收边，绕过地球仪圆台后接入方亭铺地。
 const paths=geographyPaths;
 const border=paths.flatMap(([w,path])=>ribbonVertices(path,w+2*gardenRim,.174,false,.009));
 faces(paths.flatMap(([w,path])=>ribbonVertices(path,w,.186,false,.174)),0xe3ddce).castShadow=false;
 pathRibbon([[-19.59,19.86],[-25,18.5],[-29,20],[-32,26],[-35,29]],1.12,.179,stone);
 pad(-19,38.47,9.36,6.86,0xe3ddce,.193);
 for(let i=0;i<=11;i++)pad(-23.6+i*.82,38.47,.028,6.83,trim,.2);
 for(let i=0;i<9;i++)pad(-19,35.15+i*.82,9.36,.028,trim,.201);
 const a0=-.85,a1=2.22;
 const arc=Array.from({length:14},(_,i)=>loc(mix(a0,a1,i/13),5.65));
 faces(border.concat(ribbonVertices(arc,2.68,.204)),slate).castShadow=false;
 pathRibbon(arc,2.37,.223,0xe0c4a6);
 for(let i=0;i<=27;i++){
  let a=mix(a1+.09,a0+tau-.11,i/27);
  pad(...loc(a,5.65),1.02,.36,white,.233,-a)
 }
 for(let i=0;i<=7;i++){
  const a=mix(a0,a1,i/7),inner=loc(a,4.72),outer=loc(a,6.56);
  woodPost(...inner);woodPost(...outer);
  strip(...inner,...outer,.155,.139,2.773,timber);
  if(i<7&&i!==2&&i!==5)gardenBench(...outer,...loc(a+(a1-a0)/7,6.56),-1)
 }
 for(let r of [4.72,6.56]){
  const pts=Array.from({length:49},(_,i)=>loc(mix(a0,a1,i/48),r));
  chain(pts,.18,.26,2.94,timber)
 }
 for(let j=0;j<=49;j++){
  let a=mix(a0-.03,a1+.03,j/49);
  strip(...loc(a,4.17),...loc(a,7.14),.112,.22,3.14,j%5?woodTop:0xd9906a)
 }
 for(let [dx,dz,h,r] of [[-.2,0,2.55,.98],[.8,-1.56,1.43,.62],[-.71,1.4,1.57,.69],[-1.4,2.6,.75,.64],[1.4,-2.38,.82,.55]]){
  crag(cx+dx,cz+dz,h,r,0x535d5a);forbid(cx+dx,cz+dz,1.53*r,1.53*r)
 }
 for(let j=0;j<19;j++){
  let a=j*2.4,[x,z]=loc(a,rnd(1.6,3.49));
  batch('leaf'+j%4,x,.47,z,.62,rnd(.36,.73),.72,j%2?0x749774:0x88aa7c,a)
 }
 for(let i=0;i<17;i++){
  const a=mix(3.83,4.84,i/16),[x,z]=loc(a,7.3);
  batch('leaf2',x,.68,z,1.42,.68,.81,0x648369,-a)
 }
 // 小亭及两处方形树池
 for(let dx of [-1.5,1.5])for(let dz of [-1.5,1.5])woodPost(-16.65+dx,38.6+dz,3,.12);
 box(-16.65,.25,38.6,4.03,.21,4.03,stone);box(-16.65,3.19,38.6,3.81,.28,3.81,timber);
 hip(-16.65,38.6,3.31,4.82,4.82,1.31,.13,.13,0xce7862,.05);
 for(let x of [-16.6,-22.5]){
  pad(x,41.55,2.14,1.95,slate,.24);pad(x,41.55,1.7,1.51,grass,.25);
  batch('leaf0',x,.65,41.55,.71,.7,.73,0x8da781);
 }
 forbid(-33,22.2,.32,7.02);
 for(let z of [18.9,22.2,25.5]){
  box(-33,1.15,z,.32,2.2,.42,white);box(-33,2.36,z,.5,.18,.69,stone);
  if(z<25){box(-33,.53,z+1.65,.31,.84,3.3,white);box(-33,2.05,z+1.65,.31,.64,3.3,white)}
 }
 // 地球仪圆台、子午圈与球轴。轴倾角和底座分层按示意处理。
 const X=-12.32,Z=29.66;
 disc(X,.245,Z,1.59,.17,0xa45450);disc(X,.332,Z,1.53,.053,0xc48078);
 disc(X,.407,Z,.66,.115,stone);disc(X,.54,Z,.527,.16,slate);
 disc(X,.623,Z,.355,.055,stone);cyl(X,.719,Z,.131,.174,slate);
 const planet=graphic(1024,512,(ctx,w,h)=>{
  // 地球仪的小幅示意图，简化大洲轮廓，保留经纬网。
  const water=ctx.createLinearGradient(0,0,0,h);
  water.addColorStop(0,'#82c4d7');water.addColorStop(.42,'#2f8db3');water.addColorStop(1,'#277193');
  ctx.fillStyle=water;ctx.fillRect(0,0,w,h);ctx.scale(w/360,h/180);ctx.translate(180,90);
  function land(p,c='#98b567'){
   ctx.beginPath();for(let [x,y] of p)ctx.lineTo(x,-y);
   ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.lineWidth=.7;ctx.strokeStyle='#e3d692';ctx.stroke()
  }
  land([[-9,36],[-6,44],[0,44],[-4,49],[10,55],[7,59],[19,70],[37,68],[49,70],[69,68],[88,77],[111,73],[116,69],[140,71],[163,69],[179,66],[164,60],[159,51],[151,58],[136,54],[142,47],[129,42],[130,36],[121,40],[119,34],[122,31],[117,24],[110,20],[106,21],[109,12],[104,9],[99,16],[102,2],[96,10],[91,22],[83,19],[77,8],[71,21],[59,25],[50,29],[57,21],[45,13],[36,29],[29,37],[35,42],[26,41],[21,38],[13,45],[5,43],[0,38]]);
  land([[-17,16],[-10,29],[8,37],[26,32],[34,31],[43,12],[51,11],[42,-1],[39,-14],[34,-24],[28,-34],[18,-34],[12,-16],[13,-5],[8,4],[0,5],[-8,4]]);
  land([[-167,66],[-144,69],[-120,73],[-83,72],[-94,57],[-80,52],[-70,60],[-54,49],[-66,45],[-75,36],[-82,28],[-90,30],[-96,23],[-85,21],[-79,9],[-86,12],[-111,25],[-125,44],[-134,55],[-153,59],[-165,55]]);
  land([[-80,9],[-69,12],[-50,5],[-43,-1],[-34,-7],[-46,-24],[-56,-35],[-67,-51],[-73,-55],[-72,-31],[-80,-6]]);
  land([[113,-22],[123,-15],[133,-12],[139,-18],[146,-11],[154,-28],[145,-38],[133,-32],[115,-34]]);
  land([[-53,59],[-72,79],[-38,83],[-18,77],[-32,67]],'#d5decc');
  for(let [x,z] of [[135,35],[140,39],[142,43],[46,-19],[113,0],[117,4],[123,13],[100,-1],[105,-6],[126,-6],[144,-5],[172,-42],[-3,54]])land([[x-2,z-3],[x+2,z],[x+1,z+4],[x-3,z+1]]);
  ctx.strokeStyle='#e0f9fe7c';ctx.lineWidth=.3;ctx.beginPath();
  for(let j=-180;j<180;j+=15){ctx.moveTo(j,-90);ctx.lineTo(j,90)}
  for(let j=-75;j<=75;j+=15){ctx.moveTo(-180,j);ctx.lineTo(180,j)}ctx.stroke()
 });
 const globe=new T.Mesh(new T.SphereGeometry(.83,44,28),new T.MeshPhongMaterial({map:planet,shininess:31}));
 globe.position.set(X,1.75,Z);globe.rotation.set(0,-.82,-.39,'YXZ');
 globe.castShadow=globe.receiveShadow=true;scene.add(globe);
 const ring=draw(new T.TorusGeometry(.928,.034,7,55),0xd4b170);
 ring.position.copy(globe.position);ring.quaternion.copy(globe.quaternion);
 const pole=y=>v(0,y,0).applyQuaternion(globe.quaternion).add(globe.position).toArray();
 for(let side of [-1,1])beam(pole(.818*side),pole(.974*side),.054,slate);
 forbid(X,Z,1.62,1.62);
 for(let z of [18,35,44.2])bench(-9.43,z,east)
}

function southGarden(){
 const mid=-40.6;
 // 航拍中两廊顶端各有攒尖顶，廊间池边留有步道。
 pad(mid,117.25,18.8,40.42,0xd2cec3,.07);
 for(let x of [-47.42,-33.78]){
  const z=115.7,bay=(130.14-101.27)/9;
  box(x,.16,z,3.8,.24,30.1,0xe9dfce);box(x,3.17,z,3.79,.16,30.1,0x784632);
  hip(x,z,3.25,4.06,30.7,1.02,.11,27.3,clay,.14);
  box(x,4.32,z,.19,.15,27.55,timber);
  // 两排柱之间加横梁，保留三处通向池畔的开间。
  row(x,101.27,x,130.14,10,(X,Z)=>{
   box(X,2.992,Z,3.52,.201,.167,timber);
   for(let s of [-1,1])beam([X+s*1.46,2.39,Z],[X+s*.86,2.966,Z],.076,timber)
  });
  for(let s of [-1,1]){
   const a=x+1.46*s;
   box(a,3.04,z,.21,.29,30.43,timber);
   box(a,2.72,z,.15,.07,29.96,woodTop);
   box(a+.5*s,3.26,z,.13,.13,30.61,0xb15b35);
   row(a,101.27,a,130.14,10,(X,Z,j)=>{
    woodPost(X,Z,2.91,.136);
    for(let k of [-1,1])beam([X,2.39,Z],[X,3.04,Z+.68*k],.081,timber);
    if(j<9&&j%3!==1)gardenBench(X,Z,X,Z+bay,-s)
   })
  }
  const end=132.4;
  disc(x,.16,end,2.56,.24,0xe5d5be);
  for(let j=0;j<6;j++){
   const a=j*pi/3;
   woodPost(x+Math.cos(a)*1.95,end+Math.sin(a)*1.95,3.25,.14);
  }
  box(x,3.41,end,4.41,.25,4.41,timber);
  hip(x,end,3.46,5.57,5.57,2.6,.17,.17,0xc16b3b,.96);
  cyl(x,6.15,end,.095,.6,timber);ball(x,6.36,end,.159,0xbd7943)
 }
 const poolZ=118.25;
 box(mid,.19,poolZ,4.47,.33,17.74,0xa4a9a3);
 addWater(new T.PlaneGeometry(3.86,17.14).rotateX(-pi/2).translate(mid,.369,poolZ),.369);forbid(mid,poolZ,4.12,17.39);
 // B 03:58、04:15 可见长池和横向铺地分带。石块压顶分段留缝，尺度为估计值。
 function coping(x,z,dx,dz,n){
  box(x,.389,z,dx,.14,dz,mute);
  const w=dx>dz?dx/n:dx,d=dx>dz?dz:dz/n;
  for(let i=0;i<n;i++){
   const t=i-(n-1)/2;
   box(x+(dx>dz?t*w:0),.476,z+(dx>dz?0:t*d),w-.012,.076,d-.012,plaster)
  }
 }
 for(let s of [-1,1]){
  coping(mid+s*2.1,poolZ,.37,17.04,16);
  coping(mid,poolZ+8.705*s,4.57,.37,4);
  for(let offset of [8.93,12.02])pad(mid,poolZ+offset*s,9.81,.162,slate,.079);
  let zz=poolZ+s*14.36;
  bed(mid,zz,2.13,4.23,true);
  disc(mid,.21,zz+s*1.86,1.29,.22,white);disc(mid,.34,zz+s*1.86,1.01,.1,grass)
 }
 for(let i=0;i<55*3;i++)rnd();
 for(let [dx,dz,h,r] of [[.68,-3.9,1.36,.53],[-.27,-2.72,2.2,.89],[.4,-1.29,1.64,.72],[-.5,-.46,2.99,.88],[.15,1.12,2.02,1],[.67,2.47,1.78,.59],[-.42,3.1,1.14,.69],[-.84,4.15,.86,.39]]){
  crag(mid+dx,poolZ+dz,h,r,dz<0?0x85857d:0x737c77)
 }
 for(let [x,z,w] of [[-58,116.9,14.6],[-20.75,117.62,19.2]]){
  bed(x,z,w,33.3);
  pathRibbon([[x-1,z-17.1],[x-3,z-11],[x+.66,z-4],[x+2,z+4],[x-1.26,z+10],[x+.4,z+17.2]],1.65,.187,plaster);
  for(let t of [-10,0,10])pad(x,z+t,w,1.41,plaster,.194);
  for(let j=0;j<50;j++){
   const u=x+rnd(-.43,.43)*w,v=z+rnd(-15.82,15.82);
   if(Math.abs(v-z-Math.round((v-z)/10)*10)<1.61||Math.abs(x-u)<3.3)continue;
   // 西侧矮灌木沿草地收回，不能伸入木架下通道。
   batch('leaf'+j%4,x===-58?Math.max(u,-61.98):u,.66,v,1.15,rnd(.62,1.16),1.1,j%2?0x91a584:0x779275,rnd(0,tau))
  }
 }
 for(let [x,t] of [[-54,104],[-59,111],[-54,121],[-61,129],[-25.5,104],[-22,110],[-15,106],[-14,129],[-25,123],[-23,131]])tree(x,t,rnd(5,9.5),rnd(1.7,3));
 // B 03:58 的西侧木架与 04:15 的横向园路。柱位给三条支路留出空隙。
 const {x:axis,z:center,half,run,treeX,crossings}=westArbor;
 const walk=westShelter.x;
 pad(walk,113.91,3.79,40.24,stone,.063);
 pad((walk+axis)/2,100,axis-walk+.32,4.2,stone,.075);
 for(const crossing of crossings)box((walk+axis)/2,.076,crossing,axis-walk+.11,.138,1.41,plaster,0,false);
 for(const [a,b] of [[102.03,105.72],[108.08,115.72],[118.08,125.72],[128.08,133.12]]){
  const z=(a+b)/2;
  box(treeX,.087,z,1.21,.169,b-a,plaster);
  pad(treeX,z,.995,b-a-.214,grass,.181);
  forbid(treeX,z,1.21,b-a)
 }
 box(axis,.095,center,3.96,.19,27.98,0xb2a389);
 pad(axis,center,4,28,0xd2cec3,.21);
 for(const side of [-1,1]){
  const x=axis+side*1.35;
  row(x,102.45,x,128.95,9,(X,Z)=>{
   woodPost(X,Z,3.12);
   beam([X,2.61,Z],[X-side*.57,3.197,Z],.059,timber);
   if(side===1)box(axis,3.136,Z,2.71,.145,.17,timber)
  });
  box(x,3.24,center,.21,.31,27.64,timber)
 }
 row(axis,center-run+.06,axis,center+run-.06,57,(x,z)=>box(x,3.49,z,half*2,.2,.117,woodTop));

 pad(-13,116.6,16.6,4.69,stone,.205);
 for(let s of [-1,1]){
  let z=116.6+s*5.85;
  for(let k of [-1,1])box(-14,1.47,z+2.9*k,.49,2.85,.68,white);
  box(-14,2.53,z,.48,.77,5.88,white);box(-14,.52,z,.48,.85,5.88,white);
  box(-14,2.99,z,.64,.15,6.39,trim);forbid(-14,z,.45,6.32)
 }
 for(let x of [-14.76,-13.24])box(x,2.99,116.6,.2,.21,6.97,timber);
 row(-14,113.6,-14,119.6,16,(x,z)=>box(x,3.17,z,2.58,.14,.13,woodTop))
}
