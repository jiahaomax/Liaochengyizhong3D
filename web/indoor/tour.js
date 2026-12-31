/* 三座教学楼共享相机、输入、楼层选择及碰撞。校方考场图只给出相对位置。 */
const Zhu=(()=>{
 const names={zhumeng:'筑梦楼',zhuimeng:'追梦楼',yuanmeng:'圆梦楼'};
 // 只用房间中心选定教室。落点和朝向与点击平面图一致。
 const classrooms={
  classroom:['zhumeng',2,30.5,15.3],
  chaseclass:['zhuimeng',1,17.2,5.15],
  yuanclass:['yuanmeng',2,19.15,25.04]
 };
 const routes={
  ...classrooms,
  corridor:['zhumeng',0,68.1,9.65,20,9.65,-.038],
  stairs:['zhumeng',0,41.85,9.96,40.4,3.68,.13],
  washroom:['zhumeng',2,68.60,6.45,68.44,2.35,-.104,true],
  lobby:['zhumeng',0,35.5,17.95,35.5,6.7,-.018],
  chaseinside:['zhuimeng',0,4.18,1.67,9.75,11.95,-.038],
  chasecorridor:['zhuimeng',0,11.44,12.56,39.65,11.78,-.057],
  yuaninside:['yuanmeng',0,54.14,1.67,47.43,11.76,-.038],
  yuannorth:['yuanmeng',0,31.03,11.27,12.75,11.9,-.047],
  yuansouth:['yuanmeng',1,39.08,31.74,23.58,32.24,-.055],
  yuancourt:['yuanmeng',2,47.68,15.61,25,17.94,-.215]
 };
 const roomName={classroom:'教室',unknown:'用途待核',men:'男卫生间',women:'女卫生间',computerExam:'机考考场区域',lobby:'南门厅',stairs:'楼梯间',hall:'东西走廊'};
 const buildings={},failed=new Set();
 let current,pending,foot=0,kit=false,mapPoint,entry,drawnPlan,drawnFloor,drawnX,drawnZ,drawnYaw,drawnOpen,drawnFoot;
 let planSummary,planHint;
 const inView=()=>mode==='walk'&&!!current&&foot>.04;
 // 临时提示借用平面图标题行，不把窄屏上的面板向下撑到摇杆上。
 let notice,timer;
 function indoorNotice(message=''){
  if(!notice)return;
  clearTimeout(timer);
  setHidden(planSummary,!!message);
  setText(notice,message);
  if(message)timer=setTimeout(indoorNotice,2400)
 }
 function reset(){
  indoorNotice();
  current=null;foot=0;kit=false;pending=null
 }
 function setKit(value){
  if(!current)return;
  const {nav,ox,oz,plan}=current,x=pos.x-ox,z=pos.z-oz;
  indoorNotice();
  if(value&&nav.height(x,z,foot,true)===-1){
   const dest=plan&&classroomClearance(plan,nav,x,z,foot);
   if(!dest){indoorNotice('请到过道再开启陈设');return}
   stopInput();
   pos.x=ox+dest.x;pos.z=oz+dest.z;
   indoorNotice('已移至空位并开启陈设')
  }
  kit=value;changed=true
 }
 function land(b,i,x,z,yaw,pitch,fit){
  const h=b.nav.floors[i];
  if(b.nav.height(x,z,h,fit)!==h){toast('这里暂时无法落脚');return}
  indoorNotice();
  pending=null;switchList(false);stopInput();closeMenus();animated=null;
  lens=0;selected=-1;study=null;atHome=false;mode='walk';
  current=b;foot=h;kit=fit;
  pos.set(b.ox+x,h+1.64,b.oz+z);
  camPitch=pitch;camYaw=yaw;ui();paintPlan()
 }
 function go(key){
  if(key==='east'){
   jump(24,true);
   if(!$('#radar').classList.contains('mini'))$('#minimap').click();
   return true
  }
  if(!Object.hasOwn(routes,key))return false;
  const [id,i,x,z,tx,tz,pitch,fit=false]=routes[key],b=buildings[id];
  if(b&&Object.hasOwn(classrooms,key)){
   const room=b.plan&&indoorZoneAt(b.plan,i,x,z);
   if(room?.kind!=='room'){toast('这间教室的位置还需核对');return true}
   const view=classroomView(room);
   land(b,i,view.x,view.z,view.yaw,view.pitch,true)
  }else if(b)land(b,i,x,z,Math.atan2(tx-x,z-tz),pitch,fit);
  else if(failed.has(id))toast(names[id]+'暂时无法加载');
  else{pending=key;closeMenus();toast('正在加载'+names[id])}
  return true
 }
 function switchFloor(i){
  if(!inView()||!current.plan)return;
  const {nav,plan,ox,oz}=current;
  const dest=floorDestination(plan,nav,i,pos.x-ox,pos.z-oz,foot,kit);
  if(!dest)return;
  if(dest.note){indoorNotice(dest.note);return}
  land(current,i,dest.x,dest.z,dest.yaw??camYaw,dest.pitch??camPitch,kit)
 }
 // 收起时预先准备本层尺寸，防止刚展开沿用浏览器的默认画布或上一栋楼的比例。
 function currentStair(){
  if(current?.id!=='zhumeng'||!current.plan)return null;
  return stairPosition(current.plan,current.nav,pos.x-current.ox,pos.z-current.oz,foot)
 }
 function paintPlan(stair=currentStair()){
  if(!inView()||!current.plan)return;
  const {plan,nav,ox,oz}=current,i=stair?.i??nav.floor(foot);
  const open=$('#floorPlan').open,newLayer=drawnPlan!==plan||drawnFloor!==i;
  if(!newLayer&&drawnOpen===open&&drawnX===pos.x&&drawnZ===pos.z&&drawnYaw===camYaw&&drawnFoot===foot)return;
  const x=pos.x-ox,z=pos.z-oz,here=indoorPosition(plan,i,x,z,camYaw);
  if(stair){
   here.stair=stair;
   here.place+=' · '+stair.part
  }
  const status=here.place+' · '+here.facing;
  setText($('#planFloor'),(i+1)+'F 平面');
  setText(planSummary,stair?stair.guide:open?planHint:status);
  const canvas=$('#wingMap'),label='第 '+(i+1)+' 层示意图，'+status+'，金色圆点表示当前位置';
  if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label);
  if(open||newLayer)mapPoint=drawWingMap(canvas,plan,i,x,z,camYaw,here);
  drawnPlan=plan;drawnFloor=i;drawnX=pos.x;drawnZ=pos.z;drawnYaw=camYaw;drawnOpen=open;drawnFoot=foot
 }
 function chooseZone(e){
  if(!inView()||!current.plan)return;
  paintPlan();
  const rect=e.target.getBoundingClientRect(),i=drawnFloor;
  const [u,v]=mapPoint((e.clientX-rect.x)/rect.width,(e.clientY-rect.y)/rect.height);
  const covered=Math.max(rect.right,$('#inside').getBoundingClientRect().right)-$('#world').getBoundingClientRect().left;
  const {x,z,yaw,pitch,note}=mapDestination(current.plan,i,u,v,{width:ow,height:oh,covered,fov});
  if(x!=null)land(current,i,x,z,yaw,pitch,kit);
  if(note)indoorNotice(note)
 }
 // 只有本栋门洞可以替代校园的室外边界。模型缺失时保留该楼原有碰撞。
 function step(x,z){
  const before=inView();
  let b=current,h=null;
  if(b)h=b.nav.height(x-b.ox,z-b.oz,foot,kit);
  else for(const item of Object.values(buildings)){
   const t=item.nav.height(x-item.ox,z-item.oz,0,false);
   if(t!=null){b=item;h=t;break}
  }
  if(h===null){
   if((b?.id==='zhumeng'&&foot>.28)||!allowed(x,z)||wallCollision(x,z))return;
   current=null;foot=0;kit=false
  }else if(h<0)return;
  else{current=b;foot=h}
  let eye;
  if(!current)eye=1.74+cornerStepHeight(x,z);
  else if(current.id==='zhumeng')eye=foot+1.74-.10*Math.min(1,foot);
  else{
   const {nav,ox,oz}=current;
   const t=nav.entranceMix(x-ox,z-oz,foot);
   eye=foot+1.64;
   if(t<1)eye+=(1-t)*(1.74+cornerStepHeight(x,z)-eye)
  }
  pos.set(x,eye,z);
  if(before!==inView()){indoorNotice();ui()}
 }
 // 与 step 使用同一层碰撞，但探查镜头时不移动角色，也不改变当前楼层。
 function cameraReach(dx,dz){
  const n=Math.ceil(Math.hypot(dx,dz)/.13);
  let h=foot;
  for(let i=1;i<=n;i++){
   const x=pos.x+dx*i/n,z=pos.z+dz*i/n;
   const next=current?current.nav.height(x-current.ox,z-current.oz,h,kit):null;
   if(next===null){
    if(!allowed(x,z)||wallCollision(x,z))return (i-1)/n
   }else if(next<0)return (i-1)/n;
   else h=next
  }
  return 1
 }
 function floorY(){
  if(current)return foot;
  const {x,z}=pos;
  const step=cornerStepHeight(x,z);
  if(step>0)return step+.002;
  let top=inside(x,z,campus)?.002:inside(x,z,westLanding)?-.003:-.08;
  for(const p of pavingSurfaces){
   if(p.y<=top)continue;
   const dx=x-p.x,dz=z-p.z;
   if(Math.abs(dx*p.co-dz*p.si)<=p.u&&Math.abs(dx*p.si+dz*p.co)<=p.v)top=p.y
  }
  return top
 }
 function nearest(){
  let score=Infinity,choice;
  for(const b of Object.values(buildings)){
   const {id,ox,oz,model}=b;
   const doors=model.data.doors||[[0,9.65],[71,9.65],[35.5,19.3]];
   for(const [x,z] of doors){
    const dx=ox+x-pos.x,dz=oz+z-pos.z,dist=Math.hypot(dx,dz);
    if(dist>(id==='zhumeng'?19:16))continue;
    const behind=dx*Math.sin(camYaw)-dz*Math.cos(camYaw);
    const cost=dist-.64*behind;
    if(cost<score){score=cost;choice=b}
   }
  }
  return choice
 }
 function setHidden(el,hidden){
  if(el.hidden!==hidden)el.hidden=hidden
 }
 function setPressed(el,pressed){
  const value=String(pressed);
  if(el.getAttribute('aria-pressed')!==value)el.setAttribute('aria-pressed',value)
 }
 function setText(el,text){
  if(el.textContent!==text)el.textContent=text
 }
 function update(){
  const active=inView(),room=active?current.model.roomAt(pos):null;
  for(const b of Object.values(buildings))b.model.update(pos,active&&b===current,kit,foot,active?camera:null,room);
  entry=!active&&mode==='walk'?nearest():null;
  setHidden($('#inside'),!active);
  setHidden($('#entry'),!entry);
  if(entry)setText($('#entryName'),'走进'+names[entry.id]);
  setHidden($('#radar'),active||!['walk','fly'].includes(mode));
  document.body.classList.toggle('indoors',active);
  if(!active)return;
  const {id,nav,ox,oz}=current,stair=currentStair(),i=stair?.i??nav.floor(foot),x=pos.x-ox,z=pos.z-oz;
  const wing=id!=='zhumeng';
  const region=wing?nav.zone(x,z,i):null;
  const name=stair?stair.name:wing?(region?.label||'入口'):
   x<0?'西门':x>71?'东门':z>19.3?'南门':roomName[nav.room(x,z,foot)];
  const title=names[id]+' · '+name;
  setText($('#roomName'),title);
  const evidence=stair?stair.part+' · '+indoorFacing(camYaw)+' · 楼梯走向示意':
   wing?(region?.kind==='room'?'按考场推定教室 · 门位与尺寸估算':
   region?.kind==='hall'?'分区据考场图 · 门位及外观示意':'通道位置推定 · 尺寸估算'):
   (i<2?'一二层隔间待核':'按校方考场图推定分区')+' · 尺寸为估算';
  setText($('#roomSource'),evidence);
  setPressed($('#kit'),kit);
  setText($('#kit'),kit?'陈设示意 · 开':'陈设示意 · 关');
  setText($('#placeName'),'地点导航');
  setHidden($('#floorPlan'),!current.plan);
  paintPlan(stair);
  document.querySelectorAll('[data-floor]').forEach(el=>setPressed(el,Number(el.dataset.floor)===i))
 }
 function init(){
  $('#entry').onclick=()=>{
   if(!entry)return;
   if(entry.id!=='zhumeng'){
    const key=entry.id==='zhuimeng'?'chaseinside':'yuaninside';
    go(key);history.replaceState(null,'','#'+key);return
   }
   if(pos.z>=entry.oz+19.3){go('lobby');return}
   const west=pos.x<entry.ox;go('corridor');
   if(west){pos.x=entry.ox+2.9;camYaw=pi*.5}
  };
  $('#kit').onclick=()=>setKit(!kit);
  $('#exitBuilding').onclick=()=>{
   const [outside,key]={zhumeng:[24,'east'],zhuimeng:[9,'chase'],yuanmeng:[8,'yuan']}[current.id];
   jump(outside,true);history.replaceState(null,'','#'+key)
  };
  planSummary=$('#planSummary');planHint=planSummary.textContent;notice=$('#planStatus');
  $('#floorPlan').open=!matchMedia('(max-height:580px),(max-width:640px)').matches;
  $('#floorPlan').ontoggle=()=>{paintPlan();changed=true};
  $('#wingMap').onclick=chooseZone;
  document.querySelectorAll('[data-floor]').forEach(el=>el.onclick=()=>switchFloor(Number(el.dataset.floor)));
  document.querySelectorAll('[data-room]').forEach(el=>el.onclick=()=>{
   const key=el.dataset.room;go(key);
   if(location.hash!=='#'+key)history.replaceState(null,'','#'+key)
  });
  return Promise.all(Object.keys(names).map(async id=>{
   try{
    const model=await loadBuilding(id),{x:ox,z:oz}=model.group.position;
    const nav=model.nav;
    const plan=typeof indoorPlan==='function'?indoorPlan(model.data):null;
    buildings[id]={id,model,nav,ox,oz,plan};changed=true;
    if(routes[pending]?.[0]===id){$('#toast').hidden=true;go(pending)}
   }catch(err){
    console.error(names[id]+'未加载',err);failed.add(id);
    document.querySelector('[data-building="'+id+'"]').hidden=true;
    toast(names[id]+'加载失败，保留室外简模')
   }
  }))
 }
 return {init,reset,inView,go,step,update,cameraReach,floorY,get ready(){return Object.keys(buildings).length===3},get height(){return foot},get kit(){return kit}}
})();
