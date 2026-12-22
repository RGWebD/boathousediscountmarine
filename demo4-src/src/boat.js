// The Boathouse exploded boat: every mesh is generated here, no model files to download.
import {
  Scene, PerspectiveCamera, WebGLRenderer, Group, Mesh, LineSegments, BufferGeometry, Float32BufferAttribute,
  BoxGeometry, CylinderGeometry, TorusGeometry, SphereGeometry, CapsuleGeometry, ExtrudeGeometry, TubeGeometry, PlaneGeometry,
  CatmullRomCurve3, Shape, Vector3, Matrix4, Quaternion, Euler, Color, DataTexture, RedFormat, NearestFilter,
  MeshToonMaterial, ShaderMaterial, ShadowMaterial, BackSide, DoubleSide, DirectionalLight, HemisphereLight,
  EdgesGeometry, PCFShadowMap, Raycaster, Vector2, SRGBColorSpace
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const C = { yellow:'#ffc90a', navy:'#12305c', ink:'#0a1c33', white:'#ffffff', bone:'#eef3f2', steel:'#b9c7cc', dark:'#33424f',
  red:'#f0402c', orange:'#ff7a1f', aqua:'#a9ecee', teal:'#1fa6b5', green:'#21a865', rope:'#f3e3b0', rubber:'#2a333c', blue:'#2f7fe0' };
const V = (x,y,z) => new Vector3(x,y,z);

/* ---------- geometry helpers: each returns a coloured, non-indexed geometry ---------- */
function paint(g, color, m) {
  if (g.index) g = g.toNonIndexed();
  if (m) g.applyMatrix4(m);
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count, c = new Color(color), a = new Float32Array(n*3);
  for (let i=0;i<n;i++) { a[i*3]=c.r; a[i*3+1]=c.g; a[i*3+2]=c.b; }
  g.setAttribute('color', new Float32BufferAttribute(a,3));
  g.clearGroups();
  return g;
}
const mat = (x,y,z,rx=0,ry=0,rz=0,s=1) => new Matrix4().compose(V(x,y,z), new Quaternion().setFromEuler(new Euler(rx,ry,rz)), Array.isArray(s)?V(...s):V(s,s,s));
const box = (w,h,d,x,y,z,c,rx,ry,rz) => paint(new BoxGeometry(w,h,d), c, mat(x,y,z,rx,ry,rz));
const cyl = (r1,r2,h,x,y,z,c,rx,ry,rz,seg=18) => paint(new CylinderGeometry(r1,r2,h,seg), c, mat(x,y,z,rx,ry,rz));
const ball = (r,x,y,z,c,s=1) => paint(new SphereGeometry(r,18,12), c, mat(x,y,z,0,0,0,s));
const ring = (R,r,x,y,z,c,rx,ry,rz,arc=Math.PI*2,seg=30) => paint(new TorusGeometry(R,r,8,seg,arc), c, mat(x,y,z,rx,ry,rz));
const tube = (pts,r,c,seg=26) => paint(new TubeGeometry(new CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',.35),seg,r,7,false), c);
function beam(a,b,w,h,c) {
  const A=V(...a),B=V(...b),d=B.clone().sub(A),L=d.length();
  const q=new Quaternion().setFromUnitVectors(V(1,0,0),d.normalize());
  return paint(new BoxGeometry(L,h,w), c, new Matrix4().compose(A.add(B).multiplyScalar(.5),q,V(1,1,1)));
}
function rbox(w,h,d,r,x,y,z,c,rx,ry,rz) { // rounded slab, extruded along z
  const s=new Shape(),a=w/2,b=h/2; r=Math.min(r,a,b);
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
  s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const v=Math.min(.05,d/4), g=new ExtrudeGeometry(s,{depth:d-2*v,bevelEnabled:true,bevelThickness:v,bevelSize:v*.8,bevelSegments:2,curveSegments:5});
  g.translate(0,0,-(d-2*v)/2); return paint(g,c,mat(x,y,z,rx,ry,rz));
}
function profile(pts,d,c,m,bev=.05) { // side profile in x/y, extruded along z
  const s=new Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).concat([pts[0]]).map(p=>new Vector2(...p)));
  const g=new ExtrudeGeometry(s,{depth:d-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:4,curveSegments:26});
  g.translate(0,0,-(d-2*bev)/2); return paint(g,c,m);
}
function quads(rows,c) { // rows: arrays of points, stitched
  const p=[]; for(let i=0;i<rows.length-1;i++) for(let j=0;j<rows[i].length-1;j++){
    const a=rows[i][j],b=rows[i+1][j],d=rows[i][j+1],e=rows[i+1][j+1]; p.push(...a,...b,...d,...b,...e,...d); }
  const g=new BufferGeometry(); g.setAttribute('position',new Float32BufferAttribute(p,3)); 
  const m=mergeVertices(g); m.computeVertexNormals(); return paint(m,c);
}

/* ---------- hull ---------- */
const HY=.74, up=(t,a)=>t>a?(t-a)/(1-a):0;
const sec=t=>{ const b=t<.4?1.12*(.93+.07*t/.4):1.12*(1-Math.pow(up(t,.4),2.5));
  return {x:-3+6.05*t, b, bc:b*.86*(1-.5*Math.pow(up(t,.4),2)), k:HY+1.12*Math.pow(up(t,.5),2.5), c:HY+.27+.86*Math.pow(up(t,.38),2.1), s:HY+.98+.4*Math.pow(t,2.2)}; };
const ST=Array.from({length:33},(_,i)=>Math.pow(i/32,.8));
const loft=(f,c)=>[1,-1].map(sg=>{const r=ST.map(t=>f(sec(t),t).map(([x,y,z])=>[x,y,z*sg])); return quads(sg>0?r:r.map(q=>q.slice().reverse()),c);});
const lerp=(a,b,t)=>a+(b-a)*t, FL=HY+.42;
const side=(q,u)=>[q.x,lerp(q.c,q.s,u),lerp(q.bc,q.b,Math.pow(u,.75))];
const deckY=t=>t>.66?Math.max(HY+.86,sec(t).c+.12):FL;
const hull=()=>[
  ...loft(q=>[[q.x,q.k,0],[q.x,q.c,q.bc]],C.white),
  ...loft(q=>[side(q,0),side(q,.16)],C.navy),
  ...loft(q=>[side(q,.16),side(q,.45),side(q,.75),side(q,1)],C.yellow),
  ...loft(q=>[[q.x,q.s,q.b],[q.x,q.s+.05,q.b],[q.x,q.s+.05,Math.max(0,q.b-.17)],[q.x,q.s-.02,Math.max(0,q.b-.17)]],C.white),
  ...loft((q,t)=>[[q.x,q.s,Math.max(0,q.b-.17)],[q.x,deckY(t),Math.max(0,Math.min(q.b-.2,side(q,Math.min(1,Math.max(0,(deckY(t)-q.c)/(q.s-q.c))))[2]-.07))],[q.x,deckY(t),0]],C.bone),
  ...[1,-1].map(sg=>{const q=sec(0);const a=[[[q.x,q.k,0],[q.x,q.c,q.bc*sg]],[[q.x,q.s+.05,0],[q.x,q.s+.05,q.b*sg]]];return quads(a,C.yellow);}),
  box(.1,.44,1.5,-2.9,HY+.76,0,C.white), rbox(.8,.05,.62,.08,1.75,HY+.89,0,C.steel,0,0,0)
];

/* ---------- parts list: [group, offset when apart, geometries, delay] ---------- */
const wheel=()=>[ ring(.27,.115,0,0,0,C.rubber,0,0,0,Math.PI*2,34), cyl(.2,.2,.13,0,0,0,C.white,Math.PI/2), 
  ...[0,1,2,3,4].map(i=>{const a=i*Math.PI*.4;return cyl(.038,.038,.16,Math.cos(a)*.125,Math.sin(a)*.125,0,C.dark,Math.PI/2);}), cyl(.055,.055,.19,0,0,0,C.yellow,Math.PI/2)];
const fender=z=>[...Array(1)].map(()=>{const r=[];for(let i=0;i<=14;i++){const a=Math.PI*(i/14)*.92+.12;r.push([[-1.1+Math.cos(a)*.52,.4+Math.sin(a)*.5,z-.17],[-1.1+Math.cos(a)*.52,.4+Math.sin(a)*.5,z+.17]]);}
  const o=r.map(q=>q.map(([x,y,k])=>[x*1,y+.03,k])); return [quads(r.map((q,i)=>[q[0],o[i][0],o[i][1],q[1],q[0]]),C.white)];}).flat();
const leaf=z=>[0,1,2].map(i=>tube([[-1.1-.42+i*.1,.52-i*.045,z],[-1.1,.44-i*.045,z],[-1.1+.42-i*.1,.52-i*.045,z]],.026,C.dark,10));
const seat=z=>[cyl(.05,.07,.4,-1.35,FL+.2,z,C.steel),rbox(.5,.15,.5,.06,-1.35,FL+.47,z,C.white),rbox(.13,.55,.5,.06,-1.6,FL+.78,z,C.white,0,0,.12),rbox(.06,.42,.24,.03,-1.52,FL+.78,z,C.navy,0,0,.12)];
const jacket=(x,y,z,ry,c)=>{const m=new Matrix4().makeRotationY(ry).setPosition(x,y,z);const g=[rbox(.22,.62,.16,.08,-.14,0,0,c),rbox(.22,.62,.16,.08,.14,0,0,c),rbox(.5,.62,.1,.12,0,0,-.17,c),box(.54,.05,.2,0,-.03,0,C.ink),box(.54,.05,.2,0,-.18,0,C.ink),box(.09,.07,.04,0,-.03,.11,C.yellow),box(.09,.07,.04,0,-.18,.11,C.yellow)];g.forEach(q=>q.applyMatrix4(m));return g;};
const cleat=(x,y,z)=>[beam([x-.13,y+.09,z],[x+.13,y+.09,z],.045,.04,C.steel),cyl(.022,.03,.1,x-.04,y+.04,z,C.steel),cyl(.022,.03,.1,x+.04,y+.04,z,C.steel)];
const rod=(z,c)=>[cyl(.028,.028,.42,-1.86,FL+1.05,z,C.ink,0,0,.1),cyl(.006,.017,2,-1.98,FL+2.24,z,c,0,0,.06),cyl(.07,.07,.1,-1.78,FL+1.1,z,C.steel,Math.PI/2)];
const MX=-3.5;
const PARTS=[
  ['hull',[0,1.15,0],hull(),0],
  // trailer
  ['trailer',[0,0,0],[beam([-2.95,.56,.82],[.9,.56,.82],.08,.13,C.steel),beam([-2.95,.56,-.82],[.9,.56,-.82],.08,.13,C.steel),beam([.88,.56,.82],[3,.56,.05],.08,.13,C.steel),beam([.88,.56,-.82],[3,.56,-.05],.08,.13,C.steel),
    ...[-2.9,-1.9,-.2,.85].map(x=>beam([x,.56,-.84],[x,.56,.84],.08,.09,C.steel)),beam([1.9,.56,0],[4.1,.56,0],.1,.13,C.steel)],0],
  ['trailer',[0,.5,0],[beam([-2.9,.77,.42],[.7,.77,.42],.16,.07,C.navy),beam([-2.9,.77,-.42],[.7,.77,-.42],.16,.07,C.navy),...[-2.5,-.4].flatMap(x=>[box(.07,.16,.07,x,.67,.42,C.steel),box(.07,.16,.07,x,.67,-.42,C.steel)])],.1],
  ['trailer',[0,-.0,1.75],wheel(),.1,{at:[-1.1,.385,1.24],wheel:1}],
  ['trailer',[0,-.0,-1.75],wheel(),.1,{at:[-1.1,.385,-1.24],wheel:1}],
  ['trailer',[0,.42,1.35],fender(1.24),.15],
  ['trailer',[0,.42,-1.35],fender(-1.24),.15],
  ['trailer',[0,0,.62],[...leaf(.9),cyl(.13,.13,.12,-1.1,.385,1.02,C.yellow,Math.PI/2),cyl(.05,.05,.2,-1.1,.385,1.12,C.steel,Math.PI/2)],.1],
  ['trailer',[0,0,-.62],[...leaf(-.9),cyl(.13,.13,.12,-1.1,.385,-1.02,C.yellow,Math.PI/2),cyl(.05,.05,.2,-1.1,.385,-1.12,C.steel,Math.PI/2)],.1],
  ['trailer',[-.75,0,0],[box(.09,.17,.27,-3.03,.58,.83,C.red),box(.09,.17,.27,-3.03,.58,-.83,C.red),box(.03,.12,.42,-3.03,.58,0,C.white)],.1],
  ['trailer',[-.35,0,.5],[cyl(.045,.045,1.5,-2.45,1.3,1.32,C.white),beam([-2.45,.56,.84],[-2.45,.56,1.34],.07,.07,C.steel)],.1],
  ['trailer',[-.35,0,-.5],[cyl(.045,.045,1.5,-2.45,1.3,-1.32,C.white),beam([-2.45,.56,-.84],[-2.45,.56,-1.34],.07,.07,C.steel)],.1],
  ['trailer',[.35,.42,0],[beam([3.1,.6,0],[3.28,1.72,0],.1,.1,C.steel),beam([3.7,.6,0],[3.24,1.35,0],.06,.06,C.steel),cyl(.1,.1,.2,3.4,1.62,0,C.yellow,Math.PI/2),cyl(.15,.15,.03,3.4,1.62,.12,C.navy,Math.PI/2),beam([3.4,1.62,.18],[3.62,1.44,.18],.03,.04,C.dark),cyl(.03,.03,.12,3.62,1.44,.24,C.ink,Math.PI/2),rbox(.12,.16,.22,.04,3.1,1.72,0,C.ink),beam([3.32,1.7,0],[2.98,1.78,0],.05,.02,C.yellow)],.2],
  ['trailer',[.55,.25,.55],[cyl(.045,.045,.78,3.68,.62,.12,C.steel),cyl(.03,.03,.3,3.68,.2,.12,C.white),cyl(.13,.13,.07,3.68,.13,.12,C.rubber,Math.PI/2),beam([3.68,1.03,.12],[3.86,1.03,.12],.03,.03,C.dark),cyl(.028,.028,.13,3.86,1.09,.12,C.ink)],.2],
  ['trailer',[.75,0,0],[box(.36,.12,.17,4.24,.58,0,C.yellow),ball(.11,4.45,.56,0,C.yellow),box(.17,.05,.05,4.2,.67,0,C.dark)],.15],
  // motor
  ['motor',[-1.25,3.0,0],[profile([[-.44,-.3],[-.5,.05],[-.36,.4],[.06,.46],[.36,.32],[.42,-.02],[.36,-.3],[0,-.33]],.62,C.navy,mat(MX,HY+1.55,0),.13),profile([[-.36,-.06],[-.38,.03],[-.1,.09],[.3,.02],[.3,-.06],[-.05,-.05]],.66,C.yellow,mat(MX,HY+1.52,0),.02)],.2],
  ['motor',[-1.25,1.95,0],[rbox(.52,.36,.36,.05,MX,HY+1.4,0,C.steel),cyl(.2,.2,.05,MX+.04,HY+1.68,0,C.dark),cyl(.06,.06,.12,MX+.04,HY+1.72,0,C.yellow),...[-.1,.1].flatMap(y=>[-.09,.09].map(z=>cyl(.07,.07,.16,MX-.32,HY+1.4+y,z,C.white,0,0,Math.PI/2))),
     cyl(.07,.07,.12,MX+.08,HY+1.36,.21,C.yellow,Math.PI/2),box(.2,.1,.08,MX-.06,HY+1.5,.21,C.red),tube([[MX-.38,HY+1.5,.09],[MX-.42,HY+1.66,.14],[MX-.2,HY+1.68,.2],[MX-.06,HY+1.54,.22]],.013,C.red),tube([[MX-.38,HY+1.3,.09],[MX-.46,HY+1.2,.18],[MX-.1,HY+1.24,.26],[MX+.08,HY+1.34,.27]],.013,C.ink),box(.12,.2,.05,MX+.2,HY+1.42,.21,C.ink)],.12],
  ['motor',[-1.25,1.15,0],[rbox(.7,.13,.44,.06,MX,HY+1.17,0,C.dark),profile([[-.2,-.52],[-.25,.1],[-.24,.42],[.24,.42],[.2,.05],[.08,-.52]],.25,C.navy,mat(MX,HY+.68,0),.05)],.05],
  ['motor',[-.5,1.15,0],[box(.1,.62,.42,MX+.36,HY+.74,0,C.dark),box(.3,.08,.36,MX+.42,HY+1.03,0,C.dark),cyl(.045,.045,.5,MX+.3,HY+.98,0,C.steel,Math.PI/2),cyl(.05,.05,.46,MX+.3,HY+.62,0,C.steel,0,0,.5)],.05],
  ['motor',[-1.25,.62,0],[box(.62,.035,.32,MX-.1,HY+.12,0,C.navy),paint(new CapsuleGeometry(.105,.5,6,16),C.navy,mat(MX-.06,HY-.14,0,0,0,Math.PI/2)),profile([[-.2,-.1],[-.2,.12],[.14,.12],[.17,-.1]],.12,C.navy,mat(MX,HY,0),.03),profile([[-.18,.1],[-.17,-.14],[-.06,-.16],[.14,.1]],.05,C.navy,mat(MX,HY-.28,0),.015),box(.1,.06,.03,MX+.02,HY-.0,.075,C.steel)],.1],
  ['motor',[-1.95,.62,0],[cyl(.075,.09,.24,0,0,0,C.steel,0,0,Math.PI/2),...[0,1,2].map(i=>{const g=new SphereGeometry(1,14,8);g.scale(.022,.15,.1);g.rotateY(.6);g.translate(0,.18,0);g.rotateX(i*Math.PI*2/3);return paint(g,C.yellow);}),cyl(.03,.03,.34,0,0,0,C.dark,0,0,Math.PI/2)],.2,{at:[MX-.48,HY-.14,0],prop:1}],
  // helm and electrical
  ['helm',[.3,2.05,0],[rbox(.72,.86,.86,.08,-.15,FL+.43,0,C.white),box(.02,.42,.5,.22,FL+.42,0,C.steel),profile([[-.02,-.22],[-.07,.2],[.0,.22],[.06,-.22]],.8,C.aqua,mat(.12,FL+1.08,0,0,0,.28),.01)],0],
  ['helm',[-.25,2.6,0],[box(.05,.4,.74,-.55,FL+.8,0,C.navy,0,0,-.35),box(.03,.24,.32,-.59,FL+.84,.16,C.ink,0,0,-.35),box(.02,.18,.26,-.61,FL+.845,.16,C.teal,0,0,-.35),cyl(.07,.07,.03,-.6,FL+.88,-.12,C.white,0,0,Math.PI/2-.35),cyl(.07,.07,.03,-.6,FL+.88,-.28,C.white,0,0,Math.PI/2-.35),...[0,1,2,3].map(i=>box(.03,.05,.04,-.555,FL+.72,-.08-.07*i,i%2?C.red:C.yellow,0,0,-.35))],.15],
  ['helm',[-.72,2.45,0],[ring(.2,.024,-.72,FL+.64,0,C.ink,0,Math.PI/2,0),cyl(.05,.05,.05,-.72,FL+.64,0,C.steel,0,0,Math.PI/2),...[0,1,2].map(i=>{const a=i*Math.PI*2/3+Math.PI/2;return beam([-.72,FL+.64,0],[-.72,FL+.64+Math.sin(a)*.19,Math.cos(a)*.19],.025,.02,C.steel);})],.25],
  ['helm',[.15,1.55,1.75],[rbox(.44,.3,.26,.03,-.2,FL+.18,.25,C.ink),box(.46,.05,.28,-.2,FL+.34,.25,C.yellow),cyl(.035,.035,.08,-.32,FL+.4,.25,C.red),cyl(.035,.035,.08,-.08,FL+.4,.25,C.steel),tube([[-.32,FL+.43,.25],[-.38,FL+.6,.2],[-.3,FL+.72,.1],[-.2,FL+.7,.02]],.018,C.red),tube([[-.08,FL+.43,.25],[0,FL+.62,.22],[-.06,FL+.76,.12],[-.14,FL+.7,.02]],.018,C.ink)],.15],
  ['helm',[1.1,1.5,0],[box(.16,.07,.09,2.5,sec(.91).s+.1,.12,C.green),box(.16,.07,.09,2.5,sec(.91).s+.1,-.12,C.red)],.25],
  // seating and covers
  ['seats',[0,3.15,0],[...[[-.75,.5],[.55,.42]].flatMap(([x,z])=>[tube([[x,FL,z+.06],[x,FL+1.1,z+.02],[x+(x<0?-.1:.08),FL+1.98,z+.06]],.03,C.steel,14),tube([[x,FL,-z-.06],[x,FL+1.1,-z-.02],[x+(x<0?-.1:.08),FL+1.98,-z-.06]],.03,C.steel,14)]),beam([-.8,FL+1.45,.5],[.58,FL+1.45,.44],.035,.035,C.steel),beam([-.8,FL+1.45,-.5],[.58,FL+1.45,-.44],.035,.035,C.steel)],.15],
  ['seats',[0,3.75,0],[(()=>{const r=[];for(let i=0;i<=14;i++){const u=i/14*2-1,row=[];for(let j=0;j<=10;j++){const v=j/10*2-1;row.push([-.1+u*1.18,FL+2.0+.13*(1-u*u)+.08*(1-v*v),v*.86]);}r.push(row.reverse());}return quads(r,C.white);})(),(()=>{const r=[];for(let i=0;i<=14;i++){const u=i/14*2-1,row=[];for(let j=0;j<=10;j++){const v=j/10*2-1;row.push([-.1+u*1.18,FL+1.93+.13*(1-u*u)+.08*(1-v*v),v*.86]);}r.push(row);}return quads(r,C.navy);})(),
     ...[-1,1].map(s=>quads(Array.from({length:15},(_,i)=>{const u=i/14*2-1,y=FL+1.93+.13*(1-u*u);return [[-.1+u*1.18,y,.86*s],[-.1+u*1.18,y+.07,.86*s]];}),C.yellow)),...[-1,1].map(s=>quads(Array.from({length:11},(_,j)=>{const v=j/10*2-1,y=FL+1.93+.08*(1-v*v);return [[-.1+1.18*s,y,v*.86],[-.1+1.18*s,y+.07,v*.86]];}),C.yellow))],.25],
  ['seats',[-1.0,2.3,.55],seat(.32),.1],
  ['seats',[-1.0,2.3,-.55],seat(-.32),.1],
  ['seats',[.65,2.0,0],[rbox(.44,.36,.72,.05,.68,FL+.19,0,C.white),rbox(.48,.1,.76,.04,.68,FL+.42,0,C.navy)],.1],
  // deck and dock
  ['deck',[1.05,1.95,0],[tube([[1.35,sec(.72).s+.05,.8],[1.4,sec(.74).s+.35,.76],[2.3,sec(.88).s+.36,.46],[2.98,sec(.99).s+.36,0],[2.3,sec(.88).s+.36,-.46],[1.4,sec(.74).s+.35,-.76],[1.35,sec(.72).s+.05,-.8]],.026,C.steel,60),...[1,-1].flatMap(s=>[cyl(.02,.02,.34,1.95,sec(.82).s+.2,.6*s,C.steel),cyl(.02,.02,.34,2.55,sec(.92).s+.2,.32*s,C.steel)])],.15],
  ['deck',[1.75,1.35,.5],[beam([2.0,HY+.98,.1],[2.62,HY+1.1,.0],.05,.05,C.steel),beam([2.0,HY+.98,.1],[2.26,HY+.97,.22],.17,.03,C.steel),beam([2.0,HY+.98,.1],[2.24,HY+.98,-.2],.17,.03,C.steel),beam([2.03,HY+.98,-.12],[2.0,HY+.98,.22],.04,.04,C.steel),ring(.05,.014,2.66,HY+1.11,0,C.dark,Math.PI/2)],.2],
  ['deck',[1.0,1.55,1.1],[0,1,2,3].map(i=>ring(.2-(i%2)*.025,.034,1.42,HY+.93+i*.055,.2,i%2?C.blue:C.rope,Math.PI/2)),.2],
  ['deck',[0,1.75,.75],[...cleat(1.1,sec(.68).s+.05,.78)],.25],
  ['deck',[0,1.75,-.75],[...cleat(1.1,sec(.68).s+.05,-.78)],.25],
  ['rods',[-.75,3.1,0],[...rod(-.3,C.yellow),...rod(0,C.red),...rod(.3,C.yellow),box(.06,.06,.8,-1.84,FL+.95,0,C.steel)],.2],
  // safety
  ['safety',[.75,1.7,2.0],jacket(-2.2,FL+.34,.42,.5,C.orange),.2],
  ['safety',[.35,1.7,-1.6],jacket(-2.2,FL+.34,-.42,.5,C.red),.2],
  ['safety',[.75,1.75,1.75],[...[0,1,2,3].map(i=>ring(.24,.07,.78,FL+.5,.55,i%2?C.orange:C.white,0,.0,i*Math.PI/2,Math.PI/2,12))],.25],
  ['safety',[1.75,1.6,1.35],[cyl(.075,.075,.34,.4,FL+.2,.62,C.red),ball(.075,.4,FL+.37,.62,C.red),box(.12,.05,.05,.43,FL+.47,.62,C.ink),tube([[.42,FL+.45,.62],[.52,FL+.42,.63],[.53,FL+.25,.65]],.014,C.ink,10)],.25]
];
const ANCH={ motor:[MX-1.25,HY+4.95,.1], trailer:[-1.1,.2,3.15], helm:[-1.7,FL+3.25,.15], seats:[.5,FL+5.8,.5], deck:[3.6,HY+3.6,.2], safety:[-1.2,FL+1.95,2.5] };

/* ---------- camera stops (d: desktop, m: phone overrides) ---------- */
const S=[
  {ex:0,t:[.15,1.65,0],az:.52,el:.13,w:9.4,h:4.4,ox:.17,oy:.1, m:{az:.86,el:.16,w:6.9,h:5,ox:0,oy:.105}},
  {ex:1,t:[-.1,3.3,.3],az:.5,el:.2,w:12.6,h:9.7,ox:.15,oy:.045, m:{az:.95,el:.2,w:8.6,h:10.8,ox:0,oy:-.155}},
  {ex:1,f:'motor',t:[-4.6,3.1,0],az:-.42,el:.12,w:4.4,h:6.3,ox:.19,oy:.045,m:{w:4.2,h:7,ox:0,oy:-.15}},
  {ex:1,f:'trailer',t:[.3,.75,.3],az:.62,el:.46,w:8.6,h:4.6,ox:.17,oy:.05,m:{az:1.0,el:.5,w:6.8,h:4.6,ox:0,oy:-.17}},
  {ex:1,f:'helm',t:[-.35,3.75,.7],az:-.85,el:.2,w:3.6,h:3.2,ox:.19,oy:0,m:{w:3.6,h:3.2,ox:0,oy:-.2}},
  {ex:1,f:'seats',t:[-.35,5.0,0],az:.62,el:.14,w:4.6,h:5.4,ox:.19,oy:.045,m:{w:5,h:6.4,ox:0,oy:-.15}},
  {ex:1,f:'deck',t:[2.75,3.6,.4],az:.35,el:.32,w:4.4,h:3.2,ox:.19,oy:0,m:{w:3.9,h:3,ox:0,oy:-.2}},
  {ex:1,f:'safety',t:[.15,3.2,2.2],az:.3,el:.16,w:4.9,h:2.8,ox:.19,oy:0,m:{w:4.5,h:3,ox:0,oy:-.2}},
  {ex:0,t:[.3,1.65,0],az:.3,el:.1,w:9.4,h:4.4,ox:.17,oy:.1,m:{az:.6,el:.12,w:7.6,h:5,ox:0,oy:.05}},
  {ex:0,t:[.3,1.65,0],az:.3,el:.1,w:9.4,h:4.4,ox:.17,oy:.1,drive:15,m:{az:.6,el:.12,w:7.6,h:5,ox:0,oy:.05}}
];

export function createBoat(canvas,{ghost='#8fdde2',ink='#0a1c33',reduced=false}={}) {
  const renderer=new WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=SRGBColorSpace; renderer.shadowMap.enabled=true; renderer.shadowMap.type=PCFShadowMap;
  const scene=new Scene(), cam=new PerspectiveCamera(24,1,.5,120), root=new Group(); scene.add(root);
  const sun=new DirectionalLight('#fffbe8',3.1); sun.position.set(5,10,7); sun.castShadow=true;
  sun.shadow.mapSize.setScalar(innerWidth<820?1024:2048); Object.assign(sun.shadow.camera,{left:-8,right:8,top:9,bottom:-6,near:1,far:30}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03;
  scene.add(sun,sun.target,new HemisphereLight('#e9fbff','#6fc3c9',1.9));
  const grad=new DataTexture(new Uint8Array([120,205,255]),3,1,RedFormat); grad.minFilter=grad.magFilter=NearestFilter; grad.needsUpdate=true;
  const gCol=new Color(ghost), iCol=new Color(ink), res={value:new Vector2(1,1)}, px={value:2};
  const mats={};
  const matFor=k=>mats[k]||(mats[k]=(()=>{ const g={value:0};
    const toon=new MeshToonMaterial({vertexColors:true,gradientMap:grad,side:DoubleSide});
    toon.onBeforeCompile=s=>{ s.uniforms.uG=g; s.uniforms.uC={value:gCol}; s.fragmentShader='uniform float uG;uniform vec3 uC;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,uC*(.86+.2*dot(diffuseColor.rgb,vec3(.33))),uG);\n#include <opaque_fragment>'); };
    const mk=(hull)=>new ShaderMaterial({side:hull?BackSide:DoubleSide,uniforms:{uG:g,uI:{value:iCol},uC:{value:gCol},uR:res,uP:px},
      vertexShader:hull?'uniform vec2 uR;uniform float uP;void main(){vec4 c=projectionMatrix*modelViewMatrix*vec4(position,1.);vec2 n=(projectionMatrix*vec4(normalMatrix*normal,0.)).xy;c.xy+=normalize(n+1e-5)*uP/uR*2.*c.w;c.z+=.0006*c.w;gl_Position=c;}':'void main(){vec4 c=projectionMatrix*modelViewMatrix*vec4(position,1.);c.z-=.0004*c.w;gl_Position=c;}',
      fragmentShader:'uniform float uG;uniform vec3 uI,uC;void main(){gl_FragColor=vec4(mix(uI,mix(uC,uI,.28),uG),1.);\n#include <colorspace_fragment>\n}'});
    return {g,toon,out:mk(true),edge:mk(false)}; })());
  const parts=PARTS.map(([grp,off,geos,delay,o={}])=>{
    const geo=mergeGeometries(geos), m=matFor(grp), node=new Group(), spin=new Group();
    const mesh=new Mesh(geo,m.toon); mesh.castShadow=true; mesh.receiveShadow=true; mesh.userData.grp=grp;
    const p=new BufferGeometry(); p.setAttribute('position',geo.attributes.position.clone()); const hg=mergeVertices(p,1e-3); hg.computeVertexNormals();
    const out=new Mesh(hg,m.out), edge=new LineSegments(new EdgesGeometry(hg,38),m.edge);
    spin.add(mesh,out,edge); node.add(spin); root.add(node);
    return {grp,off:V(...off),delay,node,spin,mesh,base:V(...(o.at||[0,0,0])),wheel:o.wheel,prop:o.prop};
  });
  const floor=new Mesh(new PlaneGeometry(80,40),new ShadowMaterial({color:'#06485a',opacity:.3})); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);

  let W=1,H=1,mob=false,cur=0,goal=0,mx=0,my=0,tx=0,ty=0,time=0,labels=null,dirty=true;
  const ease=x=>x*x*(3-2*x), clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  const get=(i)=>{const s=S[clamp(i,0,S.length-1)];return mob?{...s,...s.m}:s;};
  function resize(){ const r=canvas.parentElement.getBoundingClientRect(); W=r.width;H=r.height;mob=W<820; const d=Math.min(devicePixelRatio||1,mob?2:1.75);
    renderer.setPixelRatio(d); renderer.setSize(W,H,false); res.value.set(W*d,H*d); px.value=(mob?1.5:2)*d; cam.aspect=W/H; dirty=true; }
  const tmp=V(0,0,0);
  function pose(){
    const i=Math.floor(cur), f=ease(clamp(cur-i)), a=get(i), b=get(i+1), L=k=>lerp(a[k]||0,b[k]||0,f);
    const ex=L('ex'), dr=L('drive');
    for(const p of parts){ const e=ease(clamp(ex*1.3-p.delay)); p.node.position.copy(p.base).addScaledVector(p.off,e); 
      if(e>.02&&!reduced&&p.grp!=='trailer') p.node.position.y+=Math.sin(time*1.1+p.off.x*3+p.off.z*2)*.025*e;
      if(p.wheel) p.spin.rotation.z=-dr/.385; if(p.prop) p.spin.rotation.x=ex*7+(reduced?0:time*.5*ex); }
    root.position.x=dr;
    for(const k in mats){ const on=s=>s.f?(s.f===k?0:.92):0; mats[k].g.value=lerp(on(a),on(b),f); }
    const w=L('w'),h=L('h'),T=Math.tan(cam.fov*Math.PI/360), uw=mob?.92:(1-Math.abs(L('ox'))*1.9), uh=mob?(1-Math.abs(L('oy'))*2):.84;
    const dist=Math.max(w/(cam.aspect*uw),h/uh)/(2*T);
    const az=L('az')+(reduced?0:mx*.1+Math.sin(time*.35)*.025), el=L('el')+my*.04;
    tmp.set(lerp(a.t[0],b.t[0],f),lerp(a.t[1],b.t[1],f),lerp(a.t[2],b.t[2],f));
    cam.position.set(tmp.x+Math.sin(az)*Math.cos(el)*dist,tmp.y+Math.sin(el)*dist,tmp.z+Math.cos(az)*Math.cos(el)*dist); cam.lookAt(tmp);
    cam.far=dist+40; cam.near=Math.max(.5,dist-14); cam.setViewOffset(W,H,-L('ox')*W,-L('oy')*H,W,H);
    sun.position.set(tmp.x*.4+5,12,8); sun.target.position.set(tmp.x*.4+dr*.6,2,0); 
  }
  function label(){ if(!labels) return; const v=clamp(1-Math.abs(cur-1)*3); for(const k in labels){ tmp.set(...ANCH[k]).project(cam); labels[k](( tmp.x*.5+.5)*W,(-tmp.y*.5+.5)*H,v,W,H); } }
  const ray=new Raycaster(), m2=new Vector2();
  return { resize, stops:S.length,
    setGoal(v){ const i=Math.floor(v); goal=clamp(i+clamp((v-i-.16)/.68),0,S.length-1); }, jump(v){ cur=goal=v; dirty=true; }, onLabels(o){labels=o;dirty=true;},
    pointer(x,y){tx=x;ty=y;},
    tick(dt){ time+=dt; const k=1-Math.exp(-dt*7); const pc=cur; cur+=(goal-cur)*(reduced?1:k); if(Math.abs(goal-cur)<.0005)cur=goal; mx+=(tx-mx)*k*.6; my+=(ty-my)*k*.6;
      if(reduced&&pc===cur&&!dirty) return; dirty=false; pose(); renderer.render(scene,cam); label(); },
    pick(x,y){ m2.set(x/W*2-1,-(y/H)*2+1); ray.setFromCamera(m2,cam); const h=ray.intersectObjects(parts.map(p=>p.mesh),false)[0]; return h?h.object.userData.grp:null; },
    ready:()=>renderer.compileAsync(scene,cam), info:()=>renderer.info.render };
}
