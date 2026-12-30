/* 双街校区局部平面。坐标由已存卫星图人工读点，经 04:15 的楼顶轮廓校正。
   每行依次是西、东、北、南边界，楼层和可出窗面。共享边用同一个数值，
   避免主楼体互相插入。立面外挑、女儿墙和楼梯不计入基底。 */
const sitePlan={
 office:  [-28.6,32.1,-45.5,-28,3,0,'nsw'],
 blue:    [32.1,67.5,-47.2,-25.3,3,3,'nse'],
 yifu:    [57.1,75.8,-25.3,13.2,4,1,'swe'],
 north:   [-21,69.5,-68.5,-58.5,2,0,'nswe'],
 northEnd:[60.1,69.5,-58.5,-47.2,2,0,'we'],
 westLow: [-37,-30,-36,-24,1,0,'nswe'],
 xFront:  [12.7,27.9,14.7,34.9,5,1,'nsw'],
 xWing:   [27.9,79.2,17.1,33.9,5,0,'nse'],
 yuanN:   [-64.9,-6.65,58.2,71.2,4,1,'nswe'],
 yuanW:   [-64.9,-49.2,71.2,78.5,4,0,'we'],
 yuanE:   [-18.85,-6.65,71.2,78.5,4,1,'we',4.45],
 yuanS:   [-64.9,-6.65,78.5,91.9,4,1,'nsew'],
 chase:   [8.45,80.6,56.6,71,4,1,'nswe'],
 courtW:  [8.45,21.15,71,97.6,4,1,'we',5.35],
 courtE:  [69.9,80.6,71,97.6,4,0,'we'],
 build:   [9.65,80.65,97.6,116.9,4,2,'snwe'],
 gym:     [127.3,181.5,131.7,172.7,1],
 // 南侧蓝顶配楼向北让出 1.55 米，避开斜向校墙。与场馆的间距按遮挡关系估算。
 gymLow:  [126.8,175.6,176.65,187.75,1,3,'nswe'],
 annex:   [174.7,189.4,106.5,130.5,2],
 eNorth:  [197,226,107.8,142,3,0,'nswe'],
 eSouth:  [197,226,146,169,2,0,'nswe']
};
// 无需等待模型下载就可步行。与西门 Blender 清单逐项比对，范围为西、东、北、南。
const westGatePlan={
 booth:[-47.15,-42.2708,-13.1188,-5.8456],
 wall:[-47.0018,-45.5198,4.455,14.316],
 returns:[[-46,-21,-13.1188],[-44.97,14.316,19.66]]
};
function dimension(id){
 const [a,b,c,d]=sitePlan[id];return [(a+b)/2,(c+d)/2,b-a,d-c]
}
function academicBlock(id,facade){
 const [,,,,count,style,sides,gap]=sitePlan[id];
 return building(...dimension(id),count,style,sides,0,gap||0,facade)
}
const avenueSpan=sitePlan.chase[0]-sitePlan.yuanN[1],avenueCenter=(sitePlan.chase[0]+sitePlan.yuanN[1])/2;
// B 04:15 中连廊南边贴近两楼南沿，北边退进门厅。进深为俯视图估算。
// A 00:39 南面中间色块以西起第一格为 0，北面细分暂沿用相同布局。
const avenueLink={
 north:60.06,south:Math.min(sitePlan.yuanN[3],sitePlan.chase[3])-.16,deck:15.635,bays:14,
 panes:[[6.18,10.04],[10.42,14.3]],accents:[[0,6,7,13],[2,4,9,11]]
};
// B 04:15 的东庭横廊及弯道。台阶位置和柱距依通行净空微调。
const eastCourt={
 left:sitePlan.courtW[1],right:sitePlan.courtE[0],z:(sitePlan.courtW[2]+sitePlan.courtW[3])/2,
 posts:[25.58,33.96,41.08,48.31,54.28,61.03,67.64],
 stage:{x:45.12,half:5.05,runHalf:2.575,back:77.16,foot:82.03,tread:.46,rise:.11,count:3},
 paths:[[1.26,[[22.4,76.89],[30.66,78.1],[35.46,77.81],[39.52,76.21],[45.09,75.98],[50.57,76.16],[55.32,77.89],[62.18,78.1],[68.97,76.94]]],
  ...[32,56.42].map(x=>[1.4,[[x,73.15],[x-.14,74.54],[x+.5,77],[x,82.32]]])]
};
// 卫星图与 B 04:15 右缘可见追梦楼东侧有树列，靠路一侧有浅色池边。
// 高枝遮挡了地面，沿用原有株数。树池分段、步道宽度和开口为推定。
const eastLane={
 west:80.8,east:86.6,walkEdge:82.18,treeX:88.48,half:1.18,pathEdge:91.46,
 crossRoad:101,crossWidth:7.6,get turn(){return this.crossRoad-this.crossWidth/2},
 openings:[sitePlan.chase[3]-.26,eastCourt.z],
 treeZ:[58.61,62.97,67.59,73.83,79.02,87.38,90.84],
 get beds(){
  const [a,b]=this.openings;
  return [[57.08,a-1.32],[a+1.32,b-1.44],[b+1.44,95.55]]
 }
};
// 筑梦楼东端。卫星图的树冠沿球场西沿延伸到精英大道。04:15 和 05:09
// 能核对路口和球场朝向，树数、树池分段、铺面与路缘仍按模型净距推定。
const buildLane={
 east:89,treeX:92.68,half:1.28,pathEdge:96.26,
 treeZ:[111.85,116.32,122.06,126.68,133.28],
 beds:[[110.24,117.88],[120.55,128.17],[131.47,135.16]],
 get north(){return eastLane.crossRoad+eastLane.crossWidth/2},
 get doorZ(){return (sitePlan.build[2]+sitePlan.build[3])/2},
 apron:84.04,halfDepth:3.99,bend:126.8
};
// B 04:15，圆梦楼西侧浅色长棚的北端沿西北角斜切。与南庭木架分开建模。
// 北界依照现有校墙退让，保留原来的两排十根柱。高度、柱位和绿化均为推定。
const westShelter={
 x:-72.68,half:3.58,north:60.18,south:94.03,ridge:3.71,drop:.47,
 inset:3.04,frames:10,hedgeX:-67.65,
 get crossings(){
  return [2,4].map(i=>(this.post(this.inset,i)+this.post(this.inset,i+1))/2)
 },
 get planters(){
  const [a,b]=this.crossings;
  return [[61.16,a-1.19],[a+1.19,b-1.19],[b+1.19,91.68]]
 },
 head(u){return this.north+Math.max(0,-u)*.5},
 post(u,i){
  const first=this.head(u)+.73;
  return i===0?first:this.north+1.49+(this.south-.75-this.north-1.49)*i/(this.frames-1)
 }
};
function westOutline(margin=0){
 const {x,half,south}=westShelter,b=half-margin,n=westShelter.north+margin;
 return [[x,n],[x+b,n],[x+b,south-margin],[x-b,south-margin],[x-b,n+b*.5]]
}
const westArbor={x:-66,z:116,half:2.155,run:13.7,treeX:-69.83,crossings:[106.9,116.9,126.9]};
const westBounds=[
 [westShelter.x-westShelter.half,westShelter.x+westShelter.half,westShelter.north,westShelter.south],
 [westArbor.x-westArbor.half,westArbor.x+westArbor.half,westArbor.z-westArbor.run,westArbor.z+westArbor.run]
];


// 田径场在俯视图估算位置向北微调 1.4 米，让西南弯道与斜向校界分开。
const pitchCenter=[-16.2,193.35],stageX=.5;
// 航拍 04:15，连廊从追梦楼北墙向北，折向东后接行知楼蓝顶西端。
// 南北段沿用原有轴线，转角尺寸按屋面相对位置估算。按边界顺序给出轮廓。
const eastLink={
 west:13.81,east:19.19,north:37.48,turn:41.48,south:sitePlan.chase[2],
 endWest:26.05,endEast:30.05,soffit:4.64,deck:15.65
};
function eastLinkOutline(){
 const {west,east,north,turn,south,endWest,endEast}=eastLink;
 const [x,,,z]=sitePlan.xWing;
 return [[west,south],[west,north],[endWest,north],[endWest,sitePlan.xFront[3]],
  [x,sitePlan.xFront[3]],[x,z],[endEast,z],[endEast,turn],[east,turn],[east,south]]
}
// B 04:15 和卫星底图均能辨出蓝顶西南角的缺口。屋脊线、退距和坡度为估算。
// 屋面不改动下面的五层楼体，西端平屋面与长翼沿原有共墙分界。
function xingzhiRoof(){
 const [west,east,n,s,count]=sitePlan.xWing;
 const mid=(n+s)/2,half=(s-n)/2-.36,base=count*3.82;
 const ridge=base+1.39,rise=.55,cutX=west+4.06,cutZ=mid+1.74;
 return {west,east,north:mid-half,south:mid+half,mid,base,ridge,cutX,cutZ,
  level:z=>ridge-rise*Math.abs(z-mid)/half}
}
function xingzhiRoofOutline(){
 const {west,east,north,south,cutX,cutZ}=xingzhiRoof();
 return [[west,north],[east,north],[east,south],[cutX,south],[cutX,cutZ],[west,cutZ]]
}

// 东折段下方留空，树池和树干共用同一排位置。
// 树池放在铺地中段，给二层栏杆和折廊玻璃留出树冠生长空间。
const xingzhiRow=[35.25,41.1,73,41.1,7];
// 卫星图的六个中圈经主轴校正后，横坐标约 83.7 和 100.0，三排间距约 31 米。
// 为在南墙前保留绕行空间，最北一排比读图位置略偏北。
const hoops={x:91.9,z:193.65,width:34.3,depth:93.23,dx:8.235,dz:30.88};
// B 04:15 右下可见横场短边和三条分区线。两块纵场按底图对齐。
// 第三个值为长轴是否东西向。场地用途、架网情况和分区间距均为推定。
const smallCourts={
 centers:[[104,117.62,false],[104,137.51,false],[86.67,142.08,true]],
 length:17.3,width:8.62,post:4.535,
 get pads(){
  const north=106.98,corner=135.27,west=hoops.x-hoops.width/2,east=hoops.x+hoops.width/2;
  return [[96.53,east,north,corner],[west,east,corner,hoops.z-hoops.depth/2]]
 }
};
const visitorEntries={yuan:[sitePlan.yuanN[1],sitePlan.yuanN[2]],chase:[sitePlan.chase[0],sitePlan.chase[2]],buildWest:[9.65,107.25],buildEast:[80.65,107.25],buildSouth:[45.15,116.9]};

