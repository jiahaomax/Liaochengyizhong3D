/* 行知与追梦的长翼、圆梦楼南翼。校友记得教室在北、走廊在南。
   03:44 的航拍可核对追梦楼开口和行知楼蓝顶。柱距、门窗、护栏和班牌为推定，
   详见 docs/evidence/classroom.md。追梦、圆梦两楼加载 Blender 模型后隐藏此处简模。 */
function southCorridorBlock(id){
 if(!['xWing','chase','yuanS'].includes(id))return academicBlock(id);
 const [west,eastEnd,,south,levels,style,sides]=sitePlan[id];
 const xingzhi=id==='xWing',yuan=id==='yuanS',floor=3.82;
 const [cx,,width]=dimension(id);
 // 通用窗格按南、北、东、西的顺序选色。替换第一面时保持其余建筑和植被的随机序列。
 const oldBays=Math.max(1,Math.floor((width-.8)/(style===1?3.4:3.68)));
 for(let i=0;i<oldBays*levels;i++)rnd();
 const height=building(...dimension(id),levels,style,sides.replace('s',''));
 // 追梦楼、圆梦楼南廊的梁板、柱子和栏板仍由 teachingCourts 中的 openGallery 生成。
 const center=xingzhi?cx:yuan?-40.68:45.5,span=xingzhi?width-.96:yuan?43.5:45.32;
 const rooms=yuan?4:5,bay=span/rooms,left=center-span*.5;
 const frame=0x456866,door=0x82988e,band=0xb1bfb5;
 const pane=[0x526f72,0x607d7a,0x6d8380,0x495c5e];

 function roomFace(x,y,i){
  // 门套与窗格都放在真正的外墙上，错开墙脚。正面可透过柱距看到前后两道门。
  const atLink=xingzhi&&y>0&&x-bay*.5<eastLink.endEast;
  function panel(u,h,z,w,H,d,color,againstWall=false){
   if(xingzhi&&againstWall){
    const front=z+d*.5;
    d=front+.004;z=front-d*.5
   }
   box(x+u,y+h,south+z,w,H,d,color,0,false)
  }
  for(let sign of [-1,1]){
   // 西端第一扇示意门会跨过玻璃转角或落到折廊屋面，接缝处只保留墙体。
   if(!atLink||sign>0){
    const u=sign*(bay*.5-1.21),handle=u-.318*sign;
    panel(u,1.36,.142,1.105,2.48,.105,frame,true);
    panel(u,1.224,.207,.964,2.18,.05,door);
    panel(u,2.426,.209,.96,.216,.042,0x495c5e);
    panel(u,1.756,.236,.587,.633,.017,frame);
    panel(u,1.756,.252,.5,.541,.022,0x475e68);
    panel(u,.286,.241,.954,.23,.024,0x647478);
    panel(handle,1.14,.261,.06,.173,xingzhi?.065:.046,0xb2b9b0);
    panel(handle+.049*sign,1.16,.301,.16,.035,.04,slate)
   }

   const w=bay*.5-2.31,c=sign*(w*.5+.216);
   panel(c,1.979,.068,w+.15,1.59,.112,frame,true);
   panel(c,1.979,.131,w,1.45,.046,pane[(i+(sign>0?1:0))%4]);
   for(let k of [-1,1])panel(c+k*w*.218,1.979,.164,.064,1.45,.045,frame);
   panel(c,2.31,.169,w,.063,.048,frame);
   panel(c,1.171,.142,w+.2,.073,.238,plaster,true)
  }
  // 门旁电子班牌不写班级、姓名和具体课表。
  if(!atLink){
   panel(-bay*.5+.345,1.74,.135,.432,.324,.077,0x364b52,true);
   panel(-bay*.5+.345,1.74,.181,.383,.281,.024,0x475e68);
   panel(-bay*.5+.345,1.839,.199,.369,.043,.013,0x78aaaa)
  }
  panel(0,3.61,.854,1.28,.083,.242,trim);
  panel(0,3.545,.854,1.13,.055,.174,0xfff4df)
 }

 function xingzhiGallery(){
  // glassLink 的外壳自梁底至屋面占去首跨西段。只处理外轮廓，不推定室内连通层。
  const {endEast:edge,soffit,deck}=eastLink;
  const run=bay*.5,z=south+1.79,colWidth=j=>j%2?.73:1.01;
  const sillTop=floor+.176,sideStart=sitePlan.xFront[3];
  // 二层板仍在梁下。矮墙只做到梁底，西端收至相邻的平顶楼。
  const lowY=(soffit+sillTop)/2,lowH=soffit-sillTop;
  box((left+edge)/2,lowY,z,edge-left,lowH,.207,white);
  box(west+.11,lowY,(sideStart+z)/2,.225,lowH,z-sideStart+.008,white);
  // 玻璃与首跨的交缝处共用一条竖框，承接被截短的横梁和栏杆。
  const railTop=floor*(levels-1)+1.35;
  box(edge+.08,(railTop+sillTop)/2,z,.22,railTop-sillTop,.43,plaster);
  for(let j=0;j<=rooms*2;j++){
   const x=left+run*j,w=colWidth(j);
   if(j===0){
    box(x,soffit*.5,z,w,soffit,.479,white);
    box(x,(height+deck)*.5,z,w,height-deck,.479,white)
   }else box(x,height*.5,z,w,height,.479,white);
   box(x,.483,z,w+.063,.774,.535,trim);
   forbid(x,z,w+.063,.535);
   if(j>0&&j%4===0){
    // 落水管避开外挑的楼板线脚，背后卡箍固定到廊柱。
    box(x,height*.5,z+.44,.102,height,.126,0xb4b3aa);
    box(x,height-.01,z+.33,.102,.124,.325,0xb4b3aa);
    for(let i=0;i<levels;i++)box(x,i*floor+1.029,z+.37,.142,.084,.29,slate,0,false)
   }
   for(let i=1;i<levels&&j<rooms*2;i++){
    const a=j?x+w*.5:edge,b=x+run-colWidth(j+1)*.5;
    const y=i*floor,mid=(a+b)*.5,opening=b-a+.008;
    box(mid,y+.609,z,opening,.91,.207,white);
    box(mid,y+1.074,z,opening,.076,.282,trim);
    box(mid,y+1.317,z,opening,.062,.071,frame);
    for(let k=-2;k<=2;k++)box(mid+k*opening/5,y+1.197,z,.04,.226,.047,slate,0,false)
   }
  }
  for(let i=1;i<=levels;i++){
   const y=i*floor;
   const start=y>soffit&&y<deck?edge:west;
   const mid=(start+eastEnd)/2,length=eastEnd-start;
   box(mid,y,south+1.025,length+.028,.352,2.146,plaster);
   box(mid,y-.142,z+.096,length+.083,.486,.456,white);
   box(mid,y+.103,z+.327,length+.105,.083,.089,trim,0,false);
   if(i===levels)continue;
   box(eastEnd-.128,y+.619,(south+z)/2,.225,.913,z-south+.008,white);
   box(eastEnd-.128,y+1.206,(south+z)/2,.114,.284,z-south+.008,frame)
  }
 }

 approx(()=>{
  if(xingzhi)xingzhiGallery();
  if(xingzhi)box(center,.069,south+1.023,width,.138,2.12,stone,0,false);
  else pad(center,south+1.023,span+.74,2.12,stone,.138);
  for(let i=0;i<levels;i++){
   const y=i*floor;
   const cut=xingzhi&&i>0?eastLink.endEast-left:0;
   box(center+cut/2,y+.633,south+(xingzhi?.060:.076),span-cut,1.007,xingzhi?.13:.098,band,0,false);
   box(center+cut/2,y+1.102,south+.122,span-cut,.061,.039,frame,0,false);
   const headCut=i===levels-1?0:cut;
   box(center+headCut/2,y+3.363,south+(xingzhi?.086:.103),span-headCut,.57,xingzhi?.182:.148,0xd0d1c8,0,false);
   for(let j=0;j<rooms;j++)roomFace(left+(j+.5)*bay,y,i*rooms+j)
  }
 });
 return height
}
