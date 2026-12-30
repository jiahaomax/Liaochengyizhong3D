/* 尺度纹理和天空由程序生成。实景截图只作参考，不在浏览器中请求或采样。 */
const finish={
 paint:0,stone:1,mosaic:2,glass:3,asphalt:4,paving:5,lawn:6,roof:7,
 timber:8,stucco:9,bark:10,metal:11,track:12,turf:13,river:14,wall:15,rim:16,fan:17,rock:18,roofDeck:19,lamp:20
};
const glazed=new Set([glass,0x718b8e,0x8fa1a4,0x768e92,0x81999b,0x72868a,0x98afb0,0x98b3b4,0x8ba6ab,0x9dbabc,0x9db5b3,0x607d7a,0x526f72,0x6d8380,0x475e68,0x495c5e]);
const meadow=new Set([grass,0x9eb397,0x9fb095,0x8a9481,0x95aa82]);
const greenBelt=new Set([0xb9cbb7,0xc3d2be,0x97b09d,0xbacbab,0xa7bfae,0xc7d2b6,0xb9cbb0,0xa6bc9d,0xb7c9aa,0x9fbaa1]);
const leafTones=[0x416335,0x738549,0x385632,0x657633,0x3e6b3f,0x6f8537,0x526f29,0x56792c,0x799343,0x42662d];
const cladding=0xe8dfcd,faceTile=0xeeeade,roofSlab=0xb1b3ad;
const paints=new Map([[white,0xf3ecdf],[plaster,0xece9dc],[stone,0xc9c1b3],[paper,0xf3eedf],[grass,0x699044],[roof,roofSlab],[tile,0x347168],[road,0x666669],[mute,0x818780],[trim,0xb2b2a9],[slate,0x586267],[0xe6e7e1,0xb9afa0],[0xdadfd8,0xada691],[0xd7dcd9,roofSlab],[0x9eb397,0x718b4a],[0x9fb095,0x668b4a],[0xb1c5aa,0x3e622a],[0x999f91,0x726350],[0x8a9481,0x546037],[0xc7aaa0,0xb88b7a],[0x819e9b,0x31776a],[0xd2cec3,0xbcac9b],[0x3c605b,0x254c4a],[0x798495,0x717d97],[0xb9cbc9,0x75aeb0],[0x6799b2,0x76a2b8],[0x98bebb,0x387c72],[0x81a591,0x548571],[0xb58271,0xb26e5c],[0x5988a2,0x4b839c],[0x86a46d,0x658b43],[0x698f65,0x4b753a],[0x789397,0x668276],[0xb8897e,0xa07262],[0xa3afab,0x858478]]);
function colorFor(c){
 if(greenBelt.has(c))return leafTones[Array.from(greenBelt).indexOf(c)];
 return paints.get(c)??c
}
function surfaceOf(c,type,w,h,d){
 if(c===0xd5ccb8||c===0x828486||c===0x979794||c===roof||c===0x837e72)return finish.roofDeck;
 if(c===0xfff4df)return finish.lamp;
 if(c===0xe6e2d5)return finish.fan;
 if(c===0x535d5a||c===0x85857d||c===0x737c77)return finish.rock;
 if(c===cladding)return finish.stone;
 if(c===faceTile)return finish.mosaic;
 if(c===0x798495)return finish.wall;
 if(glazed.has(c)&&h>.3)return finish.glass;
 if(c===road)return finish.asphalt;
 if(c===0x98bebb)return finish.river;
 if(c===0x6799b2||c===0x508db3||c===0x5890b2||c===0x6595ac||c===0x39688b||c===0x75aeb0||c===0xb9cbc9)return finish.roof;
 if(c===0x999f91||c===0x857a67||c===0x998d7b)return finish.bark;
 if(c===0x99503d||c===0xbf7354||c===0xa2332f||c===0xad5c46||c===0x794126)return finish.timber;
 if(c===0x679443||c===0x4d7b3b)return finish.turf;
 if(c===0x497e9b||c===0xbd705b||c===0x81a591||c===0xb58271||c===0xd9cebe)return finish.track;
 if(meadow.has(c))return finish.lawn;
 if(c===0xe6e7e1||c===0xdadfd8||c===0xc7aaa0||c===0xe0c4a6||c===0xd2cec3||c===0xe3ddce||c===0xe9dfce||c===0xb7ada1||c===stone&&w>1.9&&h<.38)return finish.paving;
 if((c===0xa64b40||c===0xeee5d6||c===roof||c===0xf0f0ec||c===0xe04d40||c===white&&w>3&&d>3))return finish.stucco;
 if(c===0x647478||c===0x657579||c===slate||c===0x456866||c===0x364b52||c===tile)return finish.metal;
 return finish.paint
}
function motifSeed(n){
 let s=n|0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
// RGBA 依次为细砂、层叠云纹、斑驳色差和草叶纹。用周期噪声消除接缝。
function makeNoiseAtlas(){
 const size=512,R=motifSeed(362),a=new Uint8Array(size*size*4),big=new Float32Array(size*size);
 for(let n=4;n<=256;n*=2){
  const src=Float32Array.from({length:n*n},R);
  const wt=Math.pow(.57,Math.log2(n/4))*.438;
  for(let j=0;j<size;j++){
   let y=j*n/size|0,t=j*n/size-y;t=t*t*(3-2*t);
   let i0=y*n,i1=(y+1)%n*n;
   for(let i=0;i<size;i++){
    let x=i*n/size|0,u=i*n/size-x;u=u*u*(3-2*u);
    const X=(x+1)%n,val=mix(mix(src[i0+x],src[i0+X],u),mix(src[i1+x],src[i1+X],u),t);
    let k=i+j*size;
    big[k]+=val*wt;
    if(n===32)a[k*4+2]=val*255
   }
  }
 }
 for(let k=0;k<big.length;k++){
  const o=k*4;
  a[o]=R()*255;a[o+1]=clamp((big[k]-.5)*1.58+.51,0,1)*255;
  a[o+3]=R()*165+46
 }
 for(let i=0;i<59000;i++){
  let x=R()*size|0,y=R()*size|0,dx=R()-.5,l=2+R()*7,n=R()*245;
  for(let j=0;j<l;j++)a[4*((x+Math.round(dx*j)+size)%size+((y+j)%size)*size)+3]=n
 }
 const m=new T.DataTexture(a,size,size);m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;
 m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());m.needsUpdate=true;
 return m
}
const noiseAtlas=makeNoiseAtlas();
const styleUniforms={
 grains:{value:noiseAtlas},ambientMap:{value:null},contactArea:{value:v(0,0,1)},warm:{value:0},keyLight:{value:v(-.6,.7,.45).normalize()},
 mistColor:{value:new T.Color(0xd8e4ed)},modelStudy:{value:0},skyTint:{value:new T.Color(0x4383bc)}
};
function bakeContact(){
 // 覆盖整个底座并在四周留白，避免贴图边缘将沿河树影拉到沙盘外。
 const extent=siteBounds.getSize(new T.Vector2());
 const span=Math.max(extent.x,extent.y)+32,n=1536,s=n/span;
 const area=styleUniforms.contactArea.value;
 area.set(siteCenter.x-span/2,siteCenter.y-span/2,span);
 const tex=graphic(n,n,(ctx,W,H)=>{
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.scale(s,s);ctx.translate(-area.x,-area.y);
  ctx.fillStyle='rgba(42,31,22,.60)';ctx.shadowColor='rgba(28,22,18,.7)';ctx.shadowBlur=3.5*s;
  for(let [x,z,w,d] of footprints)ctx.fillRect(x-w*.5,z-d*.5,w,d);
  ctx.shadowBlur=.9*s;ctx.shadowColor='rgba(38,28,18,.58)';
  for(let [x,z,w,d] of footprints)ctx.fillRect(x-w*.5,z-d*.5,w,d);
  for(let [x,z,r] of trunks){
   let g=ctx.createRadialGradient(x,z,0,x,z,2.88);
   g.addColorStop(0,'#252219b0');g.addColorStop(.36,'#423e3038');g.addColorStop(1,'#423e3000');
   ctx.fillStyle=g;ctx.fillRect(x-3,z-3,6,6)
  }
 });
 tex.colorSpace=T.NoColorSpace;styleUniforms.ambientMap.value=tex
}


// 单位为米，以世界坐标贴图。相邻面和同一面上的多个构件共享拼缝。
// 沿屏幕导数淡出亚像素花纹，避免航拍时瓦楞、勾缝和窗格闪烁。
const finishGLSL=`
 varying vec3 vSite;
 varying vec3 vAxis;
 varying vec2 vPane;
 varying float vSkin;
 uniform sampler2D grains,ambientMap;
 uniform float warm,modelStudy;
 uniform vec3 keyLight,mistColor,skyTint,contactArea;
 float lot(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1137,.1379));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
 float seam(float p,float w){
  float deriv=max(.001,fwidth(p));
  return (1.-smoothstep(w-deriv*.46,w+deriv*.61,.5-abs(fract(p)-.5)))*(1.-smoothstep(.33,.9,deriv));
 }
 float tilework(vec2 p,vec2 s,float gap,float offset,float contrast){
  vec2 t=p/s;
  float u=t.x+offset*mod(floor(t.y),2.);
  float lines=max(seam(u,gap/s.x),seam(t.y,gap/s.y));
  float grain=(lot(floor(vec2(u,t.y)))-.5)*(1.-smoothstep(.2,.9,length(fwidth(t))));
  return 1.+grain*contrast-lines*.34;
 }
`;
const surfaceGLSL=`
 vec3 norm=normalize(vAxis),vn=abs(norm),eye=normalize(vSite-cameraPosition);
 vec2 uvw=vn.y>.68?vSite.xz:vec2(vn.x>vn.z?vSite.z:vSite.x,vSite.y);
 vec4 fine=texture2D(grains,uvw*.1023);
 vec4 rough=texture2D(grains,uvw*.032);
 float powder=(fine.r-.5)*.14+(rough.b-.5)*.035;
 float k=1.+powder*.36;
 vec3 added=vec3(0.);
 float shine=0.;
 int id=int(vSkin+.5);
 if(id==1){
  k=tilework(uvw,vec2(.87,.637),.009,0.,.065)+powder+(fine.g-.52)*.08;
 }else if(id==2){
  k=tilework(uvw,vec2(.076,.22),.0035,0.,.09)+powder;
 }else if(id==3){
  vec3 r=reflect(eye,norm);
  float grazing=pow(1.-min(1.,abs(dot(norm,eye))),3.);
  vec2 ru=vec2(r.x+r.z,r.y)*.54+vSite.xy*.0017;
  vec4 canopy=texture2D(grains,ru);
  float haze=smoothstep(.025,.258,r.y+canopy.g*.45-.224);
  vec3 skyGlass=mix(vec3(.063,.12,.107),mix(mistColor,skyTint,smoothstep(.02,.76,r.y))*.74,haze);
  float curtain=.76+.21*sin(uvw.x*14.)+.08*rough.g;
  float floorBand=smoothstep(.22,.24,fract((vSite.y+.45)/3.82));
  vec3 room=diffuseColor.rgb*vec3(.076,.188,.207)*curtain*(.47+.53*floorBand);
  float glint=pow(max(dot(r,keyLight),0.),120.);
  float branches=(1.-smoothstep(.41,.59,canopy.g*.73+texture2D(grains,ru*1.65+.8).g*.27-r.y*.31+.06));
  skyGlass=mix(skyGlass,vec3(.07,.14,.09),branches*.49*(1.-smoothstep(.015,.20,r.y)));
  added=mix(room,skyGlass,.086+grazing*.38+.48*haze)+glint*vec3(.92,.76,.56);
  added*=.72+.31*smoothstep(.03,.13,min(vPane.x,1.-vPane.x));
  shine=.91;
 }else if(id==4){
  k=1.+powder*2.95+(fine.g-.5)*.18+(rough.g-.5)*.34;
  if(abs(vSite.x)<5.&&vSite.z>5.&&vSite.z<139.)k+=.105*cos(vSite.x*2.82)+.05*sin(vSite.x*7.39);
  added=mix(vec3(.7,.7,.62),mistColor,.5);
  shine=.073*pow(1.-abs(eye.y),6.)*(.57+rough.g*.6);
 }else if(id==5){
  k=tilework(uvw,vec2(.72,.366),.009,.5,.18)+powder*1.4+(rough.g-.5)*.18;
 }else if(id==6||id==13){
  k=1.+(fine.a-.5)*.86+(rough.g-.5)*.38+(fine.b-.5)*.2+powder*2.;
  diffuseColor.rgb*=mix(vec3(.78,.91,.58),vec3(1.26,1.05,1.23),fine.g);
 }else if(id==7){
  k=.93+.08*sin(uvw.x*29.)*(1.-smoothstep(.04,.17,fwidth(uvw.x)))-.32*seam(uvw.x/1.08,.013)+powder;
 }else if(id==8||id==10){
  vec4 b=texture2D(grains,uvw*vec2(1.,.113));
  k=1.+(b.g-.5)*.38+(b.b-.5)*.26+powder*2.;
  if(id==10){
   vec4 flake=texture2D(grains,uvw*vec2(.557,.241));
   k*=.77+.45*smoothstep(.384,.426,flake.g)+.47*smoothstep(.61,.64,flake.g+b.b*.057);
   k*=.58+.42*smoothstep(0.,1.36,vSite.y);
  }
 }else if(id==9){
  k=1.+powder+(fine.g-.5)*.09+(rough.g-.5)*.137;
 }else if(id==11){
  k=.94+powder+pow(abs(dot(reflect(eye,norm),keyLight)),22.)*.42;
 }else if(id==12){
  k=1.+powder*2.11+(rough.g-.5)*.195;
 }else if(id==14){
  vec4 w=texture2D(grains,uvw*vec2(.045,.41));
  k=.84+.38*(w.g-.5);
  added=mix(vec3(.035,.175,.16),mistColor,.23+.18*w.g);
  shine=.63*(1.-abs(eye.y)*.65);
 }else if(id==20){
  added=vec3(1.8,1.05,.38);
  shine=warm*.97;
 }else if(id==17){
  vec2 p=(vPane-.5)*vec2(1.54,1.)+vec2(.23,0.);
  float a=atan(p.x,p.y),r=length(p);
  float rotor=.32+.17*sin(3.*a+r*6.)+.08*pow(sin(a*14.),8.);
  k=mix(rotor+.16*seam(r*22.,.17),.92,smoothstep(.387,.409,r));
  k+=.18*(1.-smoothstep(.061,.080,r));
  k-=.46*step(.43,p.x)*(1.-step(.025,abs(p.y+.22)));
 }else if(id==19){
  float edge=min(min(vPane.x,1.-vPane.x),min(vPane.y,1.-vPane.y));
  k=(tilework(uvw,vec2(2.6,2.1),.014,0.,.069)+.225*(fine.g-.5)+.098*(rough.g-.5)+powder)*(.6+.4*smoothstep(0.,.059,edge));
 }else if(id==18){
  vec3 sw=texture2D(grains,(uvw+.07*rough.gb)*vec2(.64,.43)).rgb;
  k=.97+powder*2.+(sw.g-.47)*.7+(sw.b-.5)*.23;
  k*=.59+.41*smoothstep(.35,1.16,vSite.y);
  diffuseColor.rgb*=mix(vec3(.79,1.,.55),vec3(1.09,1.,.96),smoothstep(.3,.74,sw.g));
 }else if(id==15){
  k=tilework(uvw,vec2(.38,.14),.005,.5,.12)+powder*1.27;
 }
 vec2 av=(vSite.xz-contactArea.xy)/contactArea.z;
 float contact=texture2D(ambientMap,vec2(av.x,1.-av.y)).r;
 float occlusion=1.-(1.-contact)*.76*smoothstep(-1.3,-.25,vSite.y)*(1.-smoothstep(0.,2.35,vSite.y));
 diffuseColor.rgb=mix(diffuseColor.rgb*k,id==3?vec3(.29,.39,.43):vec3(.816,.832,.815)*diffuse,modelStudy);
 diffuseColor.rgb*=occlusion;
`;
function dressMaterial(m,id=0){
 if(m.customProgramCacheKey===finishCache)return;
 m.customProgramCacheKey=finishCache;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,styleUniforms,{surfaceKind:{value:id}});
  s.vertexShader=`varying vec3 vSite,vAxis;
 varying vec2 vPane;
 varying float vSkin;
 uniform float surfaceKind;
 #ifdef USE_INSTANCING
 attribute float surfaceId;
 #endif
`+s.vertexShader.replace('#include <project_vertex>',`
 #ifdef USE_INSTANCING
  vSkin=surfaceId;vSite=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
  vAxis=mat3(instanceMatrix)*normal;
 #else
  vSkin=surfaceKind;vSite=(modelMatrix*vec4(transformed,1.)).xyz;
  vAxis=normal;
 #endif
 vPane=uv;
 #include <project_vertex>`);
  s.fragmentShader=finishGLSL+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+surfaceGLSL)
  .replace('#include <opaque_fragment>',`
   outgoingLight=mix(outgoingLight,added,shine*(1.-modelStudy));
   #include <opaque_fragment>`)
 }
}
function finishCache(){return 'lcyz-wall-v5'}

// 白天与落日共用一张连续天空，雾色、窗面和云层跟随同一个太阳方向。
const skyDome=new T.Mesh(new T.SphereGeometry(1350,40,25),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,fog:false,uniforms:styleUniforms,
 vertexShader:`varying vec3 d;
 void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
 fragmentShader:`
 varying vec3 d;
 uniform vec3 skyTint,mistColor,keyLight;
 uniform float warm,modelStudy;
 uniform sampler2D grains;
 void main(){
  vec3 r=normalize(d);
  float e=smoothstep(-.1,.7,r.y);
  float mu=max(0.,dot(r,keyLight));
  vec3 skyVal=mix(mistColor,skyTint,pow(e,.53));
  vec2 p=r.xz*.185/max(.037,r.y+.096);
  float t=texture2D(grains,p).g*.71+texture2D(grains,p*1.97+.4).g*.22+texture2D(grains,p*4.67).g*.12;
  float cloud=smoothstep(.465,.74,t)*smoothstep(-.038,.2,r.y);
  vec3 light=mix(vec3(1.11,1.09,1.04),vec3(1.25,.71,.39),warm);
  skyVal=mix(skyVal,light*(.83+.13*t+.07*mu),cloud*.91);
  skyVal+=light*(.39*pow(mu,8.)+1.22*pow(mu,210.)+2.*smoothstep(.99976,.99991,mu));
  gl_FragColor=vec4(mix(skyVal,vec3(.81,.88,.91),modelStudy),1.);
  #include <colorspace_fragment>
 }`
}));
skyDome.frustumCulled=false;skyDome.renderOrder=-10;scene.add(skyDome);
let seasonLight=0;
function setLighting(p){
 seasonLight=p;
 const sunset=p===1,model=p===2;
 styleUniforms.modelStudy.value=model?1:0;
 styleUniforms.warm.value=sunset?1:0;
 styleUniforms.skyTint.value.set(sunset?0x627ca8:0x478bc3);
 styleUniforms.mistColor.value.set(model?0xe2eaee:sunset?0xffcf9b:0xdcebf1);
 scene.fog.color.copy(styleUniforms.mistColor.value);
 sun.position.set(...(sunset?[-394,148,237]:[-242,354,318]));
 styleUniforms.keyLight.value.subVectors(sun.position,sun.target.position).normalize();
 sun.color.set(sunset?0xffb263:0xfff2d7);sun.intensity=sunset?3.84:2.91;
 sky.color.set(sunset?0xb8c5eb:0xdaeaff);sky.groundColor.set(sunset?0xffc39a:0xfde7d2);
 sky.intensity=sunset?1.46:1.84;fill.intensity=sunset?.12:.29;
 renderer.shadowMap.needsUpdate=true
}
setLighting(0);

