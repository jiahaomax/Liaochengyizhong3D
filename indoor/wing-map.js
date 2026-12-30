/* 正北朝上。静态分区只在进入或换层时绘制，移动时只更新当前位置和朝向。
   图和点击共用同一比例，所有楼层沿用包含外伸门厅的楼体范围。 */
const wingMapCache=new WeakMap();
const wingMapFrame={width:240,padding:12,header:27};
const indoorHeadings=['北','东北','东','东南','南','西南','西','西北'];
function indoorFacing(yaw){
 const index=Math.round(yaw*4/Math.PI);
 return '朝'+indoorHeadings[(index%8+8)%8]
}

// 根据脚下高度定位，转身和后退不会改变平台上的提示。平面取距离最近的一层，
// 两层正中统一看下层，避免浮点舍入把不同的半层平台分配到不同侧。
function stairPosition(plan,nav,x,z,h){
 if(!nav.data.stair||h<nav.floors[0]||z>=nav.data.hall[0])return null;
 const zone=indoorZoneAt(plan,nav.floor(h),x,z);
 if(zone?.kind!=='stairs')return null;
 const level=(h-nav.floors[0])/nav.data.level,half=Math.round(level*2)/2;
 const exact=Math.abs(level-half)<1e-7?half:level;
 const lower=Math.floor(exact),progress=exact-lower,i=progress>.5?lower+1:lower;
 const low=(lower+1)+'F',high=(lower+2)+'F';
 const part=progress===0?'梯口':progress===.5?'半层平台':progress<.5?'下半段':'上半段';
 // 前平台和半层平台的上行侧相反。方向沿用清单中的双跑楼梯，不能套到其他建筑。
 const guide=progress===0?[lower>0?'西侧下 '+lower+'F':'',lower+1<nav.floors.length?'东侧上 '+high:''].filter(Boolean).join(' · '):
  progress===.5?'西侧上 '+high+' · 东侧下 '+low:
  progress<.5?'向北上平台 · 向南下 '+low:'向南上 '+high+' · 向北下平台';
 return {i,lower,progress,part,guide,name:zone.label+' '+(progress?low+'–'+high:low)}
}

function indoorPosition(data,i,x,z,yaw){
 const zone=indoorZoneAt(data,i,x,z);
 let place=zone?.label||'入口';
 if(zone?.kind==='room'){
  // 只按图中同排已开放的教室从西向东计数，避开待核隔间，不推测班号。
  const [west,north]=zone.rect;
  let ordinal=1;
  for(const other of data.zones){
   if(other.kind==='room'&&other.rect[1]===north&&other.rect[0]<west&&other.floors.includes(i))ordinal++
  }
  const row=data.id==='zhuimeng'?'':north===0?'北排 · ':'南排 · ';
  place=row+'西起第 '+ordinal+' 间教室'
 }
 return {zone,place,facing:indoorFacing(yaw)}
}

function drawWingMap(canvas,data,i,x,z,yaw,here=indoorPosition(data,i,x,z,yaw)){
 let plan=wingMapCache.get(canvas);
 if(!plan||plan.data!==data||plan.i!==i){
  plan=makeWingMap(data,i);
  wingMapCache.set(canvas,plan);
  canvas.width=plan.base.width;canvas.height=plan.base.height;
  canvas.style.width=wingMapFrame.width+'px';canvas.style.maxWidth='100%';canvas.style.height='auto'
 }
 const {base,left,top,scale,point,halls,font}=plan,c=canvas.getContext('2d');
 // 台阶在图外。跨过门槛前把标记投到门边，留出完整箭头和顶栏的空间。
 const {padding:pad,header}=wingMapFrame;
 const px=Math.max(pad,Math.min(base.width/2-pad,left+x*scale));
 const py=Math.max(header,Math.min(base.height/2-pad,top+z*scale));
 c.drawImage(base,0,0);
 c.save();c.scale(2,2);
 // 房间太小，当前位置的文字移到顶栏，底色标明所在格。
 c.font='600 11px '+font;c.textBaseline='middle';
 const stair=here.stair;
 c.textAlign='left';c.fillStyle='#fff6df';c.fillText(here.place,45,10,stair?.progress?70:137);
 c.textAlign='right';c.fillStyle='#ffda84';c.fillText(here.facing,228,10);
 if(stair?.progress){
  // 高度刻度与行走位置一起重绘，楼层底图仍然复用。中点代表折返平台。
  c.font='600 10px '+font;
  c.fillText((stair.lower+1)+'F',132,10);
  c.textAlign='left';c.fillText((stair.lower+2)+'F',172,10);
  const x=137+30*stair.progress;
  c.fillStyle='#769d92';c.fillRect(137,9,30,2);c.fillRect(151.5,7,1,6);
  c.fillStyle='#ffda84';c.fillRect(137,9,x-137,2);
  c.beginPath();c.arc(x,10,3.5,0,Math.PI*2);c.fill()
 }
 const zone=here.zone;
 if(zone&&zone.kind!=='hall'&&zone.kind!=='link'&&zone.kind!=='court'){
  const [a,b,d,e]=zone.rect;
  c.fillStyle='#ffd57d';
  c.fillRect(left+a*scale+.65,top+b*scale+.65,(d-a)*scale-1.3,(e-b)*scale-1.3)
 }
 // 南廊纵深只有几个像素。人走到中央时，文字让到一旁。
 c.font='600 10px '+font;c.textAlign='center';
 for(const {cx,cy,text,w} of halls){
  const half=text.length*5+3,near=Math.abs(py-cy)<16&&Math.abs(px-cx)<half+10;
  const tx=near&&w>half*4+20?cx+(px<cx?1:-1)*w*.28:cx;
  c.fillStyle='#77b6a8';
  c.beginPath();c.roundRect(tx-half,cy-6.5,half*2,13,5);c.fill();
  c.fillStyle='#0b2926';c.fillText(text,tx,cy+.5)
 }
 c.translate(px,py);
 c.rotate(yaw);
 c.fillStyle='#092d2b';c.strokeStyle='#fff9e8';c.lineJoin='round';c.lineWidth=1.25;
 c.beginPath();c.moveTo(0,-10.5);c.arc(0,0,5,-.49,Math.PI+.49);c.closePath();
 c.fill();c.stroke();
 c.fillStyle='#ffc44b';c.beginPath();c.arc(0,0,2.8,0,2*Math.PI);c.fill();
 c.restore();
 return point
}

function makeWingMap(data,i){
 const {width:w,padding:pad,header}=wingMapFrame;
 let west=0,north=0,[east,south]=data.size;
 for(const {rect:[a,b,d,e]} of data.zones){
  west=Math.min(west,a);north=Math.min(north,b);
  east=Math.max(east,d);south=Math.max(south,e)
 }
 const scale=(w-2*pad)/(east-west),left=pad-west*scale,top=header-north*scale;
 const h=Math.ceil(top+south*scale+pad);
 const base=document.createElement('canvas');
 base.width=w*2;base.height=h*2;
 const c=base.getContext('2d'),ink='#123b36',paper='#fff6df';
 c.scale(2,2);c.fillStyle=ink;c.fillRect(0,0,w,h);
 c.textAlign='center';c.textBaseline='middle';
 const font='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
 c.font='600 10px '+font;
 c.fillStyle='#c3ded3';c.fillText('北',28,10);
 c.beginPath();c.moveTo(16,4);c.lineTo(20,15);c.lineTo(16,12);c.lineTo(12,15);c.fill();
 c.fillStyle='#48706a';c.fillRect(38,5,1,10);

 const colors={room:paper,lobby:'#bcdecd',hall:'#77b6a8',link:'#77b6a8',
  wc:'#c0e0e8',lift:'#c0e0e8',stairs:'#eed39a',wash:'#c0e0e8',exam:'#e0eee6',unknown:'#44645f',court:'#0c2a28'};
 const names={room:'教室',wc:'厕所',lift:'电梯',unknown:'待核'};
 const halls=[],zones=data.zones.filter(r=>!r.floors||r.floors.includes(i));
 // 天井先铺底，走廊同色相接，最后画房间与门厅的分隔。
 const order={court:0,hall:1,link:1};
 zones.sort((a,b)=>(order[a.kind]??2)-(order[b.kind]??2));
 for(const {rect:[a,b,d,e],kind,label=''} of zones){
  const X=left+scale*a,Y=top+scale*b,W=(d-a)*scale,H=(e-b)*scale;
  const cx=X+W/2,cy=Y+H/2,gap=kind in order?0:.65;
  const outside=kind==='court'&&label==='室外';
  c.fillStyle=outside?'#345350':colors[kind];
  c.fillRect(X+gap,Y+gap,W-2*gap,H-2*gap);
  if(kind==='court'&&!outside){
   c.strokeStyle='#71988b';c.lineWidth=.75;c.setLineDash([2.5,2.5]);
   c.strokeRect(X+2,Y+2,W-4,H-4);c.setLineDash([])
  }
  // 门厅和室外通道只在首层。西侧通道拐角沿用横段的标签。
  let text=names[kind]||label;
  if(kind==='lobby'&&label.endsWith('门厅'))text='门厅';
  if(kind==='link'&&label.endsWith('通道')&&W<23)continue;
  if(!text)continue;
  if(kind==='hall'&&W>text.length*10+8){
   halls.push({cx,cy,text,w:W});continue
  }
  const vertical=W<23&&H>=21;
  const size=Math.min(vertical?10:11,Math.floor(((vertical?H:W)-3)/text.length));
  if(size<9||vertical&&W<10||!vertical&&H<10)continue;
  c.fillStyle=kind==='court'||kind==='unknown'?'#e4f1e8':ink;
  c.font='600 '+size+'px '+font;
  if(vertical){
   for(let j=0;j<text.length;j++)c.fillText(text[j],cx,cy+(j-(text.length-1)/2)*size+.5)
  }else c.fillText(text,cx,cy+.5)
 }
 if(i===0)for(const [x,z,angle,radius] of data.doors||[]){
  const span=scale*radius;
  c.save();c.translate(left+x*scale,top+z*scale);c.rotate(-angle);
  c.fillStyle='#f9dc94';c.fillRect(-span,-1,span*2,2);
  c.beginPath();c.moveTo(-span,-2);c.lineTo(0,-5);c.lineTo(span,-2);c.fill();
  c.restore()
 }
 return {data,i,base,left,top,scale,halls,font,point:(tx,tz)=>[(tx*w-left)/scale,(tz*h-top)/scale]}
}

/* 筑梦楼沿用其独立的双面走廊、楼梯和卫生间定义，按已有清单投影到平面图。
   同一楼层的目的地总是使用该层的碰撞表复核。 */
function indoorPlan(data){
 if(data.zones)return data;
 const [w,d]=data.size,[n,s]=data.hall;
 const kinds={classroom:['room','教室'],computerExam:['exam','机考'],men:['wash','男厕'],
  women:['wash','女厕'],unknown:['unknown','待核'],lobby:['lobby','南门厅'],stairs:['stairs','楼梯']};
 const zones=data.rooms.map(([i,a,c,row,type])=>{
  const [kind,label]=kinds[type];
  const name=kind==='stairs'?((a+c)/2<w/2?'西梯':'东梯'):label;
  return {kind,label:name,rect:row==='N'?[a,0,c,n]:[a,s,c,d],row,floors:[i]}
 });
 zones.push({kind:'hall',label:'东西走廊',rect:[.5,n,w-.5,s],floors:[0,1,2,3]});
 const mid=(n+s)/2;
 return {id:'zhumeng',size:data.size,zones,doors:[[0,mid,-Math.PI/2,.85],[w,mid,Math.PI/2,.85],[w/2,d,0,1.44]]}
}

function indoorZoneAt(plan,i,u,v){
 return plan.zones.find(({floors,rect:[a,b,c,d]})=>
   floors.includes(i)&&u>=a&&u<c&&v>=b&&v<d)
}

// 以 10 × 8 米的教室模板为基准。后排桌沿和门把手之间取中点，
// 正对课桌间的过道，右移可直接穿过后门。北侧教室旋转半周。
function classroomView({rect:[a,b,c,d],row}){
 const s=row==='S'?1:-1;
 return {x:(s>0?a:c)+s*(c-a)*8.71/10,z:(s>0?b:d)+s*(d-b)*5.02/8,
  yaw:-s*Math.PI/2,pitch:-.075}
}

// 卫生间和电梯只开放至走廊。沿走廊向西退开，从侧面看清门和门牌。
// 地图展开时，将门牌投到面板旁的空白处。仅在点选时调整视角。
function facilityView(plan,i,{kind,rect:[a,,c,d]},frame){
 const offset=3.4,back=2.68,x=(a+c)/2-offset,z=d+back;
 const note=kind==='wc'?'卫生间外 · 隔间待核':'电梯外 · 点楼层按钮换层';
 const sign=plan.signs?.find(s=>s.floor===i+1&&s.kind===kind&&s.x>=a&&s.x<c);
 if(!frame||!sign)return {x,z,yaw:Math.atan2(offset,back),pitch:0,note};
 const {width,height,covered,fov}=frame;
 const gap=Math.min((width-covered)/2,(width>height ? .16 : .07)*height);
 const tx=Math.max(width/2,covered+gap);
 // 窄横屏右上角还有天气按钮。
 const ty=width>height&&covered>width*.65 ? .38 : .28;
 const tan=Math.tan(fov*Math.PI/360);
 const right=(2*tx-width)/height*tan,up=(1-2*ty)*tan;
 // 由门牌相对眼睛的高度和目标屏幕射线反求偏航、俯仰。
 const dx=sign.x-x,dz=z-sign.z,dy=sign.y-(plan.base+i*plan.level+1.64);
 const range=Math.hypot(dx,dz);
 const depth=Math.hypot(range,dy)/Math.hypot(1,right,up);
 const turn=Math.asin(Math.min(1,depth*right/range));
 const yaw=Math.atan2(dx,dz)-turn;
 const pitch=Math.atan2(dy,range*Math.cos(turn))-Math.atan(up);
 return {x,z,yaw,pitch,note}
}

function mapDestination(plan,i,u,v,frame){
 const region=indoorZoneAt(plan,i,u,v);
 if(!region)return {note:'请点选图内的教室或走廊'};
 const {rect:[a,b,c,d],kind,row}=region;
 if(kind==='room'||kind==='exam')return classroomView(region);
 if(kind==='wc'||kind==='lift')return facilityView(plan,i,region,frame);
 const inset=(s,lo,hi)=>Math.max(lo+.96,Math.min(hi-.96,s));
 let x=inset(u,a,c),z=inset(v,b,d),yaw=x>plan.size[0]/2?-Math.PI/2:Math.PI/2,pitch=-.064;
 if(kind==='stairs'){
  x=c-(i===3?6.3:3.7);z=d+1.65;yaw=0;pitch=i===3?-.22:.13
 }else if(kind==='wash'){
  x=c-1.90;z=d-1.55;yaw=0;pitch=-.104
 }else if(kind==='unknown'){
  return {note:'用途待核，暂不开放定位'}
 }else if(kind==='court'){
  return {note:region.label==='天井'?'请从室外大道进入天井':'请回到室外步行进入'}
 }else if(kind==='lobby'){
  if(row==='S'){x=(a+c)/2;z=d-1.45;yaw=0}
  else yaw=Math.PI
 }else if(kind==='link')yaw=z<20.3?Math.PI:0;
 return {x,z,yaw,pitch}
}

/* 楼层按钮只在上下层分区相符且能落脚时保持原视角。
   楼梯沿用地图的梯口机位，跨越天井或用途变化时退回最近的走廊。 */
function floorDestination(plan,nav,i,x,z,foot,kit){
 const h=nav.floors[i];
 if(h==null||h===foot)return null;
 const from=indoorZoneAt(plan,nav.floor(foot),x,z),to=indoorZoneAt(plan,i,x,z);
 if(to?.kind==='stairs')return mapDestination(plan,i,x,z);
 if(from&&from.kind===to?.kind&&['room','hall','link','lobby','exam'].includes(to.kind)
    &&nav.height(x,z,h,kit)===h)return {x,z};
 let nearest,dist=Infinity;
 for(const {kind,rect:[a,b,c,d],floors} of plan.zones){
  if(kind!=='hall'||!floors.includes(i))continue;
  const u=Math.max(a+1,Math.min(c-1,x)),v=(b+d)/2;
  const delta=Math.hypot(x-u,z-v);
  if(delta>=dist||nav.height(u,v,h,kit)!==h)continue;
  nearest=mapDestination(plan,i,u,v);dist=delta
 }
 return nearest||{note:'本层暂无可用落脚点'}
}

/* 在空教室里打开陈设时，脚下可能正是课桌。只在原教室内沿家具边缘
   找近处空位，移动前逐段检查门扇和墙体。其他分区保留原地提示。 */
function classroomClearance(plan,nav,x,z,h){
 const i=nav.floor(h),room=indoorZoneAt(plan,i,x,z);
 if(room?.kind!=='room'||nav.floors[i]!==h||nav.height(x,z,h,false)!==h||
    nav.height(x,z,h,true)!==-1)return null;
 let dest=null,limit=1.25;
 function consider(u,v){
  const distance=Math.hypot(x-u,z-v);
  if(distance>=limit||indoorZoneAt(plan,i,u,v)!==room)return;
  if(nav.passable(u,v,i,true,.22)!==h||nav.height(u,v,h,true)!==h)return;
  const steps=Math.ceil(distance/.1);
  for(let j=1;j<steps;j++){
   if(nav.height(x+(u-x)*j/steps,z+(v-z)*j/steps,h,false)!==h)return
  }
  dest={x:u,z:v};limit=distance
 }
 for(const [a,b,c,d,extra] of nav.blocks[i]){
  if(!extra||x<a-.22||x>c+.22||z<b-.22||z>d+.22)continue;
  consider(a-.32,z);consider(c+.32,z);
  consider(x,b-.32);consider(x,d+.32)
  // 窗边和门边有时两面受阻，尝试向斜侧退一步。
  if(!dest)for(const u of [a-.32,c+.32])for(const v of [z-.32,z+.32])consider(u,v)
 }
 return dest
}
