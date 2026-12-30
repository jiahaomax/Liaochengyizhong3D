/* 建筑构件。平面边界与立面分开，便于按补充资料修订。 */
const east=pi*.5,westFace=-pi*.5;
// 东墙管脚和小箅子共用落水管中心，外框略高出不同标高的窗下石带。
function eastOutlet(wall,z,top){
 pad(wall+.287,z,.42,.58,trim,top);
 pad(wall+.287,z,.37,.527,0x3b4846,top+.007);
 for(let i=-3;i<=3;i++)pad(wall+.287,z+i*.072,.369,.023,slate,top+.017);
 box(wall+.214,.231,z,.128,.074,.146,0x8b9189,0,false);
 box(wall+.214,.138,z,.113,.119,.131,slate,0,false)
}
function building(x,z,w,d,n,style=0,sides='snwe',base=0,passage=0,facade={}){
 const skin=style===2?faceTile:style===1?cladding:white;
 let floor=style===2?3.95:3.82,H=floor*n,skyline=H+base;
 if(passage){
  const wall=(d-passage)*.5;
  box(x,(H+floor)/2,z,w,H-floor,d,skin);footprints.push([x,z,w,d,false]);
  for(let s of [-1,1]){
   const a=z+s*(passage+wall)*.5;
   box(x,floor*.5,a,w,floor,wall,skin);
   box(x,.41,a,w+.15,.74,wall+.12,trim);
   forbid(x,a,w,wall)
  }
  approx(()=>{
   box(x,floor-.1,z,w+.48,.22,passage+.48,plaster);
   pad(x,z,w+2,passage,stone,.064);
   for(let k of [-1,1])for(let s of [-1,1])box(x+s*w/2,1.87,z+k*passage/2,.43,3.74,.38,white)
  })
 }else box(x,base+H/2,z,w,H,d,skin);
 if(!base&&!passage){
  forbid(x,z,w,d,true);
  box(x,.41,z,w+.18,.74,d+.18,0xd3d9d6);
  ao(x,z,w*1.56+6,d*1.48+6,.065);
  for(let s of [-1,1]){
   row(x-w*.48,z+s*d/2,x+w*.48,z+s*d/2,Math.floor(w/4)+1,(a,b)=>ao(a,b,11.8,6,.051));
   row(x+w*.5*s,z-d*.46,x+w*.5*s,z+d*.46,Math.floor(d/4)+1,(a,b)=>ao(a,b,6,11,.051))
  }
 }
 if(style===2)box(x,base+3*floor-.04,z,w+.055,1.01,d+.055,0xb0b9d4,0,false);
 else for(let t=1;t<n;t++){
  box(x,base+t*floor,z,w+.33,style===1?.32:.18,d+.33,style===1?0xd6cabc:plaster,0,false);
  box(x,base+t*floor-.18,z,w+.2,.046,d+.2,0xa59f92,0,false)
 }
 box(x,skyline-.05,z,w+.68,.35,d+.68,lip);
 const deck=style===2||z>82&&z<86&&x>0?0x828486:z<0&&x<31?0x837e72:style===1||x<0&&z>65?0xd5ccb8:roof;
 box(x,skyline+.16,z,w-.45,.15,d-.45,deck);
 for(let s of [-1,1]){
  box(x+w*.5*s,skyline+.36,z,.29,.82,d+.3,white);
  box(x,skyline+.36,z+d*.5*s,w+.17,.82,.29,white);
  box(x,skyline+.78,z+d*.5*s,w+.31,.063,.418,0xe4dccf);
 }
 let bay=style===1?3.4:style===3?4.4:3.68;
 for(let [side,angle,len,offset] of [['s',0,w,d/2],['n',pi,w,d/2],['e',east,d,w/2],['w',westFace,d,w/2]]){
  if(!sides.includes(side))continue;
  const count=Math.max(1,Math.floor((len-.8)/bay)),span=(len-1.18)/count;
  const b=local(x,z,angle),r=offset+.04;
  // 北墙与南墙的局部横轴相反，先按世界坐标裁去与邻楼共墙的窗洞。
  const sign=side==='n'||side==='e'?-1:1;
  const limit=(side==='s'?facade.southWindowEnd:side==='n'?facade.northWindowEnd:null)??Infinity;
  const axis=u=>(side==='s'||side==='n'?x:z)+sign*u;
  const entry=facade.entry?.side===side?facade.entry:null;
  const atDoor=(u,width)=>entry&&Math.abs(axis(u)-entry.center)<(entry.width+width)/2;
  const frame=style===2?0x275e59:style===1?0x455455:0x546162;
  for(let j=0;j<=count;j+=5){
   const u=-len/2+.38+span*j;
   if((passage&&Math.abs(u)<passage*.5+.19)||axis(u)+.07>limit||atDoor(u,.12))continue;
   b(u,base+H/2,r+.174,.093,H,.105,0xb5ad9e);
   if(facade.eastDrain&&side==='e')approx(()=>eastOutlet(x+w/2,axis(u),.106));
   if(facade.gutter&&(side==='n'||side==='s')){
    b(u,skyline+.367,r+.265,.112,.705,.119,trim);
    b(u,skyline+.503,r+.272,.159,.055,.167,slate);
    b(u,skyline+.66,r+.265,.17,.129,.168,trim);
    b(u,.061,r+.292,.54,.033,.38,0x455253,false);
    for(let j=-3;j<=3;j++)b(u+j*.07,.084,r+.292,.028,.021,.347,slate,false)
   }
   for(let q=0;q<n;q++)b(u,base+q*floor+.88,r+.138,.121,.075,.362,0x766f63,false)
  }
  for(let j=0;j<count;j++){
   const center=-len/2+.59+span*(j+.5),stair=style===1&&(j%6===4);
   const size=span*(style===1?(stair?.61:.79):style===3?.82:.654);
   const cut=Math.max(0,axis(center)+size/2+.14-limit);
   const W=size-cut,u=center-sign*cut/2;
   // 不生成细缝窗，仍保留原先的随机调用顺序，以免改变其它楼和树的外观。
   if(W<.72){for(let i=0;i<n;i++)rnd();continue}
   const overDoor=atDoor(u,W+.28);
   if(stair&&!passage){b(u,base+H*.5,r+.01,W+.72,H-.68,.12,trim);b(u,base+H*.5,r+.12,W-.33,H-.83,.18,glass,false)}
   if(style===1&&j%3===0&&!passage){
    const start=atDoor(center-span/2,.32)?4.615:0;
    b(center-span/2,base+(H+start)*.5,r+.075,.32,H-start,.4,white)
   }
   for(let i=0;i<n;i++){
    const y=base+floor*(i+.52)+.12+(i===1&&overDoor?.055:0),wh=style===1?2.36:style===3?2.59:1.98;
    let windowColor=[0x718b8e,0x8fa1a4,0x768e92,0x81999b,0x72868a][Math.floor(rnd(0,5))];
    if(!i&&overDoor)continue;
    if(passage&&!i&&Math.abs(u)<passage*.5+W*.48)continue;
    if(stair&&!passage){b(u,y,r+.228,.1,3.7,.07,white,false);b(u,y-1.19,r+.22,W,1,.09,white,false);continue}
    b(u,y,r,W+.16,wh+.19,.115,frame,false);
    b(u,y,r+.052,W,wh,.112,windowColor,false);
    b(u,y-wh/2-.093,r+.093,W+.28,.106,.29,style===2?0xc1c4bc:0xebe3d6);
    b(u,y+wh/2+.05,r+.106,W+.14,.082,.156,frame,false);
    for(let k of [-1,1]){
     b(u+W*.258*k,y,r+.139,.077,wh,.071,frame,false);
     if(style===2){
      b(u+W*.377*k,y+.49,r+.149,W*.237,.072,.061,frame,false);
      if((j+i+k*3)%4)b(u+W*.377*k,y-wh*.13,r+.123,W*.202,wh*.69,.018,0x565754,false)
     }
    }
    if(style!==2)b(u,y+.49,r+.135,W,.069,.07,frame,false);
    if(i>0&&n>=3&&style!==3&&(style===2?j%3!==0:j%3===1)){
     const side=j%3===1?1:-1;
     const X=u+(style===2?.443:.353)*W*side,Y=y-wh*.5-.405;
     if(axis(X)+.51>limit||(i===1&&atDoor(X,1.03)))continue;
     b(X,Y,r+.323,.864,.584,.448,0xeceadd);
     b(X,Y,r+.555,.842,.544,.021,0xe6e2d5,false);
     for(let k of [-1,1])b(X+.292*k,Y-.327,r+.264,.055,.068,.627,slate,false);
     b(X+.489*side,Y+.91,r+.143,.027,1.79,.033,0x4e5050,false)
    }
   }
  }
 }
 if(w>24&&n>2&&z<5&&style!==3){
  for(const s of [-1,1]){
   const a=x+s*(w/2-4.15);
   box(a,skyline+1,z,5.34,1.78,d*.52,plaster);box(a,skyline+1.97,z,5.68,.21,d*.52+.46,white);
   for(let k of [-1.4,0,1.4])box(a+k,skyline+1.02,z+d*.26+.042,.75,.52,.1,slate)
  }
  for(let i=-w/2+8;i<w/2-7;i+=5.5)box(x+i,skyline+.25,z,.053,.04,d-.13,trim,0,false);
 }
 return skyline
}
function hip(x,z,y,w,d,h,topW,topD,c=tile,flare=.34){
 // 四角起翘，檐口到屋脊分段起坡，瓦垄沿坡向排列
 let vs=[];
 for(let side=0;side<4;side++){
  const a=side*east,len=side%2?d:w,depth=side%2?w:d,L=side%2?topD:topW,D=side%2?topW:topD;
  const pt=(u,t)=>{
   let [px,pz]=at(x,z,a,u*mix(len,L,t)/2,mix(depth,D,t)/2);
   return [px,y+h*(.38*t+.62*t*t)+flare*Math.pow(Math.abs(u),5)*(1-t)**2,pz]
  };
  let nn=Math.max(5,Math.round(len/(len>35?.6:.224)));
  for(let i=0;i<nn;i++){
   let u=i/nn*2-1,U=(i+1)/nn*2-1;
   for(let j=0;j<4;j++){
    let t=j/4,T=(j+1)/4,p=pt(u,t),q=pt(U,t),r=pt(U,T),s=pt(u,T);
    vs.push(...p,...q,...r,...p,...r,...s);
    const rib=c===clay||c===0xc16b3b||c===0xce7862?0xe09c69:c===tile?0x559689:0x506065;
    beam(p,s,i===0?.091:.037,i===0?c:rib)
   }
   beam(pt(u,0),pt(U,0),.069,c)
  }
 }
 faces(vs,c);box(x,y+h,z,Math.max(topW+.14,.22),.17,Math.max(topD+.14,.26),c)
}
function pavilion(x,z,y,r,cols=8){
 disc(x,y+.13,z,r*.82,.26,plaster);disc(x,y+.34,z,r*.75,.18,white);
 const angular=tau/cols;
 let verts=[];
 for(let k=0;k<cols;k++){
  const a=k*angular+pi/cols,b=a+angular,ax=x+Math.sin(a)*r*.67,az=z+Math.cos(a)*r*.67;
  cyl(ax,y+1.85,az,.123,3.18,0xa2332f);cyl(ax,y+.59,az,.205,.35,plaster);
  cyl(ax,y+3.25,az,.23,.23,white);
  for(let h of [3.04,3.4])beam([ax,y+h,az],[x+Math.sin(b)*r*.67,y+h,z+Math.cos(b)*r*.67],.13,slate);
  const pt=(u,t)=>{
   let rr=r*(1-t);
   return [x+mix(Math.sin(a),Math.sin(b),u)*rr,y+3.43+r*(.2*t+.427*t**3)+.52*(1-t)**2*(2*u-1)**4,z+mix(Math.cos(a),Math.cos(b),u)*rr]
  };
  for(let m=0;m<9;m++){
   for(let i=0;i<6;i++){
    let u=m/9,U=(m+1)/9,t=i/6,T=(i+1)/6,p=pt(u,t),q=pt(U,t),s=pt(u,T),d=pt(U,T);
    verts.push(...p,...q,...s,...q,...s,...d);
    if(m%3===0)beam(p,s,m?.038:.095,0x567671);
    if(!i)beam(p,q,.086,slate)
   }
  }
 }
 faces(verts,0x3c605b);let h=y+3.46+r*.627;cyl(x,h+.28,z,.092,.7,slate);ball(x,h+.46,z,.184,slate)
}
function portal(x,z,dir,label,w=10,type=0){
 const b=local(x,z,dir),cap=type===1,west=label==='创培学院',tight=label==='圆梦楼'||label==='追梦楼';
 const dep=tight?1.84:cap?3.24:2.82,height=cap?4.63:4.1,stairs=cap?7:3;
 const floor=.07+stairs*.147,granite=cap?0xd2bb9c:0xbaa48d,metal=0xa3a19a,stonePost=cap?0x694f44:0xd8d0c2;
 const entryW=w*.79;
 // 三处仅供看外观的门厅设玻璃门阻挡，筑梦楼入口仍由室内模型处理。
 if(!cap){
  const run=dep-.26+stairs*.36;
  const [X,Z]=at(x,z,dir,0,.365);
  const turned=Math.abs(Math.sin(dir))>.5;
  forbid(X,Z,turned?.73:w*.929,turned?w*.929:.73);
  porchSteps.push({x,z,turned,run,width:w+.21+stairs*.32});
  b(0,.029,run/2,w+.21+stairs*.32,.075,run,granite)
 }
 for(let j=0;j<stairs;j++){
  let run=dep-.26+(stairs-j)*(tight?.276:.36),width=w+.21+(stairs-j)*.32;
  b(0,.14+j*.147,run/2,width,.152,run,granite);
  b(0,.193+j*.147,run,width+.026,.044,.093,0xe8ddca);
  for(let s of [-1,0,1])b(s*width/4,.219+j*.147,run-.155,.014,.009,.36,0x847367,false)
 }
 const head=height-.45,mid=(head+floor)*.5;
 if(!cap){
 b(0,mid,.224,w*.929,head-floor+.25,.494,stonePost);
 b(0,mid,.495,entryW,head-floor,.172,0x415257);
 for(let j=-4;j<4;j++){
  let u=entryW*(j+.5)/8;
  b(u,mid,.58,entryW/8-.073,head-floor-.08,.056,glass,false);
  b(u-entryW/16,mid,.633,.073,head-floor,.085,metal,false);
  b(u,floor+1.17,.637,entryW/8-.06,.052,.026,0xe2ab33,false);
  if([-3,-2,1,2].includes(j)){
   const handle=u+(.4*entryW/8)*(j%2?1:-1);
   b(handle,floor+1.15,.735,.034,.72,.046,0xe2d7b8);
   for(const h of [.86,1.44])b(handle,floor+h,.667,.036,.043,.145,metal,false)
  }
 }
 b(0,head-.52,.655,entryW,.093,.095,metal);
 for(let j of [-1,0,1]){
  const a=j*(entryW/2+.161);
  b(a,mid,.597,j?.375:.41,head-floor+.24,.227,stonePost);
  for(let k=0;k<4;k++)b(a,floor+.74*k,.716,.37,.014,.021,0x827267,false)
 }
 }
 for(let j of [-1,1]){
  const u=j*(w*.5-.43),reach=cap?.68:dep-.42;
  b(u,height*.49,reach,.54,height,.51,cap?stonePost:cladding);
  b(u,floor+.36,reach,.61,.76,.57,cap?stonePost:0xa49683);
  if(!cap)b(u,2.28,reach+.271,.234,2.12,.055,0xa3392d);
  let [xx,zz]=at(x,z,dir,u,reach);forbid(xx,zz,.56,.56)
 }
 b(0,head+.09,dep/2,w+.36,.23,dep+.12,0xe5d9c6);
 for(let j=-2;j<=2;j++)b(w*.17*j,head-.05,dep*.71,.21,.05,.21,0xfff2c5,false);
 if(cap){
  const turned=Math.abs(Math.sin(dir))>.5;
  b(0,height-.11,dep/2,w+.55,.64,dep+.4,faceTile);
  hip(...at(x,z,dir,0,dep/2),height+.19,turned?dep+1:w+1.2,turned?w+1.2:dep+1,.97,turned?.54:w-2.97,turned?w-2.97:.54,tile,.3);
  if(west){
   b(0,3.93,dep-.03,5.12,.97,.18,0x523632);
   const [u,l]=at(x,z,dir,0,dep+.07);
   plaque(label,u,3.871,l,4.16,.724,dir,'#c0322d','','"Kaiti SC","KaiTi",serif');
   for(const side of [-1,1]){
    const [px,pz]=at(x,z,dir,side*3.15,.51);
    b(side*3.15,2.39,.469,.908,.522,.061,0xede6d6);
    b(side*3.15,2.611,.512,.916,.131,.038,0x972e30);
    plaque(side===1?'高一教学楼':'创培学院',px,2.362,pz,.739,.155,dir,'#494343')
   }
  }else{
   const [u,l]=at(x,z,dir,0,dep*.545);
   for(let s of [-1,0,1])b(s*2.05,height+1.32,dep*.5,.082,.94,.086,0x536b62);
   plaque(label,u,height+2.01,l,6.19,1.47,dir,'#cf3927')
  }
 }else{
  b(0,height,dep*.5,w+.52,.96,dep+.29,0xe9e6d9);
  for(let j=-5;j<=5;j++)b(j*w/10,height,dep+.16,.012,.97,.019,0xb2b2ac,false);
  for(let s of [-1,1])b(0,height+s*.482,dep/2,w+.65,.066,dep+.51,0xcfcfca);
  const [u,l]=at(x,z,dir,0,dep+.19);
  plaque(label,u,height,l,Math.min(label.length*1.063,w*.83),.855,dir,'#b21e18')
 }
}
// 只复原可见的连廊外壳。折段的窗格、层高与支撑位置暂用直段的做法。
function glassLink(){
 const outline=eastLinkOutline();
 slab(outline,15.42,10.45,0x98afb0,0,true);
 slab(outline,eastLink.soffit+1.02,1.02,white,0,true);
 slab(outline,eastLink.deck,.36,white,0,true);
 for(let i=1;i<outline.length;i++){
  const [x,z]=outline[i-1],[X,Z]=outline[i];
  // 两处端面嵌入楼体。东侧长窗由 parking.js 按视频取景补出。
  if(Math.max(z,Z)<=sitePlan.xFront[3])continue;
  const eastFace=x===eastLink.east&&x===X;
  const count=Math.max(1,Math.round(Math.hypot(X-x,Z-z)/1.35));
  if(!eastFace){
   row(x,z,X,Z,count+1,(a,b,j)=>{
    if((j>0&&j<count)||b===sitePlan.xWing[3]||b===sitePlan.xFront[3]||b===eastLink.south)
     box(a,10.36,b,.177,10.55,.177,plaster)
   });
   for(const h of [5.75,7.98,8.68,11.4,12.1,14.83])strip(x,z,X,Z,.29,.138,h,plaster)
  }
  strip(x,z,X,Z,.37,1.02,5.15,white);
  strip(x,z,X,Z,.55,.36,15.47,white);
  strip(x,z,X,Z,.22,.58,15.93,0xeeeadd);
  strip(x,z,X,Z,.31,.092,16.22,lip)
 }
 // 横框与压顶在四个直角共用一根转角立框，填上两段水平构件之间的缺口。
 const {west,east,endWest,endEast,north,turn}=eastLink;
 for(const [x,z] of [[west,north],[endWest,north],[endEast,turn],[east,turn]]){
  box(x,10.45,z,.312,9.67,.312,plaster);
  box(x,5.15,z,.375,1.022,.375,white);
  box(x,15.47,z,.553,.364,.553,white);
  box(x,15.93,z,.224,.583,.224,0xeeeadd);
  box(x,16.22,z,.314,.095,.314,lip)
 }
 for(const z of [eastLink.north+1.01,eastLink.south-2.4]){
  for(const x of [14.95,18.2]){
   box(x,2.5,z,.55,5,.55,white);forbid(x,z,.56,.56)
  }
 }
}
// 西门精模和后备简模共用同一处路口。碰撞在页面初始化时就生效，换模不改变脚下位置。
{
 const {booth,wall,returns}=westGatePlan;
 const first=scene.children.length;
 showProxy='westgate';
 for(const [a,b,c,d] of [booth,wall]){
  const x=(a+b)/2,z=(c+d)/2;
  box(x,1.36,z,b-a,2.75,d-c,0x8996a1);
  forbid(x,z,b-a,d-c,true)
 }
 // 两侧外墙接原校界。南段有一小段折返，北段埋入值班室背墙。
 for(const [x,lo,hi] of returns){
  box(x,.99,(lo+hi)/2,.39,2,hi-lo,plaster);
  box(x,2,(lo+hi)/2,.49,.11,hi-lo,stone);
  addBarrier(x,lo,x,hi,.61)
 }
 box(-45.45,.98,wall[3],1.08,2.04,.38,plaster);
 addBarrier(wall[1],wall[3],returns[1][0],wall[3]);
 hip(-44.71,-9.1,2.85,6.43,10.19,.89,4.96,7.58,0x456866,.14);
 pavilion(-44.71,-9.25,3.42,3.17);
 hip(-46.26,9.39,2.85,3.17,11.63,1.03,.26,9.65,0x365d58,.13);
 for(const z of [-6.38,-8.07,-11.03])box(-47.19,1.69,z,.08,1.53,1.02,0x425859);
 // 西墙题字与精模取自同一组手描轮廓，加载期间与远景只绘制字面。
 const positions=[],indices=[];
 for(const [yz,triangles] of westGateLetters){
  const offset=positions.length/3;
  for(let i=0;i<yz.length;i+=2)positions.push(wall[0]-.056,yz[i]/1000,yz[i+1]/1000);
  for(const i of triangles)indices.push(offset+i)
 }
 const letters=new T.BufferGeometry();
 letters.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 letters.setIndex(indices);
 const name=new T.Mesh(letters,new T.MeshBasicMaterial({color:0xffbe48}));
 name.name='westgate.letters';
 scene.add(name);
 for(const x of booth.slice(0,2)){
  cyl(x,1.38,-4.364,.148,2.73,0xa2332f);
  forbid(x,-4.364,.32,.32)
 }
 for(const [lo,hi] of [[-5.81,-3.005],[3.02,4.46]]){
  const n=Math.ceil((hi-lo)/.16);
  for(let i=0;i<=n;i++)box(-46.8,.69,lo+i*(hi-lo)/n,.29,1.27,.049,slate);
  forbid(-46.8,(lo+hi)/2,.412,hi-lo)
 }
 // hip、pavilion 和牌面有独立网格，其余实例由 finishGeometry 登记。
 proxyMeshes.westgate.push(...scene.children.slice(first));
 showProxy=false;

 // 校门台地与横向车道齐平。植床避开门柱，牌墙前留下近看的空间。
 pad(-50.17,-9.71,6.26,10.03,stone,.039);
 pad(-50.02,10.28,6.22,11.13,stone,.039);
 for(let s of [-1,1]){
  for(let i=0;i<4;i++){
   const X=-41.15+.62*i;
   cyl(X,.48,s*4.24,.099,.882,slate);
   cyl(X,.78,s*4.24,.101,.055,trim)
  }
  forbid(-40.22,4.24*s,2.06,.217)
 }
 // 低花台的深浅两行红叶、黄杨。圆剪灌木尽量不遮字。
 box(-48.27,.08,9.95,2.32,.226,8.68,0x878784);
 forbid(-48.27,9.95,2.32,8.68);
 box(-48.27,.202,9.95,2.1,.059,8.46,0x615743);
 for(let j=0;j<15;j++){
  const z=6.02+j*.56;
  batch('leaf1',-47.65,.57,z,.48,.343,.53,0x6b4633,j);
  batch('leaf2',-48.67,.47,z,.445,.299,.52,0x6e8433,j)
 }
 for(const z of [6.21,10.05,13.71]){
  batch('leaf3',-48.37,.53,z,.707,.36,.72,0x514a2a);
  batch('leaf0',-48.47,.531,z,.561,.305,.557,0x626036,1.24)
 }
 // 西窗前留空，绣球压低到最下一行牌匾以下，不让树冠成为实体绿色方块。
 const bedX=-48.18;
 pad(bedX,-11.23,1.685,4.46,stone,.139);
 pad(bedX,-11.23,1.49,4.28,0x655b47,.163);
 forbid(bedX,-11.23,1.6,4.4);
 row(bedX,-13.03,bedX,-9.43,7,(x,z,i)=>{
  const h=rnd(.196,.268),a=rnd(0,pi);
  batch('leaf'+i%4,x+.275,.377,z,.43,h,.411,0x54743d,a);
  batch('leaf'+(i+2)%4,x-.286,.34,z,.414,h*.86,.398,0x869b46,a+1.6)
 });
 for(const x of booth.slice(0,2))ao(x,-4.364,.95,.94,.049);
 for(const [x,z,w,d] of [[-46.8,-4.36,.96,5.1],[-46.8,3.74,1.02,2.65],
   [-44.67,-5.88,7.24,1.66],[-47.13,-9.65,1.64,9.73],[-47,9.48,1.58,13.18]]){
  ao(x,z,w,d,.049)
 }
 tree(-47,22,9.5,3.6);tree(-42,-19,8,3.44)
}

// 北院与东翼配楼同为蓝色长屋面。两坡、封檐板和山墙由同一条屋脊推算。
// 东翼低屋面依据本地卫星图和 B 05:09。坡向、脊高与檐口做法为推定。
function metalGable(id,rise,color,overhang=-.025){
 const [x,z,w,d]=dimension(id),wall=sitePlan[id][4]*3.82;
 const half=d*.5+overhang,eave=wall+.79,ridge=eave+rise;
 const slope=Math.atan2(rise,half),run=Math.hypot(half,rise);
 const ends=[];
 for(const s of [-1,1]){
  const tilt=new T.Quaternion().setFromAxisAngle(v(1,0,0),s*slope);
  const y=(eave+ridge)/2,Z=z+s*half/2;
  batch('box',x,y,Z,w+.38,.174,run,color,0,true,tilt);
  for(const side of [-1,1])
   batch('box',x+side*(w*.5+.173),y,Z,.083,.204,run,0xb4cedb,0,true,tilt);
  const X=x+s*w/2,peak=[X,ridge,z],span=Math.min(d*.5,half),a=z-s*span,b=z+s*span;
  const A=[X,eave-.19,a],B=[X,eave-.19,b];
  ends.push(...A,X,eave,a,...peak, ...A,...peak,...B, ...B,...peak,X,eave,b);
  if(overhang>0){
   // 低屋面向外挑出，卷边落在天沟上。凸起接缝与金属面板的横向间隔对齐。
   const edge=z+s*half;
   box(x,eave-.096,edge,w+.433,.198,.166,0x45666f);
   box(x,eave-.016,edge+s*.076,w+.447,.051,.052,0xb4cedb);
   for(let n=Math.ceil((x-w/2+.18)/2.16);n*2.16<x+w/2-.18;n++){
    batch('box',n*2.16,y+.093,Z,.034,.034,run-.056,0x5a88aa,0,false,tilt)
   }
  }
 }
 faces(ends,white).name='gable-'+id;
 box(x,ridge+.08,z,w+.46,.164,.275,0xb4cedb)
}

function gymSouthWing(){
 const [x,z,w,d]=dimension('gymLow');
 const [l,r,n,s]=sitePlan.gymLow;
 academicBlock('gymLow',{gutter:true});
 metalGable('gymLow',.82,0x39688b,.29);
 // 旧位置东南角的窗台和雨水管会碰到斜向校墙。保留墙线，沿两侧补齐铺地。
 forbid(x,z,w+.48,d+.48);
 const north=sitePlan.gym[3],lane=n-north;
 pad(x,(north+n)/2,w+3.6,lane,stone,.039);
 pad(x,s-.645,w+3.6,4.31,stone,.039);
 for(const side of [-1,1]){
  const border=side<0?n:s;
  pad(x,border+side*.285,w+.74,.57,trim,.053);
  pad(x,border+side*.612,w+.75,.095,0x707b7a,.049);
 }
 pad(l-.62,z,1.3,d+.18,stone,.032);
 pad(r+.62,z,1.3,d+.18,stone,.032)
}


// 北院
{
 const {office,yifu,blue,northEnd}=sitePlan;
 const officeX=.3,officeWidth=10.6,yifuZ=-.4,yifuWidth=11;
 // 门厅位置和楼名沿用原模型，立面留出雨篷压边。
 academicBlock('office',{entry:{side:'s',center:officeX,width:officeWidth+.65}});
 portal(officeX,office[3],0,'办公楼',officeWidth);
 academicBlock('yifu',{entry:{side:'w',center:yifuZ,width:yifuWidth+.65}});
 portal(yifu[0],yifuZ,westFace,'逸夫教学楼',yifuWidth);
 approx(()=>{
  // 卫星图中蓝顶与逸夫楼、北侧附楼相邻，暂按共墙处理，窗台避开相邻挑檐。
  academicBlock('blue',{southWindowEnd:yifu[0]-.34,northWindowEnd:northEnd[0]-.34});
  academicBlock('north',{southWindowEnd:northEnd[0]-.34});
  academicBlock('northEnd');academicBlock('westLow')
 });
 // 保留原来的六棵树和生成次序，为 X=41 的南北车道留出 7 米路面。
 for(const x of [25,30.1,35.2,46.8,50.7,54.6]){
  bed(x,-20.65,3.2,1.6);tree(x,-20.65,4.4,1.54)
 }
 bed(-19.5,-13,8.2,6);bed(-6.1,-13,6,6);bed(5.4,-13,5.28,6);
 pad(officeX,-15.7,4.09,18,0xe3ddce,.061);
 bed(15,-13,10,6);bed(36,8.6,31,3,true);
 for(const x of [-22,-17,5,17])tree(x,-14,8,2.48,1);

 metalGable('blue',1.35,0x6595ac);
}

// 行知楼及通往南侧的空中联系
southCorridorBlock('xWing');academicBlock('xFront',{southWindowEnd:eastLink.endWest-.42,entry:{side:'w',center:25.5,width:9.57}});
portal(12.7,25.5,westFace,'行知楼',8.92);
glassLink();
// 圆梦楼与追梦楼
showProxy='yuanmeng';
for(let key of ['yuanN','yuanW','yuanE'])academicBlock(key);
southCorridorBlock('yuanS');
showProxy='zhuimeng';southCorridorBlock('chase');showProxy=false;
academicBlock('courtW');academicBlock('courtE',{eastDrain:true});
showProxy='zhumeng';academicBlock('build');showProxy=false;
avenueBridge('修 身   立 德   求 真   创 新');
cornerEntry(...visitorEntries.yuan,-1,'圆梦楼');
cornerEntry(...visitorEntries.chase,1,'追梦楼');
portal(...visitorEntries.buildWest,westFace,'创培学院',8.2,1);
portal(...visitorEntries.buildSouth,0,'筑梦楼',12.49,1);
teachingCourts();
for(let x of [19.62,70.4]){
 box(x,2.67,121.63,15.35,.31,4.62,0xb9cbc9);
 for(let j=-7;j<=7;j+=3.5)for(let k of [-1,1]){
  const z=121.6+k*1.85;
  cyl(x+j,1.34,z,.068,2.69,white);forbid(x+j,z,.136,.136)
 }
 for(let j=-7;j<=7;j+=1.75)box(x+j,2.846,121.63,.05,.06,4.6,white);
 bed(x,125,14,1.4,true)
}
for(let x of [32.3,58.74]){bed(x,119,9,1.72,true);tree(x,120,5.61,1.74,1)}
// 园景的相对位置有视频依据，弧度、柱距与出入口尺寸仍按估计搭建。
approx(geographyGarden);
approx(southGarden);
// 东翼与沿边附属组团
approx(()=>{
 gymnasium();
 gymAnnex();
 gymSouthWing();
 for(let key of ['eNorth','eSouth'])academicBlock(key);
 building(90,244.7,31,7.4,1);building(-83,123,7.6,13.6,1);
});
bed(131,116,15.6,8.9);avenue(126,116,136,116,3,7,2.43);
avenue(187.56,133.67,187.56,182,9,7.3,2.63);
for(let x of [195,228])avenue(x,110,x,182,9,7.3,2.63);

