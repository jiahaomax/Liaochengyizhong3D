/* 压顶、设备间和绿化细部。04:15 能确认大致分区，各分缝、风帽和树种为表现性估计。 */
function roofDetails(){
 const edge=0xeeeadd,vent=0x87938e;
 function partition(x,y,z,w,d,h=.84){
  box(x,y+h/2,z,w,h,d,edge);
  box(x,y+h,z,w+.082,.092,d+.082,0xfaf8ef)
 }
 for(let z of [64.64,85.48]){
  const x=-25.82,y=15.45;
  box(x,y+.12,z,13.9,.26,11.82,0xd5ccb8);
  for(let s of [-1,1]){
   partition(x+s*6.91,y,z,.23,11.87,1.01);
   partition(x,y,z+s*5.92,13.97,.22,1.01)
  }
 }
 partition(-13.6,17.29,85.9,.24,11.69,1.1);
 partition(-12.6,17.29,86.7,11.55,.22,1.1);
 partition(14.96,17.29,66.68,12.05,.28,.93);
 partition(45.46,16,107.2,.16,18.99,.46);
 const {west,east,south,turn}=eastLink;
 partition((west+east)/2,15.64,(turn+south)/2,east-west,.23,.55);
 // 道路上空的连廊女儿墙直接压在顶板上，端头接两侧教学楼。
 for(const t of [avenueLink.north,avenueLink.south]){
  partition(avenueCenter,avenueLink.deck,t,avenueSpan,.25,.64)
 }
 for(let [x,y,z] of [[-60,15.47,68],[-58.65,15.47,77],[-15.27,17.41,83.32],
   [23.51,19.31,24], [25.27,19.31,24],[72.7,15.52,89],[23.11,16.04,103.01],[51.34,16.04,102.58],[54,16.04,103.57],[74,17.43,102.9],
   [4.16,11.67,-40.4],[17,11.67,-33.17],[65.46,15.55,3.41],[73.2,15.52,-16.15]]){
  box(x,y+.15,z,.81,.32,.81,0xa69f90);
  cyl(x,y+.6,z,.166,.69,vent);disc(x,y+.925,z,.276,.11,0xe3dfcd);
  box(x+.28,y+.038,z,.73,.025,1.4,0x817d73,0,false)
 }
 // 俯拍中东院靠东端有明暗交替的格栅。
 const front=sitePlan.chase[3],back=sitePlan.build[2],end=eastCourt.right;
 for(let j=0;j<5;j++)box(end-5.72+1.31*j,14.93,(front+back)/2,.42,.45,back-front,white);
 for(const z of [front+.23,77.8,back-.23])box(end-3.26,14.5,z,6.6,.43,.48,white);
}
roofDetails();
function facadeStrokes(){
 // 校名墙的灰砖由材质按米制勾缝
 for(let s of [-1,1]){
  for(let j=0;j<=10;j++)box(-38+.176*j,.58,4.53*s,.074,1.08,.31,0xc4cdca);
  box(-37.1,1.13,4.53*s,2.06,.081,.41,slate);forbid(-37.1,4.53*s,2.06,.41)
 }
 // 街道树下的绿篱与路缘
 for(let s of [-1,1])for(let [a,b] of [[10,19],[24,33],[35,39],[48,52],[86,93],[117,126]]){
  for(let z=a;z<=b;z+=1.13){
   if(s<0&&a===86)continue;
   if(s>0&&z<29&&z>21)continue;
   const x=s*6.55,H=rnd(.34,.55),A=rnd(0,pi);
   // 仍消耗同一组随机数，不改变其他树位。避免绿篱伸入停车棚横路。
   if(s>0&&a===48)continue;
   if(s>0||z>45)batch('leaf1',x,.39,z,.65,H,.79,0x42652e,A)
  }
 }
 for(let z of [90,123]){
  for(let s of [-1,1]){box(5.21*s,.14,z, .22,.25,3.23,stone);box(5.21*s,.28,z,.27,.055,3.36,plaster)}
 }
 for(const station of [14,32,89,122]){
  for(let s of [-1,1]){
   // 园路北口的矮柱落在曲径边线上，沿原铺地向南挪到路侧。
   const z=station===14&&s<0?15.08:station;
   if(z===89&&s<0)continue;
   let x=s*7.84;forbid(x,z,.66,.73);
   box(x,.49,z,.58,.95,.64,0xb3c2bc);box(x,.89,z,.63,.22,.68,slate);box(x,1.07,z,.66,.16,.73,white)
  }
 }
 for(let x of [-70,-61,-51,-24,-15,9,22,35,56,62]){
  bench(x,146.92,0)
 }
 // 树干落在四段树池里，避开木架横梁和南庭各条东西支路，保留原来八棵树。
 for(const z of [102.66,104.86,109.72,113.86,119.47,123.54,129.04,132.44])
  tree(westArbor.treeX,z,rnd(5.14,7.18),2.21);
 // 追梦楼北侧给窗台留空，花池北缘与车道之间保留路缘。
 const rowZ=eastBay.roadZ+eastBay.roadWidth/2+1.35;
 for(let x of [25,39,55,69]){
  bed(x,rowZ,8,1.78,true);tree(x,rowZ,7.4,2.54)
 }
 // 北院折角处的花床移到同一排的西端。
 for(const x of [16,24,32,40,48,56,73.4])bed(x,-52,5,1.9,true);
 for(let x of [-35,-28,-20,-12,-5,3,12]){
  if(x<0&&x!==-12&&x!==-5)bed(x,-8.6,3.8,1.19,true)
 }
 // 西侧沿河步道
 for(let i=0;i<shore.length-1;i++){
  const [x,z]=shore[i],[X,Z]=shore[i+1];
  const n=Math.round(Math.hypot(X-x,Z-z)/9);
  row(x+6,z+3,X+6,Z-4,n,(a,b,j)=>{
   if(Math.abs(b)<7)return;
   pad(a,b,3.18,6.23,grass,.008,.32);
   tree(a,b,rnd(6.93,9.27),rnd(2.1,3.06),j%4===1?1:0);
   if(j%2===0)bench(a-2.4,b,westFace+.28)
  })
 }
 // 东边沿用原栏杆。影像不能确认有网面，先补齐立柱与横杆的连接。
 const x=110.2,a=149,b=230.61;
 for(let i=0;i<12;i++){
  const z=mix(a,b,i/11);
  cyl(x,1.81,z,.057,3.6,slate);
  cyl(x,.078,z,.137,.135,slate);
  cyl(x,3.61,z,.067,.044,trim);
  for(const y of [1.4,3.48])cyl(x,y,z,.074,.132,slate)
 }
 forbid(x,(a+b)/2,.114,b-a);
 for(const y of [1.4,3.48])strip(x,a,x,b,.065,.083,y,trim);
}
facadeStrokes();
approx(()=>{
 // 补足园林的灌丛及小径边石，保持主要观赏方向开敞
 for(let [X,Z,n] of [[-17.8,24,8],[-20.8,44.82,9],[-37,33.76,14],[-28,15,8],[-12.32,33.77,7],[-34.9,18.52,10],[-26.4,44,9]]){
  for(let i=0;i<n;i++){
   const x=X+rnd(-2,2),z=Z+rnd(-2.2,2.2),r=rnd(.46,1.28);
   batch('leaf'+(i%4),x,.62,z,r,r*rnd(.57,1.17),r*.89,i%2?0xb7c9aa:0x9fbaa1,rnd(0,pi));
   ao(x,z,r*2.61,r*2.54,.24)
  }
 }
 bench(-35,25,.42)
});
// 柔和的底座接触影，保持其与模型同一投影
const baseAO=graphic(1024,1024,ctx=>{
 ctx.translate(455,319);ctx.scale(1.78,1.78);
 ctx.shadowColor='rgba(24,42,42,.28)';ctx.shadowBlur=34;ctx.fillStyle='rgba(29,51,52,.8)';
 ctx.beginPath();grounds.forEach(([x,z])=>ctx.lineTo(x,z));ctx.closePath();ctx.fill()
});
const shade=new T.Mesh(new T.PlaneGeometry(1024/1.78,1024/1.78).rotateX(-pi/2),new T.MeshBasicMaterial({map:baseAO,transparent:true,depthWrite:false}));
shade.position.set((512-455)/1.78,-5.974,(512-319)/1.78);scene.add(shade);
finishGeometry();
