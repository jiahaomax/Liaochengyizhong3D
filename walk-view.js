// 角色脚下的位置由原有步行系统管理，跟随镜头不改动碰撞、小地图或室内楼层。
function createWalkView(){
 const bar=$('#walkTools'),view=$('#perspective'),mouse=$('#mouseLook');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const canLock=typeof canvas.requestPointerLock==='function'&&(!coarse||matchMedia('(any-pointer: fine)').matches);
 const locked=()=>document.pointerLockElement===canvas;
 let third=!coarse,armed=canLock&&!coarse,pending=false,accept=false;
 let cat=null,loading=false,active=false,reach=0,extending=false,elapsed=0;
 // 直接打开西门细节时保留原有近景，起步后恢复所选人称。
 let detail=false,settling=false;
 const following=()=>mode==='walk'&&third&&!lens&&!detail;
 function frameDetail(value){detail=value}
 function sync(){
  bar.hidden=mode!=='walk';
  document.body.classList.toggle('walking',!bar.hidden);
  if(bar.hidden){
   if(pending||locked())release();
   return
  }
  const on=following(),lock=locked();
  view.innerHTML=svg(on?'tabby':'eye')+'<span>'+(on?'第三人称':'第一人称')+'</span>';
  view.setAttribute('aria-pressed',String(on));
  view.setAttribute('aria-label',on?'切换到第一人称（V）':'切换到猫的第三人称（V）');
  mouse.hidden=!canLock;
  mouse.innerHTML=svg(lock||armed?'mouse':'hand')+'<span>'+(lock?'已锁定 · F':pending?'锁定中':armed?'点击锁定':'拖动转向')+'</span>';
  mouse.setAttribute('aria-pressed',String(lock));
  mouse.setAttribute('aria-label',lock?'释放鼠标，改为拖动转向（F）':'锁定鼠标，移动转向（F）')
 }
 function hint(){
  if(detail||lens&&!leavingShot)return coarse?'定点取景 / 推动摇杆开始步行':'定点取景 / WASD 开始步行 / V 猫视角';
  if(coarse)return '左侧摇杆移动 / 滑动转向 / 上方切换人称';
  const turn=locked()?'移动鼠标转向 / Esc 释放':armed?'点击画面锁定鼠标':'拖动转向';
  return 'WASD 移动 / Shift 加速 / '+turn+' / V 人称'+(canLock?' / F 鼠标':'')
 }
 function perspective(){
  if(mode!=='walk')return;
  third=!following();
  lens=0;leavingShot=false;detail=false;
  ui()
 }
 function release(){
  armed=false;accept=false;
  if(locked())document.exitPointerLock();
  else if(mode==='walk')ui()
 }
 function rejected(){
  if(!pending)return;
  pending=false;
  const notify=accept&&mode==='walk';
  accept=false;
  if(notify){ui();toast('鼠标未锁定，可以拖动画面转向，或按 F 重试')}
 }
 function toggleMouse(){
  if(mode!=='walk'||!canLock)return;
  if(locked()||pending){release();return}
  closeMenus();activePointers.clear();canvas.focus({preventScroll:true});
  armed=false;pending=accept=true;sync();
  try{canvas.requestPointerLock()?.catch(rejected)}catch{rejected()}
 }
 function pointer(e){
  if(mode!=='walk')return false;
  if(locked()||pending)return true;
  if(!armed||e.pointerType!=='mouse'||e.button!==0)return false;
  toggleMouse();return true
 }
 view.onclick=perspective;
 mouse.onclick=toggleMouse;
 document.addEventListener?.('pointerlockerror',rejected);
 document.addEventListener?.('pointerlockchange',()=>{
  pending=false;
  if(locked()&&(!accept||mode!=='walk'||document.hidden)){release();return}
  if(!locked()){armed=accept=false;stopInput()}
  if(mode==='walk')ui()
 });
 document.addEventListener?.('mousemove',e=>{
  if(locked()&&accept&&mode==='walk')tilt(-e.movementX,-e.movementY)
 });
 function suspend(){
  if(locked()||pending)release();
  stopInput()
 }
 window.addEventListener('blur',suspend);
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)suspend()});
 function tick(dt){
  if(!following()||document.hidden)return;
  if(!cat&&!loading){
   loading=true;
   loadCampusCat().then(model=>{cat=model;changed=true}).catch(err=>{
    console.warn('猫模型加载失败',err);
    third=false;
    if(mode==='walk'){ui();toast('猫模型未能加载，已切换到第一人称。按 V 可重试')}
   }).finally(()=>{loading=false})
  }
  elapsed=Math.min(.1,elapsed+dt);
  if(cat&&(!active||(!reduced.matches&&elapsed>=1/24)||extending||settling))changed=true
 }
 function apply(){
  if(!cat)return;
  cat.group.visible=false;
  if(!following()){active=false;elapsed=0;return}
  const ground=Zhu.floorY(),dt=elapsed;
  settling=cat.pose(pos,ground,camYaw,dt,!active,reduced.matches);
  // 立即收近，缓慢拉远。极窄处退回原视点，防止镜头穿过角色和墙。
  const pitch=clamp(camPitch-.31,-1.37,.81),dir=direction(camYaw,pitch);
  const length=Zhu.inView()?1.38:1.72;
  const limit=Zhu.cameraReach(-dir.x*length,-dir.z*length);
  reach=active?Math.min(limit,reach+dt*2.7):limit;
  extending=reach<limit;active=true;elapsed=0;
  const d=length*reach;
  if(d<=.58)return;
  const k=clamp((d-.58)/.46,0,1);
  const height=ground+Math.max(.66-dir.y*d,.27);
  camera.position.set(pos.x-dir.x*d*k,mix(pos.y,height,k),pos.z-dir.z*d*k);
  camera.rotation.x=mix(camPitch,pitch,k);
  cat.group.visible=k>.5
 }
 return {sync,hint,frameDetail,get detail(){return detail},perspective,toggleMouse,pointer,release,tick,apply,following}
}
