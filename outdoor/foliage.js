/* 每簇树叶共用一种枝叶图样和交错叶丛，CPU 不需逐片建叶。 */
function foliageTexture(k){
 const r=motifSeed(424+k);
 const tex=graphic(512,512,(ctx,w,h)=>{
  const spray=(px,py,a,len,level)=>{
   const dx=Math.sin(a),dy=-Math.cos(a),x=px+dx*len,y=py+dy*len;
   ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.strokeStyle='#686146';ctx.lineWidth=.89+level*.34;ctx.stroke();
   if(level>0){
    for(let i=-1;i<=1;i++)spray(x-dx*(i?.21:0)*len,y-dy*(i?.21:0)*len,a+i*(.44+.86*r())+(r()-.5)*.55,len*(.58+.25*r()),level-1)
   }else{
    const group=.91+.31*r()-.28*(y/512);
    for(let j=0;j<23;j++){
     const t=r()*Math.PI*2,d=32*Math.sqrt(r()),u=x+Math.sin(t)*d,v=y+Math.cos(t)*d;
     const top=group*(1.13+.48*r()-d*.011);
     ctx.fillStyle='rgb('+Math.min(255,top*215)+','+Math.min(255,top*236)+','+Math.min(255,top*195)+')';
     ctx.beginPath();ctx.ellipse(u,v,2.8+r()*2.6,5.4+r()*4.6,t+.3,0,Math.PI*2);ctx.fill()
    }
   }
  };
  for(let i=0;i<13;i++)spray(256,264,i*Math.PI*2/13,53+r()*35,3);
 });
 tex.anisotropy=2;
 return tex
}
function branchFan(k){
 const r=motifSeed(123+k),P=[],UV=[],C=[],N=[],indices=[];
 const add=(y,angle,incline,size,light)=>{
  let n=P.length/3;
  const s=Math.sin(angle),c=Math.cos(angle),u=Math.cos(incline),v=Math.sin(incline);
  for(let j of [-1,1])for(let i of [-1,1]){
   P.push(size*(c*i+s*v*j),size*u*j+y,size*(-s*i+c*v*j));
   N.push(.53*(c*i+s*v*j),.81+.06*j,.53*(-s*i+c*v*j));
   const f=(light+.36*j)*(.88+.29*r());C.push(f*1.11,f,f*.89);UV.push(.5+.5*i,.5+.5*j)
  }
  indices.push(n,n+1,n+2,n+2,n+1,n+3)
 };
 add(.01,.08*k,.33,1.31,1.1);add(0,1.69+.13*k,-.41,1.27,1.13);
 add(.44,.46+k,1.34,1.18,1.26);add(-.36,-1.4+k,-1.14,1.05,.82);
 add(.18,2.74+.07*k,-.12,1.29,1.08);
 add(-.18,.79+k,.73,1.35,.91);add(.27,2.23+k,-.73,1.29,1.21);
 add(-.01,.45+k,.17,1.43,.94);
 const g=new T.BufferGeometry();
 for(let [name,data,d] of [['position',P,3],['color',C,3],['normal',N,3],['uv',UV,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,d));
 g.setIndex(indices);return g
}
// 叶心、透明枝叶、地被和花瓣在白模下使用同一种浅灰绿。保留原有纹理的透明度。
function studyPlant(s){
 s.uniforms.modelStudy=styleUniforms.modelStudy;
 s.fragmentShader='uniform float modelStudy;\n'+s.fragmentShader.replace('#include <color_fragment>',
  '#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.55,.46),modelStudy);')
}
leaves.onBeforeCompile=studyPlant;
const sprays=[0,1,2,3].map(k=>{
 const mat=new T.MeshLambertMaterial({map:foliageTexture(k),alphaTest:.35,side:T.DoubleSide,vertexColors:true,emissive:0x0c1304});
 mat.onBeforeCompile=s=>{
  studyPlant(s);
  s.fragmentShader=s.fragmentShader
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal *= faceDirection;')
   .replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=1.23;')
 };
 const geo=branchFan(k);
 geo.computeBoundingBox();
 return {mat,geo}
});
// 枝叶只绕竖轴旋转。按扇面最低点向上收短叶丛，最高点、平面范围和冬季枝条不变。
function clearCanopy(matrix,k,limit){
 const {min,max}=sprays[k].geo.boundingBox;
 const e=matrix.elements;
 if(e[13]+min.y*e[5]>=limit)return;
 const top=e[13]+max.y*e[5];
 e[5]=(top-limit)/(max.y-min.y);
 e[13]=top-max.y*e[5]
}
function enrichCanopy(mesh,type,kind,approx){
 const k=+type.slice(-1),s=sprays[k];
 const fan=new T.InstancedMesh(s.geo,s.mat,mesh.count);
 fan.instanceColor=mesh.instanceColor;fan.instanceMatrix=mesh.instanceMatrix;fan.frustumCulled=true;
 fan.receiveShadow=true;fan.castShadow=true;
 scene.add(fan);
 // 树心只保留一小块深色体积，外轮廓、地面上的筛影由同一份有透明度的叶片形成。
 mesh.geometry=geo[type].clone().scale(.42,.44,.41);
 if(kind==='crown')seasons.crown.push(fan);
 tintable(fan,approx)
}
