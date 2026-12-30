/* 使用同一份导出数据做门洞、家具和楼梯碰撞。内部坐标单位为米，高度为脚底。 */
function entranceEase(t){
 return t<=0?0:t>=1?1:t*t*(3-2*t)
}

class BuildingWalk{
 constructor(data){
  this.data=data;
  this.floors=Array.from({length:data.levels},(_,i)=>data.base+i*data.level);
  this.blocks=this.floors.map(()=>[]);
  this.stairs=(data.rooms||[]).filter(r=>r[0]===0&&r[4]==='stairs').map(r=>r[2]);
  for(const [kind,part] of Object.entries(data.parts)){
   const fitout=['desks','men','women'].includes(kind);
   for(const [x,y,z,s,sx=1,,sz=1] of part.at){
    const list=this.blocks[Math.round((y-data.base)/data.level)];
    for(const [a,b,c,d] of part.blocks){
     const X=x+s*a*sx,Z=z+s*b*sz,U=x+s*c*sx,V=z+s*d*sz;
     list.push([Math.min(X,U),Math.min(Z,V),Math.max(X,U),Math.max(Z,V),fitout])
    }
   }
  }
 }
 floor(h){return Math.min(this.floors.length-1,Math.max(0,Math.round((h-this.data.base)/this.data.level)))}
 // 筑梦楼三处门阶的坡长不同。按实际脚底高度渐变，低于可侧向离开的高度仍用室外光。
 entranceMix(x,z,h){
  return entranceEase((h-.28)/(this.data.base-.28))
 }
 room(x,z,h){
  const [n,s]=this.data.hall;
  if(z>=n&&z<=s)return 'hall';
  return this.data.rooms.find(([i,a,b,side])=>i===this.floor(h)&&x>=a&&x<b&&side===(z<n?'N':'S'))?.[4]||'unknown'
 }
 // 返回 null 表示走室外逻辑，-1 表示撞墙。楼梯间用相邻踏步的连续包络，避免视点上下抖动。
 height(x,z,h,kit){
  const {base,level,size:[w,d],hall:[north,south],stair}=this.data;
  const margin=.18,mid=(north+south)/2;
  const side=Math.abs(z-mid)<.82,front=Math.abs(x-w/2)<1.42;
  if(x<0||x>w||z<0||z>d){
   let approach=null;
   if(side&&x<0&&x>=-5.72)approach=[-x,5.65,2.32];
   // 东门以 shell.py 中 east_porch 的七级踏面中点连接成缓坡。
   // 每级退 0.256 米，两侧各收窄 0.085 米。平台两边可上楼，进门只走门洞。
   if(x>w&&x<=w+3.10){
    const offset=Math.abs(z-mid),run=x-w,n=(2.85+.047/2-run)/.256;
    const half=6.83/2-.085*Math.min(6,Math.max(0,n));
    if(offset<=half-margin){
     if(run<.168+margin&&offset>.85-margin)return -1;
     const t=Math.min(base,Math.max(0,base-1.046+(n+.5)*1.046/7));
     return Math.abs(t-h)>.28?-1:t
    }
    if(n>=0&&offset<half+margin)return -1
   }
   if(front&&z>d&&z<=d+5.72)approach=[z-d,5.65,2.32];
   if(approach){
    const [run,dist,span]=approach,t=base*Math.min(1,Math.max(0,(dist-run)/span));
    return Math.abs(t-h)>.28?-1:t
   }
   if(x>-.24&&x<w+.24&&z>-.24&&z<d+.24)return -1;
   return null
  }
  const floor=this.floor(h);
  if(z<north-stair.front){
   const right=this.stairs.find(end=>x>end-10&&x<end);
   if(right!=null){
    const u=right-x,t=north-z,[[l0,r0],[l1,r1]]=stair.flights;
    if(u<l0+margin||u>r1-margin||t>stair.end-.29)return -1;
    if(t<stair.turn+margin&&u>r0-margin&&u<l1+margin)return -1;
    const k=Math.min(1,(t-stair.front)/(stair.turn-stair.front));
    const phase=u<=r0?k/2:1-k/2;
    const flight=Math.round((h-base)/level-phase);
    if(flight<0||flight>=this.floors.length-1)return -1;
    const foot=base+(flight+phase)*level;
    return Math.abs(foot-h)>.28?-1:foot
   }
  }
  if(Math.abs(h-this.floors[floor])>.28)return -1;
  return this.passable(x,z,floor,kit,margin)
 }
 passable(x,z,floor,kit,margin=.18){
  for(const [a,b,c,d,extra] of this.blocks[floor]){
   if(extra&&!kit)continue;
   if(x>a-margin&&x<c+margin&&z>b-margin&&z<d+margin)return -1
  }
  return this.floors[floor]
 }
}

/* 北向及临街两面共用转角门厅。室外台阶由 cornerStepHeight 接管。
   只在四种开放分区内走动，天井仍走原有的室外碰撞。 */
class WingWalk extends BuildingWalk{
 constructor(data){
  super(data);
  this.entry={center:3.69,half:.75,reach:1.55,sideExit:1.06};
  this.zones=this.floors.map((_,i)=>data.zones.filter(r=>r.floors.includes(i)));
  this.open=new Set(['room','lobby','hall','link'])
 }
 zone(x,z,i){
  return this.zones[i].find(({rect:[a,b,c,d]})=>x>=a&&x<c&&z>=b&&z<d)
 }
 // 两栋转角门厅的外平台已与首层等高，改按进门深度过渡。门洞边沿允许
 // 侧向离开平台，渐变范围也随之收窄，避免斜着出门时亮度突然跳变。
 entranceMix(x,z,h){
  if(!h)return 0;
  const u=this.data.id==='zhuimeng'?x:this.data.size[0]-x;
  const depth=Math.min(u,z);
  if(depth>=0)return 1;
  const {center,half,reach,sideExit}=this.entry;
  const edge=half-Math.abs(Math.max(u,z)-center);
  const run=sideExit+(reach-sideExit)*entranceEase(edge/.25);
  return entranceEase(1+depth/run)
 }
 height(x,z,h,kit){
  const {size:[w,d],base,id}=this.data;
  const u=id==='zhuimeng'?x:w-x;
  const i=this.floor(h);
  if(z<0||z>=d||x<0||x>=w){
   if(i)return -1;
   const {center,half,reach,sideExit}=this.entry;
   if((Math.abs(u-center)<half&&z>=-reach&&z<0)||
      (Math.abs(z-center)<half&&u>=-reach&&u<=0))return base;
   if(h>0&&Math.min(u,z)>-sideExit)return -1;
   return null
  }
  const r=this.zone(x,z,i);
  if(!h)return r?.kind==='court'?null:-1;
  if(!this.open.has(r?.kind)||Math.abs(h-this.floors[i])>.28)return -1;
  return this.passable(x,z,i,kit)
 }
}
