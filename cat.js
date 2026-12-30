// Blender +Y 朝前，导出后是 -Z。保留关节原点，让同一份模型适配不同步速。
async function loadCampusCat(){
 const {data,buffer,g,attr}=await loadModelData('cat');
 if(buffer.byteLength!==data.bytes)throw Error('猫模型与清单不匹配');
 const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide});
 const parts=Object.create(null),group=new T.Group();
 function joint(i){
  const node=g.nodes[i],p=g.meshes[node.mesh].primitives[0],geo=new T.BufferGeometry();
  geo.setAttribute('position',attr(p.attributes.POSITION));
  geo.setAttribute('normal',attr(p.attributes.NORMAL));
  geo.setAttribute('color',attr(p.attributes.COLOR_0));
  geo.setIndex(attr(p.indices));
  const mesh=new T.Mesh(geo,coat);
  parts[node.name]=mesh;
  mesh.name=node.name;mesh.receiveShadow=true;
  if(node.translation)mesh.position.fromArray(node.translation);
  if(node.rotation)mesh.quaternion.fromArray(node.rotation);
  if(node.scale)mesh.scale.fromArray(node.scale);
  for(const child of node.children||[])mesh.add(joint(child));
  return mesh
 }
 group.name=data.name;
 group.add(joint(g.scenes[g.scene||0].nodes[0]));
 const contact=new T.Mesh(new T.PlaneGeometry(.51,.91),shadowMat);
 contact.rotation.x=-pi/2;contact.position.y=.012;
 group.add(contact);group.visible=false;scene.add(group);

 const legs=['FL','FR','HL','HR'].map((id,i)=>({
  hip:parts['hip'+id],shin:parts['shin'+id],paw:parts['paw'+id],
  bend:i<2?-1:1,offset:[0,pi,pi,0][i]
 }));
 const tail=Array.from({length:data.tailJoints},(_,i)=>parts['tail'+i]);
 let heading=0,phase=0,stride=0,time=0;
 function pose(point,floor,yaw,dt,reset,reduced){
  const dx=point.x-group.position.x,dz=point.z-group.position.z;
  const travel=Math.hypot(dx,dz);
  if(reset||travel>1.2){
   heading=yaw;stride=0
  }else if(travel>.0001){
   const turn=Math.atan2(dx,-dz)-heading;
   heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*17));
   phase=(phase+tau*Math.min(travel/.55,dt*4.6))%tau;
   stride+= (1-stride)*(1-Math.exp(-dt*26))
  }else stride*=Math.exp(-dt*16);
  group.position.set(point.x,floor,point.z);
  group.rotation.y=-heading;
  time+=dt;
  const idle=reduced?0:1-stride,wave=Math.sin(phase);
  const bob=.003*idle*Math.sin(time*2.2)+stride*(.009*wave*wave-.004);
  parts.body.position.y=.229+bob;
  // 两段等长的腿反解髋、膝角度，脚掌反向抵消关节转角，停下后四爪落平。
  for(const leg of legs){
   const t=phase+leg.offset,forward=.077*stride*Math.cos(t);
   const drop=.223+bob-.029-.055*stride*Math.max(0,-Math.sin(t));
   const aim=Math.atan2(forward,drop);
   const bend=leg.bend*Math.acos(clamp(Math.hypot(forward,drop)/(2*data.legLength),0,1));
   leg.hip.rotation.x=aim+bend;
   leg.shin.rotation.x=-2*bend;
   leg.paw.rotation.x=bend-aim
  }
  parts.head.rotation.y=idle*.19*Math.sin(.97*time);
  parts.head.rotation.x=.035*wave*stride+.048*idle*Math.cos(1.6*time);
  parts.earL.rotation.z=idle*.18*Math.pow(Math.max(0,Math.sin(time*2)),16);
  parts.eyeL.scale.y=parts.eyeR.scale.y=reduced?1:1-.96*Math.max(0,1-Math.abs(time%4.7-4.5)/.105);
  tail.forEach((joint,i)=>{
   joint.rotation.y=(i===0?.31:.038)*idle*Math.sin(time*1.5-i*.42);
   joint.rotation.z=.062*(idle*Math.cos(time*1.7-i*.32)+stride*Math.sin(phase-i*.24));
   joint.rotation.x=stride*(-.08+.019*Math.cos(phase-i*.43))
  })
  return stride>.004
 }
 return {group,pose}
}
