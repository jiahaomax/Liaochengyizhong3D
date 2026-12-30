/* 仅在陈设示意打开时显示。板书、课件和阴影均由画布绘制，不使用照片贴图。 */
const classroomMaps={};
const classroomShadowMaps=new WeakMap();

// 从示意陈设的实际底面投影。每把椅子在 Blender 中有独立偏移，
// 使用教室局部坐标可让投影和桌椅一起旋转、缩放，不用另外维护排列表。
function furnitureFootprints(geometry,feet,body){
 const p=geometry.attributes.position,ids=geometry.index.array;
 for(let i=0;i<ids.length;i+=3){
  const a=ids[i],b=ids[i+1],d=ids[i+2];
  const height=Math.max(p.getY(a),p.getY(b),p.getY(d));
  if(height>.8)continue;
  const x=p.getX(a),z=p.getZ(a),u=p.getX(b),v=p.getZ(b),r=p.getX(d),s=p.getZ(d);
  // 仅收朝下的面。相同绕序的投影重叠时合并，不会把书斗和桌面重复叠黑。
  if((u-x)*(s-z)-(r-x)*(v-z)<=1e-8)continue;
  const path=height<=.01?feet:body;
  path.moveTo(x,z);path.lineTo(u,v);path.lineTo(r,s);path.closePath()
 }
}

function paintFurnitureShadows(c,geometry){
 const feet=new Path2D(),body=new Path2D();
 furnitureFootprints(geometry,feet,body);
 c.save();
 c.beginPath();c.rect(0,0,800,640);c.clip();
 // 10 × 8 米占图集上方 800 × 640 像素。将实心轮廓置于画布外，只留下柔边。
 c.translate(-800,0);c.scale(80,80);
 c.shadowOffsetX=800;
 function cast(path,blur,alpha,edge=false){
  c.shadowBlur=blur;c.shadowColor='rgba(19,30,33,'+alpha+')';
  if(edge)c.stroke(path);
  else c.fill(path)
 }
 cast(body,40,.72);
 cast(body,19,.17);
 cast(feet,13,.88);
 // 椅脚在图上只有两像素宽，向边缘外扩约一像素，避免被椅脚本身挡住。
 c.lineWidth=.036;c.lineJoin='round';
 cast(feet,4,.9,true);
 cast(feet,2,.92);
 c.restore()
}

// 每个表面都用教室局部坐标描述。right 和 up 是屏幕上看向右、向上的完整边向量。
// 同一张画布上的面合成一次实例绘制，南北朝向和开间缩放由教室统一处理。
function classroomPanels(panels,{width,height},name){
 const vertices=[],colors=[],uv=[],indices=[],fit=[];
 for(const {center,right,up,rows=[0,height],light=1} of panels){
  const start=vertices.length/3;
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   for(let k=0;k<3;k++)vertices.push(center[k]+(u-.5)*right[k]+(v-.5)*up[k]);
   colors.push(light,light,light);
   if(name==='boards'||name==='screens'){
    // 三维面板与画布选区的宽高比之商。两块黑板使用图集内各自的行数。
    const ratio=Math.abs(right[2]/up[1])*(rows[1]-rows[0])/width;
    fit.push(center[2],center[1],ratio,name==='screens'?1:0)
   }
   uv.push(u,1-rows[1-v]/height)
  }
  indices.push(start,start+1,start+2,start+2,start+3,start)
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(fit.length)geometry.setAttribute('panelFit',new T.Float32BufferAttribute(fit,4));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 return geometry
}

// 房间沿 Z 与 Y 的缩放通常不同。同一批实例里也可能有两种开间。
// 黑板只收拢板书的顶点，图集采样范围不变。显示屏保持贴满边框，借助
// ClampToEdge 延伸课件四边的纯底色。画布边缘应留白，不在边缘安排文字。
function fitLessonArtwork(shader){
 shader.vertexShader='attribute vec4 panelFit;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  float aspect=panelFit.z*length(instanceMatrix[2].xyz)/length(instanceMatrix[1].xyz);
  vec2 excess=max(vec2(aspect,1./aspect),vec2(1.));
  if(panelFit.w>.5){
   vMapUv=(vMapUv-.5)*excess+.5;
  }else{
   transformed.zy=panelFit.xy+(transformed.zy-panelFit.xy)/excess;
  }
 `)
}

function studyDetails(parts,furniture,group){
 function sheets(name,map,panels,opacity=1){
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,opacity,polygonOffset:true,polygonOffsetFactor:-1});
  const geometry=classroomPanels(panels,map.image,name);
  if(geometry.attributes.panelFit)mat.onBeforeCompile=fitLessonArtwork;
  const slots=[],mesh=new T.InstancedMesh(geometry,mat,parts.length);
  mesh.name='lesson.'+name;mesh.frustumCulled=false;mesh.visible=false;
  for(const [u,h,l,sign,sx=1,sy=1,sz=1] of parts){
   const m=new T.Object3D();
   m.rotation.y=sign<0?pi:0;
   m.position.set(u,h,l);
   m.scale.set(sx,sy,sz);
   m.updateMatrix();
   slots.push({point:v(u+5*sign*sx,h+1.6*sy,l+4*sign*sz),matrix:m.matrix})
  }
  furniture.push([mesh,slots]);group.add(mesh)
  return mat
 }
 function graph(c,x,y,w,h,ink,curve){
  const end=x+w+40,top=y-h*1.35;
  c.lineWidth=3;c.strokeStyle=ink;c.lineJoin='round';
  c.beginPath();c.moveTo(x-15,y);c.lineTo(end,y);
  c.moveTo(end-13,y-5);c.lineTo(end,y);c.lineTo(end-13,y+5);
  c.moveTo(x,y+h*1.35);c.lineTo(x,top);
  c.moveTo(x-5,top+13);c.lineTo(x,top);c.lineTo(x+5,top+13);
  for(const v of [y-h,y+h]){c.moveTo(x-6,v);c.lineTo(x+6,v)}
  for(let j=1;j<=4;j++){c.moveTo(x+j*w/4,y-6);c.lineTo(x+j*w/4,y+6)}
  c.stroke();
  c.strokeStyle=curve;c.lineWidth=5;c.beginPath();
  for(let j=0;j<=256;j++)c.lineTo(x+j*w/256,y-Math.sin(tau*j/256)*h);
  c.stroke()
 }
 const board=classroomMaps.board??=graphic(1440,1024,(c,w)=>{
  c.save();
  const r=motifSeed(116);
  c.fillStyle='#e6f2d4';
  for(let i=0;i<9100;i++){c.globalAlpha=r()*.22;c.fillRect(r()*w,r()*510,1+r()*6,1)}
  c.globalAlpha=.95;
  c.font='54px "Kaiti SC","KaiTi",serif';c.fillText('正弦函数的图像与性质',54,86);
  c.font='italic 56px Georgia,serif';c.fillStyle='#ffce84';c.fillText('y = sin x',60,184);
  c.font='45px "Kaiti SC","KaiTi",serif';
  c.fillStyle='#e6f2d4';c.fillText('值域',62,293);c.fillText('最小正周期',62,395);
  c.font='45px Georgia,serif';c.fillStyle='#a3dfde';
  c.fillText('[ −1, 1 ]',324,293);c.fillText('2π',324,395);
  graph(c,710,250,590,137,'#d8e4d4','#ffce84');
  c.fillStyle='#e6f2d4';c.font='italic 39px Georgia,serif';
  c.fillText('O',665,297);c.fillText('x',1352,262);c.fillText('y',672,75);
  c.textAlign='right';c.fillText('1',688,127);c.fillText('−1',688,401);
  c.textAlign='center';
  c.fillText('π/2',857.5,299);c.fillText('π',1005,225);
  c.fillText('3π/2',1152.5,225);c.fillText('2π',1300,299);
  c.restore();
  fadeChalkEdges(c,w,510);
  c.translate(0,542);rearChalk(c);
  fadeChalkEdges(c,w,464)
 });
 sheets('boards',board,[
  {center:[.25,1.73,3.92],right:[0,0,-3.12],up:[0,1.22,0],rows:[0,510]},
  {center:[9.751,1.795,4.21],right:[0,0,4.04],up:[0,1.3,0],rows:[542,1006]}
 ]);
 const screen=classroomMaps.screen??=graphic(960,540,(c,w,h)=>{
  c.fillStyle='#e3eef2';c.fillRect(0,0,w,h);
  c.fillStyle='#275371';c.fillRect(0,0,w,96);
  c.font='bold 43px "PingFang SC", sans-serif';c.fillStyle='#f7fbfd';c.fillText('三角函数     /     五点作图法',42,63);
  c.font='italic 42px Georgia,serif';c.fillText('y = sin x',736,62);
  // 每隔六格对应 π/2，每隔四格对应一个纵坐标单位。
  const x0=92,y0=304,span=750,amp=122;
  c.strokeStyle='#bdcfd9';c.lineWidth=1;c.beginPath();
  for(let i=0;i<=25;i++){
   const x=x0+span*i/24;c.moveTo(x,y0-amp*1.5);c.lineTo(x,y0+amp*1.5)
  }
  for(let i=-6;i<=6;i++){
   const y=y0+amp*i/4;c.moveTo(x0,y);c.lineTo(x0+span*25/24,y)
  }
  c.stroke();
  graph(c,x0,y0,span,amp,'#39627d','#d88e39');
  c.font='italic 31px Georgia,serif';c.fillStyle='#254d6b';
  c.fillText('x',897,y0+10);c.fillText('y',51,144);
  c.font='bold 31px Georgia,serif';c.textAlign='center';
  c.fillText('1',58,y0-amp+10);c.fillText('−1',52,y0+amp+10);
  for(let j=0;j<=4;j++){
   const x=x0+j*span/4,y=y0-Math.sin(j*pi/2)*amp;
   if(j%2){
    c.setLineDash([8,6]);c.strokeStyle='#508599';c.lineWidth=2;
    c.beginPath();c.moveTo(x,y0);c.lineTo(x,y);c.stroke();c.setLineDash([])
   }
   c.beginPath();c.arc(x,y,9,0,tau);c.fill();
   c.fillText(['0','π/2','π','3π/2','2π'][j],x+[-20,0,18,0,10][j],y0+(j===2||j===3?-25:48))
  }
 });
 sheets('screens',screen,[
  {center:[.399,1.794,6.66],right:[0,0,-2.089],up:[0,1.194,0]},
  {center:[1.315,1.244,3.568],right:[0,0,.439],up:[0,.233,0],light:.55}
 ]);
 const desks=group.getObjectByName('desks.matte')?.geometry;
 // shareDeskGeometry 合并了相同的原型。后续某栋楼替换家具时只为该原型另画一张。
 const key=desks||classroomMaps;
 if(!classroomShadowMaps.has(key)){
  classroomShadowMaps.set(key,graphic(800,1024,c=>{
   if(desks)paintFurnitureShadows(c,desks);
   c.translate(0,672);
   lecternShade(c)
  }))
 }
 const shadows=classroomShadowMaps.get(key);
 const shade=sheets('shadows',shadows,[
  {center:[5,.007,4],right:[10,0,0],up:[0,0,-8],rows:[0,640]},
  {center:[1.32,1.0015,4],right:[0,0,1.61],up:[.672,0,0],rows:[672,1006]},
  {center:[.112,2.815,4],right:[0,0,-7.5],up:[0,.96,0]}
 ],.62);
 // 第三个面贴在讲台背墙。挂件中心随开间变化，阴影轮廓与挂件一样保持等比。
 // 与地面软影合批，其他两个水平面仍使用原图集。
 shade.onBeforeCompile=shader=>{
  const varying='varying vec3 mounting;\n';
  shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   mounting=vec3(position.zy,normal.x>.9?length(instanceMatrix[2].xyz)/length(instanceMatrix[1].xyz):0.);
  `);
  shader.fragmentShader=varying+shader.fragmentShader.replace('#include <map_fragment>',`
   if(mounting.z>0.){
    float z=mounting.x,y=mounting.y,ratio=mounting.z;
    float dial=length(vec2((z-6.52)*ratio-.012,y-2.838));
    float dz=min(abs(z-.751),abs(z-7.249))*ratio;
    float cabinet=length(max(vec2(dz-.136,abs(y-2.742)-.225),vec2(0.)));
    float shade=.46*(1.-smoothstep(.205,.292,dial))+.35*(1.-smoothstep(.0,.135,cabinet));
    diffuseColor*=vec4(.025,.031,.038,shade);
   }else{
    #include <map_fragment>
   }
  `)
 }
}

// 板书等比居中后，擦痕与粉笔灰需在画布边缘自然消退。
function fadeChalkEdges(c,w,h){
 c.save();
 c.globalCompositeOperation='destination-out';
 for(const [dx,dy] of [[w,0],[0,h]]){
  const mask=c.createLinearGradient(0,0,dx,dy),edge=36/(dx+dy);
  mask.addColorStop(0,'black');mask.addColorStop(edge,'transparent');
  mask.addColorStop(1-edge,'transparent');mask.addColorStop(1,'black');
  c.fillStyle=mask;c.fillRect(0,0,w,h)
 }
 c.restore()
}

// 示意板书延续前排课件的例子。圆上的点和正弦曲线上的点取同一角度。
function rearChalk(c){
 const r=motifSeed(441),chalk='#e4e7d4',gold='#ffcc7d',blue='#92d6df';
 c.save();
 c.beginPath();c.rect(0,0,1440,464);c.clip();
 // 板擦扫过的浅痕，边缘留一些底色。
 for(let i=0;i<27;i++){
  c.save();c.translate(r()*1440,r()*464);c.rotate(r()*.55-.35);
  c.scale(218,46);
  const band=c.createRadialGradient(0,0,0,0,0,1);
  band.addColorStop(0,'#d2e0cf0d');band.addColorStop(.56,'#d2e0cf08');band.addColorStop(1,'#d2e0cf00');
  c.fillStyle=band;c.fillRect(-1,-1,2,2);c.restore()
 }
 c.lineJoin='round';c.lineCap='round';
 c.translate(0,5);c.rotate(-.006);
 function line(x,y,u,v,ink=chalk,width=3){
  c.lineWidth=width;c.strokeStyle=ink;c.beginPath();c.moveTo(x,y);
  c.quadraticCurveTo((x+u)/2+r()*3-1.5,(y+v)/2+r()*3-1.5,u,v);c.stroke()
 }
 function label(text,x,y,color=chalk,size=32){
  c.font='italic '+size+'px Georgia,serif';c.fillStyle=color;c.fillText(text,x,y)
 }
 function axes(x,y,left,right){
  line(left,y,right,y);line(right-15,y-6,right,y);line(right-15,y+6,right,y);
  line(x,y+170,x,y-170);line(x-6,y-155,x,y-170);line(x+6,y-155,x,y-170);
  label('O',x-34,y+35);label('y',x-27,y-152)
 }
 const cy=254,radius=134,cx=221,angle=pi/4,start=520,span=790;
 const px=cx+radius*Math.cos(angle),py=cy-radius*Math.sin(angle),gx=start+span*angle/tau;
 c.fillStyle=gold;
 c.font='46px "Kaiti SC","KaiTi","STKaiti",serif';c.fillText('单位圆',152,59);
 label('y = sin x',827,66,gold,48);
 axes(cx,cy,46,422);axes(start,cy,467,1368);
 label('x',402,cy+33);label('x',1355,cy+36);
 c.strokeStyle=blue;c.lineWidth=4.2;c.beginPath();c.arc(cx,cy,radius,0,tau);c.stroke();
 line(cx,cy,px,py,gold,5);line(px,py,px,cy,blue);
 c.beginPath();c.arc(cx,cy,49,-angle,0);c.stroke();label('x',cx+54,cy-19,gold);
 c.setLineDash([9,10]);line(px,py,gx,py,blue,2.6);line(gx,py,gx,cy,gold,2.6);c.setLineDash([]);
 c.strokeStyle=gold;c.lineWidth=5;c.beginPath();
 for(let j=0;j<=256;j++){
  const t=j/256;
  c.lineTo(start+span*t,cy-radius*Math.sin(t*tau)+(r()-.5)*1.3)
 }
 c.stroke();
 for(const x of [px,gx]){
  c.fillStyle=chalk;c.beginPath();c.arc(x,py,7,0,tau);c.fill()
 }
 label('P',px+11,py-12);label('sin x',365,cy-30,blue,29);
 label('1',start-28,cy-radius+9);label('−1',start-53,cy+radius+10);
 label('x',gx-7,cy+42,gold);
 for(let j=1;j<=4;j++){
  const x=start+j*span/4;
  line(x,cy-5,x,cy+6);label(['π/2','π','3π/2','2π'][j-1],x-[19,8,28,16][j-1],cy+42)
 }
 // 让粉笔线条露出少量板面颗粒。
 c.globalCompositeOperation='destination-out';
 for(let j=0;j<13000;j++){
  c.globalAlpha=.1+.6*r();c.fillRect(r()*1440,r()*464,1+2*r(),1.2)
 }
 c.restore()
}

// 同一张软影图的下方留给讲台。局部 +Z 朝画面右侧，+X 朝远端。
function lecternShade(c){
 const r=motifSeed(882),sx=334/.672,sz=800/1.61;
 c.save();
 c.beginPath();c.rect(0,0,800,334);c.clip();
 for(let j=0;j<480;j++){
  const x=r()*950-240,y=r()*334;
  c.strokeStyle=r()>.47?'#37241026':'#f5d89415';
  c.lineWidth=.4+r()*1.2;c.beginPath();c.moveTo(x,y);
  c.bezierCurveTo(x+115,y-4+r()*8,x+210,y-6+r()*12,x+244+r()*165,y+r()*4-2);c.stroke()
 }
 function shade(x,z,w,d,blur,alpha){
  c.save();c.translate(400+(z-4)*sz,167-(x-1.32)*sx);
  c.shadowColor='rgba(31,18,10,'+alpha+')';c.shadowBlur=blur;
  c.shadowOffsetX=-blur*.23;c.shadowOffsetY=blur*.22;
  c.fillStyle='#291a12';
  c.fillRect(-d*sz/2,-w*sx/2,d*sz,w*sx);c.restore()
 }
 // 尺寸来自 study.py 的底座、书本、话筒和显示器。
 shade(1.342,3.568,.175,.31,9,.97);
 shade(1.417,4.485,.17,.137,14,.98);
 shade(1.605,4.04,.015,.015,6,.86);
 c.restore()
}

// 三个 GLB 都能独立使用。仅当本次导出的属性及索引逐项一致才复用同一份显存。
const deskGeometryCache=[];
function sameColumn(a,b){
 if(a.array.constructor!==b.array.constructor||a.itemSize!==b.itemSize||
    a.normalized!==b.normalized||a.count!==b.count)return false;
 const x=a.array,y=b.array;
 for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;
 return true
}
function shareDeskGeometry(geometry){
 for(const previous of deskGeometryCache){
  if(sameColumn(geometry.index,previous.index)&&['position','normal','color'].every(k=>
    sameColumn(geometry.attributes[k],previous.attributes[k])))return previous
 }
 deskGeometryCache.push(geometry);return geometry
}

// 同一间内的桌椅、板书与阴影同步显示。只排除视锥外和隔着实墙的教室。
function classroomVisibility(parts,furniture,ox,oz,level){
 const rooms=parts.map(([x,y,z,s,sx=1,sy=1,sz=1])=>{
  const x1=x+s*10*sx,z1=z+s*8*sz;
  const a=Math.min(x,x1),b=Math.min(z,z1),c=Math.max(x,x1),d=Math.max(z,z1);
  return {a,b,c,d,y,center:v((a+c)/2,y+1.6*sy,(b+d)/2),box:new T.Box3(v(ox+a,y,oz+b),v(ox+c,y+level,oz+d))}
 });
 for(const [,slots] of furniture)for(const item of slots){
  if(item.part==='men'||item.part==='women')continue;
  const {x,y,z}=item.point;
  item.room=rooms.find(r=>x>r.a&&x<r.c&&z>r.b&&z<r.d&&y>r.y&&y<r.y+level)
  // 挂件、桌椅和板书使用同一个距离判断，防止从走廊望入时只显示一部分。
  if(item.room)item.point=item.room.center
 }
 const frustum=new T.Frustum(),matrix=new T.Matrix4();
 const overlays=furniture.map(([m])=>m).filter(m=>m.name.startsWith('lesson.'));
 let white;
 return (x,z,height,view)=>{
  // 白模去掉彩色板书、屏幕、木纹和挂件投影，保留第一个面（地面）。
  if(white!==styleUniforms.modelStudy.value){
   white=styleUniforms.modelStudy.value;
   for(const mesh of overlays){
    if(mesh.name==='lesson.shadows')mesh.geometry.setDrawRange(0,white?6:mesh.geometry.index.count);
    else mesh.material.visible=!white
   }
  }
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
  for(const r of rooms){
   const behindWall=z>r.b+.2&&z<r.d-.2&&(x<r.a||x>r.c);
   r.visible=!behindWall&&height>r.y&&height<r.y+level&&frustum.intersectsBox(r.box)
  }
 }
}
