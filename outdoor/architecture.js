/* 只在可见立面加细节，窗墙、挑廊、屋面各自独立。 */
// 双面玻璃只占两个绘制批次。透过近面可以看到另一侧窗格，反光随视线、日照变化。
function avenueGlazing(w,h){
 const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
 m.forceSinglePass=true;
 m.onBeforeCompile=s=>{
  s.uniforms.warm=styleUniforms.warm;s.uniforms.modelStudy=styleUniforms.modelStudy;
  s.vertexShader='varying vec3 panelPoint;\n'+s.vertexShader.replace('#include <project_vertex>',
   'panelPoint=(modelMatrix*vec4(position,1.)).xyz;\n#include <project_vertex>');
  s.fragmentShader='varying vec3 panelPoint;uniform float warm,modelStudy;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    vec3 eye=normalize(cameraPosition-panelPoint);
    float grazing=pow(1.-abs(eye.z),2.);
    float sky=smoothstep(-.08,.32,-eye.y);
    vec3 tint=mix(vec3(.105,.239,.275),vec3(.48,.68,.745),sky);
    tint=mix(tint,vec3(.857,.58,.316),warm*sky*.64);
    vec3 col=mix(tint,vec3(.81,.89,.92),grazing*.68);
    diffuseColor=vec4(mix(col,vec3(.247,.328,.359),modelStudy),mix(.37+.22*sky+.27*grazing,.78,modelStudy));
   `)
 };
 return new T.Mesh(new T.PlaneGeometry(w,h),m)
}
function avenueBridge(motto){
 const {north,south,deck,panes,bays,accents}=avenueLink;
 const x=avenueCenter,z=(north+south)/2,length=avenueSpan,depth=south-north;
 const span=length/bays,frame=0x365453,trimBar=0xbac7bc;
 const bottom=panes[0][0],top=panes[1][1],middle=(panes[0][1]+panes[1][0])/2;
 const beamH=panes[1][0]-panes[0][1];
 // 底梁、腰梁与顶板相接，保留两侧玻璃之间的净空。廊内门位和通行楼层待核。
 box(x,(5.19+bottom)/2,z,length,bottom-5.19,depth+.1,0x454f53);
 for(let k=0;k<7;k++)box(x,5.124,z+(k-3)*depth/7,length,.15,.14,0x333d3f);
 box(x,middle,z,length,beamH,depth+.09,plaster);
 box(x,(deck-.156+top)/2,z,length,deck-.156-top,depth+.1,plaster);
 box(x,deck-.078,z,length+.006,.156,depth+.2,roof);
 for(const side of [-1,1]){
  const u=x+side*(length/2-.176);
  box(u,(bottom+top)/2,z,.354,top-bottom,depth,white);
  for(const t of [north+.47,south-.47]){
   box(u-side*.118,4.964,t,.516,.491,.62,white);
   box(u-side*.104,4.718,t,.54,.089,.668,trimBar)
  }
 }
 const glass=avenueGlazing(length-.18,top-bottom);
 // A 00:39 的南面两排各十四开间，窄框按三等分横向收口。
 for(const side of [-1,1]){
  const edge=side<0?north:south;
  const panel=side<0?glass:glass.clone();
  panel.name='avenue-glass';panel.position.set(x,(bottom+top)/2,edge);
  scene.add(panel);
  const layer=(y,h,d,c,offset=.062)=>box(x,y,edge+side*offset,length,h,d,c,0,false);
  for(const [i,[lo,hi]] of panes.entries()){
   const h=hi-lo,y=(hi+lo)/2;
   for(let j=0;j<=bays;j++){
    const u=x+(j-bays/2)*span;
    box(u,y,edge+side*.011,.115,h,.149,frame,0,false);
    box(u,y,edge+side*.113,.071,h,.066,trimBar,0,false)
   }
   for(const f of [1/3,2/3])layer(lo+f*h,.052,.068,frame,.018);
   for(const j of accents[i]){
    const u=x+(j+.5-bays/2)*span;
    box(u,y,edge+side*.009,span-.105,h/3-.04,.058,frame,0,false);
    box(u,y,edge+side*.046,span-.19,h/3-.132,.023,0xb8897e,0,false)
   }
   // 透过端部窗格可见下方细栏，按画面估计高度和间距。
   layer(lo+.9,.051,.05,0x778481,-.34);
   for(let j=0;j<=bays*3;j++)
    box(x+(j/3-bays/2)*span,lo+.45,edge-side*.34,.029,.9,.035,0x778481,0,false)
  }
  layer(middle,beamH,.279,white);
  layer(top+.77,1.54,.308,white);
  for(let j=-6;j<=6;j++)box(x+j*span,top+.772,edge+side*.222,.016,1.49,.017,trim,0,false);
  // 北面下沿有校训。南面底梁可见深色底面，上檐题字尚难辨认。
  const lower=side<0?1.025:.324;
  layer(bottom-lower/2,lower,.294,white);
  if(side<0)plaque(motto,x,bottom-.514,edge-.23,length*.79,.85,pi,'#aa3036')
 }
}

function roofEdge(x,z,w,d,y){
 box(x,y,z,w,.21,d,z>95?0x979794:0xd5ccb8);
 for(let s of [-1,1])for(let [a,b,W,D] of [[x,z+s*d/2,w,.28],[x+s*w/2,z,.28,d]]){
  box(a,y+.43,b,W,.86,D,white);
  box(a,y+.77,b,W+.16,.59,D+.16,greenTrim);
  box(a,y+1.13,b,W+.29,.14,D+.29,lip)
 }
}
function openGallery(x,z,len,bays){
 const step=len/bays;
 for(let i=0;i<=bays;i++){
  let X=x-len/2+i*step;
  box(X,7.67,z+1.5,.74,15.14,.83,white);
  box(X,.49,z+1.5,.81,.91,.91,trim);forbid(X,z+1.5,.76,.84);
  proxyPosts[showProxy].add(blocks.at(-1));
  for(let k=1;k<=3;k++){
   let y=3.82*k;
   box(X,y+.72,z+1.94,.52,1.26,.082,0xb89c93);
   if(i===bays)continue;
   box(X+step/2,y+.59,z+1.53,step-.68,.85,.16,0xe2e3db);
   for(let u of [1.06,1.33])box(X+step/2,y+u,z+1.6,step-.67,.063,.073,0x677775);
   for(let j=1;j<11;j++)box(X+step*j/11,y+1.19,z+1.6,.047,.3,.061,slate)
  }
 }
 for(let k=1;k<=4;k++)box(x,3.82*k,z+.88,len+.7,.34,2,white);
 box(x,15.42,z+1.86,len+.68,.74,.22,greenTrim)
}
// 圆梦楼天井。保留原来的五级弧形台阶，端头按西侧通道与南北两翼的边界收口。
// 铺地、绿化和踏步按原示意修正，西侧通道与天井之间仍保留室内模型的边界。
const yuanSteps={x:sitePlan.yuanW[1],z:(sitePlan.yuanN[3]+sitePlan.yuanS[2])/2,
 radius:3.04,aspect:1.07,tread:.48,rise:.106,count:5};
const yuanPath=[[-46.31,74.85],[-43,75.74],[-38,73.69],[-34,73.68],[-29,75.68],[-25,74.78],[-18.62,74.7]];
function yuanCourtyard(){
 const t=yuanSteps,east=sitePlan.yuanE[0],north=sitePlan.yuanN[3],south=sitePlan.yuanS[2];
 pad((t.x+east)/2,t.z,east-t.x,south-north,0x9eb397,.101);
 pathRibbon(yuanPath,1.22,.117,0x919b93);
 pathRibbon(yuanPath,1.02,.129,0xe3ddce);
 for(let j=0;j<t.count;j++){
  const arc=[],r=t.radius-t.tread*j;
  for(let k=0;k<=32;k++){
   const a=(k/32-.5)*pi;
   arc.push([t.x+r*Math.cos(a),t.z+t.aspect*r*Math.sin(a)])
  }
  const y=.109+(j+1)*t.rise;
  slab(arc,y,t.rise+.024,j%2?0xd8d2c7:stone,.008);
  // 按每级的弧长分缝，内圈收口留出一整块平台。
  const count=Math.ceil(pi*(r-t.tread*.5)/.67);
  for(let k=1;k<count;k++){
   const a=(k/count-.5)*pi,at=R=>[t.x+R*Math.cos(a),t.z+t.aspect*R*Math.sin(a)];
   strip(...at(r-t.tread+.025),...at(r-.032),.013,.006,y+.001,0x938e84,false)
  }
 }
 // 曲径转弯时，靠近铺地的一侧用较小的成丛灌木。
 const samples=new T.CatmullRomCurve3(yuanPath.map(([x,z])=>v(x,0,z))).getPoints(120);
 const random=motifSeed(774);
 for(let j=0;j<16;j++){
  const x=-45.44+j*1.59,z=j%2?south-1.28:north+1.28;
  const gap=Math.min(...samples.map(p=>Math.hypot(x-p.x,z-p.z)));
  const r=Math.min(.69,(gap-.69)/1.74);
  if(r<.22)continue;
  ao(x,z,3.1*r,2.25*r,.107);
  batch('leaf2',x,.23+r*.36,z,r,.29+r*.28,r*.89,0x82a082,j);
  for(const s of [-1,1]){
   const b=r*(.48+.16*random());
   batch('leaf1',x+s*r*.66,.22+b*.35,z+.14*s*r,b,.18+.35*b,b*.83,s<0?0x79a06a:0x728d68,random()*pi)
  }
 }
}
// 追梦楼南廊与筑梦楼北墙之间的两片草地。B 04:15 提供路径和横廊轮廓，
// 保留原模型的三级踏步与南棚。柱网、表面做法和高程仍为示意。
function eastCourtyard(){
 const {left,right,z,paths,stage,posts}=eastCourt,mid=(left+right)/2,width=right-left;
 const north=sitePlan.chase[3],south=sitePlan.build[2];
 tilePlaza(mid,z,width,south-north,2.68);
 pad(46.45,77.56,44.67,8.74,0x9fb095,.093);
 pad(46.45,91.03,44.67,8.68,0x9fb095,.093);
 for(const x of [27,37,53.14,64]){
  forbid(x,74.84,.94,.81);
  batch('leaf1',x,.56,74.84,.96,.61,.8,0x708d68,x);
 }
 for(const x of [27,37,56,64]){
  forbid(x,88.56,1.35,1.16);
  batch('leaf1',x,.64,88.56,1.28,.81,1.13,0x708d68,x);
  tree(x,92.2,4.6,1.44)
 }
 for(const [i,[span,line]] of paths.entries()){
  pathRibbon(line,span+.17,.104,0x8f9990);
  pathRibbon(line,span,.118+i*.004,0xe3ddce)
 }
 // 低台与最上一级齐平。西、东及背面在石材立面前止步，正面留出完整的踏步。
 const {x,back,foot,tread,count,rise,half,runHalf}=stage;
 const front=foot-count*tread,top=.103+count*rise;
 box(x,(top-.02)/2,(front+back)/2,half*2,top-.06,front-back,0xbeb7a9);
 pad(x,(front+back)/2,half*2+.036,front-back+.024,stone,top);
 addBarrier(x-half,back,x+half,back,.29);
 for(const s of [-1,1]){
  const edge=x+s*half,side=x+s*runHalf;
  addBarrier(edge,back,edge,front,.29);
  addBarrier(edge,front,side,front,.29);
  addBarrier(side,front,side,foot,.27);
  box((edge+side)/2,top-.1,front,(half-runHalf),.086,.041,trim)
 }
 for(let i=0;i<count;i++){
  const depth=foot-i*tread,y=.103+(i+1)*rise;
  box(x,(y-.003)/2,depth-tread/2,runHalf*2,y-.045,tread,0xd7cdbb);
  box(x,y-.018,depth-tread/2,runHalf*2+.022,.036,tread+.008,plaster);
  box(x,y+.002,depth-.052,runHalf*2-.02,.007,.027,trim,0,false)
 }
 // 横廊中心与西翼穿堂中心对齐，柱脚避开三处转入口。
 pad(mid,z,width,4.74,0xb7ada1,.103);
 box(mid,4.32,z,width,.32,4.12,0xd6d6cd);
 box(mid,4.491,z,width,.03,3.99,0xd7dcd9);
 for(const s of [-1,1]){
  const line=z+s*1.88;
  box(mid,4.39,z+s*2.08,width,.51,.18,white);
  box(mid,4.634,z+s*2.08,width,.052,.25,lip);
  box(mid,4.152,z+s*2.177,width,.057,.044,trim,0,false);
  box(mid,4.048,line,width,.233,.395,plaster);
  for(const a of posts){
   box(a,2.02,line,.34,3.84,.34,white);
   box(a,.304,line,.432,.414,.432,trim);
   box(a,.537,line,.468,.064,.468,lip);
   box(a,3.872,line,.505,.13,.448,plaster);
   forbid(a,line,.46,.46)
  }
 }
 // 西侧过梁收在门洞顶面。东端在原有墙面前接住檐口。
 box(left+.121,3.997,z,.275,.386,4.37,plaster);
 box(right-.232,4.027,z,.49,.304,4.37,plaster);
 for(const a of posts)box(a,4.076,z,.242,.182,3.76,plaster);
 // 南棚立柱承接纵梁，端梁与窄条盖板落在同一张屋面上。
 pad(49.18,91.63,7.64,11.65,stone,.138);
 for(const a of [45.6,52.73]){
  for(const b of [93.76,96.9]){
   cyl(a,1.676,b,.107,3.112,plaster);
   cyl(a,.272,b,.166,.28,trim);cyl(a,3.185,b,.165,.126,plaster);
   forbid(a,b,.332,.332)
  }
  box(a,3.242,95.1,.21,.168,4.89,0x66827e)
 }
 box(49.18,3.42,95.1,8.3,.23,4.89,0x90bfc2);
 for(const b of [92.654,97.546])box(49.18,3.423,b,8.38,.255,.088,white);
 for(let j=0;j<8;j++)box(45.44+j*1.07,3.58,95.1,.09,.12,4.97,white)
}

// 03:44、03:58 可辨浅色双坡顶和细柱。04:15 西北端收短，棚下物品与用途待核。
function riversideShelter(){
 const {x,half,north,south,ridge,drop,inset,frames,planters,hedgeX}=westShelter;
 const slope=drop/half,head=u=>westShelter.head(u),post=(u,i)=>westShelter.post(u,i);
 const edgeY=u=>ridge-slope*Math.abs(u);
 const frame=0xcdcfca,cap=0x879b9f;
 // 同一条斜边控制屋面、铺地和第一榀梁，不再把柱脚排到围墙外。
 slab(westOutline(.19),.057,.065,0xd2cec3);
 const skin=[];
 function quad(a,b,c,d){skin.push(...a,...b,...c,...a,...c,...d)}
 function member(a,b,w,h,c,cast=true){
  const p=v(...a),q=v(...b),mid=p.clone().lerp(q,.5);
  const right=q.sub(p).normalize();
  const tilt=new T.Quaternion().setFromUnitVectors(v(1,0,0),right.x<0?right.negate():right);
  batch('box',mid.x,mid.y,mid.z,p.distanceTo(mid)*2,h,w,c,0,cast,tilt)
 }
 for(const side of [-1,1]){
  const u=side*half,X=x+u,h=edgeY(u),n=head(u);
  const A=[x,ridge,north],B=[X,h,n],C=[X,h,south],D=[x,ridge,south];
  const [a,b,c,d]=[A,B,C,D].map(([U,H,Z])=>[U,H-.087,Z]);
  if(side<0){quad(A,B,C,D);quad(a,d,c,b)}else{quad(A,D,C,B);quad(a,b,c,d)}
  quad(A,a,b,B);quad(B,b,c,C);quad(C,c,d,D);
  member(A,B,.132,.119,white);member(D,C,.132,.119,white);
  box(X,h-.068,(south+n)/2,.155,.203,south-n+.1,white);
  box(X+side*.067,h-.103,(south+n)/2,.04,.042,south-n+.086,cap,0,false);
  // 侧梁连续落在柱头上，屋面接缝在梁架之间。
  const U=side*inset,P=x+U,seat=edgeY(U)-.223,start=head(U);
  box(P,seat,(south+start)/2,.17,.177,south-start,frame);
  for(let i=0;i<frames;i++){
   const z=post(U,i),Z=post(0,i),top=seat-.072;
   cyl(P,(.054+top)/2,z,.074,top-.054,plaster);
   cyl(P,.208,z,.143,.312,0xbab7af);cyl(P,.372,z,.136,.056,cap);
   cyl(P,top-.04,z,.126,.129,white);
   forbid(P,z,.29,.29);
   const point=(v,offset)=>[x+side*v,edgeY(v)+offset,z+(head(side*v)-head(U))*(i===0?1:0)];
   member(point(0,-.138),point(half,-.138),.116,.142,frame);
   member([P,seat-.61,z],point(inset-.66,-.175),.076,.076,plaster);
   if(i+1<frames){
    const next=post(U,i+1);
    member([x,ridge+.008,(Z+post(0,i+1))/2],[X,h+.008,(z+next)/2],.043,.029,0xc5ceca,false)
   }
  }
 }
 faces(skin,0xe6e9e7).name='west-shelter';
 box(x,ridge+.02,(north+south)/2,.19,.095,south-north+.15,0xb5c2c4);
 box(x,ridge-.178,(north+south)/2,.138,.182,south-north,frame);
 for(let i=0;i<frames;i++){
  const z=post(0,i),y=edgeY(inset)-.245;
  member([x-inset,y,post(-inset,i)],[x,y,z],.112,.11,frame);
  member([x,y,z],[x+inset,y,post(inset,i)],.112,.11,frame);
  box(x,(y+ridge-.18)/2,z,.083,ridge-.18-y,.086,frame)
 }
 // 棚东绿带给沿楼小径和两处横向通行留出空隙。局部取样不改变其他树的位置。
 for(const z of westShelter.crossings)pad((x+hedgeX)/2+.84,z,hedgeX-x+1.74,1.43,0xe3ddce,.074);
 const random=motifSeed(14764);
 for(const [a,b] of planters){
  const len=b-a,z=(a+b)/2;
  box(hedgeX,.096,z,1.39,.19,len,trim);
  pad(hedgeX,z,1.17,len-.24,grass,.206);
  forbid(hedgeX,z,1.39,len);
  row(hedgeX,a+.61,hedgeX,b-.61,Math.ceil(len/.83),(p,q,j)=>{
   batch('leaf'+j%4,p,.49,q,.414,.26+.13*random(),.54,j%2?0x7c945a:0x91a578,random()*.18)
  })
 }
}


// 行知楼长翼。03:44 可见浅蓝色金属屋面与绿檐，04:15 可见深色脊盖。
// 西南角留出小块平顶，折廊仍接下方的楼体。压边、管帽及排水构造按外观推定。
function xingzhiCanopy(){
 const {west,east,north,south,mid,base,ridge,cutX,cutZ,level}=xingzhiRoof();
 const width=east-west,x=(west+east)/2,axis=v(1,0,0),ends=[];
 const flashing=0x7095a7,pale=0xb2cad0;
 function panel(l,r,a,b){
  const high=level(a),low=level(b);
  const length=Math.hypot(b-a,low-high);
  const tilt=new T.Quaternion().setFromAxisAngle(axis,Math.atan((high-low)/(b-a)));
  const strip=(u,w,h,offset,c,cast,start=a)=>{
   const portion=(b-start)/(b-a);
   batch('box',u,(level(start)+low)/2+offset,(start+b)/2,w,h,length*portion,c,0,cast,tilt)
  };
  strip((l+r)/2,r-l,.124,-.062,0x6799b2,true);
  // 每条板缝沿真实坡度落下。与材质中的 1.08 米横向分缝同相位。
  for(let i=Math.ceil((l+.12)/1.08);i*1.08<r-.12;i++)
   strip(i*1.08,.033,.042,.015,0x97b9c9,false);
  for(const end of [l,r]){
   // 两段南坡相接的部分共面，只在缺口处折回封边，免得重叠闪烁。
   if(end===cutX&&end===r)continue;
   const start=end===cutX?cutZ:a,bottom=base+(end===cutX?.17:.65);
   const A=[end,bottom,start],B=[end,bottom,b],C=[end,low-.048,b],D=[end,level(start)-.048,start];
   if((b>start)===(end===l))ends.push(...A,...B,...C,...A,...C,...D);
   else ends.push(...A,...C,...B,...A,...D,...C);
   strip(end,.159,.189,-.054,flashing,true,start);
   strip(end,.201,.042,.05,pale,false,start)
  }
  // 檐口的折边落入槽内。西端短坡止于凹角，下面的挡板一直封到平顶。
  const sign=Math.sign(b-a),edge=b+sign*.055;
  const bottom=base+.17;
  box((l+r)/2,(bottom+low)/2,b,r-l,low-bottom,.112,flashing);
  box((l+r)/2,low-.04,edge,r-l+.105,.088,.067,pale);
  const gutter=b===cutZ?base+.29:base+.638;
  box((l+r)/2,gutter,b+sign*.128,r-l,.084,.243,0x485f68);
  box((l+r)/2,gutter+.061,b+sign*.222,r-l,.154,.042,slate)
 }
 panel(west,east,mid,north);
 panel(cutX,east,mid,south);
 panel(west,cutX,mid,cutZ);
 faces(ends,white).name='gable-xWing';
 for(const end of [west,east]){
  const sign=end===west?-1:1;
  box(end+sign*.104,base+.763,mid,.201,.091,south-north+.799,0xd3d2c6);
  box(end+sign*.192,base+.694,mid,.035,.051,south-north+.788,0xacae9e,0,false)
 }
 // 凹角两侧贴住平顶做压边，沿西墙收住，不盖住下面的连廊。
 box(cutX-.071,base+.308,(cutZ+south)/2,.152,.164,south-cutZ+.381,slate);
 box(cutX-.143,base+.252,(cutZ+south)/2,.17,.048,south-cutZ+.38,0x878b84,0,false);
 // 深色脊盖扣住两坡的上沿，靠近西端的两处深色小凸起用途待核。
 for(const sign of [-1,1]){
  const tilt=new T.Quaternion().setFromAxisAngle(axis,sign*.18);
  batch('box',x,ridge+.072,mid+sign*.179,width+.21,.071,.372,0x97695e,0,true,tilt);
  box(x,ridge+.006,mid+sign*.354,width+.21,.103,.035,0x78504a,0,false);
  for(let i=1;i<17;i++)
   batch('box',west+width*i/17,ridge+.112,mid+sign*.179,.059,.027,.375,0xae8371,0,false,tilt)
 }
 box(x,ridge+.126,mid,width+.21,.052,.068,0x9e6b5c,0,false);
 for(const u of [west+width*.253,west+width*.414]){
  box(u,ridge+.121,mid,.579,.208,.69,slate);
  cyl(u,ridge+.41,mid,.161,.45,0x55666b);
  cyl(u,ridge+.59,mid,.218,.066,pale);
  cyl(u,ridge+.696,mid,.128,.166,slate);
  cyl(u,ridge+.809,mid,.285,.083,0x485b60)
 }
 // 顶层南廊也有一条窄平顶，绿檐向东西两端折回，盖到顶板边缘。
 const front=sitePlan.xWing[3],lipZ=front+2.021,h=base+.384;
 const band=(u,z,w,d)=>{
  box(u,h,z,w,.438,d,greenTrim);
  box(u,h+.251,z,w+.088,.071,d+.088,white)
 };
 band(x,lipZ,width+.086,.192);
 for(const u of [west+.058,east-.058])band(u,(front+lipZ-.094)/2,.186,lipZ-front-.094);
 box(x,base+.194,front+1.027,width-.32,.046,1.796,0x828486,0,false)
}


function teachingCourts(){
 // B 04:15 北在上。西侧窄天井与东侧前后两块绿地分开处理。
 for(let [x,z,w,d] of [[-35.775,75.05,58.25,33.7],dimension("chase"),dimension("build")]){
  const y=z>100?16.1:15.58;
  for(let s of [-1,1]){
   box(x,y,z+d*s/2,w+.46,.71,.48,greenTrim);
   box(x,y+.42,z+d*s/2,w+.6,.19,.61,white)
  }
 }
 for(let [x,z,w,d] of [[-12.6,64.66,11.65,12.56],[-12.6,85.9,11.65,11.67],[14.83,63.64,12.18,13.2],[75.21,72,10.4,10],[15.64,103.37,11.63,11.15],[74.83,103.37,11.28,11.15]]){
  box(x,16.23,z,w,1.94,d,white);
  roofEdge(x,z,w,d,17.22);
  for(let j=-1;j<=1;j++)box(x+j*2.23,16.34,z+d/2+.05,1.49,.89,.12,glass)
 }
 approx(xingzhiCanopy);
 // 行知楼和追梦楼之间的铺装
 pad(51.1,45.05,60.48,22.3,0xc7aaa0,.049);
 for(let i=0;i<20;i++)for(let j=0;j<7;j++){
  const x=22+i*3.02,z=35.62+j*3;
  if(z<45||z>53)pad(x,z,.42,.42,0xb29287,.053,pi/4)
 }
 row(...xingzhiRow,(x,z)=>pad(x,z,2.21,2.21,0x8a9481,.115));
 showProxy='yuanmeng';openGallery(-40.68,91.9,43.5,6);
 showProxy='zhuimeng';openGallery(45.5,71,45.32,7);showProxy=false;
 approx(yuanCourtyard);
 approx(eastCourtyard);
 approx(riversideShelter)
}

// 西墙外侧的低阶与步行共用同一组米制参数，向西递减。
const gymWestSteps={
 x:sitePlan.gym[0],z:(sitePlan.gym[2]+sitePlan.gym[3])/2,
 landing:2.4,tread:.46,count:4,width:12.3,height:.59,grade:.018
};
// B 03:37 与 05:09 的大窗、两条浅红腰线、青色包檐及蓝色四坡屋面。
function gymnasium(){
 const [x,z,w,d]=dimension('gym');
 const concrete=0xeee5d6,accent=0xd0a491,steel=0x455e62;
 box(x,10.48,z,w,20.96,d,concrete);
 forbid(x,z,w,d,true);ao(x,z,87,64,.055);
 for(let y of [11.94,15.23])box(x,y,z,w+.28,1.06,d+.28,accent);
 box(x,2.05,z,w+.43,4.05,d+.43,0xbaafa1);
 // 青色包檐按四面连续的弧形断面收口，角部保留折线。坡面边缘埋入压顶下方。
 box(x,20.56,z,w+.72,.24,d+.72,0x36726f);
 const eave=new T.BufferGeometry(),vertices=[],indices=[];
 for(let k=0;k<4;k++){
  const side=k%2?d:w,depth=k%2?w:d;
  for(let j=0;j<=12;j++){
   const a=j*pi/24,offset=2.22*Math.cos(a)-1.88;
   const index=vertices.length/3;
   for(const s of [-1,1]){
    const [X,Z]=at(x,z,k*east,s*(side/2+offset),depth/2+offset);
    vertices.push(X,20.65+2.62*Math.sin(a),Z)
   }
   if(j)indices.push(index-2,index-1,index,index,index-1,index+1)
  }
 }
 eave.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 eave.setIndex(indices);eave.computeVertexNormals();draw(eave,0x329e99);
 box(x,23.18,z,w-3.74,.18,d-3.74,0x477876);
 for(const s of [-1,1]){
  box(x+s*(w/2-2.13),23.65,z,.49,.91,d-4.72,white);
  box(x,23.65,z+s*(d/2-2.13),w-3.77,.91,.49,white);
  box(x+s*(w/2-2.13),24.14,z,.57,.09,d-4.78,lip);
  box(x,24.14,z+s*(d/2-2.13),w-3.67,.09,.57,lip)
 }
 for(let i=0;i<4;i++){
  const a=i*east,W=(i%2?d:w)-4.6,D=(i%2?w:d)-4.6,U=i%2?3.1:6.3,V=i%2?6.3:3.1;
  function corner(u,t){
   let [X,Z]=at(x,z,a,u*mix(W,U,t),mix(D,V,t)*.5);
   return [X,23.37+1.91*t,Z]
  }
  let p=corner(-.5,0),q=corner(.5,0),r=corner(.5,1),t=corner(-.5,1);
  faces([...p,...q,...r,...p,...r,...t],0x508db3);
  beam(p,t,.115,0xafd2db);
  const n=Math.ceil(W/.47);
  for(let j=1;j<n;j++){
   let u=j/n-.5,h=Math.min(1,W*(1-2*Math.abs(u))/(W-U));
   if(j%2===0)beam(corner(u,0),corner(u*W/mix(W,U,h),h),j%12?.031:.089,j%12?0x71a6c4:0xbad4dc)
  }
 }
 box(x,25.71,z,6.53,1.38,3.43,white);
 box(x,26.18,z,6.59,.18,3.49,0x618592);
 box(x,26.49,z,6.96,.26,3.82,0xb7cdd9);
 // 两个朝向分别以外墙为零点。门窗分格和拉手仅示意外观，不开放室内。
 function glazing(b,u,y,width,height,n,m){
  const front=.18;
  const dx=width/n,dy=height/m;
  b(u,y,.13,width,height,.31,steel);
  for(let i=0;i<n;i++){
   for(let j=0;j<m;j++){
    const X=u-width/2+dx*(i+.5),Y=y-height/2+dy*(j+.5);
    b(X,Y,front+.115,dx-.13,dy-.15,.056,[0x607d7a,0x526f72,0x6d8380][(i+j*2)%3],false);
    for(let k of [-1,1])b(X+dx*k/6,Y,front+.169,.057,dy,.059,trim,false);
    b(X,Y+.2*dy,front+.167,dx,.077,.072,plaster,false)
   }
  }
  for(let i=0;i<=n;i++)b(u-width/2+dx*i,y,front+.222,.16,height+.21,.18,white);
  for(let j=0;j<=m;j++)b(u,y-height/2+dy*j,front+.23,width+.24,.171,.19,white)
 }
 function doors(b,y0,width,count){
  const step=width/count;
  b(0,y0+1.68,.14,width,3.36,.31,steel);
  for(let j=0;j<count;j++){
   const u=(j+.5-count/2)*step;
   b(u,y0+2.88,.31,step-.1,.79,.058,glass,false);
   for(const s of [-1,1]){
    const X=u+s*step/4;
    b(X,y0+1.22,.318,step/2-.1,2.31,.057,0x526f72,false);
    b(X,y0+.15,.354,step/2-.09,.17,.047,trim,false);
    b(u+s*.136,y0+1.15,.421,.035,.84,.049,plaster);
    for(const h of [.77,1.53])b(u+s*.136,y0+h,.379,.048,.05,.085,plaster)
   }
   b(u,y0+1.21,.35,.074,2.42,.067,trim)
  }
  for(let i=0;i<=count;i++)b(i*step-width/2,y0+1.68,.36,.109,3.36,.14,white);
  for(const h of [.035,2.43,3.34])b(0,y0+h,.36,width+.1,.092,.14,white)
 }
 const {grade}=gymWestSteps;
 // 饰面厚度相同，让每一级都使用铺石材质。底座只填补踏步下方的体积。
 function stoneStep(b,l,width,run,h){
  const cap=Math.min(h,.135);
  if(h>cap)b(0,grade+(h-cap)/2,l,width,h-cap,run,0xaca398);
  b(0,grade+h-cap/2,l,width,cap,run,stone);
  b(0,grade+h-.021,l+run/2+.014,width,.042,.028,0xa49b8e,false)
 }
 for(const dir of [westFace,pi]){
  const front=dir===pi,reach=(front?d:w)/2;
  const [wallX,wallZ]=at(x,z,dir,0,reach),b=local(wallX,wallZ,dir);
  for(let j=0;j<5;j++){
   const u=(j%3-1+(j>=3?.5:0))*1.41;
   const [a,c]=at(wallX,wallZ,dir,u,.112+(j%2)*.075);
   const ring=draw(new T.TorusGeometry(.76,.068,5,40),[0x45708a,0x434942,0xab6255,0xc29f55,0x557862][j]);
   ring.position.set(a,j<3?18.7:17.94,c);ring.rotation.y=dir;
   b(u,ring.position.y+.76,.082,.078,.088,.18,steel)
  }
  if(front){
   const floor=4.275,landing=3.2,steps=23,run=.37,rise=(floor-grade)/steps;
   const width=13.74,foot=landing+steps*run;
   // 03:37 侧窗上方的浅红腰线横贯北面，正中留玻璃门和挑檐。
   glazing(b,0,13.3,31.5,1.87,15,1);
   glazing(b,0,9.5,10.5,3.59,5,1);
   doors(b,floor,10.5,5);
   b(0,11.86,.28,32.11,1.06,.39,accent);
   b(0,15.23,.58,41.99,1.70,1.24,concrete);
   b(0,16.16,.63,42.58,.20,1.40,slate);
   b(0,10.92,1.96,14.32,.53,4,plaster);
   b(0,11.23,2.04,14.36,.13,4.03,slate);
   b(0,11.36,3.99,14.43,.28,.18,white);
   // 平台东端收在附楼前，不穿入红墙。
   const eastEnd=Math.min(23.5,sitePlan.annex[0]-x-.25),westEnd=23.5;
   const mid=(westEnd-eastEnd)/2,span=westEnd+eastEnd;
   b(mid,3.7,landing/2,span,.72,landing,accent);
   b(mid,floor-.115,landing/2,span,.23,landing,white);
   for(const s of [-1,1]){
    glazing(b,s*10.5,8.07,10.5,6.5,5,2);
    for(let j=0;j<3;j++)b((16.05+j*1.75)*s,9.35,.48,.83,10.15,.98,white);
    b(s*6.2,7.47,2.6,.87,6.39,.78,white);
    b(s*6.2,floor+.34,2.6,.97,.68,.89,stone);
    b(s*7.05,11.36,1.96,.26,.28,4,white);
    const end=(s>0?westEnd:eastEnd)-.12,start=width/2+.16;
    const count=Math.ceil((end-start)/1.14);
    for(const h of [.49,.94])b(s*(start+end)/2,floor+h,landing-.11,end-start,.083,.083,slate);
    for(let i=0;i<=count;i++)b(s*mix(start,end,i/count),floor+.47,landing-.11,.062,.94,.062,slate);
    b(s*end,floor+.94,landing/2,.078,.078,landing,slate);
    for(const r of [.28,1.59])b(s*end,floor+.47,r,.062,.94,.062,slate);
    for(const u of [10,14,18])glazing(b,s*u,2.09,3.31,1.64,2,1)
   }
   // 踏步落地，栏板的上缘沿梯段斜率直达平台。这里不开放上楼。
   for(let j=0;j<steps;j++)stoneStep(b,foot-(j+.5)*run,width,run,(j+1)*rise);
   for(const side of [-1,1]){
    const X=x+side*(width/2+.16),Z=wallZ-foot,top=wallZ-landing;
    const edge=new T.Shape([new T.Vector2(Z,grade),new T.Vector2(top,grade),
     new T.Vector2(top,floor+.86),new T.Vector2(Z,grade+.86)]);
    const cheek=new T.ExtrudeGeometry(edge,{depth:.32,bevelEnabled:false});
    draw(cheek.rotateY(-pi/2).translate(X+.16,0,0),white);
    beam([X,grade+.89,Z],[X,floor+.89,top+.11],.066,slate)
   }
   forbid(x,wallZ-foot/2,width+.64,foot)
  }else{
   const {height:floor,landing,count:steps,tread:run,width}=gymWestSteps;
   glazing(b,0,9.82,27.04,10.07,9,4);
   for(const s of [-1,1])glazing(b,9.46*s,2,8.12,3.51,4,2);
   doors(b,floor,10.8,5);
   b(0,4.16,1.49,40.42,.54,3.1,white);
   // 05:09 可见红色横幅，字样未核实。
   b(0,4.18,3.08,40.43,.95,.16,0xa53338);
   for(const h of [3.69,4.67])b(0,h,3.09,40.5,.058,.19,plaster);
   b(0,(floor-.135)/2,landing/2,width,floor-.135,landing,0xaca398);
   b(0,floor-.0675,landing/2,width,.135,landing,stone);
   for(let j=0;j<steps;j++)stoneStep(b,landing+(steps-j-.5)*run,width,run,(floor-grade)*(j+1)/steps);
   // 只从西面低阶上下平台。侧沿的高差不允许直接横穿。
   const depth=landing+steps*run;
   for(const sign of [-1,1])forbid(gymWestSteps.x-depth/2,gymWestSteps.z+sign*width/2,depth,.04);
   forbid(gymWestSteps.x-.2,gymWestSteps.z,.4,27.3)
  }
 }
 for(let j=0;j<3;j++){
  disc(115.82,.14+.18*j,151.5,4.45-j*.52,.23,j%2?0xc8a18a:stone);
 }
 forbid(115.82,151.5,3.72,3.72);
 disc(115.82,1.07,151.5,1.92,1.19,0xb79f8c);disc(115.82,1.77,151.5,1.99,.22,white);
 for(let j=0;j<3;j++){
  let a=j*tau/3;
  beam([115.82+1.01*Math.cos(a),1.8,151.5+1.01*Math.sin(a)],[115.82+.18*Math.cos(a+2.1),6.34+j*.74,151.5+.18*Math.sin(a+2.1)],.36,j===0?slate:plaster,true)
 }
 for(let s of [-1,1]){
  bed(115.4,151.5+11.28*s,3.98,8.55,true);
  tree(115.6,151.5+11.28*s,3.82,1.36)
 }
}

// 03:37 台阶旁能看到红色二层体块和外梯，背立面与占地待核。
function gymAnnex(){
 const [x,z,w,d]=dimension("annex"),edge=x-w/2,red=0xa64b40;
 const b=local(edge,z,westFace);
 box(x,3.86,z,w,7.72,d,red);forbid(x,z,w,d,true);
 box(x,7.79,z,w+.32,.18,d+.32,plaster);
 box(x,7.91,z,w,.1,d,roof);
 for(const s of [-1,1]){
  box(x+s*(w/2-.084),8,z,.17,.34,d,white);
  box(x,8,z+s*(d/2-.084),w-.34,.34,.17,white)
 }
 for(let i=0;i<7;i++){
  if(i===4||i===5)continue;
  const u=-9.58+i*3.11,width=i===6?2.63:1.67;
  for(const y of [2.16,5.81]){
   if(y<3&&i>0&&i<4)continue;
   b(u,y,.069,width,2.16,.16,plaster);
   b(u,y,.163,width-.17,1.97,.055,0x495c5e,false);
   b(u,y+.59,.192,width-.14,.059,.052,plaster,false);
   b(u,y-1.06,.116,width+.17,.115,.27,white);
   for(const s of [-1,1])beam([edge-.052,y+1.06,z+u+s*(width/2+.12)],
     [edge-.052,y+1.46,z+u],.062,white)
  }
 }
 // 分层门框、挑台与其上的短檐。背面及门扇数量待核。
 const deck=3.87,door=4.4,len=5.94,depth=3.09,rail=0x596769,grade=.018;
 const start=door-len/2,end=door+len/2;
 for(const base of [grade,deck]){
  b(door,base+1.33,.076,4.21,2.66,.18,0x46595b);
  for(let j=0;j<4;j++){
   const u=door+(j-1.5)*1.025;
   b(u,base+1.17,.18,.952,2.22,.05,0x495c5e,false);
   b(u,base+2.47,.18,.952,.27,.05,glass,false);
   if(j===1||j===2)b(door+(j-1.5)*.26,base+1.14,.227,.04,.63,.06,plaster)
  }
  for(let j=0;j<=4;j++)b(door+(j-2)*1.025,base+1.33,.198,.071,2.66,.079,trim);
  b(door,base+2.303,.194,4.19,.067,.067,trim);
 }
 b(door,deck-.13,depth/2,len,.26,depth,trim);
 b(door,6.72,depth/2,len,.26,depth,trim);
 b(door,deck-.18,depth,len,.32,.083,red);
 // 外梯中段留平段，末级与挑台共享边界和标高。红色实墙托住梯段。
 const count=21,run=.356,rise=(deck-grade)/count,rest=1.08;
 const foot=start-(count-1)*run-rest,stairWidth=2.86,railDepth=stairWidth-.075;
 const railX=edge-railDepth;
 let cursor=foot;
 for(let j=0;j<count;j++){
  const l=j===10?rest:run,u=cursor+l/2,h=(j+1)*rise;
  b(u,grade+h/2,stairWidth/2,l,h,stairWidth,slate);
  b(u,grade+(h-.13)/2,stairWidth+.016,l,h-.13,.06,red);
  b(cursor,grade+h-.027,stairWidth/2,.051,.054,stairWidth,trim,false);
  const length=j<=10?.92:.92-rise,post=grade+h+length;
  b(cursor,grade+h+length/2,railDepth,.059,length,.059,rail);
  for(const offset of [0,-.39]){
   const next=j===10?post:post+rise;
   beam([railX,post+offset,z+cursor],[railX,next+offset,z+cursor+l],.041,rail)
  }
  cursor+=l
 }
 for(const h of [.53,.92]){
  b(door,deck+h,railDepth,len,.082,.082,rail);
  b(end,deck+h,railDepth/2,.082,.082,railDepth,rail)
 }
 for(let j=0;j<=9;j++)b(start+j*len/9,deck+.46,railDepth,.058,.92,.063,rail);
 for(let j=1;j<=4;j++)b(end,deck+.46,railDepth*(1-j/4),.058,.92,.063,rail);
 forbid(edge-stairWidth/2,z+(foot+start)/2,stairWidth+.078,start-foot)
}
