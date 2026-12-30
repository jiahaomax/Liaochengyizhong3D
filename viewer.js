/* 相机、导览与桌面/触控输入 */
const icons={
 tabby:'<path d="M3 10V3l6 4q3-1 6 0l6-4v7c3 15-21 15-18 0Z"/><path d="M8 12v1m8-1v1m-5 3h2M12 7v2"/>',
 eye:'<path d="M2 12Q12-3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
 hand:'<path d="M6 14V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7c0 8-8 9-12 4l-4-6q0-3 4 1Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M2 12h2m16 0h2M12 2v2m0 16v2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 dusk:'<path d="M2 17h20M5 21h14M6 16a6 6 0 0 1 12 0M12 6V3M2 7l2.5 2M22 7l-2.5 2"/>',
 tree:'<path d="M12 22v-9m-4-1 4 4 4-4M8 18c-3 0-5-1.6-5-4.4 0-1.8.9-3.2 2.5-4C4.8 7.2 6.1 5 8.4 5 9.2 1 15 1 15.8 5 18 5 19.3 7.2 18.5 9.6c1.6.8 2.5 2.2 2.5 4C21 16.4 19 18 16 18"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
 camera:'<path d="M9 4h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3Z"/><circle cx="12" cy="13" r="4"/>',
 expand:'<path d="M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5m0 6v5a1 1 0 0 1-1 1h-5m-6 0H4a1 1 0 0 1-1-1v-5"/>',
 help:'<circle cx="12" cy="12" r="9.6"/><path d="M9.1 9a3 3 0 1 1 5.2 2.1c-1 1.1-2.3 1-2.3 2.9m0 3h.01"/>',
 home:'<path d="M3.4 9.5 12 2l8.6 7.5V20a1 1 0 0 1-1 1H15v-7H9v7H4.4a1 1 0 0 1-1-1Z"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 up:'<path d="m5 15 7-7 7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',
 map:'<path d="m2 5 7-2.5 6 2.5 7-2.5v16L15 21l-6-2.5L2 21Zm7-2v15m6-13v16"/>',
 orbit:'<path d="m3 8 9-5 9 5-9 5Z M3 12l9 5 9-5M3 16l9 5 9-5"/>',
 walk:'<circle cx="13.5" cy="4.2" r="2"/><path d="m6 13 1-4 5-2 3 4 4 1M12 7l-2 7 5 3 1 5m-6-8-1 4-4 3"/>',
 fly:'<path d="M21 3 3 10l8 3 3 8ZM11 13 21 3"/>',
 play:'<path d="M6.5 4.4c0-1 1-1.6 1.9-1.1l12 7.6a1.3 1.3 0 0 1 0 2.2l-12 7.6c-.9.5-1.9-.1-1.9-1.1Z"/>',
 pause:'<path stroke-width="3.5" d="M8 5v14M16 5v14"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',go:'<path d="m9 5 7 7-7 7"/>'
};
function svg(name){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'}
document.querySelectorAll('[data-i]').forEach(el=>{el.insertAdjacentHTML('afterbegin',svg(el.dataset.i));if(el.title)el.setAttribute('aria-label',el.title)});
const coarse=matchMedia('(pointer:coarse)').matches,rad=pi/180;
// 小地图、点击反算和鸟瞰平移使用同一组底座范围。
const mapScale=Math.min(480/(siteBounds.max.x-siteBounds.min.x),384/(siteBounds.max.y-siteBounds.min.y));
const mapFrame={scale:mapScale,x:260-siteCenter.x*mapScale,y:212-siteCenter.y*mapScale};
let selectedSpot=[0,0];
// 车棚远景用较窄的视角对照视频截图。开始移动时平滑恢复步行视角。
const parkingShot=20;
let lens=0,leavingShot=false,study=null;
const groundLenses={0:.964,6:.644,11:.72,20:.243};
// 对照原片的机位草图，方位与焦距由人工对画面估计。
// 上空视角用地面目标、方位、下俯角、视距、垂直视场角描述，可继续平移缩放。
const filmViews={
 gate:{name:'校名墙',t:'00:27',point:0,pose:[-56.21,16.6,-45,3.46,9.91]},
 garden:{name:'地理园俯瞰',t:'00:30',shot:[-18.61,0,31.8,113,88.1,52.6,38]},
 link:{name:'廊下回望',t:'00:39',point:11},
 parking:{name:'棚外小路',t:'02:02',point:20},
 gym:{name:'东翼场馆',t:'03:37',shot:[149,18,147,139,20,90,35]},
 yards:{name:'楼群与双廊',t:'03:44',shot:[-8.6,6,85,-34,32.9,119,42]},
 gardens:{name:'南庭与操场',t:'03:58',shot:[-25,1,149,81,45.5,123,42]},
 courts:{name:'教学区正俯视',t:'04:15',shot:[-16.4,0,79,0,89.9,232,32]},
 aerial:{name:'田径场航拍',t:'05:09',shot:[-10.56,0,175.22,56.8,31.36,128.12,42.4]}
};
let leafless=false;
function treeCover(winter){
 if(leafless===winter)return;
 leafless=winter;
 for(let m of seasons.crown)m.visible=!winter;
 for(let m of seasons.twigs)m.visible=winter;
 $('#trees').setAttribute('aria-pressed',String(winter));
 renderer.shadowMap.needsUpdate=true;changed=true
}
$('#trees').onclick=()=>{treeCover(!leafless);toast(leafless?'落叶后 · 显示树枝':'绿荫 · 显示树冠')};
function showFilm(key){
 Zhu.reset();
 const view=filmViews[key];if(!view)return;
 treeCover(key==='parking');
 if(!view.shot){
  jump(view.point,true,view.pose);
  if(!$('#radar').classList.contains('mini'))$('#minimap').click();
  return
 }
 stopInput();closeMenus();animated=null;mode='orbit';atHome=false;selected=-1;study=view;
 const [x,y,z,yaw,pitch,d]=view.shot;
 focus.set(x,y,z);distance=d;camYaw=yaw*rad;camPitch=-pitch*rad;
 ui()
}
function releaseLens(){
 if(!lens||leavingShot)return;
 leavingShot=true;
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)lens=0;
 ui()
}
let mode='orbit',ow=0,oh=0,camYaw=1,camPitch=-.71,distance=530,focus=v(20,0,82),pos=v(),fov=34,
 changed=true,atHome=true,showPins=true,selected=-1,toastClock,animated=null,paused=false,elapsed=0;
const walkView=createWalkView();
const points=[
 ['西门 · 校名墙',-69.4,-.64,-44,4.31,.59],
 ['校门内回望',-29,1.2,-46,3.45,.4],
 ['中心路',-22,.3,12,2.2,0],
 ['办公楼',.3,-9.7,.3,5.9,-30.1],
 ['逸夫教学楼',33,1,65,6.7,-5],
 ['地理园',-14.3,33.94,-25,1.97,27.3],
 ['栋梁大道',.08,7.3,.55,5.35,64],
 ['行知楼',-2.9,25.4,16,6.9,25.3],
 ['圆梦楼',1.05,49.85,-8.59,4.26,57.35],
 ['追梦楼',-1.82,49,10.26,3.89,56.42],
 ['玻璃连廊',-.05,37,.75,6.8,64],
 ['廊下回望',-.47,101.55,.91,4.27,63.4],
 ['教学楼庭院',26.17,80.82,47.56,3.2,76.96],
 ['筑梦楼西侧',-2.9,105.8,9.65,4.58,107.25],
 ['筑梦楼南侧',45.15,134,45.15,5.9,116.9],
 ['精英大道',5,131,76,2.3,131],
 ['操场回望',-2,181,0,4.5,93],
 ['主席台',-1,215,.5,4.2,243],
 ['东侧球场',75,170,105,2.8,160],
 ['东翼广场',155,100.4,155,10.65,133],
 ['东侧停车棚',eastBay.eyeX,eastBay.roadZ+.51,eastBay.eyeX-100,4.13,eastBay.roadZ+1.36],
 ['停车棚下',eastBay.x+17,eastBay.z+1.52,eastBay.x+4,1.82,eastBay.z+5.64],
 ['双廊石池',-40.57,129.58,-40.62,2.16,113],
 ['场馆西侧',97,155.65,128,10.56,151.36],
 ['筑梦楼东门',91.75,107.25,80.65,4.05,107.25],
 ['连廊北侧双门厅',.64,41.4,.88,4.9,58.1],
 ['追梦楼南廊',43,81.88,47,5.3,71],
 ['圆梦楼南廊',-40.68,100,-43.1,5.6,91.9],
 ['行知楼南廊',52.32,48.67,54,7.4,33.9],
 ['圆梦楼西侧长棚',westShelter.x,98.02,westShelter.x,2.75,86.57],
 ['南庭木架',westArbor.x,99.47,westArbor.x,2.13,119.2],
 ['行知楼东侧小路',79.99,36.71,79.99,1.05,22.54],
 ['停车棚西口',85.14,47.19,82.34,3.62,39.72],
 ['追梦楼东侧路口',83.74,49.64,84.3,1.52,66.63],
 ['树下步道',90.54,90.52,90.25,1.42,64.1],
 ['桥西回望校门',...bankWalk[2],-72.4,3.86,3.82],
 ['西岸步道南段',-183.01,165.79,-187.96,1.83,175.7],
 ['筑梦楼外林荫路',89.63,110.32,89.82,1.52,132.58],
 ['球场边步道',95.38,132.52,95.62,1.59,114.78],
 ['小球场北端',104.35,109.94,104,1.14,118.33],
 ['精英大道南侧横场',95.22,141.96,86.62,1.67,142],
 ['林荫道花带',-4.84,17.59,-6.49,.46,14.65],
 ['地理园东侧园路',-4.43,25.33,-12.9,.74,27.16],
 ['跑道东弯道',74.87,189.81,75.48,1.46,203.44],
 ['西门 · 保安亭',-56.4,-2.65,-44.4,3.54,-9.4],
 ['西墙 · 高校牌匾',-50.15,-10.71,-47.1,1.56,-10.71],
 ['值班室 · 西窗',-49.28,-7.62,-44.5,1.48,-8.36],
 ['值班室 · 南侧入口',-44.8,-1.9,-45.1,1.42,-6.1],
 ['西门 · 校名近景',-55.93,7.32,-46.5,1.98,9.7]
];
const marks=[
 ['西门',-44,8,-9,0],['玻璃连廊',avenueCenter,avenueLink.deck,(avenueLink.north+avenueLink.south)/2,10],['田径场',pitchCenter[0],0,pitchCenter[1],16],['东侧停车棚',eastBay.x,3.52,eastBay.z,parkingShot],['办公楼',-5,12,-36,3],
 ['筑梦楼',51,17,106,14],['地理园',-27,7,25,5],['双廊石池',-40.6,4,118.25,22],['篮球场',hoops.x,1.2,hoops.z,18],['逸夫教学楼',68,17,-11,4],
 ['圆梦楼',-46,17,78,8],['行知楼',55,22,24,7],['追梦楼',56,17,62,9],['主席台',stageX,10,240,17],['东翼场馆',155,27,151,19]
].map(([name,x,y,z,i],k)=>{
 let el=document.createElement('button');el.className='mark'+(!k?' first':'');el.textContent=name;el.hidden=true;el.title='前往'+name;
 $('#labels').append(el);el.onclick=()=>jump(i);return {el,p:v(x,y,z),i,w:24+name.length*12.5}
});
function toast(s){$('#toast').textContent=s;$('#toast').hidden=false;clearTimeout(toastClock);toastClock=setTimeout(()=>$('#toast').hidden=true,2050)}
function chooseLighting(value){
 setLighting(value);
 const name=['晴日','夕照','白模'][seasonLight];
 $('#mood').innerHTML=svg(['sun','dusk','orbit'][seasonLight])+'<span>'+name+'</span>';
 $('#mood').setAttribute('aria-label',name+'，切换晴日、夕照和白模（M）');
 changed=true
}
$('#mood').onclick=()=>chooseLighting((seasonLight+1)%3);
function ui(){
 if(mode!=='walk'||!groundLenses[selected])lens=0;
 if(mode!=='walk'||selected<44||selected>48)walkView.frameDetail(false);
 if(mode!=='orbit')study=null;
 $('#pins').setAttribute('aria-pressed',String(study?!!study.pins:showPins));
 document.querySelectorAll('#filmList button').forEach(b=>{
  const view=filmViews[b.dataset.view];
  b.classList.toggle('on',study===view||view.point===selected)
 });
 document.body.classList.toggle('ground',mode!=='orbit'||!!study);
 document.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===mode));
 $('#stick').hidden=!(coarse&&['walk','fly'].includes(mode));
 $('#vertical').hidden=!(coarse&&mode==='fly');$('#radar').hidden=!['walk','fly'].includes(mode);
 $('#tourBar').hidden=mode!=='tour';
 $('#placeName').textContent=study?study.name:selected>=0?points[selected][0]:'地点导航';
 document.querySelectorAll('#placeList > button').forEach((el,i)=>el.classList.toggle('on',selected===i-1&&i>0));
 walkView.sync();
 $('#hint').innerHTML=({
  orbit:coarse?'拖动旋转 / 双指缩放与平移 / 双击地面步行':'拖动旋转 / 滚轮缩放 / 右键平移 / 双击地面步行',
  walk:walkView.hint(),
  fly:coarse?'摇杆飞行 / 拖动转向 / 右侧升降':'WASD 移动 / 拖动转向 / Q 下降 / E 上升',
  tour:'西门 → 栋梁大道 → 田径场'
 })[mode].split(' / ').join('<i></i>');
 changed=true
}
function setFov(){
 fov=mode==='orbit'?34:mode==='fly'?58:(ow/oh<.86?79:67);
 // 横屏切到竖屏时只放宽取景，不重置用户的位置和朝向。
 if(mode==='walk'&&selected===48&&ow<oh){
  const depth=Math.max(1,-47-selectedSpot[0]);
  fov=Math.max(fov,Math.min(103,2*Math.atan(5.35*oh/(ow*depth))/rad))
 }
 if(study)fov=Math.min(86,2*Math.atan(Math.tan(study.shot[6]*rad/2)*Math.max(1,1.62*oh/ow))/rad);
 if(lens){
  const shotFov=Math.min(fov,2*Math.atan(groundLenses[selected]/Math.min(ow/oh,1.85))/rad);
  fov=mix(fov,shotFov,lens*lens*(3-2*lens))
 }
 camera.aspect=ow/oh;camera.fov=fov;camera.near=(Zhu.inView()||walkView.following())?.045:mode==='orbit'?Math.max(.19,distance*.061):Math.max(.17,pos.y*.032);
 if(lens)camera.near=mix(camera.near,.53,lens);
 camera.updateProjectionMatrix()
}
function direction(y=camYaw,p=camPitch){return v(Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p))}
function home(){
 Zhu.reset();
 treeCover(false);animated=null;mode='orbit';selected=-1;study=null;lens=0;atHome=true;
 camYaw=(ow/oh<.83?-62:64)*rad;camPitch=-(ow/oh<.83?63:(ow/oh>1.67?30.4:34.7))*rad;
 focus.set(21,0,84);distance=600;setFov();
 fitScene();ui()
}
function fitScene(){
 let pts=[...grounds,...platform].map(([x,z])=>v(x,-5,z));
 for(let [x,z,w,d] of footprints)for(let sx of [-1,1])for(let sz of [-1,1])pts.push(v(x+sx*w/2,16,z+sz*d/2));
 const right=v(Math.cos(camYaw),0,Math.sin(camYaw)),forward=direction(),upVec=right.clone().cross(forward);
 const wide=ow/oh>1.16,tw=ow*(wide?.865:.94),th=oh*(wide?.762:.75),scale=oh/(2*Math.tan(fov*rad/2));
 for(let i=0;i<5;i++){
  let lo=1e9,top=1e9,hi=-1e9,bot=-1e9;
  for(let p of pts){
   let delta=p.clone().sub(focus),D=distance+delta.dot(forward),x=delta.dot(right)*scale/D,y=-delta.dot(upVec)*scale/D;
   lo=Math.min(lo,x);hi=Math.max(hi,x);top=Math.min(top,y);bot=Math.max(bot,y)
  }
  focus.addScaledVector(right,(hi+lo)*distance*.5/scale);
  focus.addScaledVector(upVec,-((bot+top)*.5+oh*(wide?.008:.002))*distance/scale);
  distance*=Math.pow(Math.max((hi-lo)/tw,(bot-top)/th),.91)
 }
 // 将旋转中心约束在地表，不随初始构图悬浮
 let diff=(3-focus.y)/forward.y;focus.addScaledVector(forward,diff);distance+=diff
}
// 嵌入式浏览器缩放后，可见区域可能小于布局视口。相机、控件和触点共用可见范围。
function fitViewport(){
 const viewport=window.visualViewport;
 document.body.style.transform=viewport&&(viewport.offsetLeft||viewport.offsetTop||viewport.width<innerWidth-.75||viewport.height<innerHeight-.75)?'translate('+viewport.offsetLeft+'px,'+viewport.offsetTop+'px)':'';
}
function resize(){
 const viewport=window.visualViewport;
 ow=Math.max(1,Math.round(viewport?.width||innerWidth));oh=Math.max(1,Math.round(viewport?.height||innerHeight));
 const fitted=viewport&&(viewport.width<innerWidth-.75||viewport.height<innerHeight-.75);
 document.body.style.width=fitted?'calc(100vw * '+(viewport.width/innerWidth)+')':'';
 document.body.style.height=fitted?'calc(100dvh * '+(viewport.height/innerHeight)+')':'';
 document.body.style.setProperty('--visibleHeight',fitted?oh+'px':'100dvh');fitViewport();
 renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.7:2,Math.sqrt(5.2e6/(ow*oh))));
 renderer.setSize(ow,oh,false);if(atHome)home();else setFov();changed=true
}
function positionLabels(){
 let rects=[],budget=ow<570?4:distance>370?9:14;
 for(let [idx,{el,p,w}] of marks.entries()){
  let s=p.clone().project(camera),x=(s.x+1)*ow/2,y=(1-s.y)*oh/2-19;
  let visible=(study?study.pins:showPins)&&mode==='orbit'&&s.z>=-1&&s.z<=1&&x>w/2+8&&x<ow-w/2-8&&y>57&&y<oh-121&&rects.length<budget;
  if((x<280&&y<130)||(x>ow-390&&y<115)||(x>ow-110&&y>oh-309)||(x<190&&y>oh-147))visible=false;
  if(ow<570&&idx===4)visible=false;
  if(visible&&rects.some(([a,b,c])=>Math.abs(y-b)<55&&Math.abs(x-a)<(w+c)/2+14))visible=false;
  if(visible){
   el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';rects.push([x,y,w]);
  }
  el.hidden=!visible
 }
}
function render(){
 changed=false;setFov();
 const bird=mode==='orbit';
 if(bird)pos.copy(focus).addScaledVector(direction(),-distance);
 camera.position.copy(pos);camera.rotation.set(camPitch,-camYaw,0,'YXZ');
 walkView.apply();
 camera.updateMatrixWorld();
 const table=bird&&!study;
 backdrop.material.color.set(table?0xd9dfda:seasonLight===1?0xb29875:0x87957b);
 scene.fog.density=table?.00027:bird?.00159:.00375;
 updateWestGate(pos);
 Zhu.update();
 horizon.visible=!table&&seasonLight!==2;
 reflectWater();
 renderer.render(scene,camera);
 $('#needle').style.transform='rotate('+(-camYaw)+'rad)';
 positionLabels();if(!$('#radar').hidden&&!$('#radar').classList.contains('mini'))drawMap()
}
window.addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
window.visualViewport?.addEventListener('scroll',fitViewport);
resize();render()


// 地表命中与步行碰撞。小地图与双击均使用同一套边界约束。
function inside(x,z,poly){
 let hit=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
 }
 return hit
}
function allowed(x,z){
 if(!inside(x,z,platform)&&!inside(x,z,pathOnBridge)&&!inside(x,z,westLanding))return false;
 if(hitsFence(x,z))return false;
 for(const [a,b,c,d] of blocks)if(x>a-.35&&x<c+.35&&z>b-.35&&z<d+.35)return false;
 for(const [a,b,r] of trunks)if((x-a)**2+(z-b)**2<r*r)return false;
 return true
}
function safeSpot(x,z,max=25){
 if(allowed(x,z))return [x,z];
 for(let r=.8;r<max;r+=.68){
  let count=Math.ceil(tau*r/.82);
  for(let i=0;i<count;i++){let px=x+r*Math.cos(tau*i/count),pz=z+r*Math.sin(tau*i/count);if(allowed(px,pz))return [px,pz]}
 }
}
function wallCollision(x,z){
 // 校界折线在西门只标示地块边界。通行改由真实门柱、伸缩门和外墙判定。
 if(z>westGatePlan.returns[0][1]&&z<westGatePlan.returns[1][2]&&x<-39&&x>-51)return false;
 return inside(x,z,campus)!==inside(pos.x,pos.z,campus)
}
function setWalk(x,z){
 Zhu.reset();
 mode='walk';atHome=false;animated=null;let p=safeSpot(x,z)||[-59,0];
 pos.set(p[0],1.74+cornerStepHeight(...p),p[1]);camPitch=clamp(camPitch,-.18,.14);selected=-1;ui()
}
function jump(i,immediate=false,pose){
 switchList(false);
 closeMenus();stopInput();if(i<0){home();return}
 let [name,x,z,px,py,pz]=points[i];
 if(pose)[x,z,px,py,pz]=pose;
 if(ow/oh<.82){
  if(i===44){x=-61.2;z=-3.7;py=3.88}
  if(i===45)x=-52.55;
  if(i===48){x=-60.8;z=9.36}
 }
 if(i===25&&ow/oh<1.38){z=ow/oh<.78?17.6:29.8;px=.8;py=4.35}
 if(i===0&&ow/oh<.75){x=-96;z=-.26;pz=2.06;py=5.28}
 setWalk(x,z);selected=i;selectedSpot=[pos.x,pos.z];camYaw=Math.atan2(px-x,z-pz);
 camPitch=Math.atan2(py-pos.y,Math.hypot(px-x,pz-z));
 const frameGround=i===parkingShot||((i===6||i===11||!!pose)&&ow/oh>.78);
 walkView.frameDetail(i>=44&&i<=48);
 lens=frameGround?1:0;leavingShot=false;ui();
 if(!immediate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)canvas.animate([{opacity:.58},{opacity:1}],{duration:305,easing:'ease-out'});
}
const keys=new Set(),activePointers=new Map(),joy={x:0,z:0,lift:0};
function stopInput(){
 keys.clear();activePointers.clear();joy.x=joy.z=joy.lift=0;$('#stick div').style.transform=''
}
function changeMode(next){
 if(Zhu.inView()&&next==='walk'){closeMenus();return}
 Zhu.reset();
 closeMenus();stopInput();animated=null;
 if(next==='orbit'){home();return}
 if(next==='walk'){
  if(mode==='orbit'&&atHome){jump(0);return}
  if(mode==='orbit')setWalk(focus.x,focus.z);
  else setWalk(pos.x,pos.z);
 }else if(next==='fly'){
  if(mode==='orbit'){
   pos.copy(focus).addScaledVector(direction(),-Math.min(distance*.68,181));
   pos.y=Math.max(29,pos.y);camPitch=clamp(camPitch,-1.42,-.28)
  }else if(mode!=='fly'){pos.y=31;camPitch=-.53}
  mode='fly';atHome=false;selected=-1
 }else if(next==='tour'){mode='tour';atHome=false;paused=false;elapsed=0;selected=-1;$('#pause').innerHTML=svg('pause');tourStep(0)}
 ui()
}
function move(dx,dz,dy=0){
 if(dx||dz){
  if(walkView.detail){walkView.frameDetail(false);ui()}
  releaseLens()
 }
 if(mode==='orbit'){
  atHome=false;focus.x=clamp(focus.x+dx,siteBounds.min.x,siteBounds.max.x);focus.z=clamp(focus.z+dz,siteBounds.min.y,siteBounds.max.y)
 }else if(mode==='fly'){
  pos.x=clamp(pos.x+dx,-420,510);pos.z=clamp(pos.z+dz,-330,518);pos.y=clamp(pos.y+dy,1.77,370)
 }else{
  let n=Math.ceil(Math.hypot(dx,dz)/.26);
  for(let i=0;i<n;i++){
   let X=pos.x+dx/n,Z=pos.z+dz/n;
   if(dx)Zhu.step(X,pos.z);
   if(dz)Zhu.step(pos.x,Z)
  }
 }
 if(selected>=0&&Math.hypot(pos.x-selectedSpot[0],pos.z-selectedSpot[1])>5){selected=-1;ui()}
 changed=true
}
function translate(dx,dz,lift=0){
 let co=Math.cos(camYaw),si=Math.sin(camYaw),cosP=mode==='fly'?Math.cos(camPitch):1;
 move(dx*co+dz*si*cosP,dx*si-dz*co*cosP,lift+(mode==='fly'?Math.sin(camPitch)*dz:0))
}
function pan(dx,dy){let S=distance*2*Math.tan(fov*rad/2)/oh;translate(-dx*S,dy*S/Math.max(.25,Math.sin(-camPitch)))}
function zoom(f,x=ow/2,y=oh/2){
 if(mode==='orbit'){
  const next=clamp(distance*f,16,1330);
  const ray=v(x/ow*2-1,1-y/oh*2,.1).unproject(camera).sub(pos).normalize();
  if(ray.y<-.12){
   const anchor=pos.clone().addScaledVector(ray,(focus.y-pos.y)/ray.y);
   const k=1-next/distance;
   move((anchor.x-focus.x)*k,(anchor.z-focus.z)*k)
  }
  distance=next;atHome=false
 }
 if(mode==='fly'||mode==='walk')translate(0,-Math.log(f)*(mode==='fly'?36:5.5));
 changed=true
}
function tilt(dx,dy){
 if(mode==='tour')changeMode('walk');
 const bird=mode==='orbit';
 const sensitivity=lens?fov/67:1;
 camYaw-=dx*(bird?.0052:.0041)*sensitivity;
 camPitch=clamp(camPitch+dy*(bird?.0052:.0037)*sensitivity,bird?-1.5707:-1.5,bird?-.12:1.46);
 atHome=false;changed=true
}
function handleKeys(dt){
 let down=(a,b)=>+(keys.has(a)||keys.has(b));
 let dx=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+joy.x;
 let dz=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+joy.z;
 let lift=down('KeyE','Space')-down('KeyQ','KeyC')+joy.lift;
 if(mode==='tour'||(!dx&&!dz&&!lift))return;
 const s=dt*(mode==='orbit'?distance*.48:mode==='fly'?22:Zhu.inView()?2.16:3.65)*(down('ShiftLeft','ShiftRight')?2.6:1)/Math.max(1,Math.hypot(dx,dz));
 translate(dx*s,dz*s,lift*s)
}
function groundPoint(x,y){
 const pp=v(x/ow*2-1,1-y/oh*2,.1).unproject(camera).sub(camera.position).normalize();
 if(pp.y>=-.0001)return;
 let pt=camera.position.clone().addScaledVector(pp,-camera.position.y/pp.y);
 return safeSpot(pt.x,pt.z,19)
}
function land(x,y){
 if(Zhu.inView()){toast('楼内请步行或使用左上角楼层按钮');return}
 const hit=groundPoint(x,y);
 if(!hit){toast('请在校园地面上选择落点');return}
 if(mode==='walk'&&Math.hypot(hit[0]-pos.x,hit[1]-pos.z)>1.25)camYaw=Math.atan2(hit[0]-pos.x,pos.z-hit[1]);
 setWalk(...hit);camPitch=.025
}
function routeFrame(t){
 const a=[ // 秒、东西、南北、航向、俯仰
  [0,-69,-.65,93,6],[3,-56,0,91,5],[7,-41,0,90,1],[13,-19,0,90,1],
  [16,-7,0,104,2],[18,-1,1.2,145,3],[20,0,6,177,4],[26,0,28,180,5],
  [32,0,50,180,10],[35,0,59,180,12],[39,0,72,179,3],[46,0,98,171,4],[49,0,106,144,9],
  [53,0,116,169,4],[57,0,132,178,1],[61,0,148,180,0],[68,0,175,177,2],[72,0,181,178,2],
  [76,0,184,271,2],[81,0,185,360,4]
 ];
 const j=clamp(a.findIndex(p=>t<=p[0]),1,a.length-1);
 const p=a[j-1],q=a[j],k=clamp((t-p[0])/(q[0]-p[0]),0,1),s=k*k*(3-2*k);
 return [mix(p[1],q[1],k),mix(p[2],q[2],k),mix(p[3],q[3],s)*rad,mix(p[4],q[4],s)*rad]
}
function tourStep(dt){
 elapsed=clamp(elapsed+dt,0,81);
 let [x,z,yaw,pitch]=routeFrame(elapsed);
 pos.set(x,1.78,z);camYaw=yaw;camPitch=pitch;changed=true;
 $('#progress').value=elapsed*1000/81;
 let title=elapsed<7?'西门':elapsed<19?'中心路':elapsed<31?'栋梁大道':elapsed<40?'玻璃连廊':elapsed<54?'教学区':elapsed<60?'精英大道':elapsed<74?'田径场':'回望教学区';
 $('#tourText').textContent=title+'　'+Math.floor(elapsed)+' / 81 秒';
 if(elapsed>=81){changeMode('walk');toast('已到田径场，现在可以自由步行')}
}
function pauseTour(){
 paused=!paused;$('#pause').innerHTML=svg(paused?'play':'pause');
}
$('#pause').onclick=pauseTour;$('#progress').oninput=e=>{elapsed=e.target.value*81/1000;tourStep(0)};
$('#stop').onclick=()=>changeMode('walk');
let lastTap=0,lastXY=[-100,-100],touchMoved=false;
function gesture(){
 let [a,b]=activePointers.values();
 return [(a.x+b.x)/2,(a.y+b.y)/2,Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))]
}
canvas.onpointerdown=e=>{
 closeMenus();canvas.focus({preventScroll:true});animated=null;
 if(walkView.pointer(e))return;
 canvas.setPointerCapture(e.pointerId);touchMoved=!!activePointers.size;
 activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,pan:e.button===2||e.button===1||e.shiftKey})
};
canvas.onpointermove=e=>{
 let p=activePointers.get(e.pointerId);if(!p)return;
 let dx=e.clientX-p.x,dy=e.clientY-p.y;
 let before=activePointers.size===2?gesture():null;
 p.x=e.clientX;p.y=e.clientY;
 if(Math.hypot(p.x-p.startX,p.y-p.startY)>4)touchMoved=true;
 if(!touchMoved)return;
 if(before){
  let [x,y,d]=gesture();const rect=canvas.getBoundingClientRect();zoom(before[2]/d,x-rect.left,y-rect.top);
  if(mode==='orbit')pan(x-before[0],y-before[1])
 }else if(p.pan&&mode==='orbit')pan(dx,dy);else tilt(dx,dy)
};
canvas.onpointerup=e=>{
 let p=activePointers.get(e.pointerId);activePointers.delete(e.pointerId);
 if(!p||touchMoved||p.pan||mode==='tour')return;
 let now=performance.now();
 if(now-lastTap<370&&Math.hypot(e.clientX-lastXY[0],e.clientY-lastXY[1])<27){lastTap=0;land(e.offsetX,e.offsetY)}
 else{lastTap=now;lastXY=[e.clientX,e.clientY]}
};
canvas.onpointercancel=e=>activePointers.delete(e.pointerId);
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener('wheel',e=>{
 e.preventDefault();if(mode==='tour')return;
 let dy=e.deltaY*(e.deltaMode===1?16:1);
 zoom(Math.exp(clamp(dy*(e.ctrlKey?.008:.00136),-.53,.53)),e.offsetX,e.offsetY)
},{passive:false});
const stick=$('#stick');
function joystick(e){
 if(!stick.hasPointerCapture(e.pointerId))return;
 const r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=e.clientY-r.y-r.height/2,dist=Math.max(31,Math.hypot(x,z));
 joy.x=x/dist;joy.z=-z/dist;$('#stick div').style.transform='translate('+joy.x*31+'px,'+(-joy.z*31)+'px)'
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joystick(e)};
stick.onpointermove=joystick;
stick.onlostpointercapture=()=>{joy.x=joy.z=0;$('#stick div').style.transform=''};
for(let sign of [-1,1]){
 let el=$(sign===1?'#rise':'#fall');
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);joy.lift=sign};
 el.onlostpointercapture=()=>joy.lift=0
}
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='Escape'){if(!$('#directory').hidden||!$('#about').hidden)closeMenus();else if(mode==='walk')walkView.release();else if(mode==='tour')changeMode('walk');else home();return}
 if(e.target.tagName==='INPUT'&&['ArrowRight','ArrowLeft'].includes(e.code))return;
 if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 if(mode==='walk'&&e.code==='KeyV'){walkView.perspective();return}
 if(mode==='walk'&&e.code==='KeyF'){walkView.toggleMouse();return}
 if(mode==='tour'&&e.code==='Space'){pauseTour();return}
 if(e.code==='KeyH')home();else if(e.code==='KeyM')$('#mood').click();else if(e.code==='KeyT')$('#trees').click();else if(e.code==='KeyL')$('#pins').click();else if(e.code==='KeyP')capture();
 else if(/^Digit[1234]$/.test(e.code))changeMode(['orbit','walk','fly','tour'][Number(e.key)-1]);
 else if(e.code==='Equal')zoom(.82);else if(e.code==='Minus')zoom(1.22);
 else keys.add(e.code)
});
function closeMenus(){
 $('#directory').hidden=$('#about').hidden=true;$('#places').setAttribute('aria-expanded','false')
}
function toggle(id){
 const open=$(id).hidden;closeMenus();$(id).hidden=!open;
 if(id==='#directory')$('#places').setAttribute('aria-expanded',String(open));
}
document.querySelectorAll('.x').forEach(el=>el.onclick=closeMenus);
document.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>changeMode(el.dataset.mode));
$('#places').onclick=()=>toggle('#directory');$('#help').onclick=()=>toggle('#about');
const groupNames={0:'入口与北院',5:'园景与主路',8:'楼群与连廊',15:'运动区及东翼',20:'行知楼与追梦楼东侧',22:'南庭与场馆',24:'教学楼入口',26:'教室外走廊',29:'圆梦楼西侧与南庭',31:'停车棚与楼东步道',35:'运河西岸（推定）',37:'筑梦楼与球场（推定）',39:'小球场（推定）',41:'园路和跑道（推定）',44:'西门近景'};
for(let i=-1;i<points.length;i++){
 const l=$('#placeList');
 if(groupNames[i])l.insertAdjacentHTML('beforeend','<div class="group">'+groupNames[i]+'</div>');
 let el=document.createElement('button');
 el.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b>'+(i===-1?'全校鸟瞰':points[i][0])+svg('go');el.onclick=()=>{jump(i);if([8,9,13,14,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48].includes(i)&&!$('#radar').classList.contains('mini'))$('#minimap').click()};l.append(el)
}
$('#pending').onclick=()=>{
 let on=$('#pending').getAttribute('aria-pressed')!=='true';$('#pending').setAttribute('aria-pressed',String(on));
 highlight(on);home();closeMenus();toast(on?'待核体块已用浅橙色标出':'已关闭待核标记')
};
$('#home').onclick=()=>{closeMenus();home()};
$('#north').onclick=()=>{
 releaseLens();
 if(mode==='tour')changeMode('walk');
 animated={yaw:camYaw,delta:Math.atan2(Math.sin(-camYaw),Math.cos(camYaw)),start:performance.now()};atHome=false
};
$('#plus').onclick=()=>zoom(.8);$('#minus').onclick=()=>zoom(1.25);
$('#pins').onclick=()=>{
 if(mode!=='orbit'){showPins=true;home();toast('地标显示在鸟瞰模式中')}
 else if(study){study.pins=!study.pins;ui();return}
 else showPins=!showPins;
 $('#pins').setAttribute('aria-pressed',String(showPins));changed=true
};
$('#expand').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('当前窗口不支持全屏，可使用浏览器的全屏菜单')}
};
function capture(){
 render();
 const output=document.createElement('canvas');output.width=canvas.width;output.height=canvas.height;
 const ctx=output.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,output.height);
 gradient.addColorStop(0,'#bdd9e1');gradient.addColorStop(.53,'#ebefec');gradient.addColorStop(1,'#eaedea');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,output.width,output.height);
 ctx.drawImage(canvas,0,0);output.toBlob(blob=>{
  if(!blob)return toast('未能保存，请重试');
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='聊城一中老校区-'+(Zhu.inView()?$('#roomName').textContent:study?study.name:selected>=0?points[selected][0]:'全校鸟瞰')+'-'+['晴日','夕照','白模'][seasonLight]+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3300)
 },'image/png')
}
$('#shot').onclick=capture;
function drawMap(){
 let ctx=$('#map').getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,520,424);
 ctx.setTransform(mapFrame.scale,0,0,mapFrame.scale,mapFrame.x,mapFrame.y);
 const poly=(pts,c)=>{ctx.fillStyle=c;ctx.beginPath();pts.forEach(([x,z])=>ctx.lineTo(x,z));ctx.closePath();ctx.fill()};
 poly([...shore,...west.slice().reverse()],'#bcdbd9');poly(platform,'#e7ede6');poly(campus,'#d6e3d3');poly(westLanding,'#d6e3d3');poly(pathOnBridge,'#fafaf6');
 ctx.beginPath();ctx.strokeStyle='#fafaf6';ctx.lineWidth=3.12;
 for(const [x,z] of bankWalk)ctx.lineTo(x,z);
 ctx.stroke();
 ctx.fillStyle='#fafaf6';for(let [x,z,w,d] of mapRoads)ctx.fillRect(x-w/2,z-d/2,w,d);
 ctx.fillStyle='#a5c18d';
 for(const {beds,treeX,half} of [eastLane,buildLane]){
  for(const [a,b] of beds)ctx.fillRect(treeX-half,a,2*half,b-a)
 }
 for(let [x,z,w,d,approx] of footprints){ctx.fillStyle=approx&&$('#pending').getAttribute('aria-pressed')==='true'?'#ddb472':'#97a9a2';ctx.fillRect(x-w/2,z-d/2,w,d)}
 poly(oval(inner+laneWidth*laneCount),'#9bb9bd');poly(oval(inner),'#a9c6aa');ctx.strokeStyle='#fff';ctx.lineWidth=1.7;ctx.strokeRect(fx-47,fz-32,94,64);
 poly(eastLinkOutline(),'#a7b7be');
 ctx.fillRect(sitePlan.yuanN[1],avenueLink.north,avenueSpan,avenueLink.south-avenueLink.north);
 ctx.fillStyle='#658b88';ctx.fillRect(-42.88,109.38,4.5,17.7);
 ctx.fillStyle='#b87852';for(let x of [-49.42,-35.78])ctx.fillRect(x,100.7,4.03,34.11);
 poly(westOutline(),$('#pending').getAttribute('aria-pressed')==='true'?'#ddb472':'#a7b7be');
 ctx.fillStyle='#b87852';
 ctx.fillRect(westArbor.x-westArbor.half,westArbor.z-westArbor.run,2*westArbor.half,2*westArbor.run);
 ctx.strokeStyle='#fafaf6';
 ctx.fillStyle='#fafaf6';
 ctx.fillRect(westShelter.x-1.9,westShelter.south,3.8,134-westShelter.south);
 for(const z of [100,...westArbor.crossings])ctx.fillRect(westShelter.x,z-.71,14.68,1.42);
 ctx.fillRect(sitePlan.courtW[0],eastCourt.z-2.37,eastCourt.right-sitePlan.courtW[0],4.74);
 for(const [width,path] of [...geographyPaths,[1.02,yuanPath],...eastCourt.paths]){
  ctx.beginPath();ctx.lineWidth=width;
  for(const [x,z] of path)ctx.lineTo(x,z);
  ctx.stroke()
 }
 ctx.beginPath();ctx.arc(-25.1,28.4,5.65,-.85,2.22);ctx.strokeStyle='#b87852';ctx.lineWidth=2.41;ctx.stroke();
 ctx.fillStyle='#285c52';ctx.font='bold 14px Arial';ctx.fillText('P',eastBay.x-5,eastBay.z+5);
 ctx.fillStyle='#a3c0b4';for(let dx of [-1,1])for(let dz of [-1,0,1])ctx.fillRect(hoops.x+dx*hoops.dx-7.5,hoops.z+dz*hoops.dz-14,15,28);
 for(const [x,z,across] of smallCourts.centers){
  const {length,width}=smallCourts,[w,h]=across?[length,width]:[width,length];
  ctx.fillRect(x-w/2,z-h/2,w,h)
 }
 ctx.fillStyle='#43635d';ctx.font='bold 23px Arial';ctx.fillText('N',-137,-41);poly([[-129,-75],[-135,-64],[-123,-64]],'#43635d');
 ctx.translate(clamp(pos.x,siteBounds.min.x,siteBounds.max.x),clamp(pos.z,siteBounds.min.y,siteBounds.max.y));ctx.rotate(camYaw);
 poly([[-29,-47],[0,4],[29,-47]],'#17775e38');
 ctx.shadowColor='#11362a55';ctx.shadowBlur=6;ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(12,12);ctx.lineTo(0,8);ctx.lineTo(-12,12);ctx.closePath();ctx.fillStyle='#12604e';ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke();ctx.fill()
}
$('#map').onclick=e=>{
 const r=e.target.getBoundingClientRect(),x=((e.clientX-r.x)*520/r.width-mapFrame.x)/mapFrame.scale,z=((e.clientY-r.y)*424/r.height-mapFrame.y)/mapFrame.scale;
 const p=safeSpot(x,z,21);if(!p){toast('请点击校园范围内的位置');return}
 if(mode==='fly'){pos.x=p[0];pos.z=p[1];changed=true}
 else setWalk(...p)
};
$('#minimap').onclick=()=>{
 let mini=$('#radar').classList.toggle('mini');$('#minimap').innerHTML=svg(mini?'map':'close');$('#minimap').title=mini?'展开小地图':'收起小地图';
 if(!mini)drawMap()
};
let prev=performance.now();
function frame(now){
 const dt=clamp((now-prev)*.001,0,.1);prev=now;
 if(animated){
  let t=clamp((now-animated.start)/420,0,1);
  camYaw=animated.yaw+animated.delta*t*t*(3-2*t);changed=true;if(t===1)animated=null
 }
 handleKeys(dt);
 if(leavingShot&&lens>0){lens=Math.max(0,lens-dt/.64);if(!lens)ui();changed=true}
 if(mode==='tour'&&!paused&&!document.hidden)tourStep(dt);
 walkView.tick(dt);
 if(changed)render();
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame);

// 对照表和漫游共用一组片段定位码。移动、换模式和后退仍可自由操作。
function switchList(film){
 $('#placeList').hidden=film;$('#filmList').hidden=!film;
 $('#onFoot').setAttribute('aria-pressed',String(!film));
 $('#onFilm').setAttribute('aria-pressed',String(film))
}
$('#onFoot').onclick=()=>switchList(false);$('#onFilm').onclick=()=>switchList(true);
for(const [key,view] of Object.entries(filmViews)){
 const l=$('#filmList');
 if(key==='gate'||key==='gym')l.insertAdjacentHTML('beforeend','<div class="group">'+(key==='gate'?'回忆聊城一中 · 2020':'聊城一中航拍 · 2021')+'</div>');
 const button=document.createElement('button');
 button.dataset.view=key;
 button.innerHTML='<b>'+view.t+'</b>'+view.name+svg('go');
 button.onclick=()=>{showFilm(key);if(location.hash!=='#'+key)history.replaceState(null,'','#'+key)};
 l.append(button)
}
// 对照页记录位置与目标（米），可附加光照编号及落叶开关。旧的六项链接沿用当前光照。
function inspectionView(key){
 if(key==='tsinghua'){
  const distance=Math.max(1.02,1.53*oh/ow);
  key='look='+(-47.2-distance)+',1.73,-9.91,-47.15,1.73,-9.91'
 }
 if(!key.startsWith('look='))return false;
 const fields=key.slice(5).split(',');
 if((fields.length!==6&&fields.length!==8)||fields.some(s=>!s.trim()||!Number.isFinite(+s)))return false;
 const [x,y,z,tx,ty,tz,light=seasonLight,winter=0]=fields.map(Number);
 if(![0,1,2].includes(light)||![0,1].includes(winter))return false;
 if(x< -420||x>510||y<1.6||y>370||z< -330||z>518||Math.max(Math.abs(tx),Math.abs(ty),Math.abs(tz))>2150)return false;
 if(Math.hypot(tx-x,ty-y,tz-z)<.01)return false;
 Zhu.reset();treeCover(!!winter);stopInput();closeMenus();
 if(fields.length===8)chooseLighting(light);
 animated=null;mode='fly';atHome=false;selected=-1;pos.set(x,y,z);
 camYaw=Math.atan2(tx-x,z-tz);camPitch=Math.atan2(ty-y,Math.hypot(tx-x,tz-z));
 ui();
 if(!$('#radar').classList.contains('mini'))$('#minimap').click();
 return true
}
function openView(){
 const key=location.hash.slice(1);
 if(key==='overview'){home();return}
 if(inspectionView(key)||Zhu.go(key))return;
 const locations={walk:0,entries:25,chasehall:26,yuanhall:27,xingzhihall:28,rivershed:29,arbor:30,eastpath:31,baywest:32,chaselane:33,easttrees:34,westbridge:35,westbank:36,buildlane:37,courtpath:38,netnorth:39,netwest:40,flowerwalk:41,gardenway:42,trackrail:43,guard:44,plaques:45,window:46,duty:47,schoolwall:48,westgate:0,shelter:parkingShot+1,pool:22,globe:5,avenue:6,yuan:8,chase:9,zhumeng:14,west:13,stadium:16,courtyard:12};
 if(Object.hasOwn(locations,key)){
  treeCover(false);jump(locations[key],true);
  if(!$('#radar').classList.contains('mini'))$('#minimap').click()
 }
 else if(Object.hasOwn(filmViews,key)){showFilm(key);switchList(key!=='parking')}
 else if(!key)home()
}
document.querySelectorAll('[data-approach]').forEach(el=>el.onclick=()=>{
 history.replaceState(null,'','#'+el.dataset.approach);openView()
});
window.addEventListener('hashchange',openView);
Zhu.init();
if(location.hash)openView();
else{
 jump(0,true);
 if(!$('#radar').classList.contains('mini'))$('#minimap').click()
}
