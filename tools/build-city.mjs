// OSM extract + building outlines -> compact local-metre city.json (x east, z south, integers in decimetres)
import fs from 'node:fs';
import zlib from 'node:zlib';
const LAT0=38.862, LON0=115.5, KX=111320*Math.cos(LAT0*Math.PI/180), KZ=110996;
const BOX=[-6000,-7200,9000,5300]; // metres: west, north, east, south
const file=f=>new URL('../'+f,import.meta.url);
const osm=JSON.parse(fs.readFileSync(file('data/osm.json')));
const P=(lon,lat)=>[Math.round((lon-LON0)*KX*10),Math.round(-(lat-LAT0)*KZ*10)];
const px=g=>P(g.lon,g.lat);
const inside=(p,m=0)=>p[0]>(BOX[0]-m)*10&&p[0]<(BOX[2]+m)*10&&p[1]>(BOX[1]-m)*10&&p[1]<(BOX[3]+m)*10;
const flat=a=>a.flat();
const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s/2/100};
const pip=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const hash=n=>{n=Math.imul(n^(n>>>15),2246822519);n=Math.imul(n^(n>>>13),3266489917);return((n^(n>>>16))>>>0)/4294967296};
const box=p=>{const X=p.map(q=>q[0]),Y=p.map(q=>q[1]);return[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]};
const within=z=>{const b=box(z);return(x,y)=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]&&pip(x,y,z)};

const zones=[],roads=[],rails=[],water=[],isles=[],streams=[],military=[],heritage=[];
const HER={1182158801:0,240481050:0,208715737:0,240474728:0,1346832612:1}; // old compounds; 1 = Huizhou style white walls
for(const e of osm.elements){
  const t=e.tags||{};
  if(e.type==='relation'){if(t.natural==='water')for(const m of e.members)if(m.geometry)(m.role==='inner'?isles:water).push(m.geometry.slice(0,-1).map(px));continue}
  if(e.type!=='way'||!e.geometry||t.building)continue;
  const pts=e.geometry.map(px),closed=e.nodes[0]===e.nodes.at(-1);
  if(t.highway&&!(closed&&t.area)){
    if(/construction|proposed|raceway|steps|bus_stop|platform/.test(t.highway)||!pts.some(p=>inside(p)))continue;
    roads.push({c:t.highway==='living_street'||t.highway==='residential'?'unclassified':t.highway==='cycleway'?'footway':t.highway,n:t.name||'',o:t.oneway==='yes'?1:0,b:t.bridge?1:t.tunnel?-1:0,ids:e.nodes,p:pts});continue}
  if(t.railway==='rail'){rails.push({n:t.name||'',b:t.bridge?1:0,s:t.service?1:0,p:pts});continue}
  if(t.waterway==='river'||t.waterway==='canal'||t.waterway==='stream'){if(pts.some(p=>inside(p)))streams.push({n:t.name||'',p:pts});continue}
  if(!closed||pts.length<4||!pts.some(p=>inside(p)))continue;
  const ring=pts.slice(0,-1);
  if(t.landuse==='military'){military.push(ring);zones.push({k:'grass',n:'',p:ring});continue}
  if(e.id in HER)heritage.push([ring,HER[e.id],within(ring)]);
  if(t.natural==='water'){water.push(ring);continue}
  const k=/^(park|garden)$/.test(t.leisure)||t.tourism==='zoo'?'park':/^(pitch|stadium|track)$/.test(t.leisure)?'pitch':/townhall|police|courthouse|hospital/.test(t.amenity)?'civic':t.natural==='wood'||t.landuse==='forest'?'wood':t.landuse==='orchard'||t.landuse==='plant_nursery'?'orchard':t.landuse==='farmland'?'farm':/^(grass|meadow|greenfield|flowerbed)$/.test(t.landuse)||t.natural==='scrub'?'grass':t.amenity==='parking'?'parking':t.landuse==='residential'?'res':t.landuse==='industrial'?'ind':t.landuse==='commercial'||t.landuse==='retail'?'com':t.landuse==='construction'?'cons':/^(school|university|college)$/.test(t.amenity)?'school':t.amenity?'civic':null;
  if(k)zones.push({k,n:t.name||'',p:ring});
}
// sidings far from a main line only add clutter
const main=rails.filter(r=>/京广|雄忻|石雄/.test(r.n)),mg=new Set();for(const r of main)for(let i=0;i<r.p.length-1;i++){const[a,b]=r.p[i],[c,d]=r.p[i+1],n=Math.ceil(Math.hypot(c-a,d-b)/600)||1;for(let k=0;k<=n;k++){const x=Math.floor((a+(c-a)*k/n)/900),y=Math.floor((b+(d-b)*k/n)/900);mg.add(x+','+y)}}
const keptRails=rails.filter(r=>/京广|雄忻|石雄/.test(r.n)||r.p.every(p=>mg.has(Math.floor(p[0]/900)+','+Math.floor(p[1]/900))));

// ---------- buildings
// hand-made landmarks replace whatever the data has there: x, z, radius (m)
const SKIP=[[-297,311,17],[-467,466,16],[-567,409,26],[4090,-1815,112],[-3425,-4918,34],[1835,-902,36],[-804,430,22],[-722,560,16],[-303,338,13],[-1621,1004,16],[-1331,1103,21],[-1706,998,29],[-1831,1010,20],[-1923,990,15],[1791,-350,8],[1822,-352,8]];
const RECT=[[4945,-45,125,150,0],[-3524,-1100,110,90,0],[8205,-215,130,62,-61],[-3420,-4850,66,40,0],[4215,-1790,62,170,0],[-2262,-37,130,62,35],[8294,-161,110,40,-61],[8350,-130,240,45,-61]]; // stations and forecourts: x,z,half length,half width,angle
const skip=(x,z)=>SKIP.some(s=>Math.hypot(x-s[0],z-s[1])<s[2])||RECT.some(([a,b,l,w,g])=>{const c=Math.cos(g*Math.PI/180),s=Math.sin(g*Math.PI/180),u=(x-a)*c+(z-b)*s,v=-(x-a)*s+(z-b)*c;return Math.abs(u)<l&&Math.abs(v)<w})
  ||(()=>{const s=-(x+806)*-.156+-(z-446)*.988,o=(x+806)*.988+(z-446)*.156;return s>12&&s<226&&Math.abs(o)<25})(); // the governor's office axis
const obb=p=>{let b=null;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length],l=Math.hypot(q[0]-p[i][0],q[1]-p[i][1]);if(l<8)continue;const ux=(q[0]-p[i][0])/l,uz=(q[1]-p[i][1])/l;let a=1e9,c=-1e9,d=1e9,e=-1e9;for(const r of p){const u=r[0]*ux+r[1]*uz,v=-r[0]*uz+r[1]*ux;a=Math.min(a,u);c=Math.max(c,u);d=Math.min(d,v);e=Math.max(e,v)}const A=(c-a)*(e-d);if(!b||A<b.A)b={A,l:Math.max(c-a,e-d)/10,w:Math.min(c-a,e-d)/10,q:[[a,d],[c,d],[c,e],[a,e]].map(([u,v])=>[Math.round(u*ux-v*uz),Math.round(u*uz+v*ux)])}}return b};
const slim=p=>{let r=p.slice();for(let again=true;again&&r.length>4;){again=false;for(let i=0;i<r.length;i++){const a=r[(i+r.length-1)%r.length],b=r[i],c=r[(i+1)%r.length],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;if(Math.abs((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/l<4){r.splice(i,1);again=true;break}}}return r};
const all=[];zlib.gunzipSync(fs.readFileSync(file('data/buildings.tsv.gz'))).toString().split('\n').forEach((line,id)=>{
  if(!line)return;const[h,fl,own,name,co]=line.split('\t');let p=co.split(' ').map(c=>P(...c.split(',').map(Number)));
  p=p.filter((q,i)=>{const n=p[(i+1)%p.length];return q[0]!==n[0]||q[1]!==n[1]});if(p.length<3)return;const b=box(p),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;if(!inside([cx,cy]))return;
  p=slim(p);if(area(p)<0)p.reverse();const a=area(p),far=Math.hypot(cx/10+300,cy/10)>3800;if(a<(far?42:14))return;
  if(skip(cx/10,cy/10)||military.some(z=>pip(cx,cy,z)))return;
  const o=obb(p);if(!o)return;all.push({id,p,a,cx,cy,o,h:h===''?null:+h,fl:+fl||0,name,own:+own});
});
// nothing may stand on a carriageway or the main line
const G=new Map(),C=400;for(const b of all){const q=box(b.p);for(let i=Math.floor(q[0]/C);i<=Math.floor(q[2]/C);i++)for(let j=Math.floor(q[1]/C);j<=Math.floor(q[3]/C);j++){const k=i+','+j;G.has(k)?G.get(k).push(b):G.set(k,[b])}}
const clear=(line,ends)=>{for(let i=0;i<line.length-1;i++){const[a,b]=line[i],[c,d]=line[i+1],n=Math.ceil(Math.hypot(c-a,d-b)/30)||1;for(let k=0;k<=n;k++){const x=a+(c-a)*k/n,y=b+(d-b)*k/n;for(const q of G.get(Math.floor(x/C)+','+Math.floor(y/C))||[])if(!q.gone&&pip(x,y,q.p))q.gone=1}}};
for(const r of roads)if(!/footway|path|service|pedestrian|track/.test(r.c)&&r.b>=0)clear(r.p);for(const r of main)for(const o of [-35,0,35])clear(r.p.map((q,i)=>{const a=r.p[Math.max(0,i-1)],b=r.p[Math.min(r.p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[q[0]-(b[1]-a[1])/l*o,q[1]+(b[0]-a[0])/l*o]}));
const live=all.filter(b=>!b.gone);
// local height: area-weighted mean of measured heights within ~90 m
const N=new Map(),D=900;for(const b of live)if(b.h!==null&&b.a>180){const k=Math.floor(b.cx/D)+','+Math.floor(b.cy/D);N.has(k)?N.get(k).push(b):N.set(k,[b])}
const local=b=>{let s=0,n=0;const i=Math.floor(b.cx/D),j=Math.floor(b.cy/D);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const q of N.get((i+u)+','+(j+v))||[])if(Math.hypot(q.cx-b.cx,q.cy-b.cy)<D){s+=q.h*q.a;n+=q.a}return n?s/n:0};
const zs=k=>zones.filter(z=>k.includes(z.k)).map(z=>within(z.p)),ind=zs(['ind']),civ=zs(['school','civic']),parks=zs(['park']),village=osm.elements.filter(e=>e.type==='node'&&/^(village|hamlet)$/.test(e.tags?.place)).map(px);
// kinds: 0 bungalow 1 walk-up 2 tower 3 shop/other 4 shed 5 civic 6 old grey-brick 7 Huizhou white wall
const blds=[],stat={};
for(const b of live){
  const {a,cx,cy,o}=b,r=hash(b.id+1),m=local(b),h=b.h??m,her=heritage.find(z=>z[2](cx,cy)),inI=ind.some(z=>z(cx,cy)),inC=civ.some(z=>z(cx,cy)),slab=o.l>=20&&o.w>=8&&o.w<=19&&a>=220&&a<=1700&&a/(o.l*o.w)>.62;
  let k,f,p=b.p;
  if(her&&a<900){k=her[1]?7:6;f=her[1]&&a>480?2:1;if(a/(o.l*o.w)>.7&&o.l*o.w<900)p=area(o.q)<0?o.q.slice().reverse():o.q}
  else if(a<420&&!b.fl&&parks.some(z=>z(cx,cy))){k=6;f=1;if(a/(o.l*o.w)>.7)p=area(o.q)<0?o.q.slice().reverse():o.q}
  else if(b.fl>=9){k=2;f=b.fl}
  else if(!inI&&a>230&&a<2600&&h>=34&&(m>=17||a<1100&&h>=40)){k=2;f=Math.max(11,Math.min(33,Math.round(h*.5)))}
  else if(b.fl){k=inC?5:slab?1:3;f=b.fl}
  else if(inI&&!slab||a>1500&&h<9.5){k=4;f=a>1500?3:2}
  else if(slab&&(h>=7.4||m>=8.2)){k=inC?5:1;f=h>24?6:r<.22?5:6}
  else if(inC&&a>200){k=5;f=Math.max(2,Math.min(8,Math.round(Math.max(h,m)/3.3)))}
  else if(a<170){k=h>9?3:0;f=h>9?2:r<.8?1:2}
  else if(a>1500){k=5;f=Math.max(3,Math.min(9,Math.round(h/3.6)))}
  else{k=h<7.2&&a<260?0:3;f=k?Math.max(1,Math.min(7,Math.round(h/3.6))):r<.6?1:2}
  stat[k]=(stat[k]||0)+1;const q=[k,f,Math.floor(r*1000)];let x=0,y=0;for(const[u,v]of p){q.push(u-x,v-y);x=u;y=v}blds.push(q);
}
blds.sort((a,b)=>a[3]-b[3]||a[4]-b[4]);
// node ids shared by 2+ drivable ways become junctions
const use=new Map();for(const r of roads){if(!['footway','path','track'].includes(r.c))r.ids.forEach((id,i)=>use.set(id,(use.get(id)||0)+(i&&i<r.ids.length-1?2:1)))}
const idx=new Map();let ni=0;
for(const r of roads){r.j=[];r.ids.forEach((id,i)=>{const end=!i||i===r.ids.length-1;if((use.get(id)||0)>=3||end){if(!idx.has(id))idx.set(id,ni++);r.j.push(i,idx.get(id),use.get(id)||0)}});delete r.ids;r.p=flat(r.p)}
for(const r of [...keptRails,...streams])r.p=flat(r.p);for(const z of zones)z.p=flat(z.p);
const places=osm.elements.filter(e=>e.type==='node'&&e.tags?.name&&/^(village|hamlet|suburb|neighbourhood|quarter|town)$/.test(e.tags.place)).map(e=>[e.tags.name,...px(e)]).filter(p=>inside([p[1],p[2]]));
const en={};for(const e of osm.elements){const t=e.tags||{};if(t.name&&t['name:en']&&(t.highway||t.place))en[t.name]=t['name:en']}
const out={origin:[LAT0,LON0],en,roads,rails:keptRails,streams,water:water.map(flat),isles:isles.map(flat),zones,blds,places};
fs.writeFileSync(file('site/city.json'),JSON.stringify(out));
console.log({roads:roads.length,rails:keptRails.length,water:water.length,isles:isles.length,streams:streams.length,zones:zones.length,read:all.length,onRoad:all.length-live.length,blds:blds.length,verts:blds.reduce((s,b)=>s+(b.length-3)/2,0),kinds:stat,nodes:ni,places:places.length,kb:fs.statSync(file('site/city.json')).size/1024|0,gz:zlib.gzipSync(fs.readFileSync(file('site/city.json'))).length/1024|0});
