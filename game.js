/* Krampuslauf – Testversion (wegwerpprototype). Alle getallen zijn voorlopig. */
{
const $=id=>document.getElementById(id);
if(typeof THREE==='undefined'){$('start').querySelector('.card').innerHTML='<h1>Krampuslauf</h1><p>Die 3D-Bibliothek konnte nicht geladen werden. Lade die Seite neu.</p>';}
else{
const R=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pick=a=>a[(Math.random()*a.length)|0];
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const mix=(a,b,k)=>a+(b-a)*k;
const PH=(c,o)=>new THREE.MeshPhongMaterial(Object.assign({color:c,shininess:6,specular:0x111111},o||{}));
const LB=c=>new THREE.MeshLambertMaterial({color:c});
const TOUCH=('ontouchstart' in window)||(navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches);
if(TOUCH)document.body.classList.add('tc');

/* ---------- route ----------
   A winding mountain street with a hairpin. All game logic works in ROUTE coordinates:
   x = sideways from the middle of the street, z = 50 - distance along the route (so walking forward = z decreasing).
   W(x,z) turns route coordinates into the curved, sloping world for drawing. */
const CP=[[0,0,12],[5,-30,11.4],[-3,-58,10.2],[-12,-86,9.2],[-6,-110,9.4],[7,-130,11.2],[6,-152,12.2],[-5,-170,11.4],
  [-14,-185,9.8],[-22,-194,8.2],[-30,-192,6.8],[-33,-179,5.6],[-32,-160,4.5],[-38,-140,3.6],[-52,-124,3.9],[-70,-116,5.6],
  [-90,-120,7.6],[-105,-134,6.6],[-113,-156,4.0],[-116,-178,1.8],[-118,-200,1.0],[-120,-250,1.0],[-121,-262,1.0]];
const DS=0.5,PX=[],PZ=[],PHh=[];let cpS=[];
{const dense=[];
 for(let i=0;i<CP.length-1;i++){const p0=CP[Math.max(0,i-1)],p1=CP[i],p2=CP[i+1],p3=CP[Math.min(CP.length-1,i+2)];
   for(let k=0;k<40;k++){const t=k/40,t2=t*t,t3=t2*t;const f=j=>0.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3);
     dense.push([f(0),f(1),f(2),k===0?i:-1]);}}
 const last=CP[CP.length-1];dense.push([last[0],last[1],last[2],CP.length-1]);
 let acc=0;const cum=[0];for(let i=1;i<dense.length;i++){acc+=Math.hypot(dense[i][0]-dense[i-1][0],dense[i][1]-dense[i-1][1]);cum.push(acc);}
 cpS=dense.map((d,i)=>[d[3],cum[i]]).filter(a=>a[0]>=0).map(a=>a[1]);
 let j=0;for(let s=0;s<=acc;s+=DS){while(j<cum.length-2&&cum[j+1]<s)j++;const f=(s-cum[j])/((cum[j+1]-cum[j])||1);
   PX.push(dense[j][0]+(dense[j+1][0]-dense[j][0])*f);PZ.push(dense[j][1]+(dense[j+1][1]-dense[j][1])*f);PHh.push(dense[j][2]+(dense[j+1][2]-dense[j][2])*f);}}
const PN=PX.length,ROUTE_L=(PN-1)*DS,S0=50;
const TXa=new Float32Array(PN),TZa=new Float32Array(PN);
for(let i=0;i<PN;i++){const a=Math.max(0,i-2),b=Math.min(PN-1,i+2),tx=PX[b]-PX[a],tz=PZ[b]-PZ[a],l=Math.hypot(tx,tz)||1;TXa[i]=tx/l;TZa[i]=tz/l;}
const _W={x:0,y:0,z:0,phi:0,tx:0,tz:-1,slope:0};
function W(x,z,o){o=o||_W;let s=S0-z,ex=0;if(s<0){ex=s;s=0;}else if(s>ROUTE_L){ex=s-ROUTE_L;s=ROUTE_L;}
  const f=s/DS,i=Math.min(PN-2,Math.floor(f)),k=f-i;
  let tx=TXa[i]+(TXa[i+1]-TXa[i])*k,tz=TZa[i]+(TZa[i+1]-TZa[i])*k;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
  const cx=PX[i]+(PX[i+1]-PX[i])*k+tx*ex,cz=PZ[i]+(PZ[i+1]-PZ[i])*k+tz*ex;
  o.x=cx-tz*x;o.z=cz+tx*x;o.y=PHh[i]+(PHh[i+1]-PHh[i])*k;o.phi=Math.atan2(-tx,-tz);o.tx=tx;o.tz=tz;o.slope=(PHh[i+1]-PHh[i])/DS;return o;}
/* coarse samples for distance tests and the terrain */
const CS=[];for(let i=0;i<PN;i+=4)CS.push([PX[i],PZ[i],PHh[i],i*DS]);
function clearOfRoute(wx,wz,u){const lim=(Math.abs(u)-0.35)**2;for(const c of CS){const d=(c[0]-wx)**2+(c[1]-wz)**2;if(d<lim)return false;}return true;}
function terrainH(wx,wz){let sw=0,sh=0,dmin=1e9;for(const c of CS){const d2=(c[0]-wx)**2+(c[1]-wz)**2;if(d2<dmin)dmin=d2;const w=1/((d2+6)*(d2+6));sw+=w;sh+=w*c[2];}
  const d=Math.sqrt(dmin);return sh/sw-0.12+Math.max(0,d-11)*0.32+Math.max(0,d-28)*0.25;}
const zc=i=>S0-cpS[i];
const SEGS=[
  {n:'Beim Wirt',z0:S0,z1:zc(3),hw:4.2,dens:0.4},
  {n:'Hauptstraßn',z0:zc(3),z1:zc(7),hw:3.0,dens:1},
  {n:'Kehre',z0:zc(7),z1:zc(13),hw:3.4,dens:0.9},
  {n:'Enge Gassn',z0:zc(13),z1:zc(19),hw:2.8,dens:1},
  {n:'Dorfplatz',z0:zc(19),z1:S0-ROUTE_L,hw:12,dens:1}
];
const ZSTART=S0,ZEND=S0-ROUTE_L,ZPLATZ=zc(19);
function segAt(z){for(const s of SEGS)if(z<=s.z0&&z>=s.z1)return s;return z>ZSTART?SEGS[0]:SEGS[SEGS.length-1];}

/* ---------- renderer & atmosphere ---------- */
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:!TOUCH,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,TOUCH?1.2:1.5));
const scene=new THREE.Scene();
const FOGC=0x080a0e,FOGD=0.036;
scene.background=new THREE.Color(FOGC);
scene.fog=new THREE.FogExp2(FOGC,FOGD);
const camera=new THREE.PerspectiveCamera(60,1,0.1,300);
let pScale=600;
function resize(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  pScale=renderer.getDrawingBufferSize(new THREE.Vector2()).y/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2));
  for(const ps of [SMOKE,FIRE])if(ps)ps.mat.uniforms.scale.value=pScale;}
const ro=new ResizeObserver(()=>resize());
scene.add(new THREE.HemisphereLight(0x4a5870,0x0b0a10,0.32));
const moon=new THREE.DirectionalLight(0x7f94b8,0.16);moon.position.set(-30,60,20);scene.add(moon);

/* ---------- canvas textures ---------- */
function texFrom(size,draw){const cv=document.createElement('canvas');cv.width=cv.height=size;draw(cv.getContext('2d'),size);const t=new THREE.CanvasTexture(cv);return t;}
const glowTex=texFrom(128,(c,s)=>{const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.2,'rgba(255,255,255,0.55)');g.addColorStop(0.5,'rgba(255,255,255,0.12)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,s,s);});
const smokeTex=texFrom(128,(c,s)=>{for(let i=0;i<14;i++){const x=s/2+R(-22,22),y=s/2+R(-22,22),r=R(18,40);const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,0.32)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,s,s);}});
const sparkTex=texFrom(64,(c,s)=>{const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.25,'rgba(255,255,255,0.8)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,s,s);});
const flakeTex=texFrom(64,(c,s)=>{const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.35,'rgba(255,255,255,0.65)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,s,s);
  c.strokeStyle='rgba(255,255,255,0.55)';c.lineWidth=2;c.translate(s/2,s/2);for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,s*0.42);c.moveTo(0,s*0.22);c.lineTo(6,s*0.3);c.moveTo(0,s*0.22);c.lineTo(-6,s*0.3);c.stroke();}});

/* ---------- particles (smoke: normal blend, fire: additive) ---------- */
function makeParticles(max,additive,tex){
  const g=new THREE.BufferGeometry(),pos=new Float32Array(max*3),col=new Float32Array(max*3),sz=new Float32Array(max),al=new Float32Array(max);
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('pcolor',new THREE.BufferAttribute(col,3));
  g.setAttribute('psize',new THREE.BufferAttribute(sz,1));g.setAttribute('palpha',new THREE.BufferAttribute(al,1));
  const mat=new THREE.ShaderMaterial({uniforms:{map:{value:tex},scale:{value:pScale},fogColor:{value:new THREE.Color(FOGC)},fogDensity:{value:FOGD},add:{value:additive?1:0}},
    vertexShader:'attribute vec3 pcolor;attribute float psize;attribute float palpha;uniform float scale;uniform float fogDensity;varying vec3 vC;varying float vA;varying float vF;'+
      'void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;float d=max(0.1,-mv.z);gl_PointSize=min(400.0,psize*scale/d);vC=pcolor;vA=palpha;vF=1.0-exp(-fogDensity*fogDensity*d*d);}',
    fragmentShader:'uniform sampler2D map;uniform vec3 fogColor;uniform float add;varying vec3 vC;varying float vA;varying float vF;'+
      'void main(){vec4 t=texture2D(map,gl_PointCoord);float a=t.a*vA;if(a<0.003)discard;if(add>0.5)gl_FragColor=vec4(vC*t.rgb*(1.0-vF),a);else gl_FragColor=vec4(mix(vC*t.rgb,fogColor,vF),a);}',
    transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending});
  const pts=new THREE.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=additive?3:2;scene.add(pts);
  return {g,mat,pos,col,sz,al,max,list:[]};}
let SMOKE=null,FIRE=null;
SMOKE=makeParticles(700,false,smokeTex);FIRE=makeParticles(900,true,sparkTex);
function emit(ps,o){if(ps.list.length>=ps.max)return;ps.list.push(o);}
function stepParticles(ps,dt){
  const L=ps.list;let n=0;
  for(let i=0;i<L.length;i++){const p=L[i];p.t+=dt;if(p.t>=p.life)continue;
    p.vy+=(p.g||0)*dt;const dr=1-(p.drag||0)*dt;p.vx*=dr;p.vy*=dr;p.vz*=dr;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(p.y<0.02&&p.g<0){p.y=0.02;p.vy*=-0.3;}
    const k=p.t/p.life;
    ps.pos[n*3]=p.x;ps.pos[n*3+1]=p.y;ps.pos[n*3+2]=p.z;
    const c=p.c1?[mix(p.c[0],p.c1[0],k),mix(p.c[1],p.c1[1],k),mix(p.c[2],p.c1[2],k)]:p.c;
    ps.col[n*3]=c[0];ps.col[n*3+1]=c[1];ps.col[n*3+2]=c[2];
    ps.sz[n]=mix(p.s0,p.s1,k);ps.al[n]=p.a*Math.min(1,p.t/(p.fin||0.08))*(1-ss(p.fo||0.6,1,k));
    L[n]=p;n++;}
  L.length=n;ps.g.setDrawRange(0,n);
  for(const k of['position','pcolor','psize','palpha'])ps.g.attributes[k].needsUpdate=true;}
/* emitters */
function fireAt(x,y,z,dt,scale){scale=scale||1;
  const n=Math.random()<dt*40*scale?2:0;
  for(let i=0;i<n;i++)emit(FIRE,{x:x+R(-0.05,0.05)*scale,y,z:z+R(-0.05,0.05)*scale,vx:R(-0.2,0.2),vy:R(0.9,1.6),vz:R(-0.2,0.2),t:0,life:R(0.35,0.6),s0:0.32*scale,s1:0.08,a:0.9,c:[1,0.78,0.35],c1:[0.9,0.25,0.05],fin:0.05,fo:0.4,drag:1});
  if(Math.random()<dt*5*scale)emit(SMOKE,{x,y:y+0.3,z,vx:R(-0.1,0.1),vy:R(0.6,1),vz:R(-0.1,0.1),t:0,life:R(2.2,3.2),s0:0.35,s1:1.8,a:0.32,c:[0.16,0.14,0.13],fin:0.3,fo:0.5,drag:0.3});
  if(Math.random()<dt*3)emit(FIRE,{x,y,z,vx:R(-0.6,0.6),vy:R(1.5,2.5),vz:R(-0.6,0.6),t:0,life:R(0.6,1.1),s0:0.05,s1:0.02,a:1,c:[1,0.6,0.2],g:-1.5});}
function bengalAt(x,y,z,dt){
  emit(FIRE,{x,y,z,vx:0,vy:0,vz:0,t:0,life:0.08,s0:R(0.8,1.15),s1:0.7,a:0.9,c:[1,0.35,0.4],fin:0.01,fo:0.5});
  const n=Math.random()<dt*60?3:1;
  for(let i=0;i<n;i++){const a=R(0,Math.PI*2),sp=R(1.2,3.2);
    emit(FIRE,{x,y,z,vx:Math.cos(a)*sp,vy:R(0.5,2.6),vz:Math.sin(a)*sp,t:0,life:R(0.35,0.8),s0:0.07,s1:0.02,a:1,c:[1,0.75,0.6],c1:[1,0.2,0.15],g:-5,drag:1.2});}
  if(Math.random()<dt*9)emit(SMOKE,{x,y:y+0.2,z,vx:R(-0.25,0.25),vy:R(0.45,0.8),vz:R(-0.25,0.25),t:0,life:R(3.5,5.5),s0:0.6,s1:R(3,4.2),a:0.38,c:[0.55,0.12,0.13],c1:[0.22,0.08,0.09],fin:0.4,fo:0.55,drag:0.25});}

/* ---------- ground & houses ---------- */
/* matte materials: no shine, diffuse light per pixel */
const MATTE=(o)=>new THREE.MeshPhongMaterial(Object.assign({shininess:0,specular:0x000000},o));
function blob(c,x,y,r,col,a){const gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba('+col+','+a+')');gr.addColorStop(1,'rgba('+col+',0)');c.fillStyle=gr;c.fillRect(x-r,y-r,2*r,2*r);}
const snowGroundTex=texFrom(512,(c,s)=>{c.fillStyle='#c9d0d8';c.fillRect(0,0,s,s);
  for(let i=0;i<260;i++){const x=R(0,s),y=R(0,s),r=R(10,60);for(const ox of[-s,0,s])for(const oy of[-s,0,s])blob(c,x+ox,y+oy,r,Math.random()<0.5?'255,255,255':'150,160,175',R(0.08,0.25));}
  for(let i=0;i<2500;i++){c.fillStyle='rgba(120,130,145,'+R(0.05,0.18)+')';c.fillRect(R(0,s),R(0,s),2,2);}});
snowGroundTex.wrapS=snowGroundTex.wrapT=THREE.RepeatWrapping;snowGroundTex.repeat.set(18,66);
const streetTex=texFrom(512,(c,s)=>{c.fillStyle='#34373a';c.fillRect(0,0,s,s);
  for(let i=0;i<9000;i++){const v=R(30,90)|0;c.fillStyle='rgba('+v+','+v+','+(v+4)+','+R(0.3,0.8)+')';c.fillRect(R(0,s),R(0,s),R(1,3),R(1,3));}
  for(let i=0;i<40;i++){const x=R(0,s),y=R(0,s);for(const oy of[-s,0,s])blob(c,x,y+oy,R(30,80),'20,22,24',0.35);}
  /* snow along the edges, packed slush patches, two pale tracks */
  for(const ex of[0,s]){for(let y=-40;y<s+40;y+=12){blob(c,ex+R(-10,10),y,R(40,90),'225,230,236',R(0.5,0.85));}}
  for(let i=0;i<120;i++){const x=R(0,s),y=R(0,s),r=R(6,28);for(const oy of[-s,0,s])blob(c,x,y+oy,r,'205,212,220',R(0.25,0.6));}
  for(const tx of[0.36,0.64])for(let y=0;y<s;y+=6)blob(c,tx*s+R(-4,4),y,R(10,18),'70,74,78',0.25);});
streetTex.wrapT=THREE.RepeatWrapping;
/* terrain: a height field that follows the street and rises into slopes away from it */
const dummy=new THREE.Object3D();const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_w2={x:0,y:0,z:0,phi:0},_w3={x:0,y:0,z:0,phi:0};
{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const c of CS){x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);z0=Math.min(z0,c[1]);z1=Math.max(z1,c[1]);}
 x0-=45;x1+=45;z0-=45;z1+=45;const st=TOUCH?3:2.5,nx=Math.ceil((x1-x0)/st),nz=Math.ceil((z1-z0)/st);
 const geo=new THREE.PlaneGeometry(nx*st,nz*st,nx,nz);geo.rotateX(-Math.PI/2);geo.translate((x0+x1)/2,0,(z0+z1)/2);
 const P=geo.attributes.position,uv=geo.attributes.uv;
 for(let k=0;k<P.count;k++){const x=P.getX(k),z=P.getZ(k);P.setY(k,terrainH(x,z));uv.setXY(k,x/9,z/9);}
 geo.computeVertexNormals();snowGroundTex.repeat.set(1,1);
 const t=new THREE.Mesh(geo,MATTE({color:0xffffff,map:snowGroundTex}));scene.add(t);}
/* street: a ribbon along the route */
{const pos=[],uvs=[],idx=[];let n=0;
 for(let s=-3;s<=ROUTE_L+3;s+=1){const z=S0-s,hw=segAt(z).hw;W(-hw,z,_w2);W(hw,z,_w3);
   pos.push(_w2.x,_w2.y+0.04,_w2.z,_w3.x,_w3.y+0.04,_w3.z);uvs.push(0,s/(2*hw),1,s/(2*hw));
   if(n>0){const a=2*(n-1);idx.push(a,a+1,a+2,a+1,a+3,a+2);}n++;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 geo.setIndex(idx);geo.computeVertexNormals();const t=streetTex.clone();t.needsUpdate=true;t.wrapT=THREE.RepeatWrapping;
 scene.add(new THREE.Mesh(geo,MATTE({color:0xffffff,map:t,side:THREE.DoubleSide})));}

/* crowd barriers along both sides (instanced pieces between posts) */
const fenceMat=PH(0x7d868c,{shininess:40,specular:0x333333});
const meshMat=new THREE.MeshPhongMaterial({color:0x7d878d,transparent:true,opacity:0.32,depthWrite:false});
const fsegs=[],posts=[];
function fenceRun(pts){for(let k=0;k<pts.length;k++){posts.push(pts[k]);if(k>0)fsegs.push([pts[k-1],pts[k]]);}}
for(const side of[-1,1]){let run=[];
  for(let s=0;s<=ROUTE_L;s+=2.2){const z=S0-s;W(side*segAt(z).hw,z,_w2);run.push([_w2.x,_w2.y,_w2.z]);}fenceRun(run);}
for(let k=1;k<SEGS.length;k++){const z=SEGS[k].z0,a=SEGS[k-1].hw,b=SEGS[k].hw;for(const side of[-1,1]){const p=[];W(side*a,z,_w2);p.push([_w2.x,_w2.y,_w2.z]);W(side*b,z,_w2);p.push([_w2.x,_w2.y,_w2.z]);fenceRun(p);}}
for(const z of[ZSTART,ZEND]){const hw=segAt(z).hw,p=[];for(let u=-hw;u<=hw+0.01;u+=hw/3){W(u,z,_w2);p.push([_w2.x,_w2.y,_w2.z]);}fenceRun(p);}
function inst(geo,mat,list,f){const im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((p,i)=>{f(p);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);});im.frustumCulled=false;scene.add(im);return im;}
const segPlace=(p,y,sy)=>{_a.set(p[0][0],p[0][1]+y,p[0][2]);_b.set(p[1][0],p[1][1]+y,p[1][2]);dummy.position.copy(_a).add(_b).multiplyScalar(0.5);dummy.scale.set(1,sy||1,_a.distanceTo(_b));dummy.lookAt(_b);};
inst(new THREE.BoxGeometry(0.05,0.05,1),fenceMat,fsegs,p=>segPlace(p,1.1));
inst(new THREE.BoxGeometry(0.05,0.05,1),fenceMat,fsegs,p=>segPlace(p,0.18));
inst(new THREE.BoxGeometry(0.02,0.9,1),meshMat,fsegs,p=>segPlace(p,0.64));
inst(new THREE.BoxGeometry(0.05,1.15,0.05),fenceMat,posts,p=>{dummy.position.set(p[0],p[1]+0.58,p[2]);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);});
inst(new THREE.BoxGeometry(0.4,0.08,0.4),PH(0x3a3f44),posts,p=>{dummy.position.set(p[0],p[1]+0.04,p[2]);dummy.rotation.set(0,0,0);});

/* houses close behind the crowd, following the bends; none where another part of the street runs */
const wallCols=[0xcfc4b2,0xbdaa8e,0xd9d0c0,0xa99a82,0xc4b8a2,0x9a8c78];
const wallMats=wallCols.map(c=>PH(c));const roofMat=PH(0x2e2420);const snowMat=MATTE({color:0xd8dee4});
const winLit=[],winDark=[];let gastDone=false;
function signTex(txt,w,h,fs){const cv=document.createElement('canvas');cv.width=w||256;cv.height=h||64;const cx=cv.getContext('2d');cx.fillStyle='#2b1a10';cx.fillRect(0,0,cv.width,cv.height);
  cx.strokeStyle='#8a6a3a';cx.lineWidth=4;cx.strokeRect(3,3,cv.width-6,cv.height-6);cx.fillStyle='#ecd4a0';cx.font='600 '+(fs||40)+'px "Grenze Gotisch",serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(txt,cv.width/2,cv.height/2+2);return new THREE.CanvasTexture(cv);}
for(const side of[-1,1])for(let s=3;s<ROUTE_L-3;s+=R(9,12)){
  const z=S0-s,sg=segAt(z),w=R(6,8),d=R(6,8),h=R(5,8.5),u=side*(sg.hw+5.6+w/2);
  W(u,z,_w2);if(!clearOfRoute(_w2.x,_w2.z,Math.abs(u)+w/2+1.5))continue;
  const grp=new THREE.Group();grp.position.set(_w2.x,_w2.y,_w2.z);grp.rotation.y=_w2.phi;
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,h+4,d),pick(wallMats));b.position.y=h/2-2;grp.add(b);
  const r=Math.max(w,d)*0.72,sx=w/(r*Math.SQRT2)*1.12,sz=d/(r*Math.SQRT2)*1.12;
  const roof=new THREE.Mesh(new THREE.ConeGeometry(r,3,4),roofMat);roof.rotation.y=Math.PI/4;roof.scale.set(sx,1,sz);roof.position.y=h+1.5;grp.add(roof);
  const sn=new THREE.Mesh(new THREE.ConeGeometry(r,3,4),snowMat);sn.rotation.y=Math.PI/4;sn.scale.set(sx*0.98,0.75,sz*0.98);sn.position.y=h+2.02;grp.add(sn);
  scene.add(grp);grp.updateMatrixWorld(true);
  const rows=h>6?[1.8,4.3]:[1.8];
  for(const y of rows)for(const o of[-0.25,0.25]){_a.set(-side*(w/2+0.02),y,o*d).applyMatrix4(grp.matrixWorld);(Math.random()<0.55?winLit:winDark).push([_a.x,_a.y,_a.z,_w2.phi-side*Math.PI/2]);}
  if(!gastDone&&side===-1&&s<25){gastDone=true;const sgm=new THREE.Mesh(new THREE.PlaneGeometry(2.6,0.65),new THREE.MeshBasicMaterial({map:signTex('Gasthaus'),fog:true}));
    sgm.position.set(w/2+0.05,3.1,0);sgm.rotation.y=Math.PI/2;grp.add(sgm);}}
const winGeo=new THREE.PlaneGeometry(0.9,1.1);
inst(winGeo,new THREE.MeshBasicMaterial({color:0xd88a3a,fog:true}),winLit,p=>{dummy.position.set(p[0],p[1],p[2]);dummy.rotation.set(0,p[3],0);dummy.scale.set(1,1,1);});
inst(winGeo,new THREE.MeshBasicMaterial({color:0x14181c,fog:true}),winDark,p=>{dummy.position.set(p[0],p[1],p[2]);dummy.rotation.set(0,p[3],0);});
/* retaining wall along the outer edge of the hairpin's lower leg, so the slope reads */
{const k0=cpS[10],k1=cpS[13];const pts=[];for(let s=k0;s<=k1;s+=2){const z=S0-s;W(-(segAt(z).hw+4.8),z,_w2);pts.push([_w2.x,_w2.y,_w2.z]);}
 for(let k=1;k<pts.length;k++){const a=pts[k-1],b=pts[k];_a.set(a[0],a[1],a[2]);_b.set(b[0],b[1],b[2]);const m=new THREE.Mesh(new THREE.BoxGeometry(0.6,3.2,_a.distanceTo(_b)+0.1),PH(0x6a6660));
   m.position.copy(_a).add(_b).multiplyScalar(0.5);m.position.y+=0.9;m.lookAt(_b.x,m.position.y,_b.z);scene.add(m);}}
/* church at the end of the square */
{W(0,ZEND-13,_w2);const grp=new THREE.Group();grp.position.set(_w2.x,_w2.y,_w2.z);grp.rotation.y=_w2.phi;
 const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);grp.add(o);return o;};
 add(new THREE.BoxGeometry(10,11,12),PH(0xd8d2c6),0,3.5,-3);add(new THREE.BoxGeometry(3.2,20,3.2),PH(0xd8d2c6),0,8,3.5);
 add(new THREE.SphereGeometry(1.9,12,10),PH(0x2b3a33),0,19.6,3.5).scale.set(1,1.3,1);add(new THREE.ConeGeometry(0.9,3,8),PH(0x2b3a33),0,23.2,3.5);
 const cw=add(new THREE.CircleGeometry(0.9,20),new THREE.MeshBasicMaterial({color:0xc9b58a,fog:true}),0,14,5.15);cw.rotation.y=0;scene.add(grp);}

/* ---------- light spots: lanterns + fire bowls; a pool of real lights follows the player ---------- */
const spots=[];const halos=[];
const ironMat=PH(0x1c1d1f,{shininess:50,specular:0x333333});
const glassMat=new THREE.MeshBasicMaterial({color:0xffc27a,fog:true});
const haloMat=new THREE.SpriteMaterial({map:glowTex,color:0xffb06a,transparent:true,opacity:0.55,depthWrite:false,blending:THREE.AdditiveBlending,fog:true});
function lantern(u,z,side){
  W(u,z,_w2);const g=new THREE.Group();g.position.set(_w2.x,_w2.y,_w2.z);g.rotation.y=_w2.phi;
  const add=(geo,m,px,py,pz)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);g.add(o);return o;};
  add(new THREE.CylinderGeometry(0.16,0.22,0.5,8),ironMat,0,0.25,0);
  add(new THREE.CylinderGeometry(0.045,0.06,3.25,8),ironMat,0,2.1,0);
  add(new THREE.TorusGeometry(0.08,0.02,6,12),ironMat,0,0.9,0).rotation.x=Math.PI/2;
  const lx=-side*0.85;
  add(new THREE.CylinderGeometry(0.03,0.03,Math.abs(lx)+0.05,6),ironMat,lx/2,3.62,0).rotation.z=Math.PI/2;
  const br=add(new THREE.CylinderGeometry(0.018,0.018,0.75,5),ironMat,lx*0.3,3.38,0);br.rotation.z=side*0.95;
  add(new THREE.TorusGeometry(0.09,0.015,5,10),ironMat,lx*0.55,3.5,0);
  add(new THREE.SphereGeometry(0.06,8,6),ironMat,0,3.72,0);
  add(new THREE.CylinderGeometry(0.01,0.01,0.14,4),ironMat,lx,3.53,0);
  add(new THREE.ConeGeometry(0.23,0.2,4),ironMat,lx,3.4,0).rotation.y=Math.PI/4;
  add(new THREE.BoxGeometry(0.25,0.34,0.25),glassMat,lx,3.13,0);
  for(const [a,b] of[[1,1],[1,-1],[-1,1],[-1,-1]])add(new THREE.BoxGeometry(0.025,0.38,0.025),ironMat,lx+a*0.125,3.13,b*0.125);
  add(new THREE.CylinderGeometry(0.15,0.09,0.06,4),ironMat,lx,2.93,0).rotation.y=Math.PI/4;
  scene.add(g);g.updateMatrixWorld(true);
  _a.set(lx,3.13,0).applyMatrix4(g.matrixWorld);const h=new THREE.Sprite(haloMat);h.scale.set(2.4,2.4,1);h.position.copy(_a);scene.add(h);halos.push(h);
  spots.push({x:_a.x,y:_a.y-0.18,z:_a.z,c:0xffb468,i:1.7,fire:false});}
{let i=0;for(let z=ZSTART-6;z>ZPLATZ;z-=20){const s=segAt(z),side=i++%2?1:-1;W(side*(s.hw+2.9),z,_w2);if(clearOfRoute(_w2.x,_w2.z,s.hw+3))lantern(side*(s.hw+2.9),z,side);}}
const bowls=[];
{const hw=segAt(ZPLATZ-5).hw;for(const z of[ZPLATZ-6,ZPLATZ-(ZPLATZ-ZEND)*0.5,ZEND+6])for(const side of[-1,1]){
  W(side*(hw-1.2),z,_w2);const g=new THREE.Group();g.position.set(_w2.x,_w2.y,_w2.z);
  for(let k=0;k<3;k++){const l=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,1.3,5),ironMat);const a=k*2.1;l.position.set(Math.cos(a)*0.25,0.6,Math.sin(a)*0.25);l.rotation.set(Math.sin(a)*0.35,0,-Math.cos(a)*0.35);g.add(l);}
  const b=new THREE.Mesh(new THREE.SphereGeometry(0.42,12,6,0,Math.PI*2,Math.PI/2,Math.PI/2),ironMat);b.position.y=1.42;g.add(b);
  scene.add(g);bowls.push([_w2.x,_w2.y+1.35,_w2.z]);spots.push({x:_w2.x,y:_w2.y+1.9,z:_w2.z,c:0xff7a2a,i:2.0,fire:true});}}
const POOLN=TOUCH?4:6;const pool=[];
for(let i=0;i<POOLN;i++){const l=new THREE.PointLight(0xffb468,0,20,1.6);scene.add(l);pool.push(l);}
let poolT=0;
function updatePool(dt,px,pz){
  poolT-=dt;if(poolT<=0){poolT=0.3;
    const near=spots.map(s=>({s,d:(s.x-px)**2+(s.z-pz)**2})).sort((a,b)=>a.d-b.d).slice(0,POOLN);
    near.forEach((n,i)=>{const l=pool[i];l.userData.s=n.s;l.position.set(n.s.x,n.s.y,n.s.z);l.color.setHex(n.s.c);});}
  for(const l of pool){const s=l.userData.s;if(!s)continue;l.intensity=s.i*(s.fire?(0.8+Math.random()*0.35):(0.96+Math.sin(time*7+s.x)*0.04));}}

/* ---------- snow ---------- */
function snowLayer(n,size,area,opacity){
  const g=new THREE.BufferGeometry(),p=new Float32Array(n*3),ph=new Float32Array(n);
  for(let i=0;i<n;i++){p[i*3]=R(-area,area);p[i*3+1]=R(0,20);p[i*3+2]=R(-area,area);ph[i]=R(0,6.28);}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));
  const m=new THREE.PointsMaterial({color:0xe8eef5,size,map:flakeTex,transparent:true,opacity,depthWrite:false,sizeAttenuation:true});
  const pts=new THREE.Points(g,m);pts.frustumCulled=false;scene.add(pts);return {pts,p,ph,n,area};}
const SNOW=[snowLayer(TOUCH?900:1500,0.09,30,0.8),snowLayer(TOUCH?160:260,0.2,14,0.9)];
function updateSnow(dt){for(const L of SNOW){L.pts.position.set(camera.position.x,camera.position.y-9,camera.position.z);
  for(let i=0;i<L.n;i++){let y=L.p[i*3+1]-(0.9+L.ph[i]*0.1)*dt;if(y<0)y+=20;L.p[i*3+1]=y;L.p[i*3]+=Math.sin(time*0.9+L.ph[i])*0.25*dt+0.12*dt;L.p[i*3+2]+=Math.cos(time*0.7+L.ph[i])*0.2*dt;
    if(L.p[i*3]>L.area)L.p[i*3]-=2*L.area;}
  L.pts.geometry.attributes.position.needsUpdate=true;}}

/* ---------- geometry merge helper (vertex colours) ---------- */
const _v=new THREE.Vector3(),_nm=new THREE.Matrix3();
function merge(parts){let nv=0,ni=0;for(const p of parts){nv+=p.geo.attributes.position.count;ni+=p.geo.index?p.geo.index.count:p.geo.attributes.position.count;}
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),idx=new Uint32Array(ni);let vo=0,io=0;
  for(const p of parts){const g=p.geo,P=g.attributes.position,N=g.attributes.normal;_nm.getNormalMatrix(p.m);const c=new THREE.Color(p.c);
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(p.m);pos[(vo+i)*3]=_v.x;pos[(vo+i)*3+1]=_v.y;pos[(vo+i)*3+2]=_v.z;
      _v.fromBufferAttribute(N,i).applyMatrix3(_nm).normalize();nor[(vo+i)*3]=_v.x;nor[(vo+i)*3+1]=_v.y;nor[(vo+i)*3+2]=_v.z;
      const j=p.jit||0.04,f=1+R(-j,j);col[(vo+i)*3]=c.r*f;col[(vo+i)*3+1]=c.g*f;col[(vo+i)*3+2]=c.b*f;}
    if(g.index){for(let i=0;i<g.index.count;i++)idx[io+i]=g.index.getX(i)+vo;io+=g.index.count;}else{for(let i=0;i<P.count;i++)idx[io+i]=vo+i;io+=P.count;}
    vo+=P.count;}
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  out.setAttribute('color',new THREE.BufferAttribute(col,3));out.setIndex(new THREE.BufferAttribute(idx,1));out.computeBoundingSphere();return out;}
function partAdder(parts){return (geo,c,x,y,z,rx,ry,rz,sx,sy,sz,jit)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx||0,ry||0,rz||0);dummy.scale.set(sx||1,sy||sx||1,sz||sx||1);dummy.updateMatrix();parts.push({geo,c,m:dummy.matrix.clone(),jit});};}

/* ---------- spectators: low-poly winter people (instanced, vertex colours) ---------- */
const PG={boot:new THREE.BoxGeometry(0.12,0.11,0.27),leg:new THREE.CylinderGeometry(0.075,0.065,0.78,5),
  coat:new THREE.LatheGeometry([[0,0.52],[0.22,0.52],[0.23,0.8],[0.2,1.05],[0.22,1.28],[0.25,1.38],[0.13,1.47],[0,1.48]].map(p=>new THREE.Vector2(p[0],p[1])),8),
  hoodie:new THREE.LatheGeometry([[0,0.8],[0.2,0.8],[0.19,1.05],[0.21,1.28],[0.24,1.38],[0.13,1.47],[0,1.48]].map(p=>new THREE.Vector2(p[0],p[1])),8),
  arm:new THREE.CylinderGeometry(0.058,0.05,0.62,5),hand:new THREE.SphereGeometry(0.05,5,3),head:new THREE.SphereGeometry(0.115,8,6),
  hair:new THREE.SphereGeometry(0.122,10,6,0,Math.PI*2,0,Math.PI*0.62),beanie:new THREE.SphereGeometry(0.128,10,5,0,Math.PI*2,0,Math.PI/2),
  pom:new THREE.SphereGeometry(0.045,6,4),scarf:new THREE.TorusGeometry(0.1,0.045,5,10),fur:new THREE.CylinderGeometry(0.14,0.13,0.15,10),
  brim:new THREE.CylinderGeometry(0.21,0.21,0.015,12),crown:new THREE.CylinderGeometry(0.11,0.13,0.13,10),hood:new THREE.SphereGeometry(0.15,8,6),
  phone:new THREE.BoxGeometry(0.08,0.15,0.015),nose:new THREE.SphereGeometry(0.025,5,4),eye:new THREE.SphereGeometry(0.014,4,3)};
const PAL={coat:[0x2b3a4a,0x5a2626,0x2f3b2a,0x3a3a3a,0x6b5a3a,0x1f2a3a,0x4a2d4a,0x704020,0x555a60,0x7a6a58,0x283428],
  trousers:[0x1f2228,0x2a2a2a,0x2f3540,0x3a3026,0x263040],skin:[0xe0b89a,0xc99a78,0xd8a88a,0xa87858,0xeec7a8],
  hair:[0x2a1e16,0x5a4030,0x8a6a40,0x151515,0x6a3a20],grey:[0xb0aaa0,0xd0ccc4,0x8a8680],
  bright:[0xb02a2a,0xd8c040,0x2a6ab0,0xe0e0e0,0x6a2a8a,0x2a8a5a,0xd06a20],hoodie:[0x303540,0x8a2020,0x203a6a,0x505050,0x2a5a3a,0x6a6a70]};
function buildPerson(t){
  const parts=[],add=partAdder(parts);const kid=t==='kind',teen=t==='tiener',elder=t==='oudere',tour=t==='toerist';
  const coat=teen?pick(PAL.hoodie):pick(PAL.coat),tr=pick(PAL.trousers),skin=pick(PAL.skin),hair=elder?pick(PAL.grey):pick(PAL.hair),acc=pick(PAL.bright),glove=Math.random()<0.5?0x2a2a2a:acc;
  const hs=kid?1.32:1;
  add(PG.boot,0x1b1714,-0.1,0.055,0.03);add(PG.boot,0x1b1714,0.1,0.055,0.03);
  add(PG.leg,tr,-0.1,0.49,0);add(PG.leg,tr,0.1,0.49,0);
  add(teen?PG.hoodie:PG.coat,coat,0,0,0,0,0,0,1,1,1,0.02);
  if(teen)add(PG.leg,coat,0,0.82,0,0,0,0,2.6,0.08,1.8);
  add(PG.arm,coat,-0.27,1.1,0.02,0.05,0,0.13);add(PG.hand,glove,-0.31,0.8,0.04);
  if(tour){add(PG.arm,coat,0.21,1.27,0.2,-1.15,0,-0.1);add(PG.hand,glove,0.19,1.42,0.45);add(PG.phone,0xdcecff,0.19,1.5,0.47,-0.3,0,0,1,1,1,0);}
  else if(kid&&Math.random()<0.5){add(PG.arm,coat,0.26,1.32,0.02,0,0,-2.6);add(PG.hand,glove,0.36,1.62,0.02);}
  else{add(PG.arm,coat,0.27,1.1,0.02,0.05,0,-0.13);add(PG.hand,glove,0.31,0.8,0.04);}
  add(PG.scarf,teen?coat:acc,0,1.46,0,Math.PI/2,0,0,1.05,1.05,1.3);
  add(PG.head,skin,0,1.6+(hs-1)*0.1,0.01,0,0,0,hs,hs*1.1,hs);
  const hy=1.6+(hs-1)*0.1;
  add(PG.nose,skin,0,hy,0.115*hs,0,0,0,hs);for(const s of[-1,1])add(PG.eye,0x101010,s*0.04*hs,hy+0.03*hs,0.1*hs,0,0,0,hs,hs,hs,0);
  const hat=elder?pick(['trachten','fur','none']):teen?pick(['none','hood','beanie']):pick(['beanie','beanie','fur','none','hood']);
  if(hat==='none'||hat==='trachten')add(PG.hair,hair,0,hy+0.01,-0.012,-0.25,0,0,hs);
  if(hat==='beanie'){add(PG.beanie,acc,0,hy+0.025*hs,-0.005,-0.18,0,0,hs);add(PG.pom,0xeeeeee,0,hy+0.15*hs,-0.03,0,0,0,hs);}
  if(hat==='fur')add(PG.fur,pick([0x3a2a1e,0x5a4a3a,0x2a2a2a]),0,hy+0.1*hs,-0.01,-0.1,0,0,hs);
  if(hat==='hood')add(PG.hood,coat,0,hy+0.02,-0.045,0,0,0,hs,hs*1.05,hs);
  if(hat==='trachten'){add(PG.brim,0x2f3a2c,0,hy+0.1,0,-0.08);add(PG.crown,0x2f3a2c,0,hy+0.17,-0.01,-0.08);}
  return merge(parts);}
const VARS={kind:6,tiener:6,toerist:4,oudere:5};
const variants=[];for(const t in VARS)for(let i=0;i<VARS[t];i++)variants.push({type:t,geo:buildPerson(t),people:[]});
const personMat=new THREE.MeshLambertMaterial({vertexColors:true});
const ZONE={kind:[22,78],tiener:[40,101],toerist:[30,85],oudere:[18,90]};
const WEIGHT={kind:1,tiener:0.6,toerist:0.8,oudere:1.2};
const MC=[new THREE.Color(0x6d7f99),new THREE.Color(0xffc23d),new THREE.Color(0xff3b2f),new THREE.Color(0xb36bff)];
const people=[];
function addPerson(type,x,z,side,extra){
  const vs=variants.filter(v=>v.type===type),v=pick(vs);
  const sc=type==='kind'?0.6:type==='tiener'?R(0.95,1.0):R(0.97,1.06);
  const p=Object.assign({type,side,bx:x,bz:z,x,z,fear:0,cool:0,state:0,taunt:false,group:-1,chased:false,caught:false,ret:false,flee:0,sc,ph:R(0,6),yaw:-side*Math.PI/2,v,slot:v.people.length,laughT:R(3,8),runPh:0},extra||{});
  v.people.push(p);people.push(p);return p;}
const mid=k=>(SEGS[k].z0+SEGS[k].z1)/2;
const TAUNT=[{z:mid(1),side:-1},{z:SEGS[2].z1+12,side:1},{z:mid(3),side:-1},{z:mid(4),side:1}];
for(const s of SEGS)for(const side of[-1,1]){
  const step=1.05/Math.max(s.dens,0.2);
  for(let z=s.z0-1.2;z>s.z1+1;z-=step*R(0.85,1.15)){
    const rows=[[0.55,1],[1.35,s.dens>=0.8?(TOUCH?0.65:0.85):0.3],[2.15,s.dens>=0.8?(TOUCH?0.3:0.55):0.1]];
    rows.forEach(([off,prob],ri)=>{if(Math.random()>prob)return;if(ri===0&&TAUNT.some(t=>t.side===side&&Math.abs(t.z-z)<2.6))return;
      const u=side*(s.hw+off),zz=z+R(-0.35,0.35);W(u,zz,_w2);if(!clearOfRoute(_w2.x,_w2.z,Math.abs(u)))return;const r=Math.random();
      addPerson(ri===0?(r<0.35?'kind':r<0.55?'toerist':r<0.8?'tiener':'oudere'):(r<0.4?'oudere':r<0.7?'toerist':'tiener'),u,zz,side);});
  }}
TAUNT.forEach((t,gi)=>{const s=segAt(t.z);for(let i=0;i<3;i++)addPerson('tiener',t.side*(s.hw+0.55+(i===1?0.45:0)),t.z-1+i,t.side,{taunt:true,group:gi});});
for(const v of variants){v.im=new THREE.InstancedMesh(v.geo,personMat,Math.max(1,v.people.length));v.im.count=v.people.length;v.im.frustumCulled=false;
  for(let i=0;i<v.people.length;i++)v.im.setColorAt(i,new THREE.Color(1,1,1));scene.add(v.im);}
const markIM=new THREE.InstancedMesh(new THREE.SphereGeometry(0.08,8,6),new THREE.MeshBasicMaterial({color:0xffffff,fog:true}),people.length);
markIM.frustumCulled=false;people.forEach((p,i)=>{p.mi=i;markIM.setColorAt(i,MC[0]);});scene.add(markIM);
const SOOT=new THREE.Color(0.55,0.5,0.5);

function place(o,x,z,y,yaw){W(x,z,_w3);o.position.set(_w3.x,_w3.y+(y||0),_w3.z);o.rotation.y=(yaw||0)+_w3.phi;}
/* ---------- Krampus fallback figure (until the model has loaded) ---------- */
const kg={body:new THREE.CylinderGeometry(0.38,0.52,1.45,8),head:new THREE.BoxGeometry(0.42,0.5,0.36),hood:new THREE.SphereGeometry(0.37,8,6),
  horn:new THREE.ConeGeometry(0.07,0.62,6),eye:new THREE.BoxGeometry(0.09,0.03,0.02),bell:new THREE.CylinderGeometry(0.11,0.18,0.45,8)};
const eyeMat=new THREE.MeshBasicMaterial({color:0xffb020}),hornMat=LB(0x2a201a),bellMat=LB(0x7a6630);
const allK=[];let KM=null,KL=null;
function makeKrampus(furC,maskC,prop,lod){
  const g=new THREE.Group(),fur=LB(furC);g.userData.prop=prop||null;g.userData.lod=!!lod;g.userData.bt=Math.random()<0.5?'small':'big';
  const body=new THREE.Mesh(kg.body,fur);body.position.y=0.95;g.add(body);
  const hood=new THREE.Mesh(kg.hood,fur);hood.position.set(0,1.9,0.1);g.add(hood);
  const head=new THREE.Mesh(kg.head,LB(maskC));head.position.set(0,1.9,-0.08);g.add(head);
  for(const s of[-1,1]){const h=new THREE.Mesh(kg.horn,hornMat);h.position.set(s*0.18,2.32,0);h.rotation.set(0.4,0,-s*0.45);g.add(h);
    const e=new THREE.Mesh(kg.eye,eyeMat);e.position.set(s*0.1,1.97,-0.27);g.add(e);}
  const bell=new THREE.Mesh(kg.bell,bellMat);bell.position.set(0,0.55,0.5);g.add(bell);g.userData.bell=bell;
  const tip=new THREE.Object3D();tip.position.set(-0.45,1.5,-0.3);g.add(tip);g.userData.tip=tip;
  allK.push(g);if(KM||KL)dress(g);return g;}
/* props held in the +x hand (model space; the model faces +z) */
const stickMat=PH(0x3a2616),canMat=PH(0x6a6a6a,{shininess:60});
function makeProp(type){const g=new THREE.Group();
  if(type==='torch'){const s=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.03,0.75,6),stickMat);s.position.y=0.22;g.add(s);
    const w=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.045,0.16,8),PH(0x2a1a10));w.position.y=0.62;g.add(w);}
  else{const s=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.45,6),stickMat);s.position.y=0.1;g.add(s);
    const c=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.18,8),canMat);c.position.y=0.4;g.add(c);}
  const tip=new THREE.Object3D();tip.position.y=type==='torch'?0.74:0.52;g.add(tip);return {g,tip};}

/* ---------- the real Krampus model ---------- */
const JNT=[[0,.92,0],[0,1.15,0],[0,1.38,0],[0,1.6,.02],[.33,1.38,0],[.42,1.08,.04],[-.33,1.38,0],[-.42,1.08,.04],[.13,.88,.02],[.16,.48,.05],[-.13,.88,.02],[-.16,.48,.05]];
const PAR=[-1,0,1,2,2,4,2,6,0,8,0,10];
function dress(g){
  const MD=g.userData.lod?(KL||KM):(KM||KL);if(!MD)return;
  while(g.children.length)g.remove(g.children[0]);
  const w=new THREE.Group();w.rotation.y=Math.PI;g.add(w);
  const bones=JNT.map((j,i)=>{const b=new THREE.Bone(),p=PAR[i]<0?[0,0,0]:JNT[PAR[i]];b.position.set(j[0]-p[0],j[1]-p[1],j[2]-p[2]);return b;});
  bones.forEach((b,i)=>{if(PAR[i]>=0)bones[PAR[i]].add(b);});bones[0].updateMatrixWorld(true);
  const mesh=new THREE.SkinnedMesh(MD.main,MD.mMain);mesh.add(bones[0]);mesh.bind(new THREE.Skeleton(bones),new THREE.Matrix4());mesh.frustumCulled=false;w.add(mesh);
  const eyes=new THREE.Mesh(MD.eyes,MD.mEyes);eyes.position.set(-JNT[3][0],-JNT[3][1],-JNT[3][2]);bones[3].add(eyes);
  const small=g.userData.bt==='small'&&MD.schellen;
  const ream=small?MD.reamB:MD.reamA;if(ream){const rm=new THREE.Mesh(ream,MD.mReam);rm.position.set(-JNT[0][0],-JNT[0][1],-JNT[0][2]);bones[0].add(rm);}
  let piv;
  if(small){piv=new THREE.Group();piv.position.set(0,0.94-JNT[0][1],-0.2);bones[0].add(piv);
    const sm=new THREE.Mesh(MD.schellen,MD.mBell);sm.position.set(0,-0.94,0.2);piv.add(sm);g.userData.swing=0.18;}
  else{piv=new THREE.Group();piv.position.set(0,0.9-JNT[0][1],-0.26);bones[0].add(piv);
    const b=new THREE.Mesh(MD.bell,MD.mBell);b.position.set(0,-0.9,0.26);piv.add(b);g.userData.swing=1;}
  const tip=new THREE.Object3D();tip.position.set(-0.52-JNT[7][0],1.45-JNT[7][1],0.55-JNT[7][2]);bones[7].add(tip);
  g.userData.bell=piv;g.userData.tip=tip;g.userData.propG=null;
  g.userData.rig={b:bones,ph:0,ph0:R(0,6),A:0,air:0,roar:-1,mep:-1,mepLow:false,carry:false};
  setProp(g,g.userData.prop);}
function setProp(g,type){g.userData.prop=type||null;const r=g.userData.rig;
  if(g.userData.propG&&g.userData.propG.parent)g.userData.propG.parent.remove(g.userData.propG);g.userData.propG=null;g.userData.flame=null;
  if(r){r.carry=!!type;if(type){const p=makeProp(type);p.g.position.set(0.02,-0.27,0.07);p.g.rotation.set(1.95,0,-0.1);r.b[5].add(p.g);g.userData.propG=p.g;g.userData.flame=p.tip;}}}
function geoFrom(buf,o){const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(buf,o.pos,o.v*3),3));
  g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(buf,o.nrm,o.v*3),3,true));
  g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(buf,o.col,o.v*3),3,true));
  if(o.si!==undefined){g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(buf,o.si,o.v*4),4));
    g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(buf,o.sw,o.v*4),4,true));}
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf,o.idx,o.t*3),1));g.computeBoundingSphere();return g;}
function parseModel(txt){
  const bs=atob(txt.slice(txt.indexOf('"')+1,txt.lastIndexOf('"')));const u8=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)u8[i]=bs.charCodeAt(i);const buf=u8.buffer;
  const dv=new DataView(buf),hl=dv.getUint32(4,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,hl))),base=8+hl;
  const fix=o=>({v:o.v,t:o.t,pos:base+o.pos,nrm:base+o.nrm,col:base+o.col,idx:base+o.idx,si:o.si===undefined?undefined:base+o.si,sw:o.sw===undefined?undefined:base+o.sw});
  return {main:geoFrom(buf,fix(H.main)),eyes:geoFrom(buf,fix(H.eyes)),bell:geoFrom(buf,fix(H.bell)),
    reamA:H.reamA&&geoFrom(buf,fix(H.reamA)),reamB:H.reamB&&geoFrom(buf,fix(H.reamB)),schellen:H.schellen&&geoFrom(buf,fix(H.schellen)),
    mReam:new THREE.MeshLambertMaterial({vertexColors:true}),
    mMain:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,skinning:true}),
    mEyes:new THREE.MeshBasicMaterial({color:0xffa020}),
    mBell:new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:60,specular:0x6a5a3a,emissive:0x120d05})};}
function fetchModel(f){return fetch(f).then(r=>{if(!r.ok)throw new Error(r.status);return r.text();}).then(parseModel);}
function loadModels(){
  const lod=fetchModel('krampus-lod.js').then(m=>{KL=m;allK.forEach(g=>{if(g.userData.lod||!KM)dress(g);});}).catch(()=>{});
  const full=fetchModel('krampus-model.js').then(m=>{KM=m;allK.forEach(g=>{if(!g.userData.lod||!KL)dress(g);});});
  return full;}

/* ---------- animation ---------- */
function animate(g,dt,o){
  const r=g.userData.rig;if(!r)return;const B=r.b.map(b=>b.rotation),t=o.t;
  r.A+=((o.speed||0)-r.A)*Math.min(1,dt*5);r.air+=((o.air||0)-r.air)*Math.min(1,dt*10);
  if(o.ph!==undefined)r.ph=o.ph;else r.ph+=dt*7*Math.min(1,r.A*3);
  const A=r.A,ph=r.ph,s=Math.sin(ph),c=Math.cos(ph),amp=Math.min(A,1)*0.4+Math.max(A-1,0)*0.6;
  for(const e of B)e.set(0,0,0);
  /* legs: smooth swing, knee lifts during the forward swing */
  const kL=Math.pow((1+Math.cos(ph-0.3))/2,2),kR=Math.pow((1-Math.cos(ph-0.3))/2,2);
  B[8].x=-amp*s;B[10].x=amp*s;
  B[9].x=0.06*A+amp*1.5*kL;B[11].x=0.06*A+amp*1.5*kR;
  /* arms: counter-swing with a little lag */
  const sa=Math.sin(ph-0.35);
  B[4].x=amp*0.85*sa;B[6].x=-amp*0.85*sa;B[5].x=-0.22-0.4*amp*(1+sa)/2;B[7].x=-0.22-0.4*amp*(1-sa)/2;B[4].z=0.09;B[6].z=-0.09;
  /* torso: hip twist, shoulder counter-twist, stamping sway; hips bob twice per cycle */
  B[0].y=0.14*amp*s;B[0].z=0.045*amp*c;B[2].y=-0.11*amp*s;B[2].z=-0.03*amp*c;B[1].x=0.05*A+0.12*Math.max(A-1,0);
  B[3].y=-0.6*(B[0].y+B[2].y);B[3].z=-0.5*(B[0].z+B[2].z);
  r.b[0].position.y=JNT[0][1]-0.035*amp*(1+Math.cos(2*ph))/2*2;
  const idle=1-Math.min(A,1);B[2].x+=0.035*Math.sin(t*1.7+r.ph0);B[3].y+=0.22*Math.sin(t*0.45+r.ph0)*idle;B[3].x+=0.06*Math.sin(t*0.8+r.ph0)*idle;
  if(r.carry){B[4].x=-0.55+0.08*s;B[4].z=0.22;B[5].x=-1.25;}
  r.cr=(r.cr||0)+(((o.crouch||0))-(r.cr||0))*Math.min(1,dt*25);const cr=r.cr;
  if(cr>0.01){B[8].x-=0.55*cr;B[10].x-=0.55*cr;B[9].x+=1.0*cr;B[11].x+=1.0*cr;B[1].x+=0.18*cr;r.b[0].position.y-=0.14*cr;}
  const a=r.air;
  if(a>0.01){B[8].x=mix(B[8].x,-0.6,a);B[10].x=mix(B[10].x,-0.45,a);B[9].x=mix(B[9].x,0.95,a);B[11].x=mix(B[11].x,0.8,a);
    if(!r.carry){B[4].x=mix(B[4].x,-0.6,a);B[4].z=mix(B[4].z,0.55,a);}B[6].x=mix(B[6].x,-0.6,a);B[6].z=mix(B[6].z,-0.55,a);B[1].x+=0.2*a;}
  if(o.climb){const q=Math.sin(o.climb);B[4].x=-2.5+0.35*q;B[6].x=-2.5-0.35*q;B[5].x=-0.5;B[7].x=-0.5;B[4].z=0.12;B[6].z=-0.12;
    B[8].x=-0.6-0.6*Math.max(0,q);B[10].x=-0.6-0.6*Math.max(0,-q);B[9].x=1.1;B[11].x=1.1;B[1].x=0.15;}
  if(r.roar>=0){r.roar+=dt;const p=r.roar/1.15;
    if(p>=1)r.roar=-1;else{
      const wind=Math.sin(Math.min(p/0.22,1)*Math.PI/2)*(1-ss(0.22,0.36,p)),th=ss(0.18,0.34,p)*(1-ss(0.8,1,p));
      B[3].x+=-0.5*wind+0.34*th;B[3].y+=Math.sin(t*34)*0.08*th;B[2].x+=-0.24*wind+0.24*th;B[1].x+=0.1*th;
      for(const [u,f,sg] of[[4,5,1],[6,7,-1]]){if(r.carry&&u===4)continue;B[u].x=mix(B[u].x,-0.95,th);B[u].z=mix(B[u].z,sg*0.7,th);B[f].x=mix(B[f].x,-0.75,th);}
      B[8].z+=0.14*th;B[10].z-=0.14*th;B[8].x-=0.25*th;B[10].x-=0.25*th;B[9].x+=0.5*th;B[11].x+=0.5*th;}}
  if(r.mep>=0){r.mep+=dt;const p=r.mep/(r.mepLow?1.0:0.8);
    if(p>=1)r.mep=-1;else if(r.mepLow){
      /* first bend down sideways to the rod side (-x) and through the knees, only then strike low across the legs */
      const bd=ss(0,0.4,p)*(1-ss(0.78,1,p)),wd=ss(0.08,0.42,p)*(1-ss(0.44,0.56,p)),hit=ss(0.44,0.56,p)*(1-ss(0.72,0.95,p));
      B[1].x+=0.5*bd;B[1].z+=0.55*bd;B[2].x+=0.2*bd;B[2].z+=0.25*bd;B[3].x-=0.4*bd;B[3].z-=0.15*bd;
      B[8].x-=0.55*bd;B[8].z+=0.1*bd;B[9].x+=1.0*bd;B[10].x-=0.75*bd;B[10].z+=0.15*bd;B[11].x+=1.15*bd;
      B[0].y+=0.25*bd;B[0].z+=0.1*bd;r.b[0].position.y-=0.25*bd;
      B[6].x=mix(mix(B[6].x,0.6,wd),-0.75,hit);B[6].z=mix(mix(B[6].z,-0.7,wd),0.2,hit);B[7].x=mix(mix(B[7].x,-0.5,wd),-0.15,hit);B[2].y-=0.5*hit;}
    else{
      const up=ss(0,0.4,p)*(1-ss(0.4,0.55,p)),hit=ss(0.4,0.55,p)*(1-ss(0.72,1,p));
      { /* upright: pull back to the side, sweep forward across */
        B[6].x=mix(mix(B[6].x,-0.4,up),-1.5,hit);B[6].z=mix(mix(B[6].z,-1.35,up),0.25,hit);B[7].x=mix(mix(B[7].x,-0.7,up),-0.15,hit);
        B[2].y+=0.5*up-0.55*hit;B[0].y+=0.15*up-0.2*hit;B[1].x+=0.08*hit;B[3].x+=0.1*hit;}}}
}
function roarAnim(g){const r=g.userData.rig;if(r)r.roar=0;}
function mepAnim(g,low){const r=g.userData.rig;if(r){r.mep=0;r.mepLow=!!low;}}

/* ---------- tractors & Passes ---------- */
const tractors=[];
function treadTorus(R0,r0,lugs){const g=new THREE.TorusGeometry(R0,r0,10,lugs*4);const P=g.attributes.position;
  for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),rad=Math.hypot(x,y),ang=Math.atan2(y,x);
    if(rad>R0+r0*0.55){const k=Math.floor((ang/(Math.PI*2)+1)*lugs*2+(z>0?0.5:0))%2;if(k===0){const f=(rad+0.045)/rad;P.setXYZ(i,x*f,y*f,z);}}}
  g.computeVertexNormals();return g;}
function newTractor(z0,cfg){
 const T={x:0,z:z0,sp:1.6,stopT:0,si:0,stops:cfg.stops||[],arrZ:cfg.arrZ,arr:false,endT:30,g:new THREE.Group(),wheels:[],top:[],roarT:R(3,6),own:!!cfg.own,light:null};
 const g=T.g,red=PH(cfg.color,{shininess:30,specular:0x2a1a18}),dark=PH(0x262422,{shininess:20}),rim=PH(0xb8a77e,{shininess:25}),tire=PH(0x121212,{shininess:4}),
   chrome=PH(0x9a9a9a,{shininess:80,specular:0x666666}),wood=PH(0x6a4a2c),woodL=PH(0x7d5a36),green=PH(0x1c3a24),seatM=PH(0x1a1a1a,{shininess:40});
 const add=(geo,mat,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;};
 const box=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
 /* chassis & engine */
 add(box(0.5,0.32,3.4),dark,0,0.72,0.3);add(box(0.62,0.5,1.5),dark,0,0.86,-1.15);
 add(new THREE.CylinderGeometry(0.36,0.36,1.75,18),red,0,1.13,-1.23,Math.PI/2,0,0);
 add(box(0.72,0.3,1.75),red,0,1.0,-1.23);
 add(box(0.74,0.72,0.12),red,0,1.05,-2.1);
 const gr=new THREE.Group();gr.position.set(0,1.02,-2.17);g.add(gr);for(let i=-4;i<=4;i++){const b=new THREE.Mesh(box(0.025,0.5,0.03),chrome);b.position.x=i*0.065;gr.add(b);}
 add(new THREE.CylinderGeometry(0.05,0.05,0.07,10),chrome,0,1.52,-1.95);
 add(new THREE.CylinderGeometry(0.26,0.26,0.62,14),red,0,1.38,-0.2,0,0,Math.PI/2);
 /* exhaust */
 add(new THREE.CylinderGeometry(0.045,0.05,1.05,8),dark,0.24,1.85,-1.55);const cap=add(new THREE.CylinderGeometry(0.07,0.05,0.12,8),dark,0.24,2.42,-1.55);
 T.exhaust=new THREE.Object3D();T.exhaust.position.set(0.24,2.5,-1.55);g.add(T.exhaust);
 /* front axle & wheels */
 add(box(1.5,0.1,0.12),dark,0,0.44,-1.65);
 for(const s of[-1,1]){const tw=add(treadTorus(0.33,0.11,10),tire,s*0.74,0.45,-1.65,0,Math.PI/2,0);T.wheels.push(tw);
   const rm=add(new THREE.CylinderGeometry(0.24,0.24,0.14,14),rim,s*0.74,0.45,-1.65,0,0,Math.PI/2);T.wheels.push(rm);
   add(new THREE.CylinderGeometry(0.06,0.06,0.2,8),dark,s*0.74,0.45,-1.65,0,0,Math.PI/2);
   add(new THREE.CylinderGeometry(0.11,0.09,0.14,12),chrome,s*0.28,1.3,-2.12,Math.PI/2,0,0);
   const gl=add(new THREE.CircleGeometry(0.09,12),new THREE.MeshBasicMaterial({color:0xfff0c8}),s*0.28,1.3,-2.2);gl.rotation.y=Math.PI;
   add(new THREE.ConeGeometry(0.16,0.45,6),green,s*0.38,1.48,-1.9,0,0,s*0.3);add(new THREE.ConeGeometry(0.14,0.4,6),green,s*0.38,1.45,-1.2,0,0,s*0.35);}
 /* rear wheels, rims, fenders */
 for(const s of[-1,1]){const tw=add(treadTorus(0.66,0.21,14),tire,s*0.98,0.87,0.95,0,Math.PI/2,0);T.wheels.push(tw);
   const rm=add(new THREE.CylinderGeometry(0.52,0.52,0.22,18),rim,s*0.98,0.87,0.95,0,0,Math.PI/2);T.wheels.push(rm);
   add(new THREE.CylinderGeometry(0.12,0.12,0.36,10),dark,s*0.98,0.87,0.95,0,0,Math.PI/2);
   const f=add(new THREE.CylinderGeometry(0.95,0.95,0.52,18,1,true,0,Math.PI),red,s*0.98,0.87,0.95,0,0,Math.PI/2);f.material=red.clone();f.material.side=THREE.DoubleSide;
   add(box(0.08,0.05,1.1),dark,s*0.98,0.6,-0.1);}
 add(box(1.6,0.16,0.18),dark,0,0.87,0.95);
 /* seat, steering */
 add(new THREE.CylinderGeometry(0.03,0.03,0.4,6),dark,0,1.25,0.55);add(new THREE.CylinderGeometry(0.22,0.18,0.07,14),seatM,0,1.46,0.5);add(box(0.36,0.25,0.05),seatM,0,1.62,0.68,-0.2);
 add(new THREE.CylinderGeometry(0.02,0.02,0.75,6),dark,0,1.55,-0.1,-0.75);add(new THREE.TorusGeometry(0.19,0.018,6,18),dark,0,1.83,0.12,-0.75-Math.PI/2+Math.PI/2);
 /* farmer (person model) with soot */
 {const parts=[],ad=partAdder(parts);
  ad(PG.leg,0x2f3540,-0.1,1.5,0.25,Math.PI/2.2);ad(PG.leg,0x2f3540,0.1,1.5,0.25,Math.PI/2.2);ad(PG.boot,0x1b1714,-0.1,1.2,-0.05);ad(PG.boot,0x1b1714,0.1,1.2,-0.05);
  ad(PG.coat,cfg.coat,0,0.95,0.52,0,0,0,1,0.85,1);ad(PG.arm,cfg.coat,-0.22,1.85,0.25,-1.0,0,0.3);ad(PG.arm,cfg.coat,0.22,1.85,0.25,-1.0,0,-0.3);
  ad(PG.hand,0x5a4030,-0.17,1.84,0.06);ad(PG.hand,0x5a4030,0.17,1.84,0.06);ad(PG.scarf,0x8a2020,0,2.2,0.52,Math.PI/2);
  ad(PG.head,0xc99a78,0,2.32,0.52,0,0,0,1,1.1,1);ad(PG.head,0x262220,0,2.27,0.47,0,0,0,0.85,0.5,0.75,0.15);
  ad(PG.nose,0x8a6a58,0,2.33,0.405);ad(PG.brim,0x2a2a26,0,2.44,0.52);ad(PG.crown,0x2a2a26,0,2.5,0.52);
  const fm=new THREE.Mesh(merge(parts),personMat);fm.position.y=-0.2;g.add(fm);}
 /* wooden scaffold */
 for(const [x,z] of[[-1.4,0.05],[1.4,0.05],[-1.4,2.75],[1.4,2.75]])add(box(0.13,1.5,0.13),wood,x,1.65,z);
 for(const s of[-1,1]){const xb=add(box(0.06,1.9,0.08),woodL,s*1.42,1.62,1.4,0.98);const xb2=add(box(0.06,1.9,0.08),woodL,s*1.42,1.62,1.4,-0.98);}
 add(box(3.0,0.1,0.16),wood,0,2.33,0.05);add(box(3.0,0.1,0.16),wood,0,2.33,2.75);
 for(let i=0;i<8;i++){const pl=add(box(0.34,0.06,2.9),i%2?wood:woodL,-1.31+i*0.375,2.42,1.4);pl.rotation.z=R(-0.015,0.015);}
 add(box(3.0,0.08,0.08),wood,0,3.05,-0.02);add(box(3.0,0.06,0.06),wood,0,2.74,-0.02);
 for(const s of[-1,1]){add(box(0.08,0.08,2.9),wood,s*1.47,3.05,1.4);add(box(0.06,0.06,2.9),wood,s*1.47,2.74,1.4);
   for(const z of[-0.02,0.95,1.9,2.8])add(box(0.08,0.65,0.08),wood,s*1.47,2.75,z);
   for(const z of[0.3,1.0,1.7,2.4])add(new THREE.ConeGeometry(0.22,0.6,6),green,s*1.5,3.12,z,0,0,s*0.25);}
 const sign=add(new THREE.PlaneGeometry(2.2,0.42),new THREE.MeshPhongMaterial({map:signTex(cfg.sign,512,96,62),shininess:5}),0,2.9,-0.08);sign.rotation.y=Math.PI;
 for(const s of[-1,1]){add(new THREE.CylinderGeometry(0.03,0.03,2.6,5),wood,s*0.3,1.25,3.02,-0.1);}
 for(let i=0;i<8;i++)add(box(0.62,0.05,0.05),wood,0,0.25+i*0.3,3.0+0.03*(i-4)*0.1);
 for(const s of[-1,1]){add(new THREE.CylinderGeometry(0.035,0.035,1.1,6),stickMat,s*1.47,3.45,2.8);add(new THREE.CylinderGeometry(0.06,0.05,0.14,8),PH(0x2a1a10),s*1.47,4.02,2.8);}
 T.torches=[new THREE.Object3D(),new THREE.Object3D()];T.torches[0].position.set(-1.47,4.1,2.8);T.torches[1].position.set(1.47,4.1,2.8);g.add(T.torches[0]);g.add(T.torches[1]);
 if(cfg.light){const tl=new THREE.PointLight(0xff8a3d,1.4,16,1.5);tl.position.set(0,4.2,2.8);g.add(tl);T.light=tl;}
 if(cfg.own){const spot=new THREE.SpotLight(0xfff0d0,1.9,34,0.42,0.5,1);spot.position.set(0,1.3,-2.25);g.add(spot);const tgt=new THREE.Object3D();tgt.position.set(0,0,-14);g.add(tgt);spot.target=tgt;}
 const coneM=new THREE.MeshBasicMaterial({color:0xfff2d0,transparent:true,opacity:0.05,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
 for(const s of[-1,1]){const cn=new THREE.Mesh(new THREE.ConeGeometry(1.6,9,16,1,true),coneM);cn.rotation.x=-Math.PI/2+0.08;cn.position.set(s*0.28,1.0,-2.2-4.5);g.add(cn);}
 cfg.top.forEach(([prop,x,z],i)=>{const k=makeKrampus(pick([0x3a3a3a,0x4a3524,0x1f1f1f,0x504238]),pick([0x5a2a1a,0x3a2a20,0x7a3a22]),prop,cfg.lod);
   k.position.set(x,2.46,z);k.rotation.y=(x<0?1:-1)*R(0.9,1.6);g.add(k);T.top.push(k);});
 g.position.set(T.x,0,T.z);scene.add(g);tractors.push(T);return T;}
const T=newTractor(-9,{own:true,color:0x7c1d14,coat:0x3c4a32,sign:'Krampuspass',top:[['bengal',-0.8,0.8],[null,0.75,1.3],[null,-0.1,2.1]],stops:[SEGS[2].z0+3,ZPLATZ+3],arrZ:ZPLATZ-(ZPLATZ-ZEND)*0.45,lod:TOUCH});
const T2=newTractor(-47,{color:0x284a6c,coat:0x4a3a2a,sign:'Hörndlpass',light:true,top:[[null,-0.7,1.0],['torch',0.7,1.8]],arrZ:ZEND+7,lod:true});
const T3=newTractor(31,{color:0x2f5a2a,coat:0x3a3a4a,sign:'Bergteifl',light:true,top:[['torch',-0.6,1.2],[null,0.6,1.9]],arrZ:ZPLATZ-7,lod:true});

/* ---------- Pass NPCs: our Pass (two torches, one bengal fire) + two other Passes ---------- */
const npcs=[];
const BELLS=['bell0','bell2','bell4','bell7','bell9','bell11','bell1','bell3'];let bellIx=0;
function addNPC(TT,f,m,prop,snd,lod,z){const g=makeKrampus(f,m,prop,lod);g.userData.snd=g.userData.bt==='small'?{n:'schellen'+((Math.random()*4)|0),r:R(0.9,1.12)}:snd;scene.add(g);
  const n={g,T:TT,x:R(-4,4),z,tx:0,tz:z,t:0,sp:2.5,face:0,roarT:R(2,5),ph:R(0,6),prop,own:TT===T};npcs.push(n);return n;}
[[0x3d3027,0x5a2a1a,'torch',['bell1',1]],[0x222222,0x6a3020,null,['bell3',1]],[0x50423a,0x3a2a20,'torch',['bell6',1]],[0x2e2620,0x7a3a22,null,['bell8',1]],[0x444040,0x4e2618,'bengal',['bell10',1]]]
  .forEach(([f,m,prop,b],i)=>addNPC(T,f,m,prop,{n:b[0],r:b[1]},TOUCH,-6-i*3));
for(const [TT,props] of[[T2,['bengal',null,'torch',null]],[T3,['torch',null,null,'bengal']]])
  props.forEach((prop,i)=>addNPC(TT,pick([0x3d3027,0x222222,0x50423a,0x2e2620,0x444040,0x5a4a3a]),pick([0x5a2a1a,0x6a3020,0x3a2a20,0x7a3a22,0x4e2618]),prop,{n:BELLS[bellIx++%BELLS.length],r:R(0.94,1.08)},true,TT.z+4-i*3));
const handLights=[],propFx=[];
for(const n of npcs)if(n.prop){if(n.own){const l=new THREE.PointLight(n.prop==='bengal'?0xff2a30:0xff8a3d,1.6,n.prop==='bengal'?15:12,1.5);scene.add(l);handLights.push({l,k:n.g,type:n.prop});}else propFx.push({k:n.g,type:n.prop});}
{const l=new THREE.PointLight(0xff2a30,1.4,14,1.5);scene.add(l);handLights.push({l,k:T.top[0],type:'bengal'});}
for(const TT of[T2,T3])for(const k of TT.top)if(k.userData.prop)propFx.push({k,type:k.userData.prop});
const pLight=new THREE.PointLight(0xff8a3d,0,13,1.5);scene.add(pLight);

/* ---------- player ---------- */
const P={yawP:0,vx:0,vz:0,jumpT:0,landT:0,g:makeKrampus(0x2b2119,0x6e2a1c),x:2,z:-1,y:0,face:0,mode:'ground',a:0,stam:100,cd:0,md:0,side:1,lx:0,lz:2.4,ozMin:0,ozMax:0,fx:0,fz:0,tx:0,walk:0,roarF:0,vy:0};
P.g.userData.snd={n:'bell5',r:1};P.g.userData.bt='big';P.prop=null;
function setPlayerBell(bt){P.g.userData.bt=bt;P.g.userData.snd=bt==='small'?{n:'schellen1',r:1}:{n:'bell5',r:1};if(KM||KL)dress(P.g);
  for(const b of document.querySelectorAll('.bellpick button'))b.setAttribute('aria-pressed',b.dataset.bt===bt?'true':'false');}
for(const b of document.querySelectorAll('.bellpick button'))b.addEventListener('click',()=>setPlayerBell(b.dataset.bt));
scene.add(P.g);

/* ---------- audio ---------- */
const SND=['schellen0','schellen1','schellen2','schellen3','bell0','bell1','bell2','bell3','bell4','bell5','bell6','bell7','bell8','bell9','bell10','bell11','rute_miss','rute_hit','growl0','growl1','growl2','scream0','scream1','scream2','yelp0','yelp1','laugh0','laugh1','cry0','cry1','horn'];
const LOOPS=['crowd','engine','torch','bengal'];
let AC=null,master=null,sfx=null,musBus=null,bellBus=null,duckBus=null,buf={},voices=0,bellVoices=0,musicOn=true;const loops={};
function initAudio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=0.9;master.connect(AC.destination);
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=4;comp.attack.value=0.005;comp.release.value=0.25;comp.connect(AC.destination);
  master.disconnect();master.connect(comp);
  sfx=AC.createGain();sfx.connect(master);musBus=AC.createGain();musBus.gain.value=0.2;musBus.connect(master);
  bellBus=AC.createGain();bellBus.gain.value=0.9;bellBus.connect(master);duckBus=AC.createGain();duckBus.gain.value=1;duckBus.connect(master);
  musBus.disconnect();musBus.connect(duckBus);bellBus.disconnect();bellBus.connect(duckBus);
  const s=AC.createBufferSource();s.buffer=AC.createBuffer(1,1,22050);s.connect(master);s.start(0);
  if(AC.state==='suspended')AC.resume();}catch(e){AC=null;}}
function decode(ab){return new Promise((res,rej)=>{try{const p=AC.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej);}catch(e){rej(e);}});}
function loadSounds(){if(!AC)return Promise.resolve();
  const all=SND.map(n=>[n,'snd/'+n+'.mp3']).concat(LOOPS.map(n=>[n,'snd/'+n+'.wav']));
  return Promise.all(all.map(([n,u])=>fetch(u).then(r=>r.arrayBuffer()).then(decode).then(b=>{buf[n]=b;}).catch(()=>{}))).then(startLoops);}
function panner(){return AC.createStereoPanner?AC.createStereoPanner():null;}
const _cr=new THREE.Vector3(),_ws={x:0,y:0,z:0},_wp2={x:0,y:0,z:0};
function spatial(x,z,reach,world){if(!world){W(x,z,_ws);x=_ws.x;z=_ws.z;}W(P.x,P.z,_wp2);const dx=x-camera.position.x,dz=z-camera.position.z,d=Math.hypot(x-_wp2.x,z-_wp2.z);
  _cr.set(1,0,0).applyQuaternion(camera.quaternion);const pan=clamp((dx*_cr.x+dz*_cr.z)/(Math.hypot(dx,dz)+2),-0.85,0.85);
  return {g:1/Math.pow(1+d/(reach||7),1.3),pan};}
function play(name,o){o=o||{};if(!AC||!buf[name])return null;
  const isBell=name.startsWith('bell');
  if(isBell){if(!o.important&&bellVoices>=10)return null;}else if(!o.important&&voices>18)return null;
  const sp=o.x!==undefined?spatial(o.x,o.z,o.reach,o.world):{g:1,pan:0};const vol=(o.vol||1)*sp.g;if(vol<0.02)return null;
  const s=AC.createBufferSource();s.buffer=buf[name];s.playbackRate.value=o.rate||1;const g=AC.createGain();g.gain.value=vol;
  const bus=isBell?bellBus:sfx;const pn=panner();if(pn){pn.pan.value=sp.pan;s.connect(g);g.connect(pn);pn.connect(bus);}else{s.connect(g);g.connect(bus);}
  if(isBell){bellVoices++;s.onended=()=>{bellVoices--;};}else{voices++;s.onended=()=>{voices--;};}
  try{s.start();if(isBell)s.stop(AC.currentTime+1.4);}catch(e){}
  return s;}
function duck(sec){if(!duckBus)return;const t=AC.currentTime;duckBus.gain.cancelScheduledValues(t);duckBus.gain.setTargetAtTime(0.3,t,0.08);duckBus.gain.setTargetAtTime(1,t+sec,0.6);
  if(loops.crowd)loops.crowd.g.gain.setTargetAtTime(0.03,t,0.08);}
function startLoops(){if(!AC)return;
  for(const n of LOOPS){if(!buf[n])continue;const s=AC.createBufferSource();s.buffer=buf[n];s.loop=true;const g=AC.createGain();g.gain.value=0;const pn=panner();
    s.connect(g);if(pn){g.connect(pn);pn.connect(n==='music'?musBus:sfx);}else g.connect(n==='music'?musBus:sfx);s.start();loops[n]={s,g,pn};}
}
function setLoop(n,vol,x,z,world){const L=loops[n];if(!L)return;let g=vol,pan=0;if(x!==undefined){const sp=spatial(x,z,0,world);g*=sp.g;pan=sp.pan;}
  L.g.gain.setTargetAtTime(g,AC.currentTime,0.15);if(L.pn)L.pn.pan.setTargetAtTime(pan,AC.currentTime,0.15);}

const bellOf=g=>g.userData.snd||{n:'bell5',r:1};

/* ---------- state & UI ---------- */
let running=false,over=false,time=0,score=0,caught=0,warns=0,cried=0,ran=0,farT=0,honkT=0,hudT=0,lastSeg='',refuseT=0,screamT=0;
let camYaw=0,camPitch=0.3;const camDist=6.5;
const K={};
function msg(t,cls){const box=$('msgs'),d=document.createElement('div');d.className='m '+(cls||'');d.textContent=t;box.prepend(d);
  while(box.children.length>4)box.lastChild.remove();setTimeout(()=>d.classList.add('out'),2800);setTimeout(()=>d.remove(),3500);}
function scare(x,z,r,amt){for(const p of people){const d=Math.hypot(p.x-x,p.z-z);if(d<r){const add=amt*(1-d/r);p.fear=Math.min(110,p.fear+add);if(add>22&&p.type!=='kind'&&Math.random()<0.25)yelp(p);}}}
function yelp(p){if(time<screamT)return;screamT=time+0.6;play(pick(['yelp0','yelp1']),{x:p.x,z:p.z,vol:0.5,rate:p.type==='oudere'?0.8:R(0.95,1.15)});}
function power(){if(P.mode==='top'||P.mode==='ladder')return 1;const d=Math.hypot(P.x-T.x,P.z-T.z);return d<25?1:clamp(1-(d-25)/25,0.35,1);}
function nearLadder(){return Math.hypot(P.x-T.x,P.z-(T.z+3.5))<1.7;}
function tauntHere(){const s=segAt(P.z);if(Math.abs(P.x)<s.hw-1.4)return -1;const side=Math.sign(P.x)||1;
  for(const p of people)if(p.taunt&&!p.caught&&!p.chased&&p.side===side&&Math.abs(p.z-P.z)<4)return p.group;return -1;}
function pushOutTractor(o){for(const TT of tractors){const lx=o.x-TT.x,lz=o.z-TT.z,mx=1.85,z0=-2.75,z1=3.15;
  if(Math.abs(lx)<mx&&lz>z0&&lz<z1){const px=mx-Math.abs(lx),pf=lz-z0,pb=z1-lz,m=Math.min(px,pf,pb);
    if(m===px)o.x=TT.x+Math.sign(lx||1)*mx;else if(m===pf)o.z=TT.z+z0;else o.z=TT.z+z1;}}}
function interact(){
  if(P.mode==='ground'){
    if(nearLadder()&&P.y===0){P.mode='ladder';P.a=0;msg('Gemütlich die Loata aufi …');return;}
    const g=tauntHere();
    if(g>=0&&P.y===0){const s=segAt(P.z);P.side=Math.sign(P.x)||1;P.mode='climbF';P.a=0;P.fx=P.x;P.tx=P.side*(s.hw+0.9);P.ozMin=s.z1;P.ozMax=s.z0;P.stam=Math.max(0,P.stam-10);
      for(const p of people)if(p.group===g&&!p.caught){p.chased=true;p.ret=false;play(pick(['scream1','yelp0']),{x:p.x,z:p.z,vol:0.8,rate:R(1,1.15)});}
      msg('Übers Gitter! Schnapp da de Buam!','good');return;}
    const s=segAt(P.z);if(Math.abs(P.x)>s.hw-1.4&&time>refuseT){refuseT=time+3;msg('Do ned übers Gitter – nur bei de Buam, de di foppen.');}
  }else if(P.mode==='out'){const s=segAt(P.z);if(Math.abs(P.x)<s.hw+1.7){P.mode='climbB';P.a=0;P.fx=P.x;P.tx=P.side*(s.hw-0.9);P.stam=Math.max(0,P.stam-6);}}
  else if(P.mode==='top'){P.mode='jump';P.a=0;P.fx=P.lx;P.fz=P.lz;}}
function catchTeen(p,txt){p.caught=true;p.chased=false;p.bx=p.x;p.bz=p.z;p.fear=70;caught++;score+=40;p.v.im.setColorAt(p.slot,SOOT);p.v.im.instanceColor.needsUpdate=true;
  play('scream2',{x:p.x,z:p.z,vol:0.8,rate:1.2});msg(txt,'good');}
function mep(low){if(!running)return;
  const fx=-Math.sin(P.face),fz=-Math.cos(P.face),reach=P.mode==='top'?0:(low?1.8:2.1);let best=null,bd=9;
  for(const p of people){const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz);if(d<reach&&d<bd&&(dx*fx+dz*fz)/(d||1)>0.3){bd=d;best=p;}}
  if(!best){play('rute_miss',{vol:0.8,rate:R(0.95,1.08),important:true});scare(P.x+fx*1.5,P.z+fz*1.5,2.6,10*power());return;}
  play('rute_hit',{vol:1,rate:R(0.95,1.08),important:true});
  best.fear=Math.min(110,best.fear+(best.type==='kind'?65:best.type==='tiener'?(low?30:38):(low?40:48))*power());
  if(best.type==='tiener'&&best.chased&&!best.caught&&P.mode==='out'){catchTeen(best,low?'Troffn! A Klapserl auf d’Haxn und an Ruaß auf d’Wangen.':'Troffn! A Hieb auf’n Buckl und an Ruaß auf d’Wangen.');}
  else if(best.type==='kind')msg('D’Ruatn bei an kloan Kind … obacht!','bad');
  else{msg(low?'A Klapserl mit da Ruatn auf d’Haxn.':'D’Ruatn saust übers Gitter – a Hieb auf’n Buckl.');if(best.type!=='kind')yelp(best);}}
function endGame(why){if(over)return;over=true;running=false;
  const out=why!=='klaar';$('endT').textContent=out?'Aussigschmissn!':'Aus is!';
  $('endS').textContent=why==='ver'?'Du warst z’lang z’weit weg vom Traktor.':why==='huilen'?'Drei Kinder ham wegen dir plärrt. D’Ordner greifn ein.':'Da Traktor steht still am Dorfplatz.';
  const rows=[['Spannung',Math.round(score)],['Buam dawischt',caught],['Plärrende Kinder',cried],['Davongrennte Touristen',ran],['Verwarnungen',warns+'/3']];
  $('sum').innerHTML=rows.map(r=>'<span>'+r[0]+'</span><span>'+r[1]+'</span>').join('');
  let v;if(out)v='Nächsts Jahr: bleib bei da Pass und geh’s bei de Kloan sanfter an.';
  else if(score>=900&&cried<=1)v='Beim Wirt redn’s no wochenlang vom neichn Krampus. Grad gruslig gnua.';
  else if(cried>=2)v='A Mordsgaudi – aber a paar Eltern schaun di beim Wirt nimma o.';
  else if(score>=400)v='A ordentlicher erster Lauf. Nächsts Jahr derf’s a bissl wilder sein.';
  else v='Kaum wer hat di bemerkt. Vielleicht öfter ans Gitter, ha?';
  $('verdict').textContent=v;$('end').classList.remove('hide');}

/* ---------- input ---------- */
const GAMEKEYS=['KeyT','KeyB','KeyG','KeyR','KeyF','KeyM','KeyW','KeyA','KeyS','KeyD','Space','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'];
window.addEventListener('keydown',e=>{if(GAMEKEYS.includes(e.code))e.preventDefault();K[e.code]=true;
  if(e.repeat)return;if(!running)return;
  if(e.code==='KeyE')interact();if(e.code==='KeyR')doRoar();if(e.code==='KeyF')doMep(false);if(e.code==='KeyG')doMep(true);if(e.code==='Space')doJump();if(e.code==='KeyT')toggleProp('torch');if(e.code==='KeyB')toggleProp('bengal');});
window.addEventListener('keyup',e=>{K[e.code]=false;});
window.addEventListener('blur',()=>{for(const k in K)K[k]=false;});
function doRoar(){if(running&&P.cd<=0&&P.stam>=10&&['ground','out','top'].includes(P.mode)){P.cd=1.2;P.stam-=10;P.roarF=0.45;roarAnim(P.g);
  scare(P.x,P.z,P.mode==='top'?9:7,42*power());play(pick(['growl0','growl1','growl2']),{vol:0.9,rate:R(0.94,1.05),important:true});}}
function doMep(low){if(running&&P.md<=0&&P.stam>=5&&['ground','out','top'].includes(P.mode)&&P.y===0){P.md=low?1.05:0.85;P.stam-=5;mepAnim(P.g,low);setTimeout(()=>mep(low),low?560:330);}}
function toggleProp(type){if(!running)return;P.prop=P.prop===type?null:type;setProp(P.g,P.prop);
  $('bFackel').classList.toggle('sel',P.prop==='torch');$('bBengal').classList.toggle('sel',P.prop==='bengal');
  play('rute_miss',{vol:0.6,rate:0.55,important:true});
  msg(P.prop==='torch'?'Fackl an – des leicht’ schee schaurig.':P.prop==='bengal'?'Bengalisches Feuer! Rot is’ s’ Dorf.':'Feuer aus.');}
function doJump(){if(running&&(P.mode==='ground'||P.mode==='out')&&P.y===0&&P.vy===0&&P.jumpT<=0&&P.stam>=6){P.jumpT=0.11;P.stam-=6;}}
const JOY={id:null,x:0,y:0,m:0};
{const joy=$('joy'),knob=$('knob');
 const upd=e=>{const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const d=Math.hypot(dx,dy),mx=r.width/2-12;
   if(d>mx){dx*=mx/d;dy*=mx/d;}JOY.x=dx/mx;JOY.y=dy/mx;JOY.m=Math.min(1,d/mx);knob.style.transform='translate('+dx+'px,'+dy+'px)';};
 joy.addEventListener('pointerdown',e=>{e.preventDefault();JOY.id=e.pointerId;joy.setPointerCapture(e.pointerId);upd(e);});
 joy.addEventListener('pointermove',e=>{if(e.pointerId===JOY.id)upd(e);});
 const end=e=>{if(e.pointerId!==JOY.id)return;JOY.id=null;JOY.x=JOY.y=JOY.m=0;knob.style.transform='';};
 joy.addEventListener('pointerup',end);joy.addEventListener('pointercancel',end);
 const tap=(id,fn)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.classList.add('on');fn();});
   const off=()=>b.classList.remove('on');b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off);};
 tap('bJump',doJump);tap('bMep',()=>doMep(false));tap('bHax',()=>doMep(true));tap('bGrom',doRoar);tap('bKlim',()=>{if(running)interact();});tap('bCam',()=>{camManual=-9;W(P.x,P.z,_w3);camYaw=_w3.phi;});tap('bFackel',()=>toggleProp('torch'));tap('bBengal',()=>toggleProp('bengal'));
 document.addEventListener('gesturestart',e=>e.preventDefault());}
const PAD={x:0,y:0,m:0,cx:0,cy:0,prev:[]};
function pollPad(dt){let gp=null;try{const ps=navigator.getGamepads?navigator.getGamepads():[];for(const p of ps)if(p&&p.connected){gp=p;break;}}catch(e){}
  if(!gp){PAD.m=0;return;}
  const dz=v=>Math.abs(v)<0.15?0:v;PAD.x=dz(gp.axes[0]||0);PAD.y=dz(gp.axes[1]||0);PAD.m=Math.min(1,Math.hypot(PAD.x,PAD.y));
  if(dz(gp.axes[2]||0))camManual=time;camYaw-=dz(gp.axes[2]||0)*2.2*dt;camPitch=clamp(camPitch+dz(gp.axes[3]||0)*1.2*dt,0.08,0.9);
  const b=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),edge=i=>b(i)&&!PAD.prev[i];
  if(!running&&!over&&edge(9))$('go').click();
  if(over&&(edge(9)||edge(0)))location.reload();
  if(running){if(edge(0))doJump();if(edge(2))doMep(false);if(edge(3))doMep(true);if(edge(1))doRoar();if(edge(5)||edge(4))interact();if(edge(12))toggleProp('torch');if(edge(13))toggleProp('bengal');}
  PAD.prev=gp.buttons.map(x=>x.pressed);}
const isRun=()=>K.ShiftLeft||K.ShiftRight||JOY.m>0.85||PAD.m>0.85;
let drag=null;
/* mouse: left = Rute auf d'Haxn, right = Ruatn, move = camera (pointer lock after a click); touch/pen: drag = camera */
const locked=()=>document.pointerLockElement===canvas;
function lockMouse(){if(TOUCH||locked())return;try{const p=canvas.requestPointerLock&&canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('mousemove',e=>{if(!locked())return;if(Math.abs(e.movementX||0)>1)camManual=time;camYaw-=(e.movementX||0)*0.0025;camPitch=clamp(camPitch+(e.movementY||0)*0.002,0.08,0.9);});
canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'){
    if(e.button===0){e.preventDefault();if(running)doMep(true);lockMouse();return;}
    if(e.button===2){e.preventDefault();if(running)doMep(false);lockMouse();return;}
    if(e.button!==1)return;}
  if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';});
canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;camManual=time;camYaw-=(e.clientX-drag.x)*0.006;camPitch=clamp(camPitch+(e.clientY-drag.y)*0.004,0.08,0.9);drag={id:drag.id,x:e.clientX,y:e.clientY};});
const dragEnd=e=>{if(drag&&e.pointerId===drag.id){drag=null;canvas.style.cursor='grab';}};canvas.addEventListener('pointerup',dragEnd);canvas.addEventListener('pointercancel',dragEnd);
$('go').addEventListener('click',()=>{initAudio();loadSounds();$('start').classList.add('hide');running=true;canvas.focus();lockMouse();msg('Bleib beim Traktor. Pack ma’s – auf zum Gitter!');});
$('again').addEventListener('click',()=>location.reload());

/* ---------- update ---------- */
function moveInput(){let ix=(K.KeyD?1:0)-(K.KeyA?1:0),iz=(K.KeyW?1:0)-(K.KeyS?1:0);
  if(JOY.m>0.15){ix=JOY.x;iz=-JOY.y;}else if(PAD.m>0.15){ix=PAD.x;iz=-PAD.y;}if(!ix&&!iz)return null;
  const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);
  const wx=fx*iz+rx*ix,wz=fz*iz+rz*ix;W(P.x,P.z,_w3);
  const dx=-wx*_w3.tz+wz*_w3.tx,dz=-(wx*_w3.tx+wz*_w3.tz);const n=Math.hypot(dx,dz)||1;return[dx/n,dz/n];}
function lerpAng(a,b,k){let d=((b-a+Math.PI*3)%(Math.PI*2))-Math.PI;return a+d*k;}
function stepSound(g,x,z,run,vol){const b=bellOf(g);play(b.n,{x,z,vol:(run?1.0:0.75)*(vol||1),rate:b.r*R(0.98,1.02),important:g===P.g});}

function updatePlayer(dt){
  if(K.ArrowLeft||K.ArrowRight)camManual=time;if(K.ArrowLeft)camYaw+=1.8*dt;if(K.ArrowRight)camYaw-=1.8*dt;
  P.cd-=dt;P.md-=dt;P.roarF=Math.max(0,P.roarF-dt);
  const mv=moveInput();let moving=false,run=false;
  if(P.mode==='ground'||P.mode==='out'){
    run=!!mv&&isRun()&&P.stam>3;const lowMep=P.g.userData.rig&&P.g.userData.rig.mep>=0&&P.g.userData.rig.mepLow;
    const sp=(run?4.6:1.9)*(lowMep?0.25:1)*(P.landT>0?0.5:1);
    const tvx=mv?mv[0]*sp:0,tvz=mv?mv[1]*sp:0,acc=mv?(P.y>0?2:9):12;
    P.vx+=(tvx-P.vx)*Math.min(1,acc*dt);P.vz+=(tvz-P.vz)*Math.min(1,acc*dt);
    const spd=Math.hypot(P.vx,P.vz);
    if(spd>0.08){moving=spd>0.35;if(mv)P.face=Math.atan2(-mv[0],-mv[1]);
      let nx=P.x+P.vx*dt,nz=P.z+P.vz*dt;
      if(P.mode==='ground'){nz=clamp(nz,ZEND+0.5,ZSTART-0.5);if(Math.abs(nx)>segAt(nz).hw-0.45&&segAt(nz)!==segAt(P.z))nz=P.z;
        const hw=segAt(nz).hw;P.x=clamp(nx,-hw+0.45,hw-0.45);P.z=nz;}
      else{const s=segAt(P.z);P.z=clamp(nz,P.ozMin+0.5,P.ozMax-0.5);P.x=P.side*clamp(Math.abs(nx)*(Math.sign(nx)===P.side?1:-1),s.hw+0.5,s.hw+4.6);}}
    if(P.mode==='ground')pushOutTractor(P);
    P.stam=clamp(P.stam+(run?-16:9)*dt,0,100);
    if(P.jumpT>0){P.jumpT-=dt;if(P.jumpT<=0)P.vy=4.4;}
    if(P.landT>0)P.landT-=dt;
    if(P.vy||P.y>0){P.vy-=26*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.vy=0;P.landT=0.2;stepSound(P.g,P.x,P.z,true,1.1);scare(P.x,P.z,4.5,12*power());}}
  }else if(P.mode==='top'){
    if(mv){moving=true;P.face=Math.atan2(-mv[0],-mv[1]);P.lx=clamp(P.lx+mv[0]*1.6*dt,-1.15,1.15);P.lz=clamp(P.lz+mv[1]*1.6*dt,0.35,2.55);}
    P.x=T.x+P.lx;P.z=T.z+P.lz;P.y=2.46;P.stam=clamp(P.stam+28*dt,0,100);
  }else if(P.mode==='ladder'){
    P.a+=dt;const k=Math.min(1,P.a/3.2);P.x=T.x;P.z=T.z+3.32;P.face=0;P.y=k*2.46;
    if(k>=1){P.mode='top';P.lx=0;P.lz=2.3;msg('Obn am Gerüst: kurz verschnaufn.');}
  }else if(P.mode==='jump'){
    P.a+=dt;const k=Math.min(1,P.a/0.7);P.x=T.x+P.fx;P.z=T.z+P.fz+k*(3.9-P.fz);P.y=2.46*(1-k)+Math.sin(k*Math.PI)*0.6;
    if(k>=1){P.mode='ground';P.y=0;stepSound(P.g,P.x,P.z,true,1.1);}
  }else if(P.mode==='climbF'||P.mode==='climbB'){
    P.a+=dt;const k=Math.min(1,P.a/1.3);P.x=P.fx+(P.tx-P.fx)*k;P.y=Math.sin(k*Math.PI)*1.3;P.face=Math.atan2(-(P.tx-P.fx),0);
    if(k>=1){P.y=0;stepSound(P.g,P.x,P.z,true,0.9);if(P.mode==='climbF')P.mode='out';else{P.mode='ground';for(const p of people)if(p.chased){p.chased=false;p.ret=true;}}}}
  if(moving){const before=Math.floor(P.walk/Math.PI);P.walk+=dt*(run?11:8)*clamp(Math.hypot(P.vx,P.vz)/(run?4.6:1.9),0.4,1.1);if(Math.floor(P.walk/Math.PI)!==before&&P.y===0&&P.mode!=='ladder')stepSound(P.g,P.x,P.z,run);}
  P.yawP=lerpAng(P.yawP,P.face,Math.min(1,dt*7));place(P.g,P.x,P.z,P.y,P.yawP);
  const inAir=P.mode==='climbF'||P.mode==='climbB'||P.mode==='jump'||((P.mode==='ground'||P.mode==='out')&&P.y>0.05);
  animate(P.g,dt,{speed:moving&&P.mode!=='ladder'?(run?1.6:1):0,air:inAir?1:0,crouch:(P.jumpT>0||P.landT>0)?1:0,climb:P.mode==='ladder'?P.a*5:0,t:time,ph:P.walk});
  if(P.g.userData.bell)P.g.userData.bell.rotation.x=Math.sin(P.walk)*0.45*(P.g.userData.swing||1)*Math.min(1,P.g.userData.rig?P.g.userData.rig.A:1);
  P.g.scale.setScalar(1+P.roarF*0.04);}

const _wp=new THREE.Vector3();
function stepTractor(TT,dt){
  let moving=false;
  if(TT.own){
    if(TT.stopT>0)TT.stopT-=dt;
    else if(!TT.arr){TT.z-=TT.sp*dt;moving=true;
      if(TT.si<TT.stops.length&&TT.z<=TT.stops[TT.si]){TT.stopT=6;TT.si++;honk();msg('Da Bauer hupt: zammkemma!');}
      if(TT.z<=TT.arrZ){TT.arr=true;honk();msg('Am Dorfplatz! No 30 Sekundn fürs letzte Gschroa.','good');}}
    else{TT.endT-=dt;if(TT.endT<=0)endGame('klaar');}}
  else if(!TT.arr&&!(T.stopT>0)){TT.z-=TT.sp*dt;moving=true;if(TT.z<=TT.arrZ)TT.arr=true;}
  const near=Math.abs(TT.z-P.z)<70;
  W(0,TT.z,_w3);TT.g.position.set(_w3.x,_w3.y+(moving?Math.sin(time*26)*0.006:0),_w3.z);TT.g.rotation.order='YXZ';TT.g.rotation.set(Math.atan(_w3.slope),_w3.phi,0);for(const w of TT.wheels)if(moving)w.rotation.x-=dt*2.2;
  TT.top.forEach((k,i)=>{k.rotation.z=Math.sin(time*3+i*1.7)*0.16;k.rotation.x=Math.sin(time*2.3+i)*0.08;if(near)animate(k,dt,{speed:0,t:time+i*2});});
  TT.roarT-=dt;if(TT.roarT<=0){TT.roarT=R(3,6);const k=pick(TT.top);roarAnim(k);scare(TT.x,TT.z+1.4,9,15);play(pick(['growl0','growl1','growl2']),{x:TT.x,z:TT.z+1.4,vol:0.45,rate:R(0.85,1.1)});}
  if(near){for(const t of TT.torches){t.getWorldPosition(_wp);fireAt(_wp.x,_wp.y,_wp.z,dt,1);}
    TT.exhaust.getWorldPosition(_wp);if(Math.random()<dt*(moving?9:4))emit(SMOKE,{x:_wp.x,y:_wp.y,z:_wp.z,vx:R(-0.1,0.1),vy:R(0.8,1.3),vz:R(0.4,0.8),t:0,life:R(1.8,2.8),s0:0.2,s1:1.5,a:0.45,c:[0.08,0.08,0.08],fin:0.1,fo:0.4,drag:0.4});}
  if(TT.light)TT.light.intensity=1.2+Math.random()*0.4;
  return moving;}
function updateTractor(dt){
  for(const TT of tractors)stepTractor(TT,dt);
  const d=Math.hypot(P.x-T.x,P.z-T.z);setLoop('engine',T.arr||T.stopT>0?0.14:0.28,T.x,T.z-1);
  if(P.mode!=='top'&&P.mode!=='ladder'){
    if(d>25){honkT-=dt;if(honkT<=0){honkT=4;honk();msg('Z’weit weg von da Pass – zruck zum Traktor!','bad');}}else honkT=0;
    farT=d>40?farT+dt:Math.max(0,farT-dt*2);if(farT>10)endGame('ver');}}
function honk(){play('horn',{x:T.x,z:T.z-1,vol:0.9});}

function updateNPCs(dt){
  for(const n of npcs){
    n.t-=dt;if(n.t<=0){n.t=R(2.5,5);n.tz=clamp(n.T.z+(n.own?R(-14,10):R(-11,8)),ZEND+2,ZSTART-2);const hw=segAt(n.tz).hw;
      n.tx=Math.random()<0.6?(Math.random()<0.5?-1:1)*(hw-0.6):R(-hw+0.6,hw-0.6);n.sp=R(1.6,3.8);}
    const dx=n.tx-n.x,dz=n.tz-n.z,d=Math.hypot(dx,dz);let mv=false;
    if(d>0.3){mv=true;let nx=n.x+dx/d*n.sp*dt,nz=n.z+dz/d*n.sp*dt;if(Math.abs(nx)>segAt(nz).hw-0.45&&segAt(nz)!==segAt(n.z))nz=n.z;
      const hw=segAt(nz).hw;n.x=clamp(nx,-hw+0.45,hw-0.45);n.z=nz;n.face=Math.atan2(-dx,-dz);}
    pushOutTractor(n);
    const hw=segAt(n.z).hw;
    if(Math.abs(n.x)>hw-1.2){n.roarT-=dt;if(n.roarT<=0){n.roarT=R(2.5,5.5);scare(n.x,n.z,5,18);
      if(Math.random()<0.4){const lo=Math.random()<0.5;mepAnim(n.g,lo);setTimeout(()=>play('rute_hit',{x:n.x,z:n.z,vol:0.5}),lo?560:330);}
      else{roarAnim(n.g);play(pick(['growl0','growl1','growl2']),{x:n.x,z:n.z,vol:0.5,rate:R(0.88,1.08)});}}}
    for(const p of people){if(Math.abs(p.z-n.z)<3){const e=Math.hypot(p.x-n.x,p.z-n.z);if(e<3)p.fear+=(3-e)*2*dt;}}
    if(mv){const b=Math.floor(n.ph/Math.PI);n.ph+=dt*(n.sp>3?11:8);const nb=Math.floor(n.ph/Math.PI);if(nb!==b&&nb%2===0&&Math.hypot(n.x-P.x,n.z-P.z)<16)stepSound(n.g,n.x,n.z,n.sp>3,n.own?0.55:0.45);}
    n.yawP=lerpAng(n.yawP||0,n.face,Math.min(1,dt*5));place(n.g,n.x,n.z,0,n.yawP);
    if(Math.abs(n.z-P.z)<70)animate(n.g,dt,{speed:mv?(n.sp>3?1.5:1):0,t:time,ph:n.ph});
    if(n.g.userData.bell)n.g.userData.bell.rotation.x=Math.sin(n.ph)*0.35*(n.g.userData.swing||1)*(mv?1:0.2);}
  /* hand-held fire */
  let tN=null,tD=1e9,bN=null,bD=1e9;
  for(const h of handLights){const f=h.k.userData.flame||h.k.userData.tip;f.getWorldPosition(_wp);
    h.l.position.copy(_wp);h.l.intensity=h.type==='bengal'?1.8+Math.random()*0.9:1.2+Math.random()*0.5;
    if(h.type==='bengal')bengalAt(_wp.x,_wp.y,_wp.z,dt);else fireAt(_wp.x,_wp.y,_wp.z,dt,0.8);
    W(P.x,P.z,_w3);const d=Math.hypot(_wp.x-_w3.x,_wp.z-_w3.z);if(h.type==='bengal'){if(d<bD){bD=d;bN=_wp.clone();}}else if(d<tD){tD=d;tN=_wp.clone();}}
  for(const h of propFx){if(Math.abs(h.k.parent===scene?0:0)>1)continue;const nn=npcs.find(q=>q.g===h.k);if(nn&&Math.abs(nn.z-P.z)>60)continue;const f=h.k.userData.flame||h.k.userData.tip;f.getWorldPosition(_wp);
    if(h.type==='bengal')bengalAt(_wp.x,_wp.y,_wp.z,dt);else fireAt(_wp.x,_wp.y,_wp.z,dt,0.8);
    W(P.x,P.z,_w3);const d=Math.hypot(_wp.x-_w3.x,_wp.z-_w3.z);if(h.type==='bengal'){if(d<bD){bD=d;bN=_wp.clone();}}else if(d<tD){tD=d;tN=_wp.clone();}}
  if(P.prop){const f=P.g.userData.flame||P.g.userData.tip;f.getWorldPosition(_wp);const bg=P.prop==='bengal';
    pLight.position.copy(_wp);pLight.color.setHex(bg?0xff2a30:0xff8a3d);pLight.intensity=bg?1.9+Math.random()*0.9:1.3+Math.random()*0.5;
    if(bg)bengalAt(_wp.x,_wp.y,_wp.z,dt);else fireAt(_wp.x,_wp.y,_wp.z,dt,0.8);
    if(bg){bD=0;bN=_wp.clone();}else{tD=0;tN=_wp.clone();}
    if(P.mode==='ground'||P.mode==='out')for(const p of people){if(Math.abs(p.z-P.z)<3.2){const e=Math.hypot(p.x-P.x,p.z-P.z);if(e<3.2)p.fear=Math.min(110,p.fear+(bg?6:3)*(1-e/3.2)*dt*power());}}}
  else pLight.intensity=0;
  for(const b of bowls)fireAt(b[0],b[1],b[2],dt,1.4);
  if(tN)setLoop('torch',0.3,tN.x,tN.z,true);if(bN)setLoop('bengal',0.25,bN.x,bN.z,true);}

let laughGap=0,peopleDone=false;
function updatePeople(dt){
  const pw=power(),runB=isRun()?1.4:1,ground=P.mode==='ground'||P.mode==='out';let near=0;
  laughGap-=dt;
  for(const p of people){
    const dzP=Math.abs(p.z-P.z);if(dzP<14)near++;
    p.fear=Math.max(0,p.fear-7*dt);
    if(ground&&dzP<4){const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<4)p.fear=Math.min(110,p.fear+(4-d)*7*dt*pw*runB);}
    let moving=false,ty=-p.side*Math.PI/2;
    if(p.chased&&!p.caught){
      const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz)||1;
      if(P.mode==='out'&&d<9){let vx=dx/d,vz=dz/d+(dz>0?0.6:-0.6);const n=Math.hypot(vx,vz);p.x+=vx/n*4.1*dt;p.z+=vz/n*4.1*dt;moving=true;ty=Math.atan2(vx,vz);}
      const s=segAt(p.bz);p.x=p.side*clamp(Math.abs(p.x),s.hw+0.6,s.hw+4.6);p.z=clamp(p.z,s.z1+0.5,s.z0-0.5);
      if(P.mode==='out'&&d<1.05)catchTeen(p,'Dawischt! An Ruaß auf d’Wangen.');
    }else if(p.ret){const dx=p.bx-p.x,dz=p.bz-p.z,d=Math.hypot(dx,dz);if(d<0.2)p.ret=false;else{const k=Math.min(d,1.6*dt)/d;p.x+=dx*k;p.z+=dz*k;moving=true;ty=Math.atan2(dx,dz);}}
    else if(p.flee>0){p.flee-=dt;const out=p.side;p.x+=out*3.6*dt;moving=true;ty=out>0?Math.PI/2:-Math.PI/2;
      const s=segAt(p.bz);p.x=p.side*clamp(Math.abs(p.x),s.hw+0.5,s.hw+4.2);}
    else{const tx=p.side*(Math.abs(p.bx)+(p.caught?0:p.fear/100*0.9));const k=Math.min(1,dt*3);p.x+=(tx-p.x)*k;p.z+=(p.bz-p.z)*k;
      if(dzP<10){const a=Math.atan2(P.x-p.x,P.z-p.z);ty=-p.side*Math.PI/2+clamp(((a+p.side*Math.PI/2+Math.PI*3)%(Math.PI*2))-Math.PI,-0.8,0.8);}}
    const Z=ZONE[p.type],st=p.fear<Z[0]?0:p.fear<Z[1]?1:2;p.cool-=dt;
    if(st===2&&p.state!==2&&p.cool<=0){p.cool=10;
      const mine=Math.hypot(p.x-P.x,p.z-P.z)<7;
      if(p.type==='kind'){play(pick(['cry0','cry1']),{x:p.x,z:p.z,vol:1.9,reach:16,rate:R(0.95,1.08),important:true});duck(4.5);p.cry=5;
        if(mine){warns++;cried++;msg('A Kind plärrt. Da Ordner verwarnt di ('+warns+'/3).','bad');if(warns>=3)endGame('huilen');}}
      else if(p.type==='toerist'){p.flee=1.3;p.bx=p.side*(Math.abs(p.bx)+2.2);play(pick(['scream0','scream1','scream2']),{x:p.x,z:p.z,vol:0.75,rate:R(0.95,1.1),important:true});if(mine){ran++;score=Math.max(0,score-10);msg('A Tourist rennt davo.','bad');}}
      else{if(p.type!=='tiener'){p.flee=0.6;}play(pick(['scream0','scream1','scream2','yelp0']),{x:p.x,z:p.z,vol:0.6,rate:p.type==='oudere'?0.85:R(0.95,1.1)});
        if(p.type==='oudere'&&mine){score=Math.max(0,score-5);msg('A Oider vom Dorf schüttelt in Kopf.');}}}
    p.state=st;if(st===1)score+=dt*0.5*WEIGHT[p.type];
    const bob=p.taunt&&!p.chased&&!p.caught;
    if(bob&&dzP<9&&p.fear<35&&laughGap<=0&&(p.laughT-=dt)<=0){p.laughT=R(5,9);laughGap=2;play(pick(['laugh0','laugh1']),{x:p.x,z:p.z,vol:0.6,rate:R(0.95,1.1)});}
    if(p.cry>0)p.cry-=dt;
    /* instance transform */
    p.yaw=lerpAng(p.yaw,ty,Math.min(1,dt*6));if(moving)p.runPh+=dt*13;
    let y=0;if(bob)y=Math.abs(Math.sin(time*6+p.ph))*0.18;if(moving)y=Math.abs(Math.sin(p.runPh))*0.07;
    const lean=-(st===2?0.18:st===1?0.07:0)+(moving?0.12:0),shake=(st===2||p.cry>0)?Math.sin(time*40+p.ph)*0.035:0;
    if(dzP>90&&peopleDone)continue;
    W(p.x+shake,p.z,_w3);
    dummy.position.set(_w3.x,_w3.y+y,_w3.z);dummy.rotation.order='YXZ';dummy.rotation.set(lean,p.yaw+_w3.phi,0);dummy.scale.setScalar(p.sc);dummy.updateMatrix();
    p.v.im.setMatrixAt(p.slot,dummy.matrix);
    dummy.rotation.set(0,0,0);dummy.scale.setScalar(dzP<30?1:0.001);dummy.position.set(_w3.x,_w3.y+y+(p.type==='kind'?1.3:1.95)*p.sc*(p.type==='kind'?1.05:1),_w3.z);dummy.updateMatrix();
    markIM.setMatrixAt(p.mi,dummy.matrix);markIM.setColorAt(p.mi,bob?MC[3]:MC[st]);}
  peopleDone=true;
  for(const v of variants)v.im.instanceMatrix.needsUpdate=true;
  markIM.instanceMatrix.needsUpdate=true;markIM.instanceColor.needsUpdate=true;
  if(!(duckBus&&duckBus.gain.value<0.9))setLoop('crowd',Math.min(0.28,near*0.016));}

/* ground mist */
function updateMist(dt){if(Math.random()<dt*7){W(R(-8,8),P.z+R(-35,12),_w3);emit(SMOKE,{x:_w3.x,y:_w3.y+R(0.2,0.6),z:_w3.z,vx:R(0.1,0.35),vy:0.02,vz:R(-0.1,0.1),t:0,life:R(9,14),s0:R(4,6),s1:R(7,10),a:0.11,c:[0.42,0.46,0.52],fin:3,fo:0.6,drag:0});}}

let camManual=-9;
function updateCamera(dt){
  W(P.x,P.z,_w3);const px=_w3.x,pz=_w3.z,ty=_w3.y+P.y+1.6;
  if(time-camManual>1.6)camYaw=lerpAng(camYaw,_w3.phi,Math.min(1,dt*1.6));
  const want=new THREE.Vector3(px+Math.sin(camYaw)*Math.cos(camPitch)*camDist,ty+Math.sin(camPitch)*camDist,pz+Math.cos(camYaw)*Math.cos(camPitch)*camDist);
  want.y=Math.max(want.y,terrainH(want.x,want.z)+0.8);
  camera.position.lerp(want,1-Math.exp(-dt*8));camera.lookAt(px,ty,pz);}

function updateHUD(dt){
  $('st').style.width=P.stam.toFixed(0)+'%';
  hudT-=dt;if(hudT>0)return;hudT=0.12;
  const s=segAt(P.z);if(s.n!==lastSeg){lastSeg=s.n;$('seg').textContent=s.n;}
  $('sc').textContent=Math.round(score);$('ct').textContent=caught;$('wr').textContent=warns+'/3';
  const d=Math.hypot(P.x-T.x,P.z-T.z),far=P.mode!=='top'&&P.mode!=='ladder'&&d>25,b=$('band');
  b.textContent=P.mode==='top'?'Obn am Gerüst':far?'Z’weit vom Traktor':P.mode==='out'?'Hinterm Gitter':'Bei da Pass';b.className=far?'far':'';
  let pr='';
  if(running){if(P.mode==='ground'){if(nearLadder())pr='d’Loata aufi aufs Gerüst';else if(tauntHere()>=0)pr='übers Gitter, de Buam nach';}
    else if(P.mode==='out'&&Math.abs(P.x)<s.hw+1.7)pr='zruck übers Gitter';else if(P.mode==='top')pr='vom Gerüst obispringen';}
  $('bKlim').classList.toggle('ready',!!pr);if(pr)pr=(TOUCH?'Klettern: ':'E: ')+pr;
  const pe=$('prompt');pe.textContent=pr;pe.style.display=pr?'block':'none';}

ro.observe(canvas);resize();
const clock=new THREE.Clock();
W(P.x,P.z,_w3);camYaw=_w3.phi;camera.position.set(_w3.x+Math.sin(camYaw)*6,_w3.y+4,_w3.z+Math.cos(camYaw)*6);
const loadEl=$('load');
loadModels().then(()=>{loadEl.textContent='Krampus-Modell geladen.';}).catch(()=>{loadEl.textContent='Das Krampus-Modell konnte nicht geladen werden; du spielst mit Klotzfiguren.';});
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),0.05);time+=dt;pollPad(dt);
  if(running){updatePlayer(dt);updateTractor(dt);updateNPCs(dt);updatePeople(dt);updateMist(dt);}
  else{place(P.g,P.x,P.z,P.y,P.yawP);if(!over){updatePeople(0);}}
  updateCamera(dt);W(P.x,P.z,_w3);updatePool(dt,_w3.x,_w3.z);updateSnow(dt);stepParticles(SMOKE,dt);stepParticles(FIRE,dt);updateHUD(dt);
  renderer.render(scene,camera);}
loop();
}
}
