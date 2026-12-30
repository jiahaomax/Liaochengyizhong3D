/* 《回忆聊城一中》02:02。镜头左侧是红墙和绿带，右侧是沿街停车棚。
   按同学提供的方位，把连廊当作西侧远景。尺寸、后沿和照片外的面为推定。 */
// 行知楼东墙与停车棚西口。按现有斜墙留出窗前小路，保留东侧校界。
// 02:02 可见路面和高枝，拐角铺法、排水沟与树池为推定。
function eastWalk(){
 const [corner,turn]=eastFenceCorner,[tip,top]=eastFenceNorth;
 const [,wall,north,south]=sitePlan.xWing;
 const left=sitePlan.yifu[0],entry=sitePlan.yifu[3]+1.06;
 const line=t=>corner+(tip-corner)*(turn-t)/(turn-top);
 const end=eastBay.x-eastBay.len/2-.8,front=eastBay.roadZ-eastBay.roadWidth/2;
 const stripColor=0x8b9189;
 // 从楼南侧绕到北院。窗台外挑 0.278 米，东南落水管的卡箍更宽。
 forbid(wall+.14,(north+south)/2,.28,south-north);
 const pipe=south-.38;
 forbid(wall+.18,pipe,.36,.124);
 slab([[left,entry],[line(entry),entry],[corner,turn],[wall,turn],[wall,north],[left,north]],.058,.064,0xe3ddce).name='xingzhi-east-path';
 pad((corner+end)/2,(front+turn)/2,end-corner,front-turn,0xe3ddce,.062);
 const behind=eastBay.z-eastBay.span/2-.04;
 pad(end+.46,(turn+behind)/2,.92,behind-turn,0xe3ddce,.062);
 pad((wall+corner)/2,(behind+turn)/2,corner-wall,behind-turn,0xe3ddce,.057);
 for(const [l,r,a,b] of [[left,line(entry),entry,north],[wall,line(north),north,turn],[wall,end,turn,front]])
  mapRoads.push([(l+r)/2,(a+b)/2,r-l,b-a]);
 // 校墙基脚随北侧斜线转向棚后，窗台下另铺一圈窄石带。
 for(const [d,w,h,y,c] of [[.204,.069,.416,.237,stripColor],[.24,.051,.056,.44,trim]]){
  strip(line(entry)-d,entry,corner-d,turn+d,w,h,y,c);
  strip(corner-d,turn+d,end+.92,turn+d,w,h,y,c)
 }
 pad(wall+.189,(north+south)/2,.378,south-north,0xb9ada0,.077);
 pad(wall+.413,(north+south)/2,.07,south-north,stripColor,.066);
 eastOutlet(wall,pipe,.086);
 // 由廊下红砖过渡到棚边浅色铺地，覆盖原先在路口提前露出的沥青段。
 for(const [u,w,c] of [[corner+.056,.112,0xb39e8c],[end-.068,.136,trim]]){
  pad(u,(front+turn)/2,w,front-turn,c,.069);
  for(let i=1;i<9;i++)pad(u,mix(turn,front,i/9),w,.017,stripColor,.074)
 }
}
function treeGrate(x,z,half){
 const stone=0xbdbab0,iron=0x53615e;
 // 铺面上嵌平箅子，中心露土。人可以踩过边框，树干沿用原半径阻挡。
 pad(x,z,2*half,2*half,stone,.091);
 const span=half-.085;
 pad(x,z,span*2,span*2,0x363e39,.098);
 const gap=.223;
 for(const s of [-1,1]){
  pad(x+s*(span-.022),z,.044,span*2,iron,.113);
  pad(x,z+s*(span-.022),span*2-.09,.044,iron,.113);
  pad(x+s*gap,z,.041,gap*2+.034,iron,.112);
  pad(x,z+s*gap,gap*2-.04,.041,iron,.112);
  for(let i=-3;i<=3;i++)
   pad(x+s*(span+gap)/2,z+i*.056,span-gap-.061,.029,iron,.109)
 }
 const n=2*Math.floor((span-.04)/.06);
 for(let i=0;i<n;i++){
  const u=x+(i-(n-1)/2)*(span-.04)*2/n;
  for(const s of [-1,1])pad(u,z+s*(gap+span)/2,.031,span-gap-.062,iron,.109)
 }
 pad(x,z,.406,.406,0x655640,.101)
}

function paving(a,b,l,r,c=0xe3ddce,y=.074){
 const rect=[(a+b)/2,(l+r)/2,b-a,r-l];
 box(rect[0],y/2,rect[1],b-a,y,r-l,c,0,false);mapRoads.push(rect)
}
function drain(X,t){
 pad(X,t,.421,.755,0xa3a69e,.055);
 pad(X,t,.378,.704,0x3a4548,.061);
 for(let k=-4;k<=4;k++)pad(X,t+.075*k,.369,.024,slate,.069);
}
function roadsideBeds({east,treeX,half,beds},R){
 const west=treeX-half,right=treeX+half,edge=0xc9c5b8;
 for(const [l,r] of beds){
  const mid=(l+r)/2,len=r-l,w=2*half;
  // 石材包边，池内留出树根周围的土圈。树冠位置与小地图上的种植范围相同。
  box(treeX,.094,mid,w-.054,.188,len-.054,0xaaa99f,0,false);
  pad(treeX,mid,w-.32,len-.32,0x9fb095,.194);
  forbid(treeX,mid,w,len);
  const n=Math.round(len/1.22);
  for(const s of [-1,1]){
   for(let j=0;j<n;j++)box(treeX+s*(half-.083),.184,l+(j+.5)*len/n,.166,.109,len/n-.014,j%3?edge:0xbebcb0,0,false);
   box(treeX,.184,mid+s*(len-.165)/2,w-.354,.109,.165,edge,0,false)
  }
  const stems=trunks.filter(([x,z])=>x>west&&x<right&&z>l&&z<r);
  for(const [x,z] of stems){
   disc(x,.195,z,.412,.014,0x6d604c,.376);
   for(let j=0;j<6;j++){
    const angle=R()*tau,t=R()*.18+.073;
    const dx=x+.66*Math.cos(angle),dz=z+.63*Math.sin(angle);
    if(dx>west+.41&&dx<right-.41)
     batch('leaf1',dx,.228+t*.4,dz,t,.89*t,1.13*t,j%2?0x698454:0x728953,angle)
   }
  }
  // 雨水箅在树池外侧，两边的步道在横向开口处相通。
  drain(east-.22,r-.84);
  for(let j=0;j<2;j++){
   const z=mix(l+.51,r-.51,j);
   for(let k=-1;k<=1;k++)batch('leaf1',treeX+.5*k,.323,z,.365,.177+R()*.11,.293,k?0x546d40:0x708a56,R()*.27)
  }
 }
}

// 北端接车棚西口，南端到东翼路口。横向铺面与树池开口共用边界。
function chaseLane(){
 const {east,walkEdge,treeX,half,pathEdge,beds,turn:end}=eastLane;
 const [,wall,north]=sitePlan.chase,south=sitePlan.courtE[3];
 const start=eastBay.roadZ+eastBay.roadWidth/2;
 const west=treeX-half,right=treeX+half,flag=0xe3ddce,edge=0xc9c5b8;
 // 教学楼墙脚退让窗台与管箍。避开筑梦楼东门台阶，保留原有室内通行。
 paving(wall,walkEdge,start,south,0xe9dfce);
 pad(wall+.184,(north+south)/2,.368,south-north,0xb7ada1,.092);
 forbid(wall+.18,(north+south)/2,.36,south-north);
 const base=walkEdge-.083;
 pad(base,(start+south)/2,.166,south-start,edge,.097);
 for(let z=start+1.2;z<south-.02;z+=1.2)pad(base,z,.166,.022,0x888c86,.101);
 // 路缘与走道。北端与矮墙错开，南端收在通向场馆的横路之前。
 paving(east,west,start,end,0xb7ada1,.069);
 paving(right,pathEdge,56.05,end,0xe0c4a6);
 paving(right,91.05,55.25,56.05,0xe0c4a6);
 paving(west,pathEdge,start,53.60,flag,.064);
 let a=55.25;
 const R=motifSeed(13987);
 for(const [l,r] of beds){
  if(l>a)paving(west,right,a,l);
  a=r
 }
 paving(west,right,a,end);
 roadsideBeds(eastLane,R);
 // 横路上原有树列的第一棵落在南端树池，第二棵在拐弯后的铺面内。
 paving(pathEdge,97.29,92.71,end);
 const next=trunks.find(([x,z])=>x>pathEdge&&x<97.29&&z>92.71&&z<end);
 if(next)treeGrate(next[0],next[1],.79)
}


// 东门台阶与球场之间保留横向铺面。树下两条纵向小路在树池间相连。
function buildApproach(){
 const {east,treeX,half,pathEdge,beds,treeZ,north,doorZ:z,apron,halfDepth,bend}=buildLane;
 const [,wall,start,end]=sitePlan.build;
 const {walkEdge}=eastLane;
 const a=z-halfDepth,b=z+halfDepth,left=treeX-half,right=treeX+half;
 const flag=0xe3ddce,curb=0xc9c5b8,rim=0xb7ada1,ash=0x888c86;
 // 枝叶向上收短，给两条小路留出净空。独立种子让校内原有树木、枝干和季节切换保持原位。
 const before=seed;
 seed=27091;
 for(const t of treeZ)tree(treeX+rnd(-.15,.15),t+rnd(-.13,.13),rnd(11.72,13.64),rnd(3.86,4.43),0,3.48);
 seed=before;
 // 北侧窗前人行道绕过东门台阶，延至精英大道转角。雨水箅贴外侧路缘。
 function kerb(x,l,r){
  const n=Math.ceil((r-l)/1.24);
  for(let i=0;i<n;i++)pad(x,mix(l,r,(i+.5)/n),.166,(r-l)/n-.014,i%3?curb:0xbebcb0,.099)
 }
 for(const [l,r] of [[start,a],[b,end]]){
  paving(wall,walkEdge,l,r,0xe9dfce);
  pad(wall+.172,(l+r)/2,.344,r-l,rim,.091);
  kerb(walkEdge-.083,l,r)
 }
 paving(wall,apron,a,b,0xd2cec3,.068);
 kerb(apron-.083,a,b);
 for(const s of [-1,1]){
  const t=z+s*(halfDepth-.112);
  pad((wall+apron-.18)/2,t,apron-wall-.18,.224,rim,.086);
  pad((wall+apron-.18)/2,t-.11*s,apron-wall-.18,.026,ash,.091);
  drain(apron+.236,z+s*(halfDepth-.55));
  pad(apron-.275,z+s*2.28,.052,2.69,ash,.075)
 }
 // 南侧棚口两株原有小树嵌进平箅，留出棚边及路角的步行空间。
 paving(78.12,walkEdge,end,bend,0xe9dfce);
 kerb(walkEdge-.083,end,bend);
 for(const [x,t] of trunks)if(x>78.12&&x<walkEdge&&t>end&&t<bend)treeGrate(x,t,.672);
 // 场地西沿设分段树池，始末均留出转弯余量。第一段从东门正前方退让。
 for(const [l,r] of beds){
  paving(east,left,l,r,0xe0c4a6);
  paving(right,pathEdge,l,r,flag);
  kerb(east+.083,l,r)
 }
 roadsideBeds(buildLane,motifSeed(2763));
 // 灰石条在树池断口标出通往球场的横道。第一处通向东门。
 for(const [u,v] of [[north,beds[0][0]],[beds[0][1],beds[1][0]],[beds[1][1],beds[2][0]]]){
  const mid=(u+v)/2,w=pathEdge-east;
  paving(east,pathEdge,u,v,flag);
  for(const s of [-1,1]){
   const t=mid+s*((v-u)/2-.135);
   pad(east+w/2,t,w,.141,rim,.087);
   for(let i=1;i<6;i++)pad(east+w*i/6,t,.018,.143,ash,.092)
  }
 }
}

(function eastShelter(){
 const oldSeed=seed;
 const {x,z,len,span,roadZ,roadWidth}=eastBay;
 const start=x-len/2,end=x+len/2,front=z+span/2,rear=z-span/2;
 const curb=roadZ+roadWidth/2;
 const steel=0x657579,metal=0xafb8b8,light=0xd5dcda,dark=0x48595f;
 const postZ=front-.65,backZ=rear+.48,bays=16,bay=len/bays;
 const slope=.045,high=3.18,height=t=>high-(front-t)*slope;
 const tiltRoof=new T.Quaternion().setFromAxisAngle(v(1,0,0),-Math.atan(slope));
 function inclined(X,t,w,h,d,offset,c){
  batch('box',X,height(t)-offset,t,w,h,Math.hypot(d,d*slope),c,0,true,tiltRoof)
 }

 // 路面在棚檐外连续铺到楼间。细缝画在地面材质上，避免远处密集线条闪动。
 const paving=graphic(1024,1024,(ctx,W,H)=>{
  const w=W/8,h=H/12;
  ctx.fillStyle='#bfc2be';ctx.fillRect(0,0,W,H);
  for(let i=0;i<8;i++)for(let j=0;j<12;j++){
   const n=Math.floor(rnd(0,6));
   ctx.fillStyle='rgb('+(219+n)+','+(217+n)+','+(210+n)+')';
   ctx.fillRect(i*w+.7,j*h+.7,w-1.4,h-1.4);
  }
  for(let k=0;k<19000;k++){
   ctx.fillStyle=k%2?'#77756819':'#fff9eb22';
   ctx.fillRect(rnd(0,W),rnd(0,H),rnd(.4,2.5),rnd(.4,2.5))
  }
  // 02:02 路中比两侧干净。磨痕只画进已有纹理，避免碎几何闪烁。
  const patina=ctx.createLinearGradient(0,0,0,H);
  patina.addColorStop(0,'#68513166');patina.addColorStop(.062,'#88705019');
  patina.addColorStop(.42,'#a8957910');patina.addColorStop(.93,'#80664a20');
  patina.addColorStop(1,'#59463155');ctx.fillStyle=patina;ctx.fillRect(0,0,W,H);
  const wear=motifSeed(20200202);
  for(let i=0;i<860;i++){
   const edge=wear()**4*H/2;
   ctx.fillStyle=i%3?'#76604b3a':'#69482f70';
   ctx.fillRect(wear()*W,i%2?edge:H-edge,1+wear()*6,1+wear()*3)
  }
 });
 paving.wrapS=paving.wrapT=T.RepeatWrapping;
 paving.repeat.set(139/7.2,1);
 const lane=new T.Mesh(new T.PlaneGeometry(139,roadWidth),new T.MeshLambertMaterial({map:paving}));
 lane.rotation.x=-pi/2;lane.position.set(75,.062,roadZ);lane.receiveShadow=true;scene.add(lane);
 for(let xx of [47,78,105,126]){
  pad(xx,front+1.3,.43,.8,mute,.067);
  for(let k=-3;k<=3;k++)pad(xx+.045*k,front+1.3,.021,.7,slate,.071)
 }
 pad(x,z,len+1.6,span+.08,0xb0b6b3,.084);
 box(x,.065,front,len+1.62,.046,.079,trim);
 footprints.push([x,z,len,span,true]);

 // 蓝底竖牌垂直于檐线。使用画面里可读的字，模糊处只保留通用标题。
 const notices=new Map();
 function notice(xx,t,index){
  const lines=[['安全才是真理','速度不是第一'],['高高兴兴骑小车'],['晨携清风来'],[]][index];
  const w=.5,h=1.1,y=1.36;
  for(let s of [-1,1]){
   cyl(xx,1.032,t+s*w/2,.022,1.937,metal);
   cyl(xx,.103,t+s*w/2,.057,.052,steel)
  }
  // 近牌上方可见三角支撑。窄边框与檐管相连，不在柱间另加落地支柱。
  box(xx,1.961,t,.046,.045,w+.056,metal);
  box(xx,2.164,t-w/2,.044,.433,.044,metal);
  beam([xx,2.24,t-w/2],[xx,1.964,t-.061],.02,metal);
  box(xx,y,t,.047,h+.036,w+.036,light);
  if(!notices.has(index)){
   const tex=graphic(288,608,(ctx,W,H)=>{
    ctx.fillStyle='#163d78';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='#efe6d1';ctx.lineWidth=5;ctx.strokeRect(3,3,W-6,H-6);
    ctx.fillStyle='#fff6da';ctx.textAlign='center';ctx.textBaseline='middle';
    const columns=[...lines,'温馨提示'];
    columns.forEach((line,i)=>{
     const step=Math.min(86,533/line.length);
     ctx.font='bold '+(line==='温馨提示'?62:Math.floor(step*.91))+'px "PingFang SC","Microsoft YaHei",sans-serif';
     [...line].forEach((c,j)=>ctx.fillText(c,(1-(i+.5)/columns.length)*(W-18)+9,H/2+(j-(line.length-1)/2)*step,86))
    })
   });
   notices.set(index,new T.MeshBasicMaterial({map:tex,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
  }
  for(let s of [-1,1]){
   const label=new T.Mesh(new T.PlaneGeometry(w,h),notices.get(index));
   label.rotation.y=s*pi/2;label.position.set(xx+s*.033,y,t);scene.add(label)
  }
  forbid(xx,t,.088,w+.08)
 }

 approx(()=>{
  // 一面缓坡板，前后两条边梁，外挑短檐。整个临街面敞开。
  inclined(x,z,len+.14,.077,span,.035,0x819599);
  for(let j=0;j<=bays*4;j++)inclined(start+j*bay/4,z,.042,.044,span+.09,-.018,0xb3bfbd);
  for(let t of [front-.06,front-.58,z+2,z,z-2,backZ,rear+.03]){
   box(x,height(t)-.119,t,len+.12,.13,.094,steel)
  }
  box(x,high-.06,front,len+.25,.121,.088,metal);
  box(x,high-.129,front-.056,len+.22,.031,.14,dark);
  for(let t of [postZ,backZ]){
   box(x,height(t)-.435,t,len,.21,.135,steel);
   for(let h of [.327,.549])box(x,height(t)-h,t,len,.03,.217,metal)
  }
  // 深色檐下横管与托架，背面只示意低墙，保留开敞的棚下空间。
  beam([start,2.48,postZ+.154],[end,2.48,postZ+.154],.114,dark);
  box(x,1.34,rear+.056,len,2.54,.12,0x919c9c);
  forbid(x,rear+.056,len,.12);
  // 檐管在檩条下方。托板兜住管底，斜撑从管外接到挑梁下翼缘。
  function pipeBracket(X){
   box(X,2.348,postZ+.142,.121,.043,.364,metal);
   box(X,2.603,postZ+.146,.088,.034,.286,steel);
   box(X,2.477,postZ+.023,.082,.25,.032,steel);
   beam([X,2.36,postZ+.294],[X,high-.317,front-.086],.034,metal)
  }
  for(let i=0;i<=bays;i++){
   let xx=start+i*bay;
   inclined(xx,z,.09,.21,span,.204,steel);
   inclined(xx,z,.151,.031,span,.318,metal);
   for(let t of [postZ,backZ]){
    const h=height(t)-.19;
    box(xx,h*.5,t,.092,h,.092,steel);
    box(xx,.114,t,.19,.069,.19,metal);
    box(xx,h-.28,t,.174,.33,.174,metal);
    forbid(xx,t,.175,.175);ao(xx,t,1.48,1.5,.096);
    for(let s of [-1,1]){
     if(i===0&&s<0||i===bays&&s>0)continue;
     beam([xx,2.024,t],[xx+s*.78,height(t)-.532,t],.037,metal)
    }
    const side=t===postZ?-1:1;
    beam([xx,2.14,t],[xx,height(t+side*.85)-.32,t+side*.85],.044,steel)
   }
   pipeBracket(xx);
   if(i%2===0){
    beam([xx,high-.18,front-.37],[xx,high+.09,front+.39],.025,steel);
    box(xx,high+.09,front+.27,.133,.064,.55,light);
    box(xx,high+.052,front+.32,.103,.021,.388,white)
   }
   if(i===bays)continue;
   const middle=xx+bay*.5;
   inclined(middle,z,.061,.215,span,.194,steel);
   inclined(middle,z,.138,.031,span,.31,metal);
   pipeBracket(middle);
   box(middle,height(z)-.369,z,1.16,.079,.178,white);
   ao(xx+bay/2,z,7.9,span*1.4,.09);
   if(i%2===0)notice(xx+.47,front-.28,[3,1,3,2,1,0,3,1][i/2]);
  }
  // 支撑边上的窄边带，不预设停放的车型、数量及双排车道。
  for(let j=1;j<6;j++)pad(x,rear+span*j/6,len,.022,0x969f9d,.088);
  box(x,.18,rear+.34,len,.2,.42,0x899894);

  // 街对面只复原可见的红色临路面、凸出的窗间墙及空调。其余面用中性体块收口。
  const red=0xe04d40,deep=0xc64334,edge=0xac392e,windowBlue=0x475e68;
  const wallZ=56.97,corner=98.1,stop=142.7,faceZ=53.04,H=11.36;
  const length=stop-corner,center=(corner+stop)/2;
  box(center,H*.5,wallZ+4.96,length,H,9.92,plaster);
  // 红色饰面收进转角内，避免与西端浅色墙面重叠闪烁。
  const paintLeft=corner+3.64,paintWidth=stop+.02-paintLeft,paintX=paintLeft+paintWidth/2;
  box(paintX,H*.5,wallZ,paintWidth,H,.25,red);
  box(paintX,.69,wallZ-.12,paintWidth,1.3,.09,deep);
  box(center,H+.069,wallZ+4.96,length+.26,.23,10.28,trim);
  box(center,H+.22,wallZ+4.96,length-.36,.12,9.4,roof);
  forbid(center,wallZ+4.96,length,9.92,true);
  const pierX=corner+1.85,pierZ=(faceZ+wallZ)/2,outX=corner+3.7;
  box(pierX,H*.5,pierZ,3.7,H,wallZ-faceZ,red);
  box(pierX,.64,pierZ,3.74,1.2,wallZ-faceZ+.036,deep);
  box(pierX,H+.072,pierZ,3.96,.236,wallZ-faceZ+.16,trim);
  forbid(pierX,pierZ,3.7,wallZ-faceZ,true);
  for(let y of [1.24,3.64,5.05,7.42,8.83]){
   box(paintX,y,wallZ-.13,paintWidth,.026,.017,edge,0,false);
   box(outX+.008,y,pierZ,.02,.026,wallZ-faceZ,edge,0,false);
   box(pierX,y,faceZ-.01,3.74,.026,.018,edge,0,false)
  }
  for(let i=0;i<3;i++){
   const y=2.22+i*3.55;
   box(outX+.035,y,pierZ,.08,1.85,1.57,windowBlue);
   box(outX+.091,y-.91,pierZ,.127,.062,1.6,light);
   for(let offset of i?[-.54,-.155]:[-.289,.289]){
    box(outX+.117,y+offset,pierZ,.041,.032,1.59,metal)
   }
   for(let s of [-1,1])box(outX+.091,y,pierZ+s*.783,.058,1.86,.031,light);
   for(let s of [-1,1])box(outX+.082,y+.39,pierZ+s*.353,.044,1.05,.036,0x687b7b);
   for(let k=-5;k<=5;k++)box(outX+.108,y-(i?.53:0),pierZ+k*.149,.03,i?.76:1.78,.027,metal,0,false);
   for(let j=0;j<15;j++){
    const X=103.08+j*2.688;
    box(X,y,wallZ-.154,1.45,1.87,.071,windowBlue);
    box(X,y-.92,wallZ-.21,1.57,.056,.15,light);
    box(X,y+.34,wallZ-.205,1.5,.043,.052,metal);
    box(X,y,wallZ-.205,.047,1.81,.054,metal);
    if(!i)for(let k=-4;k<=4;k++)box(X+k*.159,y,wallZ-.238,.022,1.85,.028,metal,0,false);
    // 外机转角的百叶与墙上托架。深浅线条以实例绘制。
    let a=X+1.23,b=y-.023,t=wallZ-.338;
    box(a,b,t,.73,.639,.282,plaster);
    box(a,b,t-.145,.558,.56,.022,0x657578);
    box(a+.37,b,t,.018,.565,.214,0x5f7074);
    // 贴墙的浅色线管从机顶折回窗侧，走向按左侧近景估计。
    const elbow=[a-.241,b+.502,t+.035];
    beam([a-.241,b+.3,t],elbow,.016,light);
    beam(elbow,[a-.447,b+.715,wallZ-.116],.016,light);
    for(let k=-4;k<=4;k++){
     box(a,b+k*.06,t-.159,.558,.019,.023,metal,0,false);
     box(a+.388,b+k*.06,t,.014,.013,.212,metal,0,false)
    }
    for(let s of [-1,1]){
     box(a+s*.27,b-.348,t+.023,.055,.054,.411,steel);
     beam([a+s*.27,b-.61,wallZ-.135],[a+s*.27,b-.37,t-.122],.016,steel)
    }
   }
  }
  for(let j=0;j<6;j++){
   const X=102.08+j*8.064;
   cyl(X,H/2,wallZ-.255,.071,H,light);
   for(let y of [1.8,5.5,9.21])cyl(X,y,wallZ-.255,.094,.064,steel)
  }
  // 红墙脚的绿带、路缘和几棵修剪过的落叶树。
  const grassX=(stop+outX)/2,grassW=stop-outX;
  pad(grassX,54.85,grassW,3.97,stone,.095);
  box(grassX,.114,curb+.079,grassW,.152,.158,0x999991);
  const stones=Math.round(grassW/1.1),lengthPerStone=grassW/stones;
  for(let k=0;k<stones;k++){
   box(outX+(k+.5)*lengthPerStone,.154,curb+.079,lengthPerStone-.012,.14,.166,light,0,false)
  }
  // 土面低于路缘。绿带前排退至石边内，避免枝叶穿进铺装。
  const turfStart=curb+.16,turfEnd=55.46;
  box(grassX,.132,(turfStart+turfEnd)/2,grassW,.102,turfEnd-turfStart,0x596b39);
  forbid(grassX,(turfStart+turfEnd)/2,grassW,turfEnd-turfStart);
  for(let k=0;k<170;k++){
   const band=k%3,last=band===2?55:56;
   const X=outX+1.1+(grassW-2.2)*(Math.floor(k/3)+rnd(-.12,.12))/last;
   const t=turfStart+.735+band*.5+rnd(-.04,.04);
   batch('leaf'+k%4,X,.277,t,rnd(.47,.6),rnd(.105,.179),.39,
      band===0?0x667739:k%2?0x46602c:0x536c30,rnd(-.22,.22))
  }
  for(let i=0;i<9;i++){
   let X=103.1+4.65*i,t=54.58+rnd(-.32,.32),h=rnd(.83,1.13);
   const bark=0x655d52;
   beam([X,.17,t],[X,h,t],.071,bark,true);
   for(let j=0;j<7;j++){
    let a=j*tau/7,l=rnd(.15,.39),top=[X+Math.sin(a)*l,h+rnd(.25,.51),t+Math.cos(a)*l];
    beam([X,h-.124,t],top,.027,bark,true);
    for(let k=-1;k<=1;k++)beam(top,[top[0]+rnd(-.15,.15),top[1]+rnd(.16,.46),top[2]+k*.088],.011,bark,true)
   }
   ao(X,t,1.95,1.86,.246)
  }

  // 画面中段横跨道路的管线。管道和下垂线缆都高于步行视点。
  const lineX=81.61,postT=53.15;
  for(let i of [-1,1]){
   let a=postT+i*.192;
   box(lineX,2.19,a,.059,4.35,.06,steel);
   for(let j=0;j<5;j++)beam([lineX,.22+.79*j,a],[lineX,1.01+.79*j,postT-i*.192],.018,dark)
  }
  // 两脚落在同一块底板上。基础不越过临街铺砖的边界。
  box(lineX,.133,postT,.51,.175,.64,trim);
  box(lineX,.231,postT,.423,.027,.578,steel);
  for(const s of [-1,1])for(const t of [-1,1])
   cyl(lineX+s*.158,.265,postT+t*.231,.022,.053,metal);
  forbid(lineX,postT,.51,.64);
  const poles=[89.42,104.39,122.45,138.94],poleZ=44.18;
  for(let X of poles){
   const t=poleZ;
   cyl(X,4.33,t,.147,8.64,0xafa796);
   cyl(X,height(t)+.03,t,.197,.089,steel);
   for(let y of [4.02,4.64,6.71,7.67]){
    cyl(X,y,t,.184,.069,steel);box(X,y+.05,t,.09,.088,1.08,metal)
   }
   beam([X,5.8,t],[X,6.12,t+1.44],.064,steel);
   box(X,6.12,t+1.46,.31,.13,.667,light);forbid(X,t,.35,.35)
  }
  const pipeX=93.2,pipeZ=postT+.19;
  beam([lineX,4.53,pipeZ],[pipeX,4.53,pipeZ],.122,dark);
  beam([pipeX,4.53,pipeZ],[pipeX,4.53,poleZ],.122,dark);
  beam([pipeX,4.53,poleZ],[poles[0],4.53,poleZ],.122,dark);
  beam([pipeX,4.53,pipeZ],[corner,4.53,pipeZ],.12,dark);
  box(lineX,4.381,postT,.41,.104,.69,steel);
  box(lineX,4.125,postT,.079,.44,.082,steel);
  for(let h of [4.02,4.29])box(lineX,h,postT,.073,.044,.433,steel);
  for(let X of [lineX+.21,pipeX-.26,pipeX+.26,corner-.19]){
   beam([X-.052,4.53,pipeZ],[X+.052,4.53,pipeZ],.143,steel)
  }
  box(outX+.08,4.217,faceZ+.18,.233,.621,.375,steel);
  function cable(a,b,drop,r){
   let p=a;
   for(let j=1;j<=14;j++){
    const u=j/14,q=a.map((v,k)=>mix(v,b[k],u)-(k===1?4*drop*u*(1-u):0));
    beam(p,q,r,dark);p=q
   }
  }
  for(let j=0;j<4;j++){
   const h=4.31-j*.099;
   cable([lineX,h,postT],[poles[0],4.04,poleZ],.24+j*.109,.015+j*.002);
   let a=[lineX,h,postT];
   for(let [X,t] of [[98.1,52.93],[101.93,52.93],[104.14,56.1],[117.7,56.1],[131,56.1],[142.61,56.1]]){
    let b=[X,h+.19*Math.cos(X+j),t];
    if(j===0){
     box(X,4.131,t,.111,.762,.119,steel);
     // 转角前后墙面错开，逐一把原有悬空线架接回所属墙面。
     const cornerMount=t<faceZ;
     for(let y of [3.89,4.38])strip(X,t,cornerMount?Math.min(X,outX-.072):X,
       cornerMount?faceZ+.04:wallZ-.113,.058,.046,y,steel,false)
    }
    cable(a,b,rnd(.12,.53),.017+j*.002);a=b
   }
  }
  for(let h of [4.02,6.74,7.68]){
   let a=[poles[0],h,poleZ];
   for(let X of poles.slice(1)){
    const b=[X,h,poleZ];cable(a,b,.42,.021);a=b
   }
  }
  // 路口的矮墙和绿篱止于转角，留出通往楼东侧的路口。
  box(94.6,1.99,55.81,7,1.97,.28,0xe4d9be);
  box(94.6,.51,55.78,7.056,1.01,.36,deep);
  box(94.6,3,55.81,7.12,.113,.46,0x748f99);
  forbid(94.6,55.78,7.056,.36);
  bed(88.81,54.45,3.79,1.13,true);
  chaseLane();
  buildApproach();
  // 02:02 是落叶景。保留分叉的树形，夏季在相同枝梢上生成树冠。
  function planeTree(X,Z,h){
   const wood=0x998d7b,byWall=Z>roadZ;
   trunks.push([X,Z,.43]);ao(X,Z,6,6,.071);
   treeGrate(X,Z,byWall?.51:Math.min(.719,start-.84-X));
   // 南侧这棵树临追梦楼北窗。把朝向楼体的枝条压短，向路面伸出的部分不动。
   const fit=([u,y,t])=>[u,y,byWall&&t>Z?Z+(t-Z)*.68:t];
   const twig=(a,b,r)=>beam(fit(a),fit(b),r,wood,true);
   const shade=[0xc3d2be,0xbacbab,0x97b09d],base=[X,h*.37,Z];
   beam([X,.06,Z],base,.195,wood,true);
   beam([X,.096,Z],[X,.82,Z],.216,0x857a67,true);
   function cluster(p,i,n){
    const [u,y,t]=fit(p),r=n===3?1.39:1.13;
    // 叶片最远的角点不到两倍半径。保留窗前和棚顶上方的空隙。
    const depth=byWall?Math.min(r,(sitePlan.chase[2]-.86-t)/2.02):r;
    batch('leaf'+(i%2),u,Math.max(y+.28,4.18+2.02*r),t,r,r,depth,shade[(i+n)%3],0,true,null,'crown')
   }
   for(let i=0;i<7;i++){
    const a=i*2.4,span=rnd(1.27,2.74),rise=rnd(.68,1.05);
    // 分枝点沿树干错开，保持棚下净空。
    const startY=.29+.013*(i*3%7);
    let prev=[X,startY*h,Z];
    for(let n=1;n<=4;n++){
     const u=n*.25,len=span*(1-(1-u)**2);
     const end=[X+Math.cos(a)*len+rnd(-.21,.21),h*(startY+u*(rise-startY)),Z+Math.sin(a)*len+rnd(-.19,.19)];
     twig(prev,end,.097/n);
     if(n>=3)cluster(end,i,n);
     for(const p of [-1,1]){
      const b=a+p*.94,q=[end[0]+.85*Math.cos(b),end[1]+rnd(.51,1.35),end[2]+.85*Math.sin(b)];
      twig(end,q,.019);
      for(let k of [-1,1])twig(q,[q[0]+rnd(-.5,.5),q[1]+rnd(.25,.84),q[2]+.37*k],.009)
     }
     prev=end
    }
   }
  }
  eastWalk();
  for(const t of eastBay.trees)planeTree(...t)

 });
 // 现有连廊朝东一面的窗格和玻璃明暗。与原连廊共用位置，不增加楼体。
 const {east:face,turn,south}=eastLink,length=south-turn,cz=(south+turn)/2;
 const panels=Math.round(length/1.3);
 const reflection=graphic(1024,512,(ctx,W,H)=>{
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#f5ebce');sky.addColorStop(.49,'#dfdfcc');
  sky.addColorStop(1,'#91acad');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  for(let j=0;j<panels;j++){
   ctx.fillStyle=j%3===1?'#f7f4db33':'#657d8120';ctx.fillRect(W*j/panels,0,W/panels,H)
  }
  for(let j=0;j<3;j++){
   const y=[18,187,350][j];
   ctx.fillStyle='#596e7733';ctx.fillRect(0,y,W,6);
   ctx.fillStyle='#ffffec44';ctx.fillRect(0,y+108,W,21)
  }
 });
 const glazing=new T.Mesh(new T.PlaneGeometry(length,9.55),new T.MeshBasicMaterial({map:reflection}));
 glazing.rotation.y=pi/2;glazing.position.set(face+.024,10.39,cz);scene.add(glazing);
 for(let j=0;j<=panels;j++)box(face+.142,10.36,cz+length*(j/panels-.5),.036,9.61,.047,slate,0,false);
 for(let h of [5.63,8.36,11.78,15.05])box(face+.17,h,cz,.07,.43,length,plaster,0,false);
 seed=oldSeed;
})();
