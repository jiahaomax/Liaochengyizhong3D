/* 追梦楼、圆梦楼的漫游指引。图标、配色为示意，位置由楼内模型给出。
   坐标是墙面上牌子的中心，局部 +Z 指向读者。每幢楼共用一张图集。 */
function wingSigns(group,data){
 const signs=data.signs;
 if(!signs?.length)return;
 const green='#194943',paper='#eef3f1',gold='#f7d98f',red='#962d31';
 function paint(c,{kind,label,floor,w,h}){
  function rect(x,y,a,b,color){
   c.fillStyle=color;c.fillRect(x,y,a,b)
  }
  function title(text,x,y,size,maxWidth,color){
   const em=[...text].reduce((n,ch)=>n+(ch.charCodeAt(0)<128 ? .6 : 1),0);
   const px=Math.min(size,Math.floor(maxWidth/Math.max(1,em)));
   c.font='bold '+px+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
   c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
   c.fillText(text,x,y,maxWidth)
  }
  function dot(x,y,r,color){
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function path(points,width=7){
   c.lineWidth=width;c.lineJoin=c.lineCap='round';c.strokeStyle=paper;
   c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
  }
  function person(x,skirt){
   dot(x,54,10,paper);
   path([[x-18,99],[x-10,76],[x+10,76],[x+18,99]],8);
   path([[x-7,141],[x-7,102],[x+7,102],[x+7,141]],8);
   rect(x-10,76,20,33,paper);
   if(skirt){
    c.fillStyle=paper;c.beginPath();c.moveTo(x,64);
    c.lineTo(x-19,117);c.lineTo(x+19,117);c.fill()
   }
  }
  // 边缘留色，缩小或斜看时避免采到隔壁图块。
  rect(-8,-8,w+16,h+16,kind==='room'?'#243438':green);
  if(kind==='floor'){
   title(String(floor)+'F',w/2,140,154,235,gold);
   rect(48,233,w-96,4,gold);
   title(label,w/2,296,59,w-28,paper)
  }else if(kind==='direction'){
   rect(25,29,6,h-58,gold);rect(w-31,29,6,h-58,gold);
   title(label,w/2,h*.53,92,w-98,paper)
  }else if(kind==='room'){
   rect(11,11,w-22,h-22,'#10383a');
   rect(11,11,w-22,10,'#619d96');
   title(label,w/2,99,98,w-52,gold);
   dot(w-28,h-26,5,'#8eecbc')
  }else{
   rect(125,6,w-131,h-12,paper);
   if(kind==='lift'){
    path([[31,58],[47,42],[63,58]]);
    path([[72,42],[88,58],[104,42]]);
    path([[32,148],[32,77],[100,77],[100,148],[32,148]]);
    path([[66,78],[66,147]],5)
   }else if(label.includes('男')!==label.includes('女'))person(65,label.includes('女'));
   else {person(40,false);person(91,true)}
   title(label,251,100,76,224,kind==='lift'?green:red)
  }
 }

 // 相同门牌只绘制一次。按图块高度排成若干行，方向牌独占一行。
 const tiles=new Map(),faces=signs.map(({kind,label,floor})=>{
  const key=kind+'/'+label+(kind==='floor'?'/'+floor:'');
  if(!tiles.has(key)){
   // 追梦楼最窄开间，牌心到门套只有 27 厘米。缩窄背板，保留原字高。
   const [width,height,w,h]=kind==='room'?[.50,.25,384,192]:kind==='floor'?[.56,.76,280,380]:
    kind==='direction'?[2.22,.4,888,160]:[.58,.29,384,192];
   tiles.set(key,{width,height,w,h,kind,label,floor})
  }
  return tiles.get(key)
 });
 let left=0,top=0,row=0,atlasWidth=0;
 for(const t of [...tiles.values()].sort((a,b)=>b.h-a.h)){
  if(left+t.w+16>1024){top+=row;left=row=0}
  t.u=left+8;t.v=top+8;
  left+=t.w+16;row=Math.max(row,t.h+16);atlasWidth=Math.max(atlasWidth,left)
 }
 const atlasHeight=top+row;
 const map=graphic(atlasWidth,atlasHeight,c=>{
  for(const t of tiles.values()){
   c.save();c.translate(t.u,t.v);paint(c,t);c.restore()
  }
 });

 // 全楼两次绘制。背板实例化，正面按各自的图集坐标拼成一个网格。
 const backs=new THREE.InstancedMesh(new THREE.BoxGeometry(),
  new THREE.MeshLambertMaterial({color:0x46595a}),signs.length);
 const transform=new THREE.Object3D(),positions=[],uv=[],indices=[];
 signs.forEach(({x,y,z,angle=0},i)=>{
  const t=faces[i];
  transform.position.set(x+.015*Math.sin(angle),y,z+.015*Math.cos(angle));
  transform.rotation.y=angle;
  transform.scale.set(t.width,t.height,.03);
  transform.updateMatrix();backs.setMatrixAt(i,transform.matrix);
  for(const [u,r] of [[0,0],[1,0],[1,1],[0,1]]){
   const p=v(u-.5,r-.5,.54).applyMatrix4(transform.matrix);
   positions.push(p.x,p.y,p.z);
   uv.push((t.u+u*t.w)/atlasWidth,1-(t.v+(1-r)*t.h)/atlasHeight)
  }
  const n=i*4;
  indices.push(n,n+1,n+2,n,n+2,n+3)
 });
 const front=new THREE.BufferGeometry();
 front.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 front.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));front.setIndex(indices);
 const panels=new THREE.Mesh(front,new THREE.MeshBasicMaterial({
  map,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }));
 backs.name='导览牌背板';panels.name='导览牌正面';
 group.add(backs,panels)
}
