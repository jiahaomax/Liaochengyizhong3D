/* 东西向田径场，球场按可辨认的成对篮架与分界线排布。
   场地尺寸、道数和场线为视觉估计。 */
const [fx,fz]=pitchCenter,straight=48,inner=35.4,laneWidth=1.058,laneCount=8;
function oval(r){
 const pts=[];
 for(let k=0;k<2;k++)for(let j=0;j<=80;j++){
  const a=(j/80-.5+k)*pi;
  pts.push([fx+straight*(1-2*k)+Math.cos(a)*r,fz+r*Math.sin(a)])
 }
 return pts
}
(function sportsGround(){
// 场线合在一个网格中。内外缘共用采样角，让直道、弯道和圆弧首尾相接。
const line=0xf6f8f5,paint=[];
function quad(a,b,c,d){paint.push(...a,...b,...c,...a,...c,...d)}
function pitch(x,z,w,d,y=.117){
 quad([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2])
}
function outline(x,z,w,d,y=.117,t=.11){
 for(const s of [-1,1]){
  pitch(x+w*.5*s,z,t,d-t,y);
  pitch(x,z+d*.5*s,w+t,t,y)
 }
}
function band(inside,outside,y,closed=false){
 const n=inside.length,point=([x,z])=>[x,y,z];
 for(let i=0;i<(closed?n:n-1);i++){
  const j=(i+1)%n;
  quad(point(inside[i]),point(inside[j]),point(outside[j]),point(outside[i]))
 }
}
function circle(x,z,r,h=.117,a=0,dt=tau,w=.11){
 const count=Math.ceil(dt*Math.sqrt(r)*7);
 const arc=radius=>Array.from({length:count+1},(_,i)=>{
  const q=a+dt*i/count;
  return [x+radius*Math.cos(q),z+radius*Math.sin(q)]
 });
 band(arc(r-w/2),arc(r+w/2),h)
}
// B 03:58、05:09 的红色铺面止于草坪两端，直道与草坪之间留蓝边。
const outer=inner+laneCount*laneWidth,ends=oval(inner);
slab(oval(outer+.036),.068,.06,0x497e9b);
slab(ends.slice(0,ends.length/2),.083,.035,0xbd705b);
slab(ends.slice(ends.length/2),.083,.035,0xbd705b);
for(let i=0;i<=laneCount;i++){
 const r=inner+i*laneWidth;
 band(oval(r-.035),oval(r+.035),.094,true)
}
for(let j=0;j<laneCount;j++){
 const a=j*.093,r=inner+j*laneWidth;
 const point=(r,q)=>[fx+straight+Math.sin(q)*r,.094,fz-Math.cos(q)*r];
 const da=.04/r;
 quad(point(r,a-da),point(r,a+da),point(r+laneWidth,a+da),point(r+laneWidth,a-da))
}
for(let i=0;i<16;i++)pad(fx+(i-7.5)*6,fz,6,70,i%2?0x679443:0x4d7b3b,.102);
const halfLength=47.17,halfWidth=32.95;
outline(fx,fz,2*halfLength,2*halfWidth);
pitch(fx,fz,.11,2*halfWidth);circle(fx,fz,9.15);disc(fx,.12,fz,.18,.023,line);
for(const side of [-1,1]){
 const x=fx+halfLength*side;
 // 禁区只画三条边，第四边与球门线共用。弧端由罚球点到禁区线的距离求出。
 for(const [depth,width] of [[16.3,39.6],[5.5,18.26]]){
  pitch(x-side*depth,fz,.11,width+.11);
  for(const s of [-1,1])pitch(x-side*depth/2,fz+s*width/2,depth-.11,.11)
 }
 const spot=x-10.8*side,angle=Math.acos((16.3-10.8)/9.15);
 disc(spot,.12,fz,.16,.017,line);
 circle(spot,fz,9.15,.117,(side===1?pi:0)-angle,2*angle);
 for(const s of [-1,1])circle(x,fz+s*halfWidth,1,.117,Math.atan2(-s,-side)-pi/4,pi/2)
}
// 航拍可见两端深浅相间的门框及边线四座白色小门。支架、网深和网眼为示意。
function goal(x,z,angle,large){
 const bar=local(x,z,angle),half=large?3.64:2.5,h=large?2.51:2.04,t=large?.14:.10;
 const depth=large?1.8:1.28,top=depth*.34,foot=.147;
 function pos(u,y,d){const [X,Z]=at(x,z,angle,u,d);return [X,y,Z]}
 function stop(u,d,w,l){
  const [X,Z]=at(x,z,angle,u,d);
  forbid(X,Z,large?l:w,large?w:l)
 }
 const n=large?17:1,len=(half*2+t)/n;
 for(let i=0;i<n;i++)bar((i-(n-1)/2)*len,h,0,len,t,t,i%2?ink:white);
 for(const u of [-half,half]){
  const count=large?7:1,step=(h-t/2-.102)/count;
  for(let i=0;i<count;i++)bar(u,.102+(i+.5)*step,0,t,step,t,i%2?ink:white);
  bar(u,foot,depth/2,.09,.09,depth,white);
  bar(u,h,top/2,.077,.077,top,white);
  beam(pos(u,h,top),pos(u,foot,depth),.04,white);
  stop(u,depth/2,t,depth)
 }
 bar(0,foot,depth,half*2+.09,.09,.09,white);
 bar(0,h,top,half*2,.028,.028,white);
 stop(0,(top+depth)/2,2*half,depth-top);
 // 顶面、背面和两侧网绳在同一列交汇。
 const cols=large?30:20,rows=large?10:8;
 for(let j=1;j<cols;j++){
  const u=half*(2*j/cols-1);
  bar(u,h,top/2,.012,.012,top,plaster,false);
  beam(pos(u,h,top),pos(u,foot,depth),.006,plaster)
 }
 for(let j=1;j<rows;j++){
  const y=mix(h,foot,j/rows),d=mix(top,depth,j/rows);
  bar(0,y,d,half*2,.012,.012,plaster,false);
  for(const u of [-half,half])bar(u,y,d/2,.012,.012,d,plaster,false)
 }
 for(const u of [-half,half])for(let i=1;i<4;i++){
  const d=depth*i/4,y=mix(h,foot,Math.max(0,(d-top)/(depth-top)));
  bar(u,(foot+y)/2,d,.012,y-foot,.012,plaster,false)
 }
}
for(const s of [-1,1]){
 goal(fx+halfLength*s,fz,s*pi/2,true);
 for(const x of [fx-23.5,fx+23.5])goal(x,fz+s*halfWidth,s<0?pi:0,false)
}
for(let j=-1;j<=1;j++){
 const x=fx+70.2+j*4.4,z=fz-.75;
 cyl(x,3.94,z,.078,7.68,slate);
 disc(x,.15,z,.23,.18,plaster);
 forbid(x,z,.16,.16)
}
// 南侧直道终点，两座阶梯架位于跑道外缘
// 南直道从西向东看，号码从内向外排列。
const finishX=fx-14.8;
pitch(finishX,fz+(inner+outer)/2,.112,laneCount*laneWidth,.094);
for(let j=0;j<laneCount;j++){
 const z=fz+inner+(j+.5)*laneWidth;
 const n=j+1;
 const bars=['','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg'][n];
 for(let [id,x,y,hor] of [['a',0,-.31,1],['b',.18,-.16],['c',.18,.16],['d',0,.31,1],['e',-.18,.16],['f',-.18,-.16],['g',0,0,1]]){
  if(bars.includes(id))pitch(finishX-1.3-y,z+x,hor?.061:.32,hor?.38:.071,.094)
 }
}
for(const x of [finishX-2.6,finishX+6.33]){
 const start=fz+outer+1.2;
 for(let k=0;k<6;k++){
  const z=start+.57*k,y=.52+k*.48;
  box(x,y,z,2.68,.15,.6,0x518379);
  for(let s of [-1,1]){
   box(x+s*1.21,y/2,z,.07,y,.08,0x457267);
   if(k%2===0)box(x+s*1.28,y+.46,z,.059,.91,.07,slate)
  }
 }
 for(let s of [-1,1])beam([x+s*1.28,1.31,start-.19],[x+s*1.28,3.88,start+.08+5*.57],.054,slate);
 forbid(x,start+2.5*.57,2.68,5*.57+.6)
}
// 主席台北向，中段挑盖，低翼带窗
box(stageX,1.48,243.72,40.24,2.91,9.65,0xa35948);forbid(stageX,243.72,40.24,9.65,true);
box(stageX,2.91,243.72,41,.35,10.2,paper);
for(let s of [-1,1]){
 box(stageX+s*14.8,4.6,243.8,10.68,3.5,6.73,white);box(stageX+s*14.8,6.44,243.8,10.88,.34,7.05,0x6595ac);
 for(let j=0;j<3;j++)box(stageX+s*(11.63+3.19*j),4.67,240.34,1.65,1.66,.24,glass);
 box(stageX+s*9.13,5.7,243.5,.72,5.67,7.95,white)
}
box(stageX,5.68,245,18,5.8,1,stone);
box(stageX,8.62,243.02,20.15,.61,10.24,0x5890b2);
box(stageX,6.08,244.42,16.82,3.42,.21,0x824438);
box(stageX,8.36,237.85,20.41,.94,.21,0xa33437);
for(let i=-20;i<=20;i++)box(stageX+i*.49,8.97,243.02,.058,.107,10.22,0x91afbe);
for(let s of [-1,1]){
 box(stageX+s*9.16,5.74,238.84,.36,5.54,.32,white);
 for(let j=0;j<3;j++)for(let k=-2;k<=2;k++)box(stageX+s*(11.63+3.19*j)+k*.29,4.67,240.16,.053,1.66,.05,white);
}
plaque('山东省聊城第一中学',stageX,6.1,244.28,13.1,1.1,pi,'#f4f6f3');
for(let i=-8;i<=8;i++)box(stageX+i,3.58,239.5,.068,1,.069,slate);
box(stageX,4.1,239.5,16,.1,.1,slate);
fence([[-88,148],[-9,148]],1.05);fence([[10,148],[72,148]],1.05);
for(let x of [-71,-42,-18,21,49,69]){
 let z=146.68;
 cyl(x,4.6,z,.122,9,white);forbid(x,z,.244,.244);
 box(x,9.1,z,1.56,.6,.22,slate);
 for(let j of [-.5,0,.5])box(x+j,9.1,z+.15,.4,.39,.13,paper)
}
function hoop(x,z,s){
 const post=z+s*1.15,board=z-s*.58,rim=z-s*1.04,orange=0xc95631;
 box(x,1.59,post,.104,3,.128,slate);box(x,.398,post,.62,.67,.7,stone);
 box(x,3.43,board,1.83,1.095,.11,white);
 box(x,3.34,board-s*.066,.61,.49,.025,0xc46a47);
 box(x,3.34,board-s*.087,.522,.403,.02,white);
 // 后撑落在篮板横梁，圈座连接篮板与网圈。
 box(x,3.27,board+s*.085,1.48,.078,.067,slate);
 beam([x,2.41,post],[x,3.46,board+s*.055],.065,slate);
 for(const side of [-1,1])beam([x,2.04,post],[x+.7*side,3.27,board+s*.085],.025,slate);
 box(x,3.05,board-s*.14,.13,.062,.20,orange);
 const ring=[],count=10;
 for(let i=0;i<count;i++){
  const q=tau*i/count;
  const point=(a,r,y)=>[x+Math.cos(a)*r,y,rim+Math.sin(a)*r];
  for(const dir of [-1,1])beam(point(q,.24,3.04),point(q+dir*pi/count,.145,2.61),.0065,white);
  for(const a of [q,q+pi/count])ring.push([x+.24*Math.cos(a),rim+.24*Math.sin(a)])
 }
 chain(ring,.035,.04,3.05,orange,true,false);
 forbid(x,post,.62,.7);
 return rim
}
pad(hoops.x,hoops.z,hoops.width,hoops.depth,0xb58271,.063);
for(let x of [hoops.x-hoops.dx,hoops.x+hoops.dx])for(let z of [hoops.z-hoops.dz,hoops.z,hoops.z+hoops.dz]){
 pad(x,z,15,28,0x81a591,.076);outline(x,z,14.91,27.84,.096,.085);
 // 以卫星图中的浅色中圈、红色罚球区校准色块。
 disc(x,.079,z,1.735,.009,0xd9cebe);
 circle(x,z,1.74,.096,0,tau,.085);pitch(x,z,14.91,.085,.096);
 for(let s of [-1,1]){
  const Z=z+s*13.92,rim=hoop(x,Z,s);
  pad(x,Z-s*2.81,4.87,5.62,0xb58271,.085);
  pitch(x,Z-s*5.62,4.87,.085,.096);
  for(const side of [-1,1]){
   pitch(x+side*2.435,Z-s*2.81,.085,5.62,.096);
   pitch(x+side*6.4,(Z+rim)/2,.085,Math.abs(Z-rim),.096)
  }
  circle(x,Z-s*5.62,1.77,.096,0,tau,.085);
  circle(x,rim,6.4,.096,s>0?pi:0,pi,.085)
 }
}
// B 04:15 中红色边带与篮球场相接。三处小场共用网面和场线，网绳随上沿下垂。
approx(()=>{
 const {centers,pads,length,width,post}=smallCourts;
 const positions=[],uv=[],indices=[];
 const panels=18,netHalf=post-.146,drop=.945,top=2.283;
 for(const [l,r,n,s] of pads)pad((l+r)/2,(n+s)/2,r-l,s-n,0xb58271,.063);
 for(const [x,z,across] of centers){
  const [w,d]=across?[length,width]:[width,length];
  pad(x,z,w,d,0x81a591,.076);
  const mark=.073;
  outline(x,z,w-mark,d-mark,.093,mark);
  for(const v of [-length/6,0,length/6]){
   if(across)pitch(x+v,z,mark,d-2*mark,.093);
   else pitch(x,z+v,w-2*mark,mark,.093)
  }
  // u 始终沿网长，v 沿场地长边。立柱、底盘与步行阻挡共用同一对端点。
  const pt=(u,y,v=0)=>across?[x-v,y,z+u]:[x+u,y,z+v];
  const bar=(u,y,v,w,h,d,c,cast=true)=>box(...pt(u,y,v),w,h,d,c,across?-pi/2:0,cast);
  const postColor=0x346160,iron=0x444d4a,tape=0xeee8db;
  const span=(post+.115)*2;
  forbid(x,z,across?.23:span,across?span:.23);
  for(const s of [-1,1]){
   const u=s*post;
   const cylinder=(y,r,h,c)=>cyl(...pt(u,y),r,h,c);
   cylinder(.085,.115,.044,iron);
   cylinder(.159,.087,.116,slate);
   cylinder(1.307,.053,2.204,postColor);
   cylinder(2.412,.062,.048,iron);
   cylinder(2.441,.051,.018,trim);
   const ties=[top,top-drop];
   for(const y of ties){
    cylinder(y,.067,.064,trim);
    bar(s*(netHalf+post-.06)/2,y,0,post-netHalf-.06,.022,.022,iron)
   }
   for(let i=1;i<=3;i++)bar(s*(netHalf+post-.05)/2,top-i*drop/4,0,post-netHalf-.045,.009,.011,iron,false);
   bar(s*netHalf,top-drop/2,0,.046,drop+.028,.024,tape);
   // 收线器沿球柱外侧贴装。
   bar(u+s*.069,1.71,0,.07,.166,.098,iron);
   bar(u+s*.086,1.726,0,.056,.06,.125,trim);
   bar(u+s*.073,1.976,0,.009,.39,.011,iron,false)
  }
  const height=t=>top-.081*(1-(2*t-1)**2);
  for(let j=0;j<=panels;j++){
   const t=j/panels,u=(2*t-1)*netHalf,y=height(t);
   const i=positions.length/3;
   positions.push(...pt(u,y),...pt(u,y-drop));
   uv.push(t,1,t,0);
   if(!j)continue;
   indices.push(i-2,i-1,i,i,i-1,i+1);
   // 上下包边跟随同一条弧线。只把窄带和立柱投进阴影图。
   for(const [offset,h,b] of [[0,.069,.029],[drop,.029,.021]]){
    const a=v(...pt(u-2*netHalf/panels,height((j-1)/panels)-offset));
    const delta=v(...pt(u,y-offset)).sub(a),mid=a.addScaledVector(delta,.5);
    batch('box',mid.x,mid.y,mid.z,delta.length()+.0001,h,b,tape,0,true,
     new T.Quaternion().setFromUnitVectors(v(1,0,0),delta.normalize()))
   }
  }
 }
 courtMesh('small-court-nets',positions,uv,indices,0x263635,87,9)
});
function courtMesh(name,positions,uv,indices,color,u,v){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();
 // 按屏幕像素覆盖率显示绳结。远处同一像素跨过多格时用平均遮挡率，避免摩尔纹。
 const mat=new T.MeshLambertMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide});
 mat.forceSinglePass=true;
 mat.onBeforeCompile=shader=>{
  shader.uniforms.modelStudy=styleUniforms.modelStudy;
  shader.uniforms.meshRepeat={value:new T.Vector2(u,v)};
  shader.vertexShader='uniform vec2 meshRepeat; varying vec2 meshUv;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n meshUv=uv*meshRepeat;');
  shader.fragmentShader='varying vec2 meshUv; uniform float modelStudy;\n'+
   shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 pixel=max(fwidth(meshUv),vec2(.0001));
    vec2 thread=abs(fract(meshUv+.5)-.5);
    vec2 width=vec2(.041,.039);
    vec2 reach=.5*(width+pixel);
    vec2 coverage=clamp((reach-thread)/pixel,vec2(0.),min(vec2(1.),width/pixel));
    coverage=mix(coverage,width,smoothstep(.38,1.,pixel));
    diffuseColor.a*=1.-(1.-coverage.x)*(1.-coverage.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.54,.53),modelStudy);
   `)
 };
 const net=new T.Mesh(g,mat);
 net.name=name;net.receiveShadow=true;tintable(net);scene.add(net)
}

// B 05:09 可见蓝色跑道与篮球场之间的绿色矮栏。栏高、网格和分段待核。
// 仅使用跑道外沿与西列绿面之间的红色窄带，三排中线原有的通行口保持开放。
approx(()=>{
 const edge=fx+straight+outer+.036,paintEdge=hoops.x-hoops.dx-7.5;
 const x=(edge+paintEdge)/2,end=hoops.z+hoops.depth/2-1.7;
 const positions=[],uv=[],indices=[];
 const rail=0x315949,cap=0x547763;
 const low=.223,high=1.36;
 let start=hoops.z-hoops.depth/2+1.18;
 function segment(a,b){
  const n=Math.ceil((b-a)/2.94),span=(b-a)/n;
  forbid(x,(a+b)/2,.22,b-a+.22);
  for(const y of [low,high])box(x,y,(a+b)/2,.052,.055,b-a,rail);
  for(let i=0;i<=n;i++){
   const t=a+i*span;
   box(x,.093,t,.22,.060,.22,0x566353);
   box(x,.751,t,.085,1.284,.085,rail);
   box(x,.174,t,.117,.109,.117,cap);
   box(x,1.405,t,.101,.036,.101,cap);
   if(!i)continue;
   const j=positions.length/3,first=t-span+.041,last=t-.041;
   positions.push(x,low,first,x,high,first,x,low,last,x,high,last);
   const cells=Math.round((last-first)/.063);
   uv.push(0,0,0,1,cells,0,cells,1);
   indices.push(j,j+1,j+2,j+1,j+3,j+2)
  }
 }
 for(const t of [hoops.z-hoops.dz,hoops.z,hoops.z+hoops.dz]){
  segment(start,t-1.24);start=t+1.24
 }
 segment(start,end);
 courtMesh('track-side-fence',positions,uv,indices,rail,1,12)
});
faces(paint,line).castShadow=false
})();

