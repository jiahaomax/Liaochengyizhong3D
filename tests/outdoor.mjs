// node --test tests/outdoor.mjs
// 依照网页脚本顺序生成室外场景，用网页的 move() 逐步行走。
// 只代替浏览器绘图、控件和计时器。保持室内模型在加载中，验证室外能独立使用。
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {checkInscription} from './support/inscription.mjs';

function outdoorScene() {
  const read = path => readFileSync(new URL('../web/' + path, import.meta.url), 'utf8');
  const noop = () => {};
  const gradient = () => ({ addColorStop: noop });
  const canvas = new Proxy({ createLinearGradient: gradient, createRadialGradient: gradient },
    { get: (target, key) => target[key] ?? noop });
  const element = () => ({
    style: {setProperty: noop}, classList: {toggle: noop, contains: () => false},
    getContext: () => canvas, click() { this.onclick?.(); }, append: noop, setAttribute: noop, insertAdjacentHTML: noop,
    addEventListener: noop, getAttribute: () => null, dataset: {}
  });
  const nodes = new Map();
  const context = createContext({
    document: {
      body: element(), createElement: element, querySelectorAll: () => [],
      querySelector(key) {
        if (!nodes.has(key)) nodes.set(key, element());
        return nodes.get(key);
      }
    },
    window: {addEventListener: noop}, location: {hash: ''}, performance,
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    requestAnimationFrame: noop, setTimeout: noop, clearTimeout: noop,
    matchMedia: () => ({matches:false}), fetch: () => new Promise(noop)
  });
  for (const [,file] of read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)) {
    runInContext(read(file), context, {filename: file});
    if (file === 'vendor/three.min.js') {
      context.THREE.WebGLRenderer = class {
        shadowMap = {};
        capabilities = {maxTextureSize: 4096, getMaxAnisotropy: () => 1};
        setClearColor() {} setPixelRatio() {} setSize() {} setRenderTarget() {} render() {}
      };
    }
  }
  return runInContext('({uncertainty, highlight, points, pos, move, setWalk, allowed, routeFrame, filmViews, eastBay, eastLane, buildLane, smallCourts, hoops, oval, inner, laneCount, laneWidth, pitchCenter, eastLink, gymWestSteps, sitePlan, xingzhiRoof, inspectionView, direction, street, mapRoads, safeSpot, geographyPaths, gardenMouths, avenueBeds, gardenJoin, avenueEdge, bankWalk, shore, west, yuanSteps, yuanPath, scene, seasons, geo, trunks, grounds, styleUniforms, siteCenter, siteRadius, mapFrame, horizon, avenueCenter, avenueSpan, avenueLink, eastCourt, westShelter, westArbor, westBounds, westOutline, inside, campus, wetAreas, clipWater, cropReflection, T})', context);
}

const {uncertainty, highlight, points, pos, move, setWalk, allowed, routeFrame, filmViews, eastBay, eastLane, buildLane, smallCourts, hoops, oval, inner, laneCount, laneWidth, pitchCenter, eastLink, gymWestSteps, sitePlan, xingzhiRoof, inspectionView, direction, street, mapRoads, safeSpot, geographyPaths, gardenMouths, avenueBeds, gardenJoin, avenueEdge, bankWalk, shore, west, yuanSteps, yuanPath, scene, seasons, geo, trunks, grounds, styleUniforms, siteCenter, siteRadius, mapFrame, horizon, avenueCenter, avenueSpan, avenueLink, eastCourt, westShelter, westArbor, westBounds, westOutline, inside, campus, wetAreas, clipWater, cropReflection, T} = outdoorScene();

function walk(path) {
  const [x,z] = path[0];
  setWalk(x,z);
  for (const [u,v] of path) {
    move(u-pos.x,v-pos.z);
    assert.ok(Math.hypot(pos.x-u,pos.z-v)<1e-6,
      `去 (${u.toFixed(2)}, ${v.toFixed(2)}) 时停在 (${pos.x.toFixed(2)}, ${pos.z.toFixed(2)})`);
  }
}
function roundTrip(path) {
  walk(path);
  walk([...path].reverse());
}

test('步行地点、视频中的地面机位均能原地落脚', () => {
  for (const [name,x,z] of points) assert.ok(allowed(x,z),name);
  for (const {name,point,pose} of Object.values(filmViews)) {
    if (point == null) continue;
    const [x,z] = pose ?? points[point].slice(1);
    assert.ok(allowed(x,z),name);
  }
});

test('从西门经栋梁大道和连廊往返操场，整条导览路线均可步行', () => {
  const path = Array.from({length:811}, (_,i) => routeFrame(i/10));
  roundTrip(path);
  assert.ok(!allowed(-24,148) && !allowed(24,148), '场边围栏不可横穿');
});

test('从栋梁大道走到停车棚，从两处柱间进出，穿过棚内', () => {
  const {x,z,len,roadZ} = eastBay;
  const a=x-len/2+1.7, b=x+len/2-2.7;
  roundTrip([[0,roadZ],[a,roadZ],[a,z],[b,z],[b,roadZ],[143,roadZ]]);
  assert.ok(!allowed(138.94,44.18),'东端灯杆');
  assert.ok(!allowed(x,z-4.56),'棚后墙');
});

test('地理园木架和踏石能绕一圈，地球仪和景石不可穿越', () => {
  const ring = Array.from({length:65}, (_,i) => {
    const a = Math.PI*i/32;
    return [-25.1+5.65*Math.cos(a),28.4+5.65*Math.sin(a)];
  });
  roundTrip(ring);
  assert.ok(!allowed(-12.32,29.66) && !allowed(-25.1,28.4));
});

test('南庭双廊纵向走通，从大道穿过廊柱间隙绕石池一周', () => {
  for (const x of [-47.42,-33.78]) {
    roundTrip([[x,99],[x,133]]);
    for (const z of [106.08,115.7,125.33]) roundTrip([[x-2.4,z],[x+2.4,z]]);
    assert.ok(!allowed(x+1.46,102.85),'座板不可穿越');
  }
  roundTrip([[0,116.6],[-37,116.6],[-37,107.5],[-44,107.5],[-44,129.6],[-37,129.6],[-37,116.6]]);
  assert.ok(!allowed(-40.6,118.25),'石池中心');
});

test('田径场八条跑道逐道绕行，双向经过直道和弯道', () => {
  assert.equal(laneCount,8);
  for (let i=0; i<laneCount; i++) {
    const lane = oval(inner+(i+.5)*laneWidth);
    roundTrip([...lane,lane[0]]);
  }
});

test('六片篮球场中线通畅，篮架底座阻挡步行', () => {
  for (const dz of [-hoops.dz,0,hoops.dz]) {
    const t=hoops.z+dz;
    roundTrip([[hoops.x-16,t],[hoops.x+16,t]]);
    for (const dx of [-hoops.dx,hoops.dx]) for (const s of [-1,1]) {
      assert.ok(!allowed(hoops.x+dx,t+s*15.05),'篮架底座');
    }
  }
});

test('行知楼折廊两端接楼，廊底可从大道穿至东侧路口', () => {
  const {west,east,north,turn,south,endWest,endEast}=eastLink;
  assert.equal(south,sitePlan.chase[2]);
  assert.ok(sitePlan.xFront[3]<north && north<turn && turn<south);
  assert.ok(west<east && east<endWest && endWest<sitePlan.xWing[0] && sitePlan.xWing[0]<endEast);
  roundTrip([[0,44],[25,44],[25,36.75],[21.6,36.75],[21.6,44],[84,44]]);
});

test('两座大球门和四座小球门均可走到门线，不能穿过门柱和后网', () => {
  const [x,z]=pitchCenter;
  for (const s of [-1,1]) {
    const end=x+s*47.17, side=z+s*32.95;
    roundTrip([[x,z],[end,z]]);
    assert.ok(!allowed(end,z+3.64) && !allowed(end+1.6*s,z));
    for (const u of [x-23.5,x+23.5]) {
      roundTrip([[u,z],[u,side]]);
      assert.ok(!allowed(u+2.5,side) && !allowed(u,side+s));
    }
  }
});

test('东翼场馆西侧低阶平稳上下，平台两侧、北面高阶和红楼外梯不可横穿', () => {
  const {x,z,count,tread,width,height,landing,grade}=gymWestSteps;
  const foot=x-landing-count*tread;
  for (const dz of [0,-width/2+1,width/2-1]) {
    const path=[[foot-1,z+dz]];
    for(let j=0;j<count;j++) path.push([foot+(j+.5)*tread,z+dz]);
    path.push([x-1,z+dz]);
    roundTrip(path);
    for(const dir of [1,-1]){
      setWalk(dir===1?foot-.8:x-1,z+dz);
      const n=80,dx=dir*(x-1-foot+.8)/n;
      for(let i=0;i<n;i++){
        const y=pos.y;
        move(dx,0);
        assert.ok((pos.y-y)*dir>=-1e-6 && Math.abs(pos.y-y)<.025,'踏步处视角突跳');
      }
      assert.ok(Math.abs(pos.y-(1.74+(dir===1?height-grade:0)))<1e-6);
    }
  }
  assert.ok(!allowed(x-.48,z),'场馆玻璃门');
  for (const s of [-1,1]) assert.ok(!allowed(x-1,z+s*width/2),'平台侧沿');
  assert.ok(!allowed(154.4,120.3) && !allowed(173.2,115.5),'北面高阶和外梯');
});

test('车棚前后两排立柱和蓝牌均拦住行人，三条棚下东西向路线均可往返', () => {
  const {x,z,len,span}=eastBay;
  const start=x-len/2,front=z+span/2;
  for(let i=0;i<=16;i++){
    const px=start+i*len/16;
    for(const t of [front-.65,z-span/2+.48])assert.ok(!allowed(px,t),'车棚立柱');
    if(i%2===0&&i<16)assert.ok(!allowed(px+.47,front-.28),'提示牌');
  }
  for(const dz of [-2,0,2])roundTrip([[start+1,z+dz],[start+len-1,z+dz]]);
});

test('行知楼南廊可沿各柱内侧步行，底层柱脚和折廊承重柱不可穿过', () => {
  const [west,east,,south]=sitePlan.xWing;
  roundTrip([[east+1,south+.95],[west+.66,south+.95],[west+2.8,south+.95],[west+2.8,36.85],[20,36.85]]);
  for(let j=0;j<=10;j++)assert.ok(!allowed(west+.48+j*(east-west-.96)/10,south+1.79));
  for(const z of [eastLink.north+1.01,eastLink.south-2.4]) {
    for(const x of [14.95,18.2])assert.ok(!allowed(x,z));
  }
});

test('对照机位还原相机位置和朝向，缺值或越界时保持原位', () => {
  const eye=[143,1.7,111],target=[154.4,6.5,132];
  assert.ok(inspectionView('look='+eye+','+target));
  const ray=direction(),distance=Math.hypot(11.4,4.8,21);
  for (const [i,axis] of ['x','y','z'].entries()) {
    assert.equal(pos[axis],eye[i]);
    assert.ok(Math.abs(pos[axis]+ray[axis]*distance-target[i])<1e-6);
  }
  for(const key of ['look=4.1,1.7','look=,1.7,4,2,3,4','look=0,0,0,0,0,0','look=0,7,0,0,7,0','look=0,7,0,Infinity,0,0','look=0,7,0,0,7000,1','gym']) {
    assert.ok(!inspectionView(key),key);
    assert.equal(pos.x,143);
  }
});

test('沿运河道路到桥西头再回校，桥栏及斜墙从两侧都不可穿越', () => {
  roundTrip(street);
  roundTrip([[-118,-5],[-92,0],[-65,0],[-38,0],[0,0]]);
  for(const offset of [-3,3])roundTrip([[-117,-4.81+offset],[-97,-.96+offset]]);
  for(const [x,z,dz] of [[-94,-.38,6],[-95,-.5,6],[-117.95,-5,-5],[-117,-5,5]]) {
    setWalk(x,z);
    move(0,dz);
    assert.ok(Math.abs(pos.z-z)<4.15 && Math.abs(pos.z-z)>3,'桥面可走至栏前');
  }
  for (const x of [-53,-42]) {
    setWalk(x,27);move(x===-53?11:-11,0);
    assert.ok(Math.abs(pos.x+47.4)>.53&&(pos.x+47.4)*(x+47.4)>0);
  }
  const spot=safeSpot(-47.4,27);
  assert.ok(spot && allowed(...spot) && Math.hypot(spot[0]+47.4,spot[1]-27)>.54);
});

test('西岸步道两端与西门之间可往返，步行不能进入河道', () => {
  roundTrip([[-92,0],[-118,-5],[-123.83,-6]]);
  roundTrip(bankWalk);
  for(const path of [bankWalk,[...bankWalk].reverse()]){
    const [[x,z],[a,b]]=path,k=1.73/Math.hypot(a-x,b-z);
    for(const s of [-k,k])assert.ok(allowed(x+s*(b-z),z-s*(a-x)),'西岸路缘需有草坪承托');
  }
  for(let i=1;i<shore.length;i++) {
    const [a,b]=shore[i-1],[c,d]=shore[i],[u,v]=west[i-1],[w,k]=west[i];
    for(let z=b+1;z<k;z+=3){
      if(Math.abs(z)<12)continue;
      const eastX=a+(z-b)*(c-a)/(d-b),westX=u+(z-v)*(w-u)/(k-v);
      for(let x=westX+.5;x<eastX;x++)assert.ok(!allowed(x,z),[x,z].join(','));
    }
  }
  assert.ok(!allowed(-207,197));
});

test('中心路与东翼纵路接缝有连续铺装，北院七条采样线均可往返', () => {
  const paved=(x,z)=>mapRoads.some(([a,b,w,d])=>Math.abs(x-a)<=w/2+1e-6&&Math.abs(z-b)<=d/2+1e-6);
  for(let j=0;j<=40;j++){
    assert.ok(paved(12.5+j*.1,0));
    assert.ok(paved(120,104+j*.06));
  }
  for(let x=38;x<=44;x++)roundTrip([[x,-1],[x,-24]]);
  roundTrip([[0,0],[41,0],[41,-24]]);
  roundTrip([[0,49.08],[83.7,49.08],[83.7,101],[120,101],[120,188]]);
  roundTrip([[83.7,101],[192,101],[192,183]]);
});

test('三处室外门厅均可登阶、到门前再下阶，玻璃门保持关闭', () => {
  for(const [x,z,dx,dz] of [[.3,sitePlan.office[3],0,1],[sitePlan.yifu[0],-.4,-1,0],[sitePlan.xFront[0],25.5,-1,0]]){
    const point=d=>[x+dx*d,z+dz*d];
    const stairs=Array.from({length:31},(_,i)=>point(4.3-i*.1));
    roundTrip(stairs);
    walk(stairs);
    assert.ok(Math.abs(pos.y-2.21)<1e-6);
    move(-dx*1.8,-dz*1.8);
    assert.ok(Math.hypot(pos.x-x,pos.z-z)>1.06 && !allowed(...point(.67)));
    walk([...stairs].reverse());
    assert.ok(Math.abs(pos.y-1.74)<1e-6);
  }
});

test('门柱、伸缩门、路桩、灯杆和长椅有阻挡，西门中段保持开放', () => {
  for(let z=-2.4;z<=2.4;z+=.8)roundTrip([[-55,z],[-33,z]]);
  for(const x of [-47.2,-41.2])assert.ok(!allowed(x,-4.36));
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)assert.ok(!allowed(-41+.58*i,s*4.24));
    assert.ok(!allowed(-37.1,4.53*s)&&!allowed(-46.65,4.01*s));
  }
  for(const [x,z] of [[-44.977,20.32],[-46.5,9.5],[-35,-8.6],[5.52,33],[-18,-5.42],[-6.3,5],[7.84,14],[34,135.9],[-33,20.5],[-71,146.68]])
    assert.ok(!allowed(x,z),'有构件的位置 '+x+', '+z);
});

test('西门简模也能辨认聊、城、第、中、学的关键笔画与留白',()=>{
  const title=scene.getObjectByName('westgate.letters');
  assert.ok(title?.isMesh&&title.geometry.index&&!title.material.map);
  checkInscription(T,title);
});

test('西门的两处墙头、南窗入口与开放车道互相衔接',()=>{
  for(const [x,z] of [[-46,-20.7],[-46,-16],[-46,-13.15],[-47.15,-9.5],[-42.27,-4.36],
    [-44.97,16.4],[-45.46,14.31],[-46.8,3.22],[-46.8,-3.26],[-47,5.1]]){
    assert.ok(!allowed(x,z),[x,z].join(','))
  }
  // 从外墙看牌匾、转角西窗、进校到南门扇前。释放已撤走的原简模花池位置。
  roundTrip([[-50.15,-10.71],[-50.15,-7.62],[-49.28,-7.62],[-49.28,0],[-44.8,0],[-44.8,-4.89]]);
  setWalk(-44.8,-4.89);move(0,-3);
  assert.ok(pos.z> -5.85,'不穿入值班室');
  setWalk(-50,9.5);move(8,0);
  assert.ok(pos.x< -47,'不穿过校名墙和花台');
  roundTrip([[-52,0],[-43,0],[-33,0],[-10,0]])
});

test('东庭和筑梦楼南侧棚柱有碰撞，球场边栏与球网仍可绕过', () => {
  for(const x of [45.6,52.73])for(const z of [93.76,96.9])assert.ok(!allowed(x,z));
  for(const x of [19.62,70.4])for(let i=-2;i<=2;i++)for(const s of [-1,1])
    assert.ok(!allowed(x+i*3.5,121.6+s*1.85));
  // 两张旧网的位置已按影像校正。保留旧绕行路线，并从新网两端各绕行一次。
  for(const z of [116.69,134.47]){
    roundTrip([[104,z-2],[98.9,z-2],[98.9,z+2],[104,z+2]]);
  }
  for(const [x,z,across] of smallCourts.centers){
    const at=(u,v)=>across?[x-v,z+u]:[x+u,z+v];
    for(const u of [0,-smallCourts.post,smallCourts.post])assert.ok(!allowed(...at(u,0)));
    for(const s of [-1,1])roundTrip([at(0,-2),at(5.1*s,-2),at(5.1*s,2),at(0,2)]);
  }
  assert.ok(!allowed(110.2,169)&&!allowed(110.2,229));
  roundTrip([[108,153],[108,147],[113,147]]);
});

test('地理园四条曲径沿铺装中心往返，长椅留在路旁', () => {
  for(const [,points] of geographyPaths){
    const path=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
    roundTrip(path.getPoints(points.length*24).map(p=>[p.x,p.z]));
  }
  assert.ok(!allowed(-9.43,44.2));
});

test('圆梦楼天井曲径接东侧通道，西端弧阶可正向和侧向上下', () => {
  const path=new T.CatmullRomCurve3(yuanPath.map(([x,z])=>new T.Vector3(x,0,z)));
  roundTrip([...path.getPoints(130).map(p=>[p.x,p.z]),[-14,74.77],[-6,74.77],[0,74.77]]);
  const t=yuanSteps;
  for(const a of [-.75,0,.75]){
    const onStep=r=>[t.x+r*Math.cos(a),t.z+t.aspect*r*Math.sin(a)];
    const stairs=Array.from({length:31},(_,i)=>onStep(t.radius+.27-i*.085));
    roundTrip(stairs);
    setWalk(...stairs[0]);
    for(const [x,z] of stairs){
      const last=pos.y;
      move(x-pos.x,z-pos.z);
      assert.ok(pos.y>=last-1e-5&&pos.y-last<.03);
    }
    assert.ok(Math.abs(pos.y-1.74-t.rise*t.count)<.001);
  }
});

test('树冠、落叶枝梢和灌木避开各栋建筑、西侧长棚与南庭木架', () => {
  const bounds=[...Object.entries(sitePlan),['圆梦楼西侧长棚',westBounds[0]],['南庭木架',westBounds[1]]],m=new T.Matrix4(),p=new T.Vector3();
  // 按平面的实际角点检查，即使贴图的角落透明也留出空间。
  const twigs=new Set(seasons.twigs);
  let leaves=0,branches=0;
  for(const mesh of scene.children){
    if(!mesh.isInstancedMesh)continue;
    const fan=mesh.material.alphaTest>.3;
    const stem=mesh.geometry.parameters?.radiusTop===geo.branch.parameters.radiusTop;
    if(!fan&&!twigs.has(mesh)&&!stem)continue;
    if(fan)leaves+=mesh.count;else branches+=mesh.count;
    const g=mesh.geometry.attributes.position;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      const box=new T.Box3();
      for(let j=0;j<g.count;j++)box.expandByPoint(p.fromBufferAttribute(g,j).applyMatrix4(m));
      for(const [id,[a,b,c,d]] of bounds){
        if(box.max.x<=a||box.min.x>=b||box.max.z<=c||box.min.z>=d)continue;
        assert.ok(false,id+' 范围内有枝叶 '+box.getCenter(p).toArray().map(v=>v.toFixed(2)));
      }
    }
  }
  assert.ok(leaves>trunks.length&&branches>trunks.length,'枝叶实例均已加载');
});

test('底座和树下的接触阴影在纹理四边都留出空白', () => {
  const {x,y,z:span}=styleUniforms.contactArea.value;
  for(const [u,v] of [...grounds,...trunks]){
    const margin=Math.min(u-x,v-y,x+span-u,y+span-v);
    assert.ok(margin>=10,'贴图边缘需避开树影 '+u+', '+v);
  }
});

test('小地图覆盖整个底座，校外环境的树冠实例在底座之外', () => {
  for(const [x,z] of grounds){
    const u=mapFrame.x+x*mapFrame.scale,v=mapFrame.y+z*mapFrame.scale;
    assert.ok(u>=19.99&&u<=500.01&&v>=19.99&&v<=404.01,'小地图应留出指针宽度');
  }
  const m=new T.Matrix4(),p=new T.Vector3();
  let count=0;
  for(const mesh of horizon.children){
    if(!mesh.isInstancedMesh||!mesh.material.alphaTest)continue;
    const g=mesh.geometry.attributes.position;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      for(let j=0;j<g.count;j++){
        p.fromBufferAttribute(g,j).applyMatrix4(m);
        assert.ok(Math.hypot(p.x-siteCenter.x,p.z-siteCenter.y)>siteRadius);
      }
      count++;
    }
  }
  assert.ok(count>0);
});

test('栋梁大道连廊保留两排十四格窗，玻璃之间通透，顶板与女儿墙上下接合',()=>{
  const {north,south,panes,bays,accents,deck}=avenueLink;
  assert.equal(bays,14);
  assert.equal(panes.length,2);
  assert.equal(accents.map(row=>row.join(',')).join('/'),'0,6,7,13/2,4,9,11');
  const glass=scene.children.filter(m=>m.name==='avenue-glass');
  assert.equal(glass.length,2);
  scene.updateMatrixWorld(true);
  const pieces=scene.children.filter(m=>m.visible&&(m.isInstancedMesh||glass.includes(m)));
  const ray=(a,b,d)=>new T.Raycaster(new T.Vector3(...a),new T.Vector3(...b),0,d).intersectObjects(pieces,false);
  for(const [lo,hi] of panes){
    const x=sitePlan.yuanN[1]+5.5*avenueSpan/bays;
    const hits=ray([x,(lo+hi)/2,north-.5],[0,0,1],south-north+1);
    const layers=new Set(hits.map(h=>h.object));
    assert.equal(layers.size,2);
    for(const g of glass)assert.ok(layers.has(g)&&g.material.transparent&&!g.material.depthWrite);
  }
  for(const z of [north,south]){
    const hit=ray([avenueCenter,deck+1,z],[0,-1,0],2)[0];
    assert.ok(hit&&hit.point.y>deck+.58);
  }
  const roof=ray([avenueCenter,deck+1,(north+south)/2],[0,-1,0],2)[0];
  assert.ok(roof&&Math.abs(roof.point.y-deck)<.001);
  for(const x of [-2.75,.1,3.75])roundTrip([[x,north-4],[x,south+4]]);
});

test('从栋梁大道穿过西翼走廊到东庭，廊下三线、三条园路和南棚均可往返',()=>{
  const {z,posts,paths}=eastCourt;
  for(const delta of [-1.1,0,1.1])roundTrip([[0,z+delta],[21.6,z+delta],[68.9,z+delta]]);
  for(const a of posts)for(const side of [-1,1])assert.ok(!allowed(a,z+side*1.88));
  for(const [,pts] of paths){
    const curve=new T.CatmullRomCurve3(pts.map(([x,z])=>new T.Vector3(x,0,z)));
    const line=curve.getPoints(140).map(p=>[p.x,p.z]);
    roundTrip(line);
    if(pts.length===4)roundTrip([line.at(-1),[line.at(-1)[0],z]]);
  }
  roundTrip([[0,z],[49.18,z],[49.18,97.03],[51.99,97.03],[51.99,93.2]]);
});

test('东庭三级石阶接到同高平台，柱脚避开踏面，侧墙阻挡横穿',()=>{
  const {stage:a}=eastCourt;
  scene.updateMatrixWorld(true);
  const pieces=scene.children.filter(m=>m.visible&&m.isInstancedMesh);
  // 先查实物高度，避免只测视线而漏掉悬空或下沉的踏面。
  for(let i=0;i<=a.count;i++){
    const z=a.foot-(i+.5)*a.tread;
    const ray=new T.Raycaster(new T.Vector3(a.x,1,z),new T.Vector3(0,-1,0),0,1);
    const hit=ray.intersectObjects(pieces,false)[0];
    assert.ok(hit&&Math.abs(hit.point.y-.103-Math.min(i+1,a.count)*a.rise)<.001);
  }
  for(const dx of [-2,0,2]){
    const path=Array.from({length:31},(_,i)=>[a.x+dx,a.foot+.27-.08*i]);
    roundTrip(path);
    setWalk(...path[0]);
    for(const [x,z] of path){
      const last=pos.y;
      move(x-pos.x,z-pos.z);
      assert.ok(pos.y>=last-1e-6&&pos.y-last<.025);
    }
    assert.ok(Math.abs(pos.y-1.74-a.rise*a.count)<1e-5);
  }
  roundTrip([[a.x-4.55,79],[a.x+4.55,79]]);
  for(const side of [-1,1]){
    assert.ok(!allowed(a.x+side*a.half,79));
    assert.ok(!allowed(a.x+side*(a.half-.5),a.foot-a.count*a.tread));
  }
});

test('东翼场馆南侧和校墙间能绕蓝顶配楼一圈，两端均不能穿进窗台',()=>{
  const [l,r,n,s]=sitePlan.gymLow;
  const north=sitePlan.gym[3],mid=(n+north)/2;
  for(const z of [north+.86,mid,n-.86])roundTrip([[120,z],[183,z]]);
  roundTrip([[120,mid],[l-1.12,mid],[l-1.12,s+1.27],[r+1.12,s+.92],
    [r+1.12,mid],[120,mid]]);
  for(const x of [l+1.2,(l+r)/2,r-.78]){
    assert.ok(!allowed(x,n-.5)&&!allowed(x,s+.5));
    assert.ok(allowed(x,s+.93));
  }
  for(const x of [l-.5,r+.5])assert.ok(!allowed(x,(n+s)/2));
  setWalk(r+1.12,s+.92);
  move(0,2);
  assert.ok(pos.z<s+1.3&&pos.z>s+.91);
});

test('北院和东翼两座蓝顶的山墙承接屋脊，两坡由中间向两侧下降',()=>{
  scene.updateMatrixWorld(true);
  const pieces=scene.children.filter(m=>m.visible&&m.isInstancedMesh);
  for(const id of ['gymLow','blue']){
    const [l,r,n,s,count]=sitePlan[id],z=(n+s)/2,h=3.82*count;
    const gable=scene.getObjectByName('gable-'+id);
    assert.ok(gable);
    for(const dir of [-1,1]){
      const end=dir===1?r:l;
      for(const u of [-.18,0,.18]){
        const ray=new T.Raycaster(new T.Vector3(end+dir,h+1,z+u*(s-n)),new T.Vector3(-dir,0,0),0,2);
        const hit=ray.intersectObject(gable,false)[0];
        assert.ok(hit&&Math.abs(hit.point.x-end)<.001);
      }
      let previous=h+4;
      for(const t of [0,.08,.22,.37,.48]){
        const eye=new T.Vector3((l+r)/2+.28,h+4,z+dir*t*(s-n));
        const hit=new T.Raycaster(eye,new T.Vector3(0,-1,0),0,4).intersectObjects(pieces,false)[0];
        assert.ok(hit&&hit.point.y<previous-.05&&hit.point.y>h+.83);
        previous=hit.point.y;
      }
    }
  }
});

test('圆梦楼西侧长棚顺着斜墙收口，二十根柱脚和屋面边线都在校内',()=>{
  const {x,frames,inset,ridge,drop,half,south}=westShelter;
  const outline=westOutline();
  for(let i=0;i<outline.length;i++){
    const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length];
    for(let j=0;j<=32;j++){
      const u=a+(c-a)*j/32,z=b+(d-b)*j/32;
      assert.ok(inside(u,z,campus)&&allowed(u,z),'棚顶退至墙内并留出间距');
    }
  }
  scene.updateMatrixWorld(true);
  const sheet=scene.getObjectByName('west-shelter');
  const down=new T.Vector3(0,-1,0);
  const top=(u,z)=>new T.Raycaster(new T.Vector3(x+u,5,z),down,0,2).intersectObject(sheet,false)[0];
  for(const sign of [-1,1]){
    const u=sign*inset;
    assert.ok(!top(u,westShelter.head(u)-.15));
    assert.ok(top(u,westShelter.head(u)+.15));
    for(let j=0;j<frames;j++){
      const z=westShelter.post(u,j);
      assert.ok(inside(x+u,z,campus)&&!allowed(x+u,z));
      assert.ok(Math.abs(top(u,z).point.y-(ridge-inset*drop/half))<.002);
    }
    assert.ok(!top(u,south+.15));
  }
});

test('从栋梁大道走进西侧长棚，连通楼边小路、木架和南庭三条横路',()=>{
  const {x,planters,hedgeX}=westShelter;
  roundTrip([[0,100],[x,100],[x,62.34]]);
  for(const dx of [-2.12,0,2.12])roundTrip([[x+dx,96.24],[x+dx,62.34]]);
  for(const z of westShelter.crossings)for(const dz of [-.58,0,.58])roundTrip([[x,z+dz],[-66.01,z+dz]]);
  roundTrip([[-66.01,59.6],[-66.01,95],[x,95],[x,133.48]]);
  for(const [a,b] of planters)assert.ok(!allowed(hedgeX,(a+b)/2));
  const arbor=westArbor;
  for(const dx of [-.76,0,.76])roundTrip([[arbor.x+dx,100],[arbor.x+dx,131.33]]);
  for(const z of arbor.crossings)for(const dz of [-.49,0,.49])roundTrip([[x,z+dz],[-58,z+dz]]);
});


function waterView([x,y,z,u,h,w],aspect=5/3,fov=58) {
  const eye=new T.PerspectiveCamera(fov,aspect,.17,2150);
  eye.position.set(x,y,z);
  eye.lookAt(u,h,w);
  eye.updateMatrixWorld();
  const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
  return {eye,view};
}

test('长棚南端的斜河道在视野外，朝东可单独看到池塘的水面范围',()=>{
  const canal={...wetAreas[0],clipped:[]},pond={...wetAreas[1],clipped:[]};
  const south=waterView([-73.2,1.74,108,-71.6,1.8,138]).view;
  assert.ok(south.intersectsBox(canal.bounds));
  assert.ok(!clipWater(canal,south));
  assert.ok(!clipWater(pond,south));
  const east=waterView([-82.4,1.74,110,-45,2,105]).view;
  assert.ok(!clipWater(canal,east));
  assert.ok(clipWater(pond,east));
});

test('运河与池边倒影保留原像素位置和波纹采样边界，含窄屏、低视角和水面铺满全屏',()=>{
  const ray=new T.Raycaster();
  for(const [width,height,aspect] of [[768,545,5/3],[384,273,390/844]]){
    for(const [which,pose,full] of [
      [0,[-124.32,1.74,-6.01,-99.12,1.9,-.64]],
      [0,[-106.44,1.66,13.69,-112.04,2.66,40.3]],
      [0,[-139.13,7.87,47.12,-147.3,5.22,80.21]],
      [1,[-40.26,2.25,128.83,-40.6,.5,118.25]],
      [1,[-39.12,1.74,128.11,-39.52,-.53,121.66]],
      [1,[-40.6,1.85,118.25,-40.6,.369,118.23],true]
    ]){
      const {eye,view}=waterView(pose,aspect,full?35:58);
      const original=new T.Matrix4(),a={...wetAreas[which],clipped:[],shine:{projection:{value:original}}};
      assert.ok(clipWater(a,view));
      const mirror=eye.clone();
      mirror.position.y=2*a.y-eye.position.y;
      mirror.up.set(0,-1,0);
      mirror.lookAt(pose[3],2*a.y-pose[4],pose[5]);
      mirror.updateMatrixWorld();
      original.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const rect=new T.Vector4(),target={width,height,viewport:rect,scissor:new T.Vector4()};
      assert.ok(cropReflection(a,mirror,target));
      assert.ok(target.scissorTest&&target.scissor.equals(rect));
      if(full)assert.ok(rect.equals(new T.Vector4(0,0,width,height)));
      else assert.ok(rect.z*rect.w<width*height);
      let hits=0;
      for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
        ray.setFromCamera({x:i/12,y:j/12},eye);
        const hit=ray.intersectObject(a.surface,false)[0];
        if(!hit||!view.containsPoint(hit.point))continue;
        hits++;
        const before=hit.point.clone().applyMatrix4(original),after=hit.point.clone().project(mirror);
        for(const [p,q,size,start,length,wave] of [
          [before.x,after.x,width,rect.x,rect.z,.0035],
          [before.y,after.y,height,rect.y,rect.w,.011]
        ]){
          const pixel=(p+1)*size/2;
          assert.ok(Math.abs(pixel-start-(q+1)*length/2)<1e-5);
          assert.ok(start<=Math.max(0,pixel-wave*size-1));
          assert.ok(start+length>=Math.min(size,pixel+wave*size+1));
        }
      }
      assert.ok(hits>0);
    }
  }
});

test('行知楼蓝顶两端有山墙，西南角的回折边封到平顶，西端与浅色楼共墙',()=>{
  scene.updateMatrixWorld(true);
  const {west,east,mid,cutX,cutZ,base,level}=xingzhiRoof();
  const gable=scene.getObjectByName('gable-xWing');
  assert.equal(west,sitePlan.xFront[1]);
  assert.ok(gable&&gable.visible);
  for(const [end,sign,offsets] of [[west,-1,[-5,-2,.64,1.51]],[east,1,[-5,-3,.36,2,5]],[cutX,-1,[2.52,4.24,6]]]){
    for(const dz of offsets){
      const z=mid+dz,h=level(z);
      for(const y of [base+(end===cutX?.28:.78),h-.102]){
        const ray=new T.Raycaster(new T.Vector3(end+sign*.94,y,z),new T.Vector3(-sign,0,0),0,2);
        const hit=ray.intersectObject(gable,false);
        assert.ok(hit.length===1&&Math.abs(hit[0].point.x-end)<.001);
        assert.ok(hit[0].face.normal.x*sign>.99);
      }
    }
  }
  const inner=new T.Raycaster(new T.Vector3(west-.8,base+.94,cutZ+1),new T.Vector3(1,0,0),0,6);
  assert.ok(Math.abs(inner.intersectObject(gable,false)[0].point.x-cutX)<.001);
});

test('用射线检查行知楼蓝顶的两坡和脊盖，缺口处能直接看到小块平屋面',()=>{
  scene.updateMatrixWorld(true);
  const pieces=scene.children.filter(m=>m.visible&&m.isInstancedMesh&&m.geometry.attributes.position.count===24);
  const {west,east,north,south,mid,base,ridge,cutX,cutZ,level}=xingzhiRoof();
  const down=new T.Vector3(0,-1,0);
  function top(x,z){
    const hit=new T.Raycaster(new T.Vector3(x,ridge+2,z),down,0,4).intersectObjects(pieces,false)[0];
    assert.ok(hit);
    return hit.point.y;
  }
  for(const x of [west+.64,cutX+.83,(west+east)/2,east-.74]){
    assert.ok(top(x,mid)>ridge+.09);
    for(const z of [north+.28,mid-3.12,mid-.69,mid+.78,cutZ-.34,cutZ+.62,south-.41]){
      const h=top(x,z);
      if(x<cutX&&z>cutZ)assert.ok(Math.abs(h-(base+.235))<.003);
      else assert.ok(Math.abs(h-level(z))<.041);
    }
  }
  assert.ok(top(west-.84,mid+.73)<base+.28);
  assert.ok(top(east-.65,sitePlan.xWing[3]+2.02)>base+.61);
});

test('车棚西口可以从南廊或北院到达，贴着行知楼走时避开窗台和管箍', () => {
  for(const x of [79.94,79.99,80.04]) roundTrip([[57.45,15.48],[x,15.48],[x,40.72],[90.43,40.72]]);
  roundTrip([[68,34.85],[79.99,34.85],[79.99,41.7],[83.81,41.7],[83.81,49.08],[88.1,49.08],[88.1,40.72]]);
  for(const z of [18.62,23.58,27.25,31.23]) assert.ok(!allowed(79.79,z)&&allowed(79.94,z));
  assert.ok(!allowed(79.89,33.52)&&!allowed(80.32,18.62)&&!allowed(82,35.82));
  for(const [x,z] of eastBay.trees) assert.ok(!allowed(x,z)&&allowed(x-.53,z)&&allowed(x+.53,z));
});

test('行知楼东侧小路和停车棚西口的铺地、树箅、窗外净距与小地图相符', () => {
  scene.updateMatrixWorld(true);
  const path=scene.getObjectByName('xingzhi-east-path');
  const pcs=scene.children.filter(m=>m.visible&&m.isInstancedMesh&&m.geometry.attributes.position.count===24);
  const down=new T.Vector3(0,-1,0),westward=new T.Vector3(-1,0,0);
  function floor(x,z,y,parts){
    const p=new T.Raycaster(new T.Vector3(x,.4,z),down,0,.4).intersectObjects(parts,false)[0]?.point;
    assert.ok(p&&Math.abs(p.y-y)<1e-5,'铺面高度 '+[x,z,p?.y]);
  }
  function road(x,z){
    assert.ok(mapRoads.some(([a,b,w,d])=>Math.abs(x-a)<=w/2&&Math.abs(z-b)<=d/2),'地图漏画 '+[x,z]);
  }
  for(const x of [57.42,66.1,75.1,79.99]){floor(x,15.48,.058,[path]);road(x,15.48)}
  for(const z of [16.7,17.5,19.36,28.4,33.52,35.45]){floor(79.99,z,.058,[path]);road(79.99,z)}
  for(const z of [35.86,37.4,40.72,43.96,44,44.7,45.32]){floor(83.75,z,.062,pcs);road(83.75,z)}
  for(const [x,z] of eastBay.trees) floor(x+.29,z,.109,pcs);
  for(const [z,y] of [[23.58,1.024],[33.52,.88]]){
    const hit=new T.Raycaster(new T.Vector3(79.99,y,z),westward,0,.8).intersectObjects(pcs,false)[0];
    assert.ok(hit&&!allowed(hit.point.x+.345,z)&&allowed(hit.point.x+.36,z),'窗台和雨管卡箍要留出 35 厘米 '+z);
  }
});

test('车棚西口三棵树均可落叶，枝叶在檐面上方并避开追梦楼北窗', () => {
  const counts=eastBay.trees.map(()=>0),mat=new T.Matrix4(),p=new T.Vector3(),box=new T.Box3();
  const westEnd=eastBay.x-eastBay.len/2;
  for(const mesh of scene.children){
    if(!mesh.isInstancedMesh)continue;
    const crown=seasons.crown.includes(mesh)&&mesh.material.alphaTest>.3;
    if(!crown&&mesh.geometry.parameters?.radiusTop!==geo.branch.parameters.radiusTop)continue;
    const g=mesh.geometry.attributes.position;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,mat);
      const [x,y,z]=mat.elements.slice(12,15);
      const index=eastBay.trees.findIndex(([a,b])=>Math.hypot(x-a,z-b)<3);
      if(index<0)continue;
      if(crown)counts[index]++;
      box.makeEmpty();
      for(let j=0;j<g.count;j++)box.expandByPoint(p.fromBufferAttribute(g,j).applyMatrix4(mat));
      if(box.max.x>westEnd-.18&&box.min.z<eastBay.z+eastBay.span/2+.08&&box.max.z>eastBay.z-eastBay.span/2-.09)
        assert.ok(box.min.y>3.5,'枝叶穿棚 '+[x,y,z]);
      if(index===2)assert.ok(box.max.z<sitePlan.chase[2]-.4,'枝叶贴到北窗 '+[x,y,z]);
    }
  }
  for(const n of counts)assert.ok(n>=14,'落叶分组中缺少路口树冠 '+counts);
});


test('从棚口往南有四条通行线，两边步道和树池之间的开口均可往返', () => {
  const {openings,turn}=eastLane;
  for(const x of [82.47,83.7,85.36,86.34])
    roundTrip([[x,49.08],[x,101],[120,101]]);
  for(const z of [56.18,...openings,96.63]){
    for(const dz of [-.38,0,.38]) roundTrip([[81.64,z+dz],[90.52,z+dz]]);
  }
  roundTrip([[79.99,49.08],[85.63,49.08],[85.63,56.18],[90.52,56.18],
    [90.52,turn],[90.52,101],[91.75,101],[91.75,107.25]]);
  roundTrip([[81.67,54.06],[81.67,96.72],[90.59,96.72],[90.59,56.18]]);
  assert.ok(!allowed(81.61,53.15)&&!allowed(82.16,53.15)&&allowed(82.26,53.15),'线架基座');
  assert.ok(!allowed(80.96,80.58)&&allowed(81.38,80.58),'东侧窗台净距');
});

test('原来的七棵行道树和横路第一棵均落在草地内，车道和开口没有树干', () => {
  const {treeX,half,beds,walkEdge,east,openings}=eastLane;
  const row=trunks.filter(([x,z])=>x>walkEdge&&x<treeX+half+1&&z>53&&z<97.2);
  assert.equal(row.length,8);
  for(const [x,z,r] of row){
    assert.ok(x-r>east,'树根越过路缘 '+x);
    assert.ok(Math.abs(x-treeX)+r<half-.16,'石边与树根相交 '+x);
    assert.ok(beds.some(([a,b])=>z-r>a+.16&&z+r<b-.16),'树干占用开口 '+z);
  }
  for(const [a,b] of beds){
    const z=(a+b)/2;
    assert.ok(!allowed(treeX,z)&&!allowed(treeX-half+.02,z)&&!allowed(treeX+half-.02,z));
    assert.ok(allowed(treeX+half+.45,z)&&allowed(treeX-half-.45,z));
  }
  for(const z of [56.18,...openings,96.63])assert.ok(allowed(treeX,z));
});

test('追梦楼东侧两条步道、横路与树池铺面连续，排水箅位于管脚及路缘', () => {
  scene.updateMatrixWorld(true);
  const pcs=scene.children.filter(m=>m.visible&&m.isInstancedMesh&&m.geometry.attributes.position.count===24);
  const down=new T.Vector3(0,-1,0),left=new T.Vector3(-1,0,0);
  const get=(x,y,z,d,s)=>new T.Raycaster(new T.Vector3(x,y,z),d,0,s).intersectObjects(pcs,false)[0]?.point;
  const height=(x,z,y)=>{
    const p=get(x,.56,z,down,.57);
    assert.ok(p&&Math.abs(p.y-y)<1e-5,'高度不符 '+[x,z,p?.y]);
  };
  const road=(x,z,y)=>{
    height(x,z,y);
    assert.ok(mapRoads.some(([a,b,w,d])=>Math.abs(x-a)<=w/2&&Math.abs(z-b)<=d/2),'小地图漏画 '+[x,z]);
  };
  for(const z of [56.21,59.26,65.32,73.93,78.86,82.47,88.5,94.66,96.73]){
    road(81.69,z,.074);road(83.7,z,.042);road(90.54,z,.074);
  }
  for(const z of [56.18,...eastLane.openings,96.63])road(eastLane.treeX,z,.074);
  for(const [a,b] of eastLane.beds){
    const z=(a+b)/2;
    height(eastLane.treeX-.68,z,.194);
    height(eastLane.treeX+eastLane.half-.08,a+.27,.2385);
    height(eastLane.east-.22,b-.84,.069);
  }
  for(const z of [79.063,97.22]){
    const p=get(81.53,.88,z,left,1);
    assert.ok(p&&p.x>80.95&&!allowed(p.x+.34,z)&&allowed(p.x+.36,z),'管箍与步行边界不符 '+z);
    height(81,z,.123);
  }
  const p=get(81.53,1.02,80.58,left,1);
  assert.ok(p&&p.x>80.87&&!allowed(p.x+.345,80.58),'外挑窗台');
});

test('沿树池向东看，路口矮墙的红色墙裙与高楼转角没有共面的重叠色块', () => {
  scene.updateMatrixWorld(true);
  const parts=scene.children.filter(m=>m.visible&&m.isInstancedMesh&&m.geometry.attributes.position.count===24);
  function face(y,z,x){
    const hits=new T.Raycaster(new T.Vector3(x-1,y,z),new T.Vector3(1,0,0),0,1.2).intersectObjects(parts,false);
    assert.ok(hits.length&&Math.abs(hits[0].point.x-x)<.002,'墙端应在 '+[x,y,z]);
    assert.equal(hits.filter(p=>Math.abs(p.point.x-x)<.003).length,1);
  }
  face(.56,55.84,91.072);
  face(1.51,55.84,91.1);
  face(2.47,56.91,98.1);
  face(2.47,57.04,98.1);
});


test('西岸步道两侧均能往返，树冠扇面的最低点离开步行视线', () => {
  for(const offset of [-1.5,-1.15,1.5])roundTrip(bankWalk.map(([x,z])=>[x+offset,z]));
  // 严格检查整张叶片，包括透明角落。校外远景不参与近景步行。
  const mat=new T.Matrix4(),p=new T.Vector3();
  function onBank(x,z){
    const j=west.findIndex(([,t])=>t>=z);
    if(j<1)return false;
    const [a,b]=west[j-1],[c,d]=west[j];
    return x<a+(c-a)*(z-b)/(d-b);
  }
  const trees=trunks.filter(([x,z])=>onBank(x,z));
  let count=0;
  for(const mesh of seasons.crown){
    if(mesh.material.alphaTest<=.3)continue;
    const g=mesh.geometry.attributes.position;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,mat);
      const x=mat.elements[12],z=mat.elements[14];
      if(!onBank(x,z))continue;
      count++;
      assert.ok(mat.elements[5]>0);
      for(let k=0;k<g.count;k++){
        p.fromBufferAttribute(g,k).applyMatrix4(mat);
        assert.ok(p.y>=2.45,'西岸有低垂叶片 '+p.toArray().map(n=>n.toFixed(2)));
      }
    }
  }
  assert.ok(trees.length>0&&count>=trees.length*4,'每棵树至少四簇枝叶');
});

test('白模颜色覆盖树心、外层叶片与地被，含标为推定的材质副本', () => {
  const materials=new Set();
  for(const mesh of new Set([...scene.children,...seasons.crown])){
    if(!mesh.isInstancedMesh||!mesh.material.vertexColors)continue;
    if(mesh.geometry.type==='IcosahedronGeometry'||mesh.material.alphaTest>.3||seasons.crown.includes(mesh))
      materials.add(mesh.material);
  }
  let pending=0;
  for(const material of materials){
    const shader={uniforms:{},fragmentShader:'#include <color_fragment>'};
    material.onBeforeCompile(shader);
    assert.ok(shader.uniforms.modelStudy===styleUniforms.modelStudy&&shader.fragmentShader.includes('modelStudy'),'漏掉白模的叶片或地被');
    if(uncertainty.includes(material))pending++;
  }
  assert.ok(pending>0&&materials.size>pending);
});

test('多次开关待核标记后，叶片颜色和自发光完全还原', () => {
  const baseline=uncertainty.map(m=>[m.color.getHex(),m.emissive?.getHex()]);
  assert.ok(baseline.some(([,emit])=>emit>0));
  highlight(true);highlight(true);
  assert.ok(uncertainty.every(m=>m.color.getHex()===0xffb560));
  highlight(false);highlight(false);
  for(let i=0;i<uncertainty.length;i++){
    const m=uncertainty[i];
    assert.equal(m.color.getHex(),baseline[i][0]);assert.equal(m.emissive?.getHex(),baseline[i][1]);
  }
});

test('对照机位可同时还原光照和落叶状态，无效参数不会移动相机或切换季节',()=>{
  const key='look=83.39,1.74,69.42,86.85,1.34,78.8';
  try{
    assert.ok(inspectionView(key+',2,1'));
    assert.ok(seasons.crown.every(m=>!m.visible)&&seasons.twigs.every(m=>m.visible));
    assert.equal(styleUniforms.modelStudy.value,1);
    for(const suffix of [',1',',0,2',',1,-1',',.5,1',',3,0',',1,,0']){
      assert.ok(!inspectionView('look=8,2,7,3,5,2'+suffix));
      assert.ok(pos.x===83.39&&styleUniforms.modelStudy.value===1&&seasons.crown.every(m=>!m.visible));
    }
    assert.ok(inspectionView(key+',1,0'));
    assert.ok(seasons.crown.every(m=>m.visible)&&seasons.twigs.every(m=>!m.visible));
    assert.equal(styleUniforms.warm.value,1);
    assert.ok(inspectionView(key));assert.equal(styleUniforms.warm.value,1);
  }finally{
    inspectionView(key+',0,0');
  }
});


test('筑梦楼前可从精英大道、追梦楼、东门与场地两边往返，树池中间留出横向通道',()=>{
  const {doorZ:z,treeX,half,beds,treeZ}=buildLane;
  for(const x of [84.31,85.61,86.34])roundTrip([[x,52],[x,131],[5,131]]);
  for(const x of [89.62,90.75,94.48,95.76]){
    roundTrip([[x,101],[x,136],[98.9,136],[98.9,107.25],[91.75,107.25]]);
  }
  for(const t of [z,119.24,129.91,136.25]){
    for(const dz of [-.73,0,.73])roundTrip([[84.32,t+dz],[98.88,t+dz]]);
  }
  roundTrip([[81.72,96.9],[81.72,102.88],[84.54,102.88],[84.54,111.67],
    [81.72,111.67],[81.72,126.4],[85.1,126.4],[85.1,131]]);
  const trees=trunks.filter(([x,t])=>x>86&&x<97&&t>105&&t<136);
  assert.equal(trees.length,treeZ.length);
  for(const [x,t,r] of trees){
    assert.ok(Math.abs(x-treeX)+r<half-.15&&beds.some(([n,s])=>t-r>n+.16&&t+r<s-.16));
    assert.ok(!allowed(x,t));
  }
  for(const [n,s] of beds)assert.ok(!allowed(treeX,(n+s)/2)&&!allowed(treeX+half-.02,n+.1));
});

test('东门的铺砖、路缘、树池和南侧棚口树箅不被沥青盖住，小地图随铺面延伸',()=>{
  scene.updateMatrixWorld(true);
  const boxes=scene.children.filter(m=>m.visible&&m.isInstancedMesh&&m.geometry.attributes.position.count===24);
  const down=new T.Vector3(0,-1,0);
  const height=(x,z,target,path=true)=>{
    const hit=new T.Raycaster(new T.Vector3(x,.55,z),down,0,.57).intersectObjects(boxes,false)[0];
    assert.ok(hit&&Math.abs(hit.point.y-target)<1e-5,'铺装高度 '+[x,z,target,hit?.point.y]);
    if(path)assert.ok(mapRoads.some(([u,t,w,d])=>Math.abs(x-u)<=w/2&&Math.abs(z-t)<=d/2),'漏画步道 '+[x,z]);
  };
  const {apron,doorZ,halfDepth,east,treeX,half,beds}=buildLane;
  for(const s of [-1,1]){
    height(81.59,doorZ+s*5,.074);
    height(apron+.236,doorZ+s*(halfDepth-.55),.069);
  }
  height(83.66,doorZ,.068);
  height(83.96,doorZ,.099);
  for(const t of [105.27,109,115.6,118.9,123.78,129,132.8]){
    height(85.5,t,.042);height(east-.58,t,.042);
    height(90.29,t,.074);height(95.3,t,.074);
  }
  for(const [n,s] of beds){
    height(treeX-.8,(n+s)/2,.194,false);
    height(treeX+half-.081,n+.3,.2385,false);
    height(east-.22,s-.84,.069);
  }
  const shedTrees=trunks.filter(([x,z])=>x>78.12&&x<82.18&&z>117&&z<126.8);
  assert.equal(shedTrees.length,2);
  for(const [x,t] of shedTrees)height(x+.29,t,.109);
});

test('筑梦楼南侧棚顶和东侧林荫路上方净空足够，落叶枝梢和常态树冠都留在路面上方',()=>{
  const mat=new T.Matrix4(),box=new T.Box3();
  let canopy=0,twigs=0,cover=0;
  for(const group of [seasons.crown,seasons.twigs])for(const mesh of group){
    if(group===seasons.crown&&mesh.material.alphaTest<=.3)continue;
    mesh.geometry.computeBoundingBox();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,mat);
      const x=mat.elements[12],z=mat.elements[14];
      if(x<76||x>100||z<105||z>139)continue;
      box.copy(mesh.geometry.boundingBox).applyMatrix4(mat);
      if(x>84){
        if(group===seasons.crown)canopy++;else twigs++;
        assert.ok(box.min.y>=3.45,'低枝挡住球场边的路');
      }else if(z>117.6&&z<128&&box.min.x<78.10&&box.max.z>119.25&&box.min.z<124.05){
        cover++;assert.ok(box.min.y>3.08,'枝叶穿进南侧棚顶 '+box.min.y);
      }
    }
  }
  assert.ok(canopy>=buildLane.treeZ.length*6&&twigs>=5*canopy&&cover>0);
});

test('小球场三张网的方向、下垂和网柱与绕行边界一致，前后两面均可见',()=>{
  scene.updateMatrixWorld(true);
  const net=scene.getObjectByName('small-court-nets');
  assert.ok(net&&uncertainty.includes(net.material)&&net.material.transparent);
  assert.ok(net.material.forceSinglePass&&!net.material.depthWrite);
  assert.equal(net.material.side,T.DoubleSide);
  const {position,uv}=net.geometry.attributes;
  assert.equal(smallCourts.centers.length,3);
  assert.equal(position.count,uv.count);
  const rows=position.count/6;
  assert.ok(rows>=9&&rows%2===1);
  for(const [j,[x,z,across]] of smallCourts.centers.entries()){
    const start=j*2*rows;
    for(let i=0;i<rows;i++){
      const k=start+2*i;
      const u=(2*i/(rows-1)-1)*(smallCourts.post-.146);
      assert.ok(Math.abs(position.getX(k)-(across?x:x+u))<1e-5);
      assert.ok(Math.abs(position.getZ(k)-(across?z+u:z))<1e-5);
      assert.ok(Math.abs(position.getY(k)-position.getY(k+1)-.945)<1e-5);
      assert.ok(Math.abs(uv.getX(k)-i/(rows-1))<1e-6);
    }
    assert.ok(Math.abs(position.getY(start)-position.getY(start+rows-1)-.081)<1e-6);
    for(const s of [-1,1]){
      const dir=across?new T.Vector3(s,0,0):new T.Vector3(0,0,s);
      const from=new T.Vector3(x,1.74,z).addScaledVector(dir,-.87);
      const hit=new T.Raycaster(from,dir,0,1).intersectObject(net)[0];
      assert.ok(hit&&Math.abs(hit.distance-.87)<1e-5);
      assert.ok(allowed(from.x,from.z));
      assert.ok(!allowed(hit.point.x,hit.point.z));
    }
  }
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  net.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.modelStudy,styleUniforms.modelStudy);
  assert.ok(shader.fragmentShader.includes('fwidth('));
});

test('精英大道南侧能横穿，两纵场之间及最南排篮架与外墙之间均能往返',()=>{
  roundTrip([[79,136.98],[98.9,136.98],[98.9,108.4]]);
  roundTrip([[95.42,127.48],[109.41,127.48],[109.41,145.91],[95.55,145.91]]);
  roundTrip([[109.41,145.91],[109.41,108.5],[98.9,108.5]]);
  roundTrip([[76.5,240.46],[107.18,240.46]]);
  for(const [x,z] of [[104.35,109.94],[95.22,141.96]])assert.ok(allowed(x,z));
});

test('小球场铺面同篮球区衔接，分区线露出绿面，浅色中圈对准底图',()=>{
  scene.updateMatrixWorld(true);
  const kinds=[geo.box,geo.round].map(g=>g.attributes.position.count);
  const meshes=scene.children.filter(m=>m.visible&&m.isMesh&&
    (m.isInstancedMesh?kinds.includes(m.geometry.attributes.position.count):!m.material.transparent));
  const height=(x,z,target)=>{
    const ray=new T.Raycaster(new T.Vector3(x,.36,z),new T.Vector3(0,-1,0),0,.38);
    const hit=ray.intersectObjects(meshes,false)[0];
    assert.ok(hit&&Math.abs(hit.point.y-target)<1e-5,'球场高度 '+[x,z,target,hit?.point.y]);
  };
  const {length,width,pads}=smallCourts;
  for(const [x,z,across] of smallCourts.centers){
    const at=(u,v,y)=>across?height(x+v,z+u,y):height(x+u,z+v,y);
    for(const v of [-length/6,0,length/6])at(.7,v,.093);
    at(width/2-.03,1,.093);at(0,1,.076);
    at(0,length/2+.21,.063);at(0,-length/2-.21,.063);
  }
  assert.equal(pads[0][3],pads[1][2]);
  assert.equal(pads[1][3],hoops.z-hoops.depth*.5);
  assert.ok(pads[0][0]>buildLane.pathEdge&&pads[1][2]>135.2);
  // 本地 Esri 图上手动读取的六个中圈像素，用平面校核页的主轴和比例换算。
  for(const [i,[u,v]] of [[798,1004],[867,1004],[800,1132],[868,1132],[802,1258],[869,1258]].entries()){
    const x=hoops.x+(i%2?1:-1)*hoops.dx,z=hoops.z+(Math.floor(i/2)-1)*hoops.dz;
    assert.ok(Math.hypot(x-.24020449*(u-438-.017*(v-330)),z-.24020449*(v-330+.017*(u-438)))<1);
    height(x+.2,z+.33,.0835);height(x+.7,z-11,.085);
  }
});


test('栋梁大道三处园路开口连到曲径，坡面、步行高度和小地图一致',()=>{
  scene.updateMatrixWorld(true);
  const meshes=scene.children.filter(m=>m.visible&&m.isMesh&&
    (m.isInstancedMesh?m.geometry.attributes.position.count===24:!m.material.transparent));
  const height=(x,z)=>{
    const ray=new T.Raycaster(new T.Vector3(x,.44,z),new T.Vector3(0,-1,0),0,.45);
    return ray.intersectObjects(meshes,false)[0]?.point.y
  };
  assert.equal(gardenMouths.length,3);
  for(const [i,[z,w]] of gardenMouths.entries()){
    const [pathWidth,pts]=geographyPaths[i];
    assert.equal(pathWidth,w);
    assert.ok(pts.some(([a,b])=>a===-gardenJoin&&b===z));
    assert.ok(mapRoads.some(([x,t,width,depth])=>t===z&&depth===w&&
      Math.abs(x+width/2+avenueEdge)<1e-6&&Math.abs(x-width/2+gardenJoin)<1e-6));
    for(const sign of [-1,1]){
      const side=new T.Raycaster(new T.Vector3(-8.22,.09,z),new T.Vector3(0,0,sign),0,1.16);
      const hit=side.intersectObjects(meshes.filter(m=>!m.isInstancedMesh),false)[0];
      assert.ok(hit&&Math.abs(hit.distance-w/2-.105)<.07,'收边下方露缝 '+[z,sign,hit?.distance]);
    }
    for(const offset of [-.55,0,.55]){
      const t=z+offset;
      roundTrip([[-4,t],[-8.68,t]]);
      setWalk(-avenueEdge,t);
      for(let j=1;j<=32;j++){
        const x=-avenueEdge-(gardenJoin-avenueEdge)*j/32,old=pos.y;
        move(x-pos.x,0);
        assert.ok(Math.abs(pos.x-x)<1e-6&&pos.y>=old-1e-6&&pos.y-old<.006);
        if(j%4)continue;
        const y=height(x,t);
        assert.ok(Math.abs(y-(.043+j/32*.143))<.0001,'入口地面 '+[x,t,y]);
        assert.ok(Math.abs(pos.y-1.74-y)<.044);
      }
      setWalk(-gardenJoin,t);
      assert.ok(Math.abs(pos.y-1.884)<1e-6);
      assert.ok(Math.abs(height(-gardenJoin-.15,t)-.186)<.0001);
    }
  }
  for(const [s,a,b] of avenueBeds){
    const z=(a+b)/2+.13;
    assert.ok(Math.abs(height(s*5.42,z)-.182)<1e-5,'路缘 '+[s,z]);
    assert.ok(Math.abs(height(s*5.83,z)-.157)<1e-5,'草面 '+[s,z]);
    if(b-a>5)assert.ok(Math.abs(height(5.205*s,b-1.03)-.062)<1e-5);
  }
});

test('停车棚横路与行知楼前横道不受灯杆、矮柱和旧车道石条阻挡',()=>{
  for(const z of [44,45.61,46.06,46.45,47,48,49.08,50.5,51.95])roundTrip([[0,z],[15,z]]);
  for(const z of [22,23.42,25.44,27.31])roundTrip([[0,z],[8.27,z]]);
  assert.ok(allowed(5.52,48)&&!allowed(5.52,42.46));
  assert.ok(allowed(6.57,46.45)&&!allowed(6.57,42.59));
  assert.ok(allowed(-7.84,14)&&!allowed(-7.84,15.08));
  for(const s of [-1,1])roundTrip([[s*4.82,8.3],[s*4.82,45.31]]);
});

test('花带避开三处铺面和树干，茎、花冠和远景共用根部位置，落叶开关覆盖各级细节',()=>{
  const lods=scene.children.filter(m=>m.isLOD&&m.name.startsWith('planting-'));
  const m=new T.Matrix4(),cam=new T.PerspectiveCamera();
  let count=0,flowers=0;
  assert.ok(lods.length>=3);
  for(const lod of lods){
    const [near,far,empty]=lod.levels.map(l=>l.object);
    const find=key=>lod.getObjectByName('groundcover-'+key);
    const green=find('leaves'),pink=find('blossoms');
    assert.ok(green&&green.instanceMatrix===find('sprigs').instanceMatrix);
    if(pink){
      assert.ok(find('stems').instanceMatrix===pink.instanceMatrix&&find('buds').instanceMatrix===pink.instanceMatrix);
      assert.equal(pink.count,find('stems').count);
    }
    assert.ok([...near.children,...far.children].every(o=>seasons.crown.includes(o)));
    for(const [level,r] of [[near,1],[far,lod.levels[1].distance+2],[empty,lod.levels[2].distance+3]]){
      cam.position.copy(lod.position);cam.position.y+=r;
      lod.updateMatrixWorld(true);cam.updateMatrixWorld(true);lod.update(cam);
      assert.ok(level.visible&&lod.children.filter(c=>c.visible).length===1);
    }
    // 验证后恢复默认级别，避免机位截图受测试相机影响。
    cam.position.copy(lod.position);cam.updateMatrixWorld(true);lod.update(cam);
    for(const mesh of [green,pink]){
      if(!mesh)continue;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,m);
        const [x,y,z]=m.elements.slice(12,15);
        if(z<7||z>53||Math.abs(x)>8.5)continue;
        const r=m.elements[5]*(mesh===green?.64:.25);
        assert.ok(Math.abs(y-.157)<1e-6);
        assert.ok(avenueBeds.some(([s,a,b])=>s*x>5.65+r&&s*x<7.51-r&&z>a+.14+r&&z<b-.14-r));
        for(const [u,t,d] of trunks)if(Math.abs(x-u)<1&&Math.abs(z-t)<1)assert.ok(Math.hypot(x-u,z-t)>d-.21+r);
        if(mesh===green)count++;else flowers++;
      }
    }
  }
  assert.ok(count>2000&&flowers>1100,'花草数量 '+[count,flowers]);
});

test('跑道和绿面之间的球场西栏不压线，四段拦网均有阻挡，三排中线可横穿',()=>{
  const fence=scene.getObjectByName('track-side-fence');
  assert.ok(fence&&uncertainty.includes(fence.material)&&fence.material.forceSinglePass);
  const vertices=fence.geometry.attributes.position;
  const x=vertices.getX(0),track=Math.max(...oval(inner+laneWidth*laneCount+.036).map(p=>p[0]));
  assert.ok(x-.11>track+.09&&x+.11<hoops.x-hoops.dx-7.5-.09);
  for(let i=0;i<vertices.count;i+=4){
    const a=vertices.getZ(i),b=vertices.getZ(i+2);
    assert.ok(b-a>2&&b-a<3);
    for(const t of [a,(a+b)/2,b])assert.ok(!allowed(x,t));
    for(const s of [-1,1])assert.ok(allowed(x+s*.53,(a+b)/2));
  }
  for(const t of [hoops.z-hoops.dz,hoops.z,hoops.z+hoops.dz]){
    for(const z of [t-.68,t,t+.68])roundTrip([[71,z],[108,z]]);
  }
  for(const t of [147.41,239.31])roundTrip([[74,t],[77,t]]);
  for(const s of [-1,1])roundTrip([[x+s*.53,147.5],[x+s*.53,239.36]]);
});

