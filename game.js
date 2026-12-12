/* Krampuslauf – Playtest. Alle getallen zijn voorlopig. */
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
  cx.strokeStyle='#8a6a3a';cx.lineWidth=4;cx.strokeRect(3,3,cv.width-6,cv.height-6);cx.fillStyle='#ecd4a0';let f=fs||40;cx.font='600 '+f+'px "Grenze Gotisch",serif';while(f>14&&cx.measureText(txt).width>cv.width-28){f-=2;cx.font='600 '+f+'px "Grenze Gotisch",serif';}cx.textAlign='center';cx.textBaseline='middle';cx.fillText(txt,cv.width/2,cv.height/2+2);return new THREE.CanvasTexture(cv);}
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

/* ---------- spectators: procedural winter people – two detail levels, limbs animated in the vertex shader ---------- */
const _bd=new THREE.Object3D(),_up=new THREE.Vector3(0,1,0),_sd=new THREE.Vector3(),WHITE=new THREE.Color(1,1,1);
const PB={};function pgeo(k,mk){return PB[k]||(PB[k]=mk());}
function G(hi){const h=hi?1:0;return {
  sph:pgeo('s'+h,()=>new THREE.SphereGeometry(1,hi?12:6,hi?8:4)),
  sml:pgeo('m'+h,()=>new THREE.SphereGeometry(1,hi?7:4,hi?5:3)),
  half:pgeo('h'+h,()=>new THREE.SphereGeometry(1,hi?14:7,hi?6:3,0,Math.PI*2,0,Math.PI/2)),
  cap:pgeo('c'+h,()=>new THREE.SphereGeometry(1,hi?14:7,hi?7:4,0,Math.PI*2,0,Math.PI*0.6)),
  hood:pgeo('o'+h,()=>new THREE.SphereGeometry(1,hi?14:7,hi?10:5,Math.PI*0.8,Math.PI*1.4,0,Math.PI*0.78)),
  box:pgeo('b',()=>new THREE.BoxGeometry(1,1,1)),
  tor:pgeo('t'+h,()=>new THREE.TorusGeometry(1,0.32,hi?5:4,hi?14:8)),
  trim:pgeo('f'+h,()=>new THREE.TorusGeometry(1,0.16,hi?5:3,hi?16:8)),
  ring:pgeo('r'+h,()=>new THREE.TorusGeometry(1,0.05,3,hi?16:8)),
  arc:pgeo('a'+h,()=>new THREE.TorusGeometry(1,0.07,hi?4:3,hi?12:6,Math.PI)),
  cone:pgeo('k'+h,()=>new THREE.ConeGeometry(1,1,hi?10:5)),
  cyl:r=>{r=Math.round(r*50)/50;return pgeo('y'+r+h,()=>new THREE.CylinderGeometry(1,r,1,hi?10:5,1));}};}
function mergeP(parts){let nv=0,ni=0;for(const p of parts){nv+=p.geo.attributes.position.count;ni+=p.geo.index?p.geo.index.count:p.geo.attributes.position.count;}
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),prt=new Float32Array(nv),piv=new Float32Array(nv*3),idx=new Uint32Array(ni);let vo=0,io=0;
  for(const p of parts){const g=p.geo,Ps=g.attributes.position,N=g.attributes.normal;_nm.getNormalMatrix(p.m);const c=new THREE.Color(p.c);
    for(let i=0;i<Ps.count;i++){const o=(vo+i)*3;_v.fromBufferAttribute(Ps,i).applyMatrix4(p.m);pos[o]=_v.x;pos[o+1]=_v.y;pos[o+2]=_v.z;
      _v.fromBufferAttribute(N,i).applyMatrix3(_nm).normalize();nor[o]=_v.x;nor[o+1]=_v.y;nor[o+2]=_v.z;
      const j=p.jit,f=1+R(-j,j);col[o]=c.r*f;col[o+1]=c.g*f;col[o+2]=c.b*f;prt[vo+i]=p.part;piv[o]=p.piv[0];piv[o+1]=p.piv[1];piv[o+2]=p.piv[2];}
    if(g.index){for(let i=0;i<g.index.count;i++)idx[io+i]=g.index.getX(i)+vo;io+=g.index.count;}else{for(let i=0;i<Ps.count;i++)idx[io+i]=vo+i;io+=Ps.count;}
    vo+=Ps.count;}
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  out.setAttribute('color',new THREE.BufferAttribute(col,3));out.setAttribute('aPart',new THREE.BufferAttribute(prt,1));out.setAttribute('aPiv',new THREE.BufferAttribute(piv,3));
  out.setIndex(new THREE.BufferAttribute(idx,1));out.computeBoundingSphere();return out;}
function personAdder(list){let part=0,piv=[0,0,0];
  const push=(geo,c,jit)=>list.push({geo,c,m:_bd.matrix.clone(),jit:jit===undefined?0.03:jit,part,piv});
  const A=(geo,c,x,y,z,sx,sy,sz,rx,ry,rz,jit)=>{_bd.position.set(x,y,z);_bd.rotation.set(rx||0,ry||0,rz||0);_bd.scale.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);_bd.updateMatrix();push(geo,c,jit);};
  A.seg=(g,p0,p1,r0,r1,c,jit)=>{const dx=p1[0]-p0[0],dy=p1[1]-p0[1],dz=p1[2]-p0[2],L=Math.hypot(dx,dy,dz)||1;_sd.set(dx/L,dy/L,dz/L);
    _bd.position.set((p0[0]+p1[0])/2,(p0[1]+p1[1])/2,(p0[2]+p1[2])/2);_bd.quaternion.setFromUnitVectors(_up,_sd);_bd.scale.set(r1,L,r1);_bd.updateMatrix();push(g.cyl(r0/r1),c,jit);};
  A.set=(p,v)=>{part=p;piv=v;};A.to=l=>{list=l;};return A;}
const PC={skin:[0xf1c9a9,0xe2b48f,0xd09a78,0xb98062,0x8d5a3f,0x6b4430,0xf5d3bc,0xe8bf9c],
  hair:[0x2a1d15,0x3b2a1e,0x5a3d26,0x7b5634,0x9c7a4c,0x141210,0xb08a5a,0x6a3420,0x2e2520],grey:[0xb9b4ac,0xd8d4ce,0x8e8a84,0xa29c94],
  coat:[0x1d2430,0x262626,0x2f3a2c,0x3b2a26,0x4a1f22,0x2b3646,0x5b4a36,0x6b5a44,0x1f2b3a,0x3a3f46,0x55302a,0x7a6a52,0x2d3d36,0x151515],
  ski:[0xa8231e,0x1f5fa8,0xd8b23a,0x2a7a5a,0xd8d8d4,0x6a2a8a,0xd8642a,0x18284a,0x2a9ac0],
  hoodie:[0x2c3038,0x7a1f1f,0x1f3a6a,0x4a4a4a,0x2a5238,0x6a6a72,0x111111,0x8a6a2a],
  jeans:[0x2a3a5a,0x34466a,0x1f2a40,0x3a4a66],trous:[0x1f2228,0x2a2a2a,0x34302a,0x3a3026,0x263040,0x404448],
  boot:[0x1b1714,0x3a2a1e,0x5a4028,0x222222,0x6a5a48,0x2a2420],
  knit:[0xb02a2a,0xd8c040,0x2a6ab0,0xe6e2da,0x6a2a8a,0x2a8a5a,0xd06a20,0x8a1a3a,0x3a3a3a,0x9a7a5a,0x1f3a5a],
  fur:[0x3a2a1e,0x5a4a3a,0x2a2a2a,0x8a7a64],trim:[0xcbb89a,0x8a7458,0xe8e0d0],mug:[0xb02a2a,0xe8e2d8,0x2a4a7a,0x6a3a20]};
const tint=(c,f,r)=>{const o=new THREE.Color(c);o.r=Math.min(1,o.r*f+(r||0));o.g*=f;o.b*=f;return o.getHex();};
function personSpec(type){const kid=type==='kind',teen=type==='tiener',tour=type==='toerist',adult=type==='oudere';
  const elder=adult&&Math.random()<0.5,female=Math.random()<0.5;
  const style=kid?'suit':teen?pick(['hoodie','hoodie','puffer','parka']):tour?pick(['ski','ski','puffer','parka']):pick(['coat','coat','parka','puffer','loden']);
  const coatC=style==='hoodie'?pick(PC.hoodie):style==='ski'||kid?pick(PC.ski.concat(kid?PC.knit:[])):style==='loden'?pick([0x2f3a2c,0x3a4632,0x4a3a2a]):pick(PC.coat);
  return {type,kid,teen,tour,elder,female,style,coatC,
    len:kid?'short':style==='coat'||style==='loden'?pick(['long','mid']):style==='parka'?'mid':'short',
    pants:kid?(Math.random()<0.6?coatC:pick(PC.trous)):teen||tour?pick(PC.jeans.concat(PC.trous)):pick(PC.trous.concat(PC.jeans)),
    boot:pick(PC.boot),skin:pick(PC.skin),hair:elder?pick(PC.grey):pick(PC.hair),eye:pick([0x3a2614,0x2a1e14,0x3a5a7a,0x4a6a3a]),
    hairStyle:female?pick(['long','long','bob','pony','bun']):elder?pick(['short','crop','bald']):pick(['short','short','crop']),
    hat:kid?pick(['beanie','beanie','beanie','fur','hood','none']):teen?pick(['none','hood','beanie','beanie']):elder?pick(['trachten','fur','none','beanie']):pick(['beanie','none','fur','earmuff','none','beanie']),
    hatC:pick(PC.knit),pom:Math.random()<0.7,furC:pick(PC.fur),scarf:Math.random()<(kid?0.7:0.55),scarfC:pick(PC.knit),
    glove:Math.random()<0.65?pick(PC.knit.concat([0x2a2a2a,0x2a2a2a,0x3a2a1e])):null,
    beard:!female&&!kid&&!teen&&Math.random()<(elder?0.45:0.25),glasses:!kid&&Math.random()<(elder?0.5:0.14),
    bag:!kid&&Math.random()<0.28?pick(['backpack','handbag']):null,bagC:pick([0x2a2420,0x5a3a20,0x1f2a3a,0x6a2a2a,0x3a3a3a]),
    mug:adult&&Math.random()<0.35,mugC:pick(PC.mug),phone:tour&&Math.random()<0.75,
    trim:(style==='parka'||Math.random()<0.12)?pick(PC.trim):null,
    w:kid?1:R(0.9,1.14)*(female?0.95:1.02),sh:female?0.93:1.05,hs:kid?1.32:1};}
function buildPersonGeo(s,hi){const g=G(hi),base=[],hatP=[],capP=[];const A=personAdder(base);
  const w=s.w,hs=s.hs,hx=0.093*w,sx=0.205*s.sh*w,dark=tint(s.coatC,0.72);
  /* legs */
  for(const sg of[-1,1]){A.set(sg<0?1:2,[sg*hx,0.92,0]);
    A.seg(g,[sg*hx,0.92,0],[sg*hx*0.97,0.47,0.008],0.08*w,0.064*w,s.pants);
    A.seg(g,[sg*hx*0.97,0.47,0.008],[sg*hx*0.95,0.16,0.012],0.06*w,0.05*w,s.pants);
    if(hi)A(g.sml,s.pants,sg*hx*0.97,0.47,0.012,0.063*w,0.06,0.063*w);
    A.seg(g,[sg*hx*0.95,0.2,0.012],[sg*hx*0.95,0.05,0.012],0.064*w,0.06*w,s.boot);
    A(g.sph,s.boot,sg*hx*0.95,0.05,0.05,0.062*w,0.05,0.13);
    if(hi)A(g.box,0x0e0c0a,sg*hx*0.95,0.008,0.045,0.125*w,0.016,0.27,0,0,0,0);}
  /* torso */
  A.set(0,[0,0,0]);
  const b=s.len==='long'?0.5:s.len==='mid'?0.72:s.style==='hoodie'?0.84:0.86;
  const prof=[[0,b],[(s.len==='long'?0.24:0.205)*w,b],[(s.len==='long'?0.23:0.2)*w,b+0.04]];
  if(b<0.9)prof.push([0.192*w,0.95]);
  prof.push([0.172*w*(s.female?0.93:1),1.07],[0.19*w*(s.female?0.98:1.02),1.24],[0.21*s.sh*w,1.37],[0.16,1.45],[0.07,1.5],[0,1.505]);
  const rAt=y=>{for(let i=1;i<prof.length;i++)if(y<=prof[i][1]){const a=prof[i-1],c=prof[i],t=(y-a[1])/((c[1]-a[1])||1);return a[0]+(c[0]-a[0])*t;}return 0.07;};
  A(new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(p[0],p[1])),hi?18:8),s.coatC,0,0,0,1,1,0.74);
  const ring=(y,c,k,t)=>A(g.ring,c,0,y,0,rAt(y)*(k||1.01),rAt(y)*0.74*(k||1.01),t||0.25,Math.PI/2);
  if(hi){
    if(s.style==='puffer'||s.style==='ski'||s.kid)for(let y=b+0.12;y<1.34;y+=0.15)ring(y,dark);
    if(s.style==='coat'||s.style==='loden')ring(1.07,dark,1.02,0.7);
    if(s.style==='ski')A(g.ring,pick(PC.ski),0,1.22,0,rAt(1.22)*1.012,rAt(1.22)*0.75,1.1,Math.PI/2);
    if(s.style!=='hoodie'){const ys=[b+0.03,0.95,1.07,1.24,1.36,1.43].filter(y=>y>=b);for(let i=1;i<ys.length;i++){const y0=ys[i-1],y1=ys[i];
        A.seg(g,[0,y0,rAt(y0)*0.74+0.004],[0,y1,rAt(y1)*0.74+0.004],0.006,0.006,0x111111,0);}}
    const py=b<0.9?Math.max(b+0.14,0.95):0.98;
    if(s.style==='hoodie')A(g.box,dark,0,py,rAt(py)*0.74+0.004,0.2*w,0.11,0.02);
    else for(const sg of[-1,1])A(g.box,dark,sg*0.11*w,py,rAt(py)*0.74*0.9,0.085,0.11,0.02,0,sg*0.5,0);
    if(s.style==='hoodie'){A(g.sph,s.coatC,0,1.43,-0.12,0.14,0.08,0.09);for(const sg of[-1,1])A(g.box,0xe0e0e0,sg*0.035,1.36,0.15,0.008,0.11,0.008,0.1,0,0,0);}}
  if(s.trim&&s.hat!=='hood')A(g.tor,s.trim,0,1.465,-0.01,0.088,0.078,0.09,Math.PI/2,0,0,0.08);
  A.seg(g,[0,1.45,0],[0,1.56,0.005],0.058,0.052,s.skin);
  if(s.scarf){A(g.tor,s.scarfC,0,1.465,0.005,0.078,0.068,0.17,Math.PI/2);A(g.box,s.scarfC,0.05,1.3,rAt(1.3)*0.74+0.02,0.06,0.26,0.025,-0.12,0,0.08);
    if(hi)A(g.box,tint(s.scarfC,0.8),0.05,1.17,rAt(1.17)*0.74+0.03,0.062,0.025,0.027,-0.12,0,0.08,0);}
  if(s.bag==='backpack'){A(g.box,s.bagC,0,1.17,-rAt(1.17)*0.74-0.075,0.28*w,0.36,0.14);if(hi)for(const sg of[-1,1])A.seg(g,[sg*0.1,1.0,-0.1],[sg*0.1,1.42,-0.02],0.015,0.015,s.bagC);}
  if(s.bag==='handbag'){A(g.box,s.bagC,-(sx+0.07),0.98,0.03,0.07,0.2,0.24,0,Math.PI/2,0);A.seg(g,[-(sx-0.04),1.42,0],[-(sx+0.07),1.08,0.03],0.008,0.008,s.bagC);}
  /* arms */
  for(const sg of[-1,1]){A.set(sg<0?3:4,[sg*sx*0.95,1.4,0]);
    const S=[sg*sx,1.39,0],cuff=s.glove||s.skin;let E,H;
    if(sg>0&&s.phone){A.set(0,[0,0,0]);E=[sg*sx*0.85,1.27,0.2];H=[0.1,1.5,0.34];}
    else if(sg>0&&s.mug){E=[sg*(sx+0.01),1.12,0.04];H=[sg*sx*0.62,1.17,0.25];}
    else{E=[sg*(sx+0.022),1.1,0.012];H=[sg*(sx+0.012),0.82,0.05];}
    if(hi)A(g.sml,s.coatC,S[0],S[1],S[2],0.064*w,0.064,0.064*w);
    A.seg(g,S,E,0.06*w,0.052*w,s.coatC);
    const Hc=[E[0]+(H[0]-E[0])*0.86,E[1]+(H[1]-E[1])*0.86,E[2]+(H[2]-E[2])*0.86];
    A.seg(g,E,Hc,0.052*w,0.045*w,s.coatC);
    A(g.sml,cuff,H[0],H[1],H[2],0.042,0.054,0.032);
    if(hi)A(g.sml,cuff,H[0]-sg*0.026,H[1]+0.012,H[2]+0.02,0.014,0.022,0.014);
    if(sg>0&&s.phone)A(g.box,0x1a1a1a,H[0],H[1]+0.045,H[2]+0.02,0.075,0.15,0.012,-0.35,0,0,0);
    if(sg>0&&s.mug){A(g.cyl(0.88),s.mugC,H[0]-0.01,H[1]+0.04,H[2]+0.035,0.034,0.085,0.034);if(hi)A(g.ring,s.mugC,H[0]+0.03,H[1]+0.04,H[2]+0.035,0.022,0.025,0.25,0,Math.PI/2,0);}}
  /* head */
  A.set(5,[0,1.5,0]);
  const hy=1.635+(hs-1)*0.1,S2=v=>v*hs;
  A(g.sph,s.skin,0,hy,0,S2(0.098),S2(0.118),S2(0.108));
  A(g.sph,s.skin,0,hy-S2(0.055),S2(0.022),S2(0.074),S2(0.06),S2(0.08));
  if(hi)for(const sg of[-1,1])A(g.sml,tint(s.skin,0.94),sg*S2(0.097),hy,-0.005,S2(0.016),S2(0.03),S2(0.012));
  A(g.sml,tint(s.skin,0.97,0.025),0,hy-S2(0.006),S2(0.1),S2(0.013),S2(0.024),S2(0.017),-0.25);
  for(const sg of[-1,1]){
    if(hi){A(g.sml,0xeeeae4,sg*S2(0.034),hy+S2(0.022),S2(0.088),S2(0.014),S2(0.012),S2(0.008),0,0,0,0);A(g.sml,s.eye,sg*S2(0.034),hy+S2(0.022),S2(0.095),S2(0.0075),S2(0.0075),S2(0.004),0,0,0,0);
      A(g.box,s.hair,sg*S2(0.035),hy+S2(0.046),S2(0.097),S2(0.032),S2(0.007),S2(0.01),0,0,-sg*0.12,0);
      A(g.sml,tint(s.skin,0.99,0.035),sg*S2(0.048),hy-S2(0.014),S2(0.088),S2(0.017),S2(0.012),S2(0.006),0,0,0,0);}
  }
  if(hi)A(g.box,tint(s.skin,0.78,0.06),0,hy-S2(0.046),S2(0.097),S2(0.034),S2(0.007),S2(0.008),0,0,0,0);
  if(s.beard){A(g.sph,s.hair,0,hy-S2(0.066),S2(0.03),S2(0.078),S2(0.066),S2(0.07));if(hi)A(g.box,s.hair,0,hy-S2(0.033),S2(0.1),S2(0.05),S2(0.012),S2(0.016));}
  if(s.glasses&&hi){for(const sg of[-1,1])A(g.ring,0x1a1a1a,sg*S2(0.035),hy+S2(0.02),S2(0.104),S2(0.021),S2(0.016),S2(0.1),0,0,0,0);A(g.box,0x1a1a1a,0,hy+S2(0.022),S2(0.106),S2(0.02),S2(0.004),S2(0.004),0,0,0,0);}
  /* hair: the cap goes under a hat, longer hair stays visible */
  A.to(capP);A.set(5,[0,1.5,0]);
  if(s.hairStyle==='bald')A(g.cap,s.hair,0,hy-0.01,-0.004,S2(0.101),S2(0.1),S2(0.111),-1.8);
  else A(g.cap,s.hair,0,hy+S2(0.012),-0.008,S2(0.104),S2(s.hairStyle==='crop'?0.106:0.113),S2(0.117),-0.25);
  A.to(base);
  if(s.hairStyle==='long'&&s.hat!=='hood'){A(g.sph,s.hair,0,hy-S2(0.1),-S2(0.065),S2(0.1),S2(0.19),S2(0.05));for(const sg of[-1,1])A(g.sml,s.hair,sg*S2(0.085),hy-S2(0.06),-0.01,S2(0.03),S2(0.13),S2(0.05));}
  if(s.hairStyle==='bob'&&s.hat!=='hood')A(g.sph,s.hair,0,hy-S2(0.03),-S2(0.015),S2(0.113),S2(0.09),S2(0.112));
  if(s.hairStyle==='pony'&&s.hat!=='hood'){A(g.sml,s.hair,0,hy+S2(0.02),-S2(0.112),S2(0.035));A(g.cone,s.hair,0,hy-S2(0.07),-S2(0.135),S2(0.032),S2(0.17),S2(0.032),Math.PI+0.3);}
  if(s.hairStyle==='bun'&&(s.hat==='none'||s.hat==='earmuff'))A(g.sml,s.hair,0,hy+S2(0.095),-S2(0.07),S2(0.046));
  /* hats */
  A.to(hatP);A.set(5,[0,1.5,0]);
  if(s.hat==='beanie'){A(g.half,s.hatC,0,hy+S2(0.022),-0.004,S2(0.112),S2(0.135),S2(0.121),-0.12);A(g.cyl(1),tint(s.hatC,0.85),0,hy+S2(0.032),-0.004,S2(0.116),S2(0.05),S2(0.125),-0.12);
    if(s.pom)A(g.sml,Math.random()<0.5?0xeeeeea:tint(s.hatC,1.15),0,hy+S2(0.158),-S2(0.026),S2(0.042));}
  else if(s.hat==='fur'){A(g.cyl(0.96),s.furC,0,hy+S2(0.07),-0.004,S2(0.125),S2(0.105),S2(0.132));A(g.half,tint(s.furC,0.9),0,hy+S2(0.12),-0.004,S2(0.118),S2(0.045),S2(0.125));
    for(const sg of[-1,1])A(g.box,s.furC,sg*S2(0.112),hy-S2(0.012),-0.004,S2(0.03),S2(0.095),S2(0.075));}
  else if(s.hat==='hood'){A(g.hood,s.coatC,0,hy+S2(0.01),-S2(0.012),S2(0.142),S2(0.158),S2(0.146));
    if(s.trim)A(g.trim,s.trim,0,hy-S2(0.005),S2(0.092),S2(0.104),S2(0.124),S2(0.25),0,0,0,0.08);}
  else if(s.hat==='trachten'){A(g.cyl(1),0x2f3a2c,0,hy+S2(0.088),0,S2(0.2),S2(0.012),S2(0.18));A(g.cyl(1.15),0x2f3a2c,0,hy+S2(0.15),0,S2(0.095),S2(0.12),S2(0.085));
    A(g.cyl(1),0x1a1a14,0,hy+S2(0.1),0,S2(0.11),S2(0.022),S2(0.1));if(hi)A(g.cone,0x9a948a,S2(0.08),hy+S2(0.17),-S2(0.04),S2(0.02),S2(0.1),S2(0.02),0,0,-0.4);}
  else if(s.hat==='earmuff'){A(g.arc,0x1a1a1a,0,hy,0,S2(0.108),S2(0.13),1.5);for(const sg of[-1,1])A(g.sml,s.hatC,sg*S2(0.104),hy,0,S2(0.03),S2(0.042),S2(0.038));}
  const covered=s.hat==='beanie'||s.hat==='fur'||s.hat==='hood'||s.hat==='trachten';
  const geo=mergeP(covered?base.concat(hatP):base.concat(capP,hatP));
  if(hi&&s.kid&&(s.hat==='beanie'||s.hat==='fur')){geo.userData.nohat=mergeP(base.concat(capP));geo.userData.full=mergeP(base.concat(hatP));
    const hg=mergeP(hatP);hg.translate(0,-hy,0);geo.userData.hatGeo=hg;}
  return geo;}
function buildPerson(t){return buildPersonGeo(personSpec(t),true);}
/* limbs move in the vertex shader: legs and arms swing when walking, hands go to the face when scared, arms up to cheer or taunt, the head looks around */
function animMat(m){m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute float aPart;attribute vec3 aPiv;
#ifdef USE_INSTANCING
attribute vec4 animA;attribute vec4 animB;
#endif
vec3 kRX(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
vec3 kRY(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
vec3 kRZ(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
vec3 kPose(vec3 v,bool isN){
#ifdef USE_INSTANCING
  float ph=animA.x,wk=animA.y,sc=animA.z,ch=animA.w,ta=animB.x,hd=animB.y,br=animB.z;
  vec3 p=isN?v:v-aPiv;
  if(aPart>0.5&&aPart<2.5){float sg=aPart<1.5?1.0:-1.0;p=kRX(p,sin(ph)*0.62*wk*sg);}
  else if(aPart>2.5&&aPart<4.5){float L=aPart<3.5?1.0:0.0,sg=L>0.5?1.0:-1.0;
    float rz=sg*0.42*sc;
    rz+=L>0.5?-(2.35+sin(br*5.0)*0.35)*ta:(2.35+sin(br*5.0+1.3)*0.35)*ta;
    rz+=L>0.5?0.0:(2.5+sin(br*4.0)*0.35)*ch*(1.0-ta);
    float ax=-sg*sin(ph)*0.5*wk+sin(br+sg)*0.035-2.0*sc*(1.0-ta);
    p=kRX(kRZ(p,rz),ax);}
  else if(aPart>4.5){p=kRX(kRY(p,hd),-0.28*sc+sin(br*0.5)*0.03-0.18*ta);}
  return isN?p:p+aPiv;
#else
  return v;
#endif
}`);
  sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=kPose(objectNormal,true);');
  sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=kPose(transformed,false);');};
  m.customProgramCacheKey=()=>'krampus-people';return m;}
const VARS={kind:10,tiener:8,toerist:8,oudere:12};
const variants=[];for(const t in VARS)for(let i=0;i<VARS[t];i++){const s=personSpec(t);variants.push({type:t,spec:s,geo:buildPersonGeo(s,true),lo:buildPersonGeo(s,false),people:[]});}
const personMat=animMat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.88,metalness:0}));
const HIMAX=TOUCH?160:320,HID=TOUCH?16:25,PFAR=58;
function mkPeopleIM(geo,n){geo.setAttribute('animA',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));geo.setAttribute('animB',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));
  const im=new THREE.InstancedMesh(geo,personMat,n);im.frustumCulled=false;for(let i=0;i<n;i++)im.setColorAt(i,WHITE);im.count=0;scene.add(im);im.cap=n;return im;}

const ZONE={kind:[22,78],tiener:[40,101],toerist:[30,85],oudere:[18,90]};
const WEIGHT={kind:1,tiener:0.6,toerist:0.8,oudere:1.2};
const MC=[new THREE.Color(0x6d7f99),new THREE.Color(0xffc23d),new THREE.Color(0xff3b2f),new THREE.Color(0xb36bff)];
const people=[];
function addPerson(type,x,z,side,extra){
  const vs=variants.filter(v=>v.type===type),v=pick(vs);
  const sc=type==='kind'?0.6:type==='tiener'?R(0.95,1.0):R(0.97,1.06);
  const p=Object.assign({type,side,bx:x,bz:z,x,z,fear:0,cool:0,state:0,taunt:false,group:-1,chased:false,caught:false,ret:false,flee:0,sc,ph:R(0,6),yaw:-side*Math.PI/2,v,slot:v.people.length,laughT:R(3,8),runPh:R(0,6),
    aW:0,aS:0,aC:0,aT:0,aH:0,cheerP:Math.random(),col:null,m16:new Float32Array(16)},extra||{});
  v.people.push(p);people.push(p);return p;}
const mid=k=>(SEGS[k].z0+SEGS[k].z1)/2;
const TAUNT=[{z:mid(1),side:-1},{z:SEGS[2].z1+12,side:1},{z:mid(3),side:-1},{z:mid(4),side:1}];
/* ---------- PA-Säulen: Traversen mit Lautsprecherboxen an da Strecke (fictie) ---------- */
const PILLARS=[];{let side=1;for(let z=ZSTART-14;z>ZEND+6;z-=52){let ok=false;
  for(const dz of[0,4,-4,8,-8]){const zz=z+dz,s=segAt(zz),x=side*(s.hw+1.35);W(x,zz,_w2);if(clearOfRoute(_w2.x,_w2.z,Math.abs(x))){PILLARS.push({x,z:zz,side,wx:_w2.x,wy:_w2.y+3.7,wz:_w2.z});ok=true;break;}}
  side=-side;}}
function buildPillar(){const parts=[],a=partAdder(parts),T=0x4a4e54,BK=0x121212;
  a(new THREE.BoxGeometry(0.9,0.1,0.9),0x26282b,0,0.05,0);
  for(const [x,z] of[[-0.14,-0.14],[0.14,-0.14],[0.14,0.14],[-0.14,0.14]])a(new THREE.CylinderGeometry(0.022,0.022,3.2,6),T,x,1.7,z);
  const C4=[[-0.14,-0.14],[0.14,-0.14],[0.14,0.14],[-0.14,0.14]],rod=new THREE.CylinderGeometry(0.01,0.01,1,4),up=new THREE.Vector3(0,1,0),dv=new THREE.Vector3();
  for(let y=0.15,k=0;y<3.15;y+=0.45,k++)for(let i=0;i<4;i++){const p0=C4[i],p1=C4[(i+1)%4],lo=k%2?p1:p0,hi2=k%2?p0:p1;
    const ex=hi2[0]-lo[0],ez=hi2[1]-lo[1],L=Math.hypot(ex,0.45,ez);dv.set(ex/L,0.45/L,ez/L);dummy.position.set((lo[0]+hi2[0])/2,y+0.225,(lo[1]+hi2[1])/2);
    dummy.quaternion.setFromUnitVectors(up,dv);dummy.scale.set(1,L,1);dummy.updateMatrix();parts.push({geo:rod,c:T,m:dummy.matrix.clone(),jit:0.03});}
  a(new THREE.BoxGeometry(0.4,0.06,0.4),T,0,3.3,0);
  a(new THREE.CylinderGeometry(0.012,0.012,3.2,4),0x0a0a0a,0.05,1.7,-0.17);
  const box=(y,tilt)=>{a(new THREE.BoxGeometry(0.66,0.6,0.5),BK,0,y,0,tilt);
    const fz=Math.cos(tilt)*0.26,fy=-Math.sin(tilt)*0.26;
    a(new THREE.CylinderGeometry(0.22,0.22,0.02,18),0x262626,0,y-0.06+fy,fz-0.01,Math.PI/2+tilt);
    a(new THREE.CylinderGeometry(0.17,0.2,0.03,18),0x1a1a1a,0,y-0.06+fy,fz+0.005,Math.PI/2+tilt);
    a(new THREE.SphereGeometry(0.055,10,6),0x333333,0,y-0.06+fy,fz+0.02,tilt,0,0,1,1,0.5);
    a(new THREE.BoxGeometry(0.3,0.1,0.04),0x2a2a2a,0,y+0.2+fy*0.4,fz+0.005,tilt);
    a(new THREE.SphereGeometry(0.012,6,4),0x30ff60,0.26,y-0.24+fy,fz+0.01,0,0,0,1,1,1,0);};
  box(3.68,0.1);box(4.3,0.2);
  return merge(parts);}
const pillarIM=new THREE.InstancedMesh(buildPillar(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.55,metalness:0.35}),Math.max(1,PILLARS.length));
{const o=new THREE.Object3D();PILLARS.forEach((pl,i)=>{place(o,pl.x,pl.z,0,-pl.side*Math.PI/2);o.updateMatrix();pillarIM.setMatrixAt(i,o.matrix);});pillarIM.count=PILLARS.length;scene.add(pillarIM);}
for(const s of SEGS)for(const side of[-1,1]){
  const step=1.05/Math.max(s.dens,0.2);
  for(let z=s.z0-1.2;z>s.z1+1;z-=step*R(0.85,1.15)){
    const rows=[[0.55,1],[1.35,s.dens>=0.8?(TOUCH?0.65:0.85):0.3],[2.15,s.dens>=0.8?(TOUCH?0.3:0.55):0.1]];
    rows.forEach(([off,prob],ri)=>{if(Math.random()>prob)return;if(ri===0&&TAUNT.some(t=>t.side===side&&Math.abs(t.z-z)<2.6))return;
      const u=side*(s.hw+off),zz=z+R(-0.35,0.35);if(PILLARS.some(pl=>pl.side===side&&Math.abs(pl.z-zz)<1.1&&Math.abs(Math.abs(pl.x)-Math.abs(u))<0.95))return;W(u,zz,_w2);if(!clearOfRoute(_w2.x,_w2.z,Math.abs(u)))return;const r=Math.random();
      addPerson(ri===0?(r<0.35?'kind':r<0.55?'toerist':r<0.8?'tiener':'oudere'):(r<0.4?'oudere':r<0.7?'toerist':'tiener'),u,zz,side);});
  }}
TAUNT.forEach((t,gi)=>{const s=segAt(t.z);for(let i=0;i<3;i++)addPerson('tiener',t.side*(s.hw+0.55+(i===1?0.45:0)),t.z-1+i,t.side,{taunt:true,group:gi});});
for(const v of variants){const n=Math.max(1,v.people.length);v.im=mkPeopleIM(v.geo,Math.min(n,HIMAX));v.imLo=mkPeopleIM(v.lo,n);}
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
  const g=new THREE.Group(),fur=LB(furC);g.userData.prop=prop||null;g.userData.lod=!!lod;g.userData.bt=(()=>{const r=Math.random();return r<0.38?'big':r<0.72?'ream':'rollen';})();g.userData.rn=2+Math.floor(Math.random()*3);g.userData.rv=Math.floor(Math.random()*4);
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

/* ---------- Glocken-Ream: 15 Ösen, 8 Glockenarten (Modelle + Katalog aus krampus-riem.js) ---------- */
let RIEM=null;const CAT={};
const RUMPI_KG=4.5;
/* Perchten-/Säumerrollen: 2–4 Stahlkugeln mit Eisenkugel drin, auf einem Lederblatt unter da Ream (Modell aus rollen.js) */
const ROLLE_KG=1.5,ROL_POSES={"2": [[-0.09795,0.845,-0.33189,0,0.99456,0,-0.10414],[0.09795,0.845,-0.33189,0,0.99456,0,0.10414]], "3": [[-0.16915,0.845,-0.30861,0,0.98242,0,-0.18671],[0,0.845,-0.34301,0,1,0,0],[0.16915,0.845,-0.30861,0,0.98242,0,0.18671]], "4": [[-0.23361,0.845,-0.2735,0,0.96197,0,-0.27316],[-0.08315,0.845,-0.33504,0,0.99612,0,-0.08796],[0.08315,0.845,-0.33504,0,0.99612,0,0.08796],[0.23361,0.845,-0.2735,0,0.96197,0,0.27316]]};
const ROL={geo:null,mR:new THREE.MeshPhongMaterial({vertexColors:true,shininess:60,specular:0x6a5a3a,emissive:0x0e0a04}),mB:new THREE.MeshLambertMaterial({vertexColors:true})};
function loadRollen(){return fetch('rollen.js').then(r=>{if(!r.ok)throw new Error(r.status);return r.text();}).then(t=>{ROL.geo=parseTrak(t);
  for(const g of allK)if(g.userData.bt==='rollen'&&(KM||KL))dress(g);}).catch(()=>{});}
function kgOf(u){return u.bt==='ream'?beltKg(u.belt):u.bt==='rollen'?ROLLE_KG*(u.rn||3)+0.6:RUMPI_KG;}
const GVOL={froschmaul_s:0.55,froschmaul_m:0.65,froschmaul_l:0.8,eisenschelle:0.7,gegoten_glocke:0.75,schafglocke:0.5,rolle:0.6,balken_kort:1.0};
function beltKg(belt){return (belt||[]).reduce((a,e)=>a+(CAT[e.id]?CAT[e.id].gewicht_kg:0),0);}
function beltValid(belt){const used=new Array(16).fill(false);for(const e of belt){const c=CAT[e.id];if(!c)return false;for(let k=0;k<c.slots;k++){const s=e.start+k;if(s<1||s>15||used[s])return false;used[s]=true;}}return belt.length<=15;}
function randomBelt(){const out=[];let s=1;while(s<=15){if(Math.random()<0.35){s++;continue;}
  const ids=Object.keys(CAT),big=ids.filter(i=>CAT[i].slots===3),small=ids.filter(i=>CAT[i].slots===1);
  const id=(Math.random()<0.18&&s<=13)?pick(big):pick(small);out.push({start:s,id,r:R(0.95,1.06)});s+=CAT[id].slots;}
  return out;}
function parseRiem(txt){
  const bs=atob(txt.slice(txt.indexOf('"')+1,txt.lastIndexOf('"')));const u8=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)u8[i]=bs.charCodeAt(i);const buf=u8.buffer;
  const dv=new DataView(buf),hl=dv.getUint32(4,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,hl))),base=8+hl;
  const fix=o=>({v:o.v,t:o.t,pos:base+o.pos,nrm:base+o.nrm,col:base+o.col,idx:base+o.idx});const geo={};
  for(const k in H)if(H[k]&&H[k].pos!==undefined)geo[k]=geoFrom(buf,fix(H[k]));
  for(const c of H.catalog)CAT[c.id]=c;
  return {geo,slots:H.slots,catalog:H.catalog,presets:H.presets,mReam:new THREE.MeshLambertMaterial({vertexColors:true}),
    mBell:new THREE.MeshPhongMaterial({vertexColors:true,shininess:55,specular:0x5a4a30,emissive:0x0e0a04})};}
/* ---------- the real Krampus model ---------- */
const JNT=[[0,.92,0],[0,1.15,0],[0,1.38,0],[0,1.6,.02],[.33,1.38,0],[.42,1.08,.04],[-.33,1.38,0],[-.42,1.08,.04],[.13,.88,.02],[.16,.48,.05],[-.13,.88,.02],[-.16,.48,.05]];
const PAR=[-1,0,1,2,2,4,2,6,0,8,0,10];
function dress(g){
  const MD=g.userData.lod?(KL||KM):(KM||KL);if(!MD)return;
  while(g.children.length)g.remove(g.children[0]);
  const w=new THREE.Group();w.rotation.y=Math.PI;g.add(w);
  const bones=JNT.map((j,i)=>{const b=new THREE.Bone(),p=PAR[i]<0?[0,0,0]:JNT[PAR[i]];b.position.set(j[0]-p[0],j[1]-p[1],j[2]-p[2]);return b;});
  bones.forEach((b,i)=>{if(PAR[i]>=0)bones[PAR[i]].add(b);});bones[0].updateMatrixWorld(true);
  const skel=new THREE.Skeleton(bones);
  const FD=g.userData.lod?(FELL.lod||FELL.full):(FELL.full||FELL.lod),fur=furOf(g);
  if(FD){const fm=fellMats(fur),sk=(geo,mat)=>{const m=new THREE.SkinnedMesh(geo,mat);m.frustumCulled=false;return m;};
    const mesh=sk(FD.unter,fm.u);mesh.add(bones[0]);mesh.bind(skel,new THREE.Matrix4());w.add(mesh);
    for(const [geo,mat] of [[FD.fell,fm.c],[FD.rest,MD.mMain]]){const m=sk(geo,mat);m.bind(skel,new THREE.Matrix4());w.add(m);}}
  else{const mesh=new THREE.SkinnedMesh(MD.main,MD.mMain);mesh.add(bones[0]);mesh.bind(skel,new THREE.Matrix4());mesh.frustumCulled=false;w.add(mesh);}
  g.userData.jaw=null;const MK=maskFor(g);
  if(MK&&MK.rigid){const mm=new THREE.Mesh(MK.main,MK.mat);mm.position.set(-JNT[3][0],-JNT[3][1],-JNT[3][2]);bones[3].add(mm);
    const H=hoodFor(g.userData.lod,FD?fur:(MK.fell&&MK.fell.hood));if(H){const hm=new THREE.SkinnedMesh(H,MD.mMain);hm.bind(skel,new THREE.Matrix4());hm.frustumCulled=false;w.add(hm);}
    if(MK.eyes){const e=new THREE.Mesh(MK.eyes,perchtEye);e.position.set(-JNT[3][0],-JNT[3][1],-JNT[3][2]);bones[3].add(e);}
    if(MK.jaw){const jp=new THREE.Group();jp.position.set(MK.hinge[0]-JNT[3][0],MK.hinge[1]-JNT[3][1],MK.hinge[2]-JNT[3][2]);bones[3].add(jp);
      const jm=new THREE.Mesh(MK.jaw,MK.mat);jm.position.set(-MK.hinge[0],-MK.hinge[1],-MK.hinge[2]);jp.add(jm);g.userData.jaw=jp;}}
  else if(MK){const mm=new THREE.SkinnedMesh(FD?maskFurGeo(MK,fur):MK.main,MD.mMain);mm.bind(skel,new THREE.Matrix4());mm.frustumCulled=false;w.add(mm);
    const eyes=new THREE.Mesh(MK.eyes,MD.mEyes);eyes.position.set(-JNT[3][0],-JNT[3][1],-JNT[3][2]);bones[3].add(eyes);}
  g.userData.dressedMask=MK?g.userData.mask:null;
  const own=g.userData.bt==='ream'&&RIEM;const rol=g.userData.bt==='rollen'&&ROL.geo;const small=!own&&!rol&&g.userData.bt==='small'&&MD.schellen;
  let piv=null;g.userData.bells=null;
  if(own&&!g.userData.belt)g.userData.belt=randomBelt();
  if(own){const lod=g.userData.lod,rm=new THREE.Mesh(lod?RIEM.geo.ream_lod:RIEM.geo.ream,RIEM.mReam);rm.position.set(-JNT[0][0],-JNT[0][1],-JNT[0][2]);bones[0].add(rm);
    const bl=[];
    for(const e of g.userData.belt||[]){const c=CAT[e.id];if(!c)continue;const s=RIEM.slots[e.start-1+Math.floor(c.slots/2)];if(!s)continue;
      const p=new THREE.Group();p.position.set(s.p[0]-JNT[0][0],s.p[1]-JNT[0][1],s.p[2]-JNT[0][2]);p.quaternion.set(s.q[0],s.q[1],s.q[2],s.q[3]);bones[0].add(p);
      const sw=new THREE.Group();p.add(sw);sw.add(new THREE.Mesh(lod?RIEM.geo[e.id+'_lod']:RIEM.geo[e.id],RIEM.mBell));
      bl.push({sw,ph:R(0,6),amp:c.slots>1?0.3:0.55});}
    g.userData.bells=bl;g.userData.swing=0;}
  else if(rol){const lod=g.userData.lod,sf=lod?'_lod':'',n=Math.max(2,Math.min(4,g.userData.rn||3)),J0=JNT[0];
    const ream=MD.reamB||MD.reamA;if(ream){const rm=new THREE.Mesh(ream,MD.mReam);rm.position.set(-J0[0],-J0[1],-J0[2]);bones[0].add(rm);}
    const bd=new THREE.Mesh(ROL.geo['blad'+n+sf]||ROL.geo['blad'+n],ROL.mB);bd.position.set(-J0[0],-J0[1],-J0[2]);bones[0].add(bd);
    const bl=[];for(const q of ROL_POSES[n]){const p=new THREE.Group();p.position.set(q[0]-J0[0],q[1]-J0[1],q[2]-J0[2]);p.quaternion.set(q[3],q[4],q[5],q[6]);bones[0].add(p);
      const sw=new THREE.Group();p.add(sw);sw.add(new THREE.Mesh(ROL.geo['rolle'+sf]||ROL.geo.rolle,ROL.mR));bl.push({sw,ph:R(0,6),amp:0.16});}
    g.userData.bells=bl;g.userData.swing=0;}
  else{const ream=small?MD.reamB:MD.reamA;if(ream){const rm=new THREE.Mesh(ream,MD.mReam);rm.position.set(-JNT[0][0],-JNT[0][1],-JNT[0][2]);bones[0].add(rm);}}
  if(own||rol){}
  else if(small){piv=new THREE.Group();piv.position.set(0,0.94-JNT[0][1],-0.2);bones[0].add(piv);
    const sm=new THREE.Mesh(MD.schellen,MD.mBell);sm.position.set(0,-0.94,0.2);piv.add(sm);g.userData.swing=0.18;}
  else{piv=new THREE.Group();piv.position.set(0,0.9-JNT[0][1],-0.26);bones[0].add(piv);
    const b=new THREE.Mesh(MD.bell,MD.mBell);b.position.set(0,-0.9,0.26);piv.add(b);g.userData.swing=1;}
  const tip=new THREE.Object3D();tip.position.set(-0.52-JNT[7][0],1.45-JNT[7][1],0.55-JNT[7][2]);bones[7].add(tip);
  g.userData.bell=piv;g.userData.tip=tip;g.userData.propG=null;
  g.userData.bellsNear=true;g.userData.rig={b:bones,ph:0,ph0:R(0,6),A:0,air:0,roar:-1,mep:-1,give:-1,mepLow:false,carry:false};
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
  return {main:geoFrom(buf,fix(H.main)),eyes:H.eyes&&geoFrom(buf,fix(H.eyes)),bell:H.bell&&geoFrom(buf,fix(H.bell)),
    reamA:H.reamA&&geoFrom(buf,fix(H.reamA)),reamB:H.reamB&&geoFrom(buf,fix(H.reamB)),schellen:H.schellen&&geoFrom(buf,fix(H.schellen)),
    mReam:new THREE.MeshLambertMaterial({vertexColors:true}),
    mMain:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,skinning:true}),
    mEyes:new THREE.MeshBasicMaterial({color:0xffa020}),
    mBell:new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:60,specular:0x6a5a3a,emissive:0x120d05})};}
/* masks: one file per mask (full + light), loaded when a Pass needs it */
const MASKS={},maskLoading={};
const MASKNAMES={v3e:'Da Rotbraune',alte:'Der Alte',bergbock:'Der Bergbock',schiache:'Der Schiache',schone:'Der Schöne',schreier:'Der Schreier'};
/* Schiachperchten-Larven (percht-*.js): breiter, mehr Hörner, Kiefer zum Aufklappen; starr am Kopf, mit da Fellhauben vom Rotbraunen */
const PERCHT={p_vierhorn:{hood:'weiss'},p_vogel:{hood:'ziege'},p_gastein:{hood:'schwarz'}},PERCHT_HINGE=[0,1.695,-0.005];
Object.assign(MASKNAMES,{p_vierhorn:'Der Vierhörnige',p_vogel:'Der Vogelteifl',p_gastein:'Der Gasteiner'});
const perchtMat=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:14,specular:0x1c1a18}),perchtEye=new THREE.MeshBasicMaterial({vertexColors:true});
function maskFor(g){const id=g.userData.mask;if(!id)return null;const want=g.userData.lod?id+'-lod':id,other=g.userData.lod?id:id+'-lod';return MASKS[want]||MASKS[other]||null;}
/* eigene Larven aus da Schnitzwerkstatt (schnitz.html): im Browser gespeichert (IndexedDB), starr am Kopf, mit da Fellhauben vom Rotbraunen */
const isOwnMask=id=>typeof id==='string'&&id.startsWith('eigen-');
function larvenDB(){return new Promise((res,rej)=>{const r=indexedDB.open('krampus-larven',1);r.onupgradeneeded=()=>r.result.createObjectStore('larven',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function larvenGet(fn){return larvenDB().then(db=>new Promise((res,rej)=>{const q=fn(db.transaction('larven').objectStore('larven'));q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);}));}
const ownMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
function ownGeo(m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.pos,3));
  g.setAttribute('normal',new THREE.BufferAttribute(m.nrm,3,true));g.setAttribute('color',new THREE.BufferAttribute(m.col,3,true));
  g.setIndex(new THREE.BufferAttribute(m.idx,1));g.computeBoundingSphere();return g;}
/* Fellhauben-Farben aus da Schnitzwerkstatt (gleiche Liste wie in schnitz.html) */
const FURCOL={schwarz:0x1e1a18,dunkel:0x3a2a20,ziege:0x5a4330,grau:0x6e6a66,weiss:0xd8d2c6};
/* Krampusfell (krampus-fell.js): Haarkarten mit Haar-Textur über a Unterfell, Farbe kommt vom Material.
   Die eigene Pass trägt die Farb, de du wählst; Hörndlpass und Bergteifl ham a eigene. */
FURCOL.rotbraun=0x4e2618;
const FELLNAMES={schwarz:'Schwarz',dunkel:'Dunkelbraun',ziege:'Goaßbraun',rotbraun:'Rotbraun',grau:'Grau',weiss:'Schafweiß'};
const FURPASS={own:'ziege',T2:'schwarz',T3:'grau'};
const FELL={full:null,lod:null,tex:null,mats:{},masks:{}};
function furOf(g){return FURPASS[passOf(g)]||FURPASS.own;}
function parseFell(txt){
  const bs=atob(txt.slice(txt.indexOf('"')+1,txt.lastIndexOf('"')));const u8=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)u8[i]=bs.charCodeAt(i);const buf=u8.buffer;
  const dv=new DataView(buf),hl=dv.getUint32(4,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,hl))),base=8+hl,geo={};
  for(const k in H){const o=H[k],g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(buf,base+o.pos,o.v*3),3));
    g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(buf,base+o.nrm,o.v*3),3,true));
    g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(buf,base+o.col,o.v*3),3,true));
    g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(buf,base+o.si,o.v*4),4));
    g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(buf,base+o.sw,o.v*4),4,true));
    if(o.uv!==undefined)g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(buf,base+o.uv,o.v*2),2,true));
    g.setIndex(new THREE.BufferAttribute(o.i16?new Uint16Array(buf,base+o.idx,o.t*3):new Uint32Array(buf,base+o.idx,o.t*3),1));
    g.computeBoundingSphere();geo[k]=g;}
  return geo;}
function fellMats(key){if(FELL.mats[key])return FELL.mats[key];
  if(!FELL.tex){FELL.tex=new THREE.TextureLoader().load('img/fell-haar.png');FELL.tex.anisotropy=4;}
  const c=new THREE.Color(FURCOL[key]!==undefined?FURCOL[key]:FURCOL.ziege),cu=c.clone().multiplyScalar(0.85);
  const m={c:new THREE.MeshLambertMaterial({map:FELL.tex,color:c.clone().multiplyScalar(1.9),vertexColors:true,alphaTest:0.45,side:THREE.DoubleSide,skinning:true}),
           u:new THREE.MeshLambertMaterial({color:cu.multiplyScalar(1.6),vertexColors:true,skinning:true})};
  return FELL.mats[key]=m;}
/* Fellhaube einer geschnitzten (gskinnten) Larve in da Fellfarb umfärben; da Bart vorn bleibt */
function maskFurGeo(MK,fur){const key=fur;MK.furs=MK.furs||{};if(MK.furs[key])return MK.furs[key];const c=FURCOL[fur];if(c===undefined)return MK.main;
  const src=MK.main,p=src.attributes.position.array,col=src.attributes.color.array,n=col.length/3;
  const ok=v=>p[v*3+1]<1.88&&(p[v*3+2]<-0.06||(p[v*3+1]<1.42&&p[v*3+2]<0.06));let sum=0,cnt=0;
  for(let v=0;v<n;v++)if(ok(v)){sum+=col[v*3]+col[v*3+1]+col[v*3+2];cnt+=3;}
  const avg=sum/Math.max(1,cnt)||1,out=new Uint8Array(col),br=[(c>>16)&255,(c>>8)&255,c&255];
  for(let v=0;v<n;v++)if(ok(v)){const l=(col[v*3]+col[v*3+1]+col[v*3+2])/3/avg;for(let a=0;a<3;a++)out[v*3+a]=Math.min(255,Math.round(br[a]*l));}
  const h=new THREE.BufferGeometry();for(const k in src.attributes)h.setAttribute(k,src.attributes[k]);
  h.setAttribute('color',new THREE.BufferAttribute(out,3,true));h.setIndex(src.index);h.boundingSphere=src.boundingSphere;return MK.furs[key]=h;}
function loadFell(){const get=f=>fetch(f).then(r=>{if(!r.ok)throw new Error(r.status);return r.text();}).then(parseFell);
  get('krampus-fell-lod.js').then(g=>{FELL.lod=g;for(const k of allK)if(KM||KL)dress(k);}).catch(()=>{});
  if(!TOUCH)get('krampus-fell.js').then(g=>{FELL.full=g;for(const k of allK)if(!k.userData.lod&&(KM||KL))dress(k);}).catch(()=>{});}
function setPlayerFur(key){if(FURCOL[key]===undefined)return;FURPASS.own=key;try{localStorage.setItem('krampus-fell',key);}catch(e){}
  for(const b of document.querySelectorAll('.fellrow button'))b.setAttribute('aria-pressed',b.dataset.fur===key?'true':'false');
  const t=$('fellinfo');if(t)t.textContent=FELLNAMES[key]+' – so tragt’s de ganze eigene Pass. Hörndlpass: '+FELLNAMES[FURPASS.T2]+', Bergteifl: '+FELLNAMES[FURPASS.T3]+'.';
  for(const g of allK)if(passOf(g)==='own'&&(KM||KL))dress(g);}
function hoodFor(lod,fur){const src=MASKS[lod?'v3e-lod':'v3e']||MASKS[lod?'v3e':'v3e-lod'];if(!src)return null;
  if(!src.hood){const p=src.main.attributes.position.array,ix=src.main.index.array,keep=[];
    const ok=v=>p[v*3+1]<1.88&&(p[v*3+2]<-0.06||p[v*3+1]<1.42);
    for(let i=0;i<ix.length;i+=3)if(ok(ix[i])&&ok(ix[i+1])&&ok(ix[i+2]))keep.push(ix[i],ix[i+1],ix[i+2]);
    const h=new THREE.BufferGeometry();for(const k in src.main.attributes)h.setAttribute(k,src.main.attributes[k]);
    h.setIndex(new THREE.BufferAttribute(new Uint32Array(keep),1));h.computeBoundingSphere();src.hood=h;src.hoodKeep=keep;src.hoods={};}
  const c=FURCOL[fur];if(c===undefined)return src.hood;
  if(!src.hoods[fur]){const col=src.main.attributes.color.array;let sum=0,n=0;
    for(const v of src.hoodKeep){sum+=col[v*3]+col[v*3+1]+col[v*3+2];n+=3;}
    const avg=sum/Math.max(1,n)||1,out=new Uint8Array(col.length),br=[(c>>16)&255,(c>>8)&255,c&255];
    for(let v=0;v<col.length/3;v++){const l=(col[v*3]+col[v*3+1]+col[v*3+2])/3/avg;for(let a=0;a<3;a++)out[v*3+a]=Math.min(255,Math.round(br[a]*l));}
    const h=new THREE.BufferGeometry();for(const k in src.main.attributes)h.setAttribute(k,src.main.attributes[k]);
    h.setAttribute('color',new THREE.BufferAttribute(out,3,true));h.setIndex(src.hood.index);h.boundingSphere=src.hood.boundingSphere;src.hoods[fur]=h;}
  return src.hoods[fur];}
function redressOwn(id){for(const g of allK)if((g.userData.mask===id||isOwnMask(g.userData.mask)||PERCHT[g.userData.mask])&&(KM||KL))dress(g);}
function loadMask(key){if(MASKS[key]||maskLoading[key])return;
  {const pid=key.replace('-lod','');if(PERCHT[pid]){maskLoading[key]=true;loadMask('v3e');loadMask('v3e-lod');
    fetch('percht-'+key+'.js').then(r=>{if(!r.ok)throw new Error(r.status);return r.text();}).then(t=>{const G=parseTrak(t);
      MASKS[key]={rigid:true,main:G.main,jaw:G.jaw,eyes:G.eyes,hinge:PERCHT_HINGE,mat:perchtMat,fell:{hood:PERCHT[pid].hood}};
      for(const g of allK)if(g.userData.mask===pid&&(KM||KL))dress(g);}).catch(()=>{maskLoading[key]=false;});return;}}
  if(isOwnMask(key)){const id=key.replace('-lod','');maskLoading[id]=maskLoading[id+'-lod']=true;loadMask('v3e');loadMask('v3e-lod');
    larvenGet(st=>st.get(id.slice(6))).then(r=>{if(!r)throw new Error('weg');
      MASKS[id]={rigid:true,main:ownGeo(r.full),mat:ownMat,fell:r.fell};MASKS[id+'-lod']={rigid:true,main:ownGeo(r.lod),mat:ownMat,fell:r.fell};redressOwn(id);})
      .catch(()=>{maskLoading[id]=maskLoading[id+'-lod']=false;});return;}
  maskLoading[key]=true;
  fetch('maske-'+key+'.js').then(r=>{if(!r.ok)throw new Error(r.status);return r.text();}).then(t=>{MASKS[key]=parseModel(t);
    const id=key.replace('-lod','');if(id==='v3e')redressOwn(id);else for(const g of allK)if(g.userData.mask===id&&(KM||KL))dress(g);}).catch(()=>{maskLoading[key]=false;});}
function fetchModel(f){return fetch(f).then(r=>{if(!r.ok)throw new Error(r.status);return r.text();}).then(parseModel);}
function loadRiem(){return fetch('krampus-riem.js').then(r=>{if(!r.ok)throw new Error(r.status);return r.text();}).then(t=>{RIEM=parseRiem(t);
  for(const g of allK){if(g.userData.bt==='ream'&&!g.userData.belt)g.userData.belt=randomBelt();if(g.userData.bt==='ream'&&(KM||KL))dress(g);}buildRiemEditor();}).catch(()=>{});}
function loadModels(){loadRiem();loadRollen();loadTraktor();loadFell();
  const lod=fetchModel('krampus-lod.js').then(m=>{KL=m;allK.forEach(g=>{if(g.userData.lod||!KM)dress(g);});}).catch(()=>{});
  const full=fetchModel('krampus-model.js').then(m=>{KM=m;allK.forEach(g=>{if(!g.userData.lod||!KL)dress(g);});});
  return full;}

/* ---------- animation ---------- */
function animate(g,dt,o){
  const r=g.userData.rig;if(!r)return;const B=r.b.map(b=>b.rotation),t=o.t;
  r.A+=((o.speed||0)-r.A)*Math.min(1,dt*5);r.air+=((o.air||0)-r.air)*Math.min(1,dt*10);
  if(o.ph!==undefined)r.ph=o.ph;else r.ph+=dt*7*Math.min(1,r.A*3);
  const A=r.A,ph=r.ph,s=Math.sin(ph),c=Math.cos(ph),amp=Math.min(A,1)*0.4+Math.max(A-1,0)*0.6;
  if(g.userData.jaw){let o=0.05*Math.max(0,Math.sin(ph*2))*Math.min(A,1.2);if(r.roar>=0){const p=r.roar/1.15;o=Math.max(o,0.45*Math.sin(Math.min(1,p*1.5)*Math.PI));}g.userData.jaw.rotation.x=o;}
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
  if(r.give>=0){r.give+=dt;const p=r.give/1.1;if(p>=1)r.give=-1;else{const a=ss(0,0.35,p)*(1-ss(0.7,1,p));
    B[4].x=mix(B[4].x,-1.1,a);B[4].z=mix(B[4].z,0.15,a);B[5].x=mix(B[5].x,-0.25,a);B[1].x+=0.25*a;B[3].x+=0.25*a;}}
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
function swingBells(g,ph,A){const bl=g.userData.bells;if(!bl)return;const a=0.2+Math.min(1.3,A||0);
  for(const b of bl){b.sw.rotation.x=Math.sin(ph*1.0+b.ph)*b.amp*0.55*a;b.sw.rotation.z=Math.cos(ph*0.5+b.ph*1.7)*b.amp*0.25*a;}}
function roarAnim(g){const r=g.userData.rig;if(r)r.roar=0;}
function mepAnim(g,low){const r=g.userData.rig;if(r){r.mep=0;r.mepLow=!!low;}}

/* ---------- tractors & Passes ---------- */
const tractors=[];
/* realistischer Traktor: Geometrie aus traktor.js (voll) / traktor-lod.js (leicht) */
const TRAK={full:null,lod:null};
const TRAK_WPOS={achter_l:[-0.98,0.87,0.95],achter_r:[0.98,0.87,0.95],voor_l:[-0.74,0.45,-1.65],voor_r:[0.74,0.45,-1.65]};
const TRAK_M={metaal:new THREE.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x3a3a36}),
  mat:new THREE.MeshLambertMaterial({vertexColors:true}),hout:new THREE.MeshLambertMaterial({vertexColors:true}),
  groen:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),glas:new THREE.MeshBasicMaterial({vertexColors:true}),
  band:new THREE.MeshLambertMaterial({vertexColors:true}),boer:new THREE.MeshLambertMaterial({vertexColors:true}),velg:new THREE.MeshPhongMaterial({vertexColors:true,shininess:22,specular:0x2a2620})};
function parseTrak(txt){
  const bs=atob(txt.slice(txt.indexOf('"')+1,txt.lastIndexOf('"')));const u8=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)u8[i]=bs.charCodeAt(i);const buf=u8.buffer;
  const dv=new DataView(buf),hl=dv.getUint32(4,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,hl))),base=8+hl,geo={};
  for(const k in H){const o=H[k];if(!o||o.pos===undefined)continue;const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(buf,base+o.pos,o.v*3),3));
    g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(buf,base+o.nrm,o.v*3),3,true));
    g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(buf,base+o.col,o.v*3),3,true));
    g.setIndex(new THREE.BufferAttribute(o.i16?new Uint16Array(buf,base+o.idx,o.t*3):new Uint32Array(buf,base+o.idx,o.t*3),1));
    g.computeBoundingSphere();geo[k]=g;}
  return geo;}
function dressTractor(T){const D=T.lod?(TRAK.lod||TRAK.full):(TRAK.full||TRAK.lod);if(!D||T.dressed===D)return;T.dressed=D;
  while(T.body.children.length)T.body.remove(T.body.children[0]);
  if(!T.mLack)T.mLack=new THREE.MeshPhongMaterial({vertexColors:true,color:T.color,shininess:32,specular:0x2c2422});
  for(const k of['lack','metaal','mat','hout','groen','glas','boer'])if(D[k])T.body.add(new THREE.Mesh(D[k],k==='lack'?T.mLack:TRAK_M[k]));
  for(const w in T.wpiv){const p=T.wpiv[w];while(p.children.length)p.remove(p.children[0]);
    if(D[w+'_band'])p.add(new THREE.Mesh(D[w+'_band'],TRAK_M.band));if(D[w+'_velg'])p.add(new THREE.Mesh(D[w+'_velg'],TRAK_M.velg));}}
function loadTraktor(){
  const get=f=>fetch(f).then(r=>{if(!r.ok)throw new Error(r.status);return r.text();}).then(parseTrak);
  get('traktor-lod.js').then(g=>{TRAK.lod=g;tractors.forEach(dressTractor);}).catch(()=>{});
  if(!TOUCH)get('traktor.js').then(g=>{TRAK.full=g;tractors.forEach(dressTractor);}).catch(()=>{});}
function treadTorus(R0,r0,lugs){const g=new THREE.TorusGeometry(R0,r0,10,lugs*4);const P=g.attributes.position;
  for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),rad=Math.hypot(x,y),ang=Math.atan2(y,x);
    if(rad>R0+r0*0.55){const k=Math.floor((ang/(Math.PI*2)+1)*lugs*2+(z>0?0.5:0))%2;if(k===0){const f=(rad+0.045)/rad;P.setXYZ(i,x*f,y*f,z);}}}
  g.computeVertexNormals();return g;}
function newTractor(z0,cfg){
 const T={x:0,z:z0,sp:1.6,stopT:0,si:0,stops:cfg.stops||[],arrZ:cfg.arrZ,arr:false,endT:30,g:new THREE.Group(),wheels:[],top:[],roarT:R(3,6),own:!!cfg.own,light:null};
 const g=T.g;T.lod=!!cfg.lod;T.color=cfg.color;T.body=new THREE.Group();g.add(T.body);
 const add=(geo,mat,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;};
 /* Modell kommt aus traktor.js / traktor-lod.js (dressTractor); hier nur Anker */
 T.exhaust=new THREE.Object3D();T.exhaust.position.set(0.24,2.47,-1.55);g.add(T.exhaust);
 T.wpiv={};for(const k in TRAK_WPOS){const w=new THREE.Group();w.position.fromArray(TRAK_WPOS[k]);g.add(w);T.wpiv[k]=w;T.wheels.push(w);}
 /* Bauer mit Ruß im Gesicht: kommt mit dem Traktormodell (dressTractor) */
 const sign=add(new THREE.PlaneGeometry(2.2,0.42),new THREE.MeshPhongMaterial({map:signTex(cfg.sign,512,96,62),shininess:5}),0,2.935,-0.08);sign.rotation.y=Math.PI;
 T.torches=[new THREE.Object3D(),new THREE.Object3D()];T.torches[0].position.set(-1.47,4.1,2.86);T.torches[1].position.set(1.47,4.1,2.86);g.add(T.torches[0]);g.add(T.torches[1]);
 if(cfg.light){const tl=new THREE.PointLight(0xff8a3d,1.4,16,1.5);tl.position.set(0,4.2,2.86);g.add(tl);T.light=tl;}
 if(cfg.own){const spot=new THREE.SpotLight(0xfff0d0,1.9,34,0.42,0.5,1);spot.position.set(0,1.3,-2.25);g.add(spot);const tgt=new THREE.Object3D();tgt.position.set(0,0,-14);g.add(tgt);spot.target=tgt;}
 const coneM=new THREE.MeshBasicMaterial({color:0xfff2d0,transparent:true,opacity:0.05,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
 for(const s of[-1,1]){const cn=new THREE.Mesh(new THREE.ConeGeometry(1.6,9,16,1,true),coneM);cn.rotation.x=-Math.PI/2+0.08;cn.position.set(s*0.335,0.97,-2.2-4.5);g.add(cn);}
 cfg.top.forEach(([prop,x,z],i)=>{const k=makeKrampus(pick([0x3a3a3a,0x4a3524,0x1f1f1f,0x504238]),pick([0x5a2a1a,0x3a2a20,0x7a3a22]),prop,cfg.lod);
   k.position.set(x,2.46,z);k.rotation.y=(x<0?1:-1)*R(0.9,1.6);g.add(k);T.top.push(k);});
 g.position.set(T.x,0,T.z);scene.add(g);tractors.push(T);dressTractor(T);return T;}
const PASSMASK={own:'v3e',T2:'bergbock',T3:'schiache'};
const T=newTractor(-9,{own:true,color:0x7c1d14,coat:0x3c4a32,sign:'Lanijoni Teifin',top:[['bengal',-0.8,0.8],[null,0.75,1.3],[null,-0.1,2.1]],stops:[SEGS[2].z0+3,ZPLATZ+3],arrZ:ZPLATZ-(ZPLATZ-ZEND)*0.45,lod:TOUCH});
const T2=newTractor(-47,{color:0x284a6c,coat:0x4a3a2a,sign:'Hörndlpass',light:true,top:[[null,-0.7,1.0],['torch',0.7,1.8]],arrZ:ZEND+7,lod:true});
const T3=newTractor(31,{color:0x2f5a2a,coat:0x3a3a4a,sign:'Bergteifl',light:true,top:[['torch',-0.6,1.2],[null,0.6,1.9]],arrZ:ZPLATZ-7,lod:true});

/* ---------- Pass NPCs: our Pass (two torches, one bengal fire) + two other Passes ---------- */
const npcs=[];
const BELLS=['bell0','bell2','bell4','bell7','bell9','bell11','bell1','bell3'];let bellIx=0;
function passOf(g){if(g===P.g)return 'own';for(const n of npcs)if(n.g===g)return n.T===T?'own':n.T===T2?'T2':'T3';
  for(const [k,TT] of[['own',T],['T2',T2],['T3',T3]])if(TT.top.includes(g))return k;return 'own';}
function assignPassMasks(own){const order=['bergbock','schiache','alte','schreier','schone','v3e'].filter(m=>m!==own);
  PASSMASK.own=own;PASSMASK.T2=order[0];PASSMASK.T3=order[1];
  for(const g of allK){const m=PASSMASK[passOf(g)];if(g.userData.mask!==m){g.userData.mask=m;if((KM||KL)&&g.userData.dressedMask!==m)dress(g);}
    loadMask(g.userData.lod?m+'-lod':m);}
  const t=$('maskinfo');if(t)t.textContent='Hörndlpass trägt '+MASKNAMES[PASSMASK.T2]+', Bergteifl trägt '+MASKNAMES[PASSMASK.T3]+'.';
  for(const b of document.querySelectorAll('.mpick button'))b.setAttribute('aria-pressed',b.dataset.m===own?'true':'false');}
function addNPC(TT,f,m,prop,snd,lod,z){const g=makeKrampus(f,m,prop,lod);g.userData.snd=snd;scene.add(g);
  const n={g,T:TT,x:R(-4,4),z,tx:0,tz:z,t:0,sp:2.5,face:0,roarT:R(2,5),ph:R(0,6),prop,own:TT===T};npcs.push(n);return n;}
[[0x3d3027,0x5a2a1a,'torch',['bell1',1]],[0x222222,0x6a3020,null,['bell3',1]],[0x50423a,0x3a2a20,'torch',['bell6',1]],[0x2e2620,0x7a3a22,null,['bell8',1]],[0x444040,0x4e2618,'bengal',['bell10',1]]]
  .forEach(([f,m,prop,b],i)=>addNPC(T,f,m,prop,{n:b[0],r:b[1]},TOUCH,-6-i*3));
for(const [TT,props] of[[T2,['bengal',null,'torch',null]],[T3,['torch',null,null,'bengal']]])
  props.forEach((prop,i)=>addNPC(TT,pick([0x3d3027,0x222222,0x50423a,0x2e2620,0x444040,0x5a4a3a]),pick([0x5a2a1a,0x6a3020,0x3a2a20,0x7a3a22,0x4e2618]),prop,{n:BELLS[bellIx++%BELLS.length],r:R(0.94,1.08)},true,TT.z+4-i*3));
/* more Krampusse: about 20 per Pass (walkers + the ones on the stellage) */
const FURS=[0x3d3027,0x222222,0x50423a,0x2e2620,0x444040,0x5a4a3a,0x2a221c,0x4a3a2c],MASKC=[0x5a2a1a,0x6a3020,0x3a2a20,0x7a3a22,0x4e2618];
function extraProp(){const r=Math.random();return r<0.2?'torch':r<0.27?'bengal':null;}
for(let i=0;i<12;i++)addNPC(T,pick(FURS),pick(MASKC),i===3||i===8?'torch':null,{n:BELLS[bellIx++%BELLS.length],r:R(0.94,1.08)},true,clamp(T.z+R(-18,12),ZEND+2,ZSTART-2));
for(const TT of[T2,T3])for(let i=0;i<14;i++)addNPC(TT,pick(FURS),pick(MASKC),extraProp(),{n:BELLS[bellIx++%BELLS.length],r:R(0.94,1.08)},true,clamp(TT.z+R(-18,12),ZEND+2,ZSTART-2));
for(const n of npcs)n.x=R(-segAt(n.z).hw+0.6,segAt(n.z).hw-0.6);
const handLights=[],propFx=[];let lightN=0;
for(const n of npcs)if(n.prop){if(n.own&&lightN<3){lightN++;const l=new THREE.PointLight(n.prop==='bengal'?0xff2a30:0xff8a3d,1.6,n.prop==='bengal'?15:12,1.5);scene.add(l);handLights.push({l,k:n.g,type:n.prop});}else propFx.push({k:n.g,type:n.prop,n});}
{const l=new THREE.PointLight(0xff2a30,1.4,14,1.5);scene.add(l);handLights.push({l,k:T.top[0],type:'bengal'});}
/* the Krampusse on the stellage are NPCs too: they ride, walk around up there, climb down the ladder (or jump) and others climb up */
for(const TT of tractors){TT.ladder=null;TT.swapT=R(6,12);
  for(const k of TT.top){const n={g:k,T:TT,x:TT.x+k.position.x,z:TT.z+k.position.z,tx:0,tz:0,t:0,sp:2.5,face:0,roarT:R(4,8),ph:R(0,6),prop:k.userData.prop,own:TT===T,
      top:'ride',lx:k.position.x,lz:k.position.z,ry:k.rotation.y,a:0};npcs.push(n);
    if(TT!==T&&k.userData.prop)propFx.push({k,type:k.userData.prop,n});}}
const pLight=new THREE.PointLight(0xff8a3d,0,13,1.5);scene.add(pLight);

/* ---------- player ---------- */
const P={yawP:0,vx:0,vz:0,jumpT:0,landT:0,g:makeKrampus(0x2b2119,0x6e2a1c),x:2,z:-1,y:0,face:0,mode:'ground',a:0,stam:100,cd:0,md:0,side:1,lx:0,lz:2.4,ozMin:0,ozMax:0,fx:0,fz:0,tx:0,walk:0,roarF:0,vy:0};
P.g.userData.snd={n:'bell5',r:1};P.g.userData.bt='big';P.g.userData.belt=[];P.g.userData.rn=3;P.g.userData.rv=0;P.prop=null;P.kg=RUMPI_KG;
{try{const sv=JSON.parse(localStorage.getItem('krampus-ream')||'null');if(sv&&(sv.bt==='big'||sv.bt==='ream'||sv.bt==='rollen')){P.g.userData.bt=sv.bt;P.g.userData.belt=Array.isArray(sv.belt)?sv.belt:[];if(sv.rn>=2&&sv.rn<=4)P.g.userData.rn=sv.rn|0;}}catch(e){}}
syncNPCBells();
{let f='ziege';try{const s=localStorage.getItem('krampus-fell');if(s&&FURCOL[s]!==undefined)f=s;}catch(e){}FURPASS.own=f;
  for(const b of document.querySelectorAll('.fellrow button'))b.addEventListener('click',()=>setPlayerFur(b.dataset.fur));setPlayerFur(f);}
{let mk='v3e',want=null;try{const s=localStorage.getItem('krampus-maske');if(s&&MASKNAMES[s])mk=s;else if(isOwnMask(s))want=s;}catch(e){}
  const bind=b=>b.addEventListener('click',()=>{try{localStorage.setItem('krampus-maske',b.dataset.m);}catch(e){}assignPassMasks(b.dataset.m);});
  for(const b of document.querySelectorAll('.mpick button'))bind(b);
  assignPassMasks(mk);
  /* eigene Larven dazu */
  try{larvenGet(st=>st.getAll()).then(all=>{const box=document.querySelector('.mpick');if(!box||!all||!all.length)return;
    all.sort((a,b)=>a.made-b.made);
    for(const l of all){const id='eigen-'+l.id;MASKNAMES[id]=l.name;const b=document.createElement('button');b.type='button';b.dataset.m=id;b.className='own';
      const im=document.createElement('img');im.src=l.thumb;im.alt='';const sp=document.createElement('span');sp.textContent=l.name;b.append(im,sp);box.appendChild(b);bind(b);}
    if(want&&MASKNAMES[want])assignPassMasks(want);else assignPassMasks(PASSMASK.own);}).catch(()=>{});}catch(e){}}
function savePlayerBell(){try{localStorage.setItem('krampus-ream',JSON.stringify({bt:P.g.userData.bt,belt:P.g.userData.belt,rn:P.g.userData.rn}));}catch(e){}}
/* everyone wears the same kind as the player: all a big Rumpiglocke, or all a Ream (each picks his own Glocken), or all Rollen (each picks 2–4) */
function syncNPCBells(){const bt=P.g.userData.bt==='small'?'big':P.g.userData.bt;
  for(const g of allK){if(g===P.g)continue;const u=g.userData,was=u.bt;
    if(bt==='ream'){if(was!=='ream'||!u.belt||!u.belt.length){u.bt='ream';u.belt=RIEM?randomBelt():null;}}
    else if(bt==='rollen'){if(was!=='rollen'){u.bt='rollen';u.rn=2+Math.floor(Math.random()*3);u.rv=Math.floor(Math.random()*4);}}
    else u.bt='big';
    if(u.bt!==was&&(KM||KL))dress(g);}}
function setPlayerBell(bt,belt){P.g.userData.bt=bt;if(belt)P.g.userData.belt=belt;P.kg=kgOf(P.g.userData);
  if(KM||KL)dress(P.g);savePlayerBell();renderRiemEditor();syncNPCBells();}
/* ---------- menu: build your own Ream ---------- */
let edTool=null;
function buildRiemEditor(){const ed=$('riemEd');if(!ed||!RIEM)return;
  if(P.g.userData.bt==='ream'&&!beltValid(P.g.userData.belt))P.g.userData.belt=[];
  P.kg=kgOf(P.g.userData);
  $('pal').innerHTML=RIEM.catalog.map(c=>'<button type="button" data-id="'+c.id+'" aria-pressed="false"><img src="img/'+c.id+'.png" alt=""><b>'+c.naam+'</b><small>'+c.slots+(c.slots>1?' Ösen':' Öse')+' · '+String(c.gewicht_kg).replace('.',',')+' kg · '+c.klank+'</small></button>').join('')
    +'<button type="button" data-id="weg" aria-pressed="false" class="weg"><b>Wegnehmen</b><small>Glocke von der Ream nehmen</small></button>';
  for(const b of $('pal').querySelectorAll('button'))b.addEventListener('click',()=>{edTool=b.dataset.id;for(const x of $('pal').querySelectorAll('button'))x.setAttribute('aria-pressed',x===b?'true':'false');
    $('rinfo2').textContent=edTool==='weg'?'Tipp auf a Glocke, um sie wegzunehmen.':'Tipp jetzt auf a Öse.';});
  for(const b of document.querySelectorAll('.rpre[data-p]'))b.addEventListener('click',()=>{const k=b.dataset.p;let belt=[];
    if(k!=='leer')belt=(RIEM.presets[k]||[]).map(e=>({start:e.start_slot,id:e.glocke,r:R(0.95,1.06)}));if(k==='zufall')belt=randomBelt();setPlayerBell('ream',belt);});
  renderRiemEditor();}
function renderRiemEditor(){const ed=$('riemEd');if(!ed)return;const bt=P.g.userData.bt;
  for(const b of document.querySelectorAll('.rmode button[data-bt]'))b.setAttribute('aria-pressed',b.dataset.bt===bt?'true':'false');
  {const re=$('rolEd');if(re){re.hidden=bt!=='rollen';for(const b of re.querySelectorAll('button[data-rn]'))b.setAttribute('aria-pressed',+b.dataset.rn===(P.g.userData.rn||3)?'true':'false');
    const n=P.g.userData.rn||3;$('rolinfo').textContent=n+' Rollen · '+(ROLLE_KG*n+0.6).toFixed(1).replace('.',',')+' kg'+(n>=4?' – des scheppert, oba du wirst schneller müd':'');}}
  ed.hidden=bt!=='ream';if(!RIEM){$('rinfo').textContent='Glocken werden geladen …';return;}
  const belt=P.g.userData.belt,at={};for(const e of belt)at[e.start]=e;let html='',s=1;
  while(s<=15){const e=at[s];
    if(e){const c=CAT[e.id];html+='<button type="button" class="slot full" data-s="'+s+'" style="grid-column:span '+c.slots+'" title="'+c.naam+'"><img src="img/'+e.id+'.png" alt="'+c.naam+'"><span>'+s+(c.slots>1?'–'+(s+c.slots-1):'')+'</span></button>';s+=c.slots;}
    else{html+='<button type="button" class="slot" data-s="'+s+'" aria-label="Öse '+s+' frei"><i>+</i><span>'+s+'</span></button>';s++;}}
  $('slots').innerHTML=html;
  for(const b of $('slots').querySelectorAll('.slot'))b.addEventListener('click',()=>clickSlot(+b.dataset.s));
  const kg=beltKg(belt);$('rinfo').textContent=belt.length+' Glocken · '+kg.toFixed(1).replace('.',',')+' kg'+(kg>6?' – schwaar, du wirst schneller müd':'');}
function clickSlot(s){const belt=P.g.userData.belt.slice(),hit=belt.find(e=>s>=e.start&&s<e.start+CAT[e.id].slots);
  if(hit&&(edTool==='weg'||!edTool||edTool===hit.id)){setPlayerBell('ream',belt.filter(e=>e!==hit));return;}
  if(!edTool||edTool==='weg'){$('rinfo2').textContent='Wähl zuerst a Glocke aus da Liste.';return;}
  const c=CAT[edTool],tries=c.slots===3?[s-1,s,s-2]:[s];
  const rest=hit?belt.filter(e=>e!==hit):belt;
  for(const st of tries){const nb=rest.concat([{start:st,id:edTool,r:R(0.95,1.06)}]);if(beltValid(nb)){setPlayerBell('ream',nb);$('rinfo2').textContent=c.naam+' hängt an Öse '+(st+Math.floor(c.slots/2))+'.';return;}}
  $('rinfo2').textContent=c.slots===3?'Für de '+c.naam+' brauchst drei freie Ösen nebeneinander.':'De Öse is scho belegt.';}
for(const b of document.querySelectorAll('.rmode button[data-bt]'))b.addEventListener('click',()=>{setPlayerBell(b.dataset.bt);});
for(const b of document.querySelectorAll('#rolEd button[data-rn]'))b.addEventListener('click',()=>{P.g.userData.rn=+b.dataset.rn;setPlayerBell('rollen');});
renderRiemEditor();
scene.add(P.g);

/* ---------- audio ---------- */
const SND=['schellenRolle0','schellenRolle1','schellenRolle2','schellenRolle3','g_froschmaul_s','g_froschmaul_m','g_froschmaul_l','g_eisenschelle','g_gegoten_glocke','g_schafglocke','g_rolle','g_balken_kort','schellen0','schellen1','schellen2','schellen3','bell0','bell1','bell2','bell3','bell4','bell5','bell6','bell7','bell8','bell9','bell10','bell11','rute_miss','rute_hit','growl0','growl1','growl2','scream0','scream1','scream2','yelp0','yelp1','laugh0','laugh1','cry0','cry1','horn'];
const LOOPS=['crowd','engine','torch','bengal'];
let AC=null,master=null,sfx=null,musBus=null,bellBus=null,duckBus=null,buf={},voices=0,bellVoices=0;const loops={};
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
  const isBell=name.startsWith('bell')||name.startsWith('g_')||name.startsWith('schellen');
  if(isBell){if(!o.important&&bellVoices>=10)return null;}else if(!o.important&&voices>18)return null;
  const sp=o.x!==undefined?spatial(o.x,o.z,o.reach,o.world):{g:1,pan:0};const vol=(o.vol||1)*sp.g;if(vol<0.02)return null;
  const s=AC.createBufferSource();s.buffer=buf[name];s.playbackRate.value=o.rate||1;const g=AC.createGain();g.gain.value=vol;
  const bus=isBell?bellBus:sfx;const pn=panner();if(pn){pn.pan.value=sp.pan;s.connect(g);g.connect(pn);pn.connect(bus);}else{s.connect(g);g.connect(bus);}
  if(isBell){bellVoices++;s.onended=()=>{bellVoices--;};}else{voices++;s.onended=()=>{voices--;};}
  try{const t0=AC.currentTime+(o.delay||0);s.start(t0);if(name.startsWith('bell'))s.stop(t0+1.4);}catch(e){}
  return s;}
function duck(sec){if(!duckBus)return;const t=AC.currentTime;duckBus.gain.cancelScheduledValues(t);duckBus.gain.setTargetAtTime(0.3,t,0.08);duckBus.gain.setTargetAtTime(1,t+sec,0.6);
  if(loops.crowd)loops.crowd.g.gain.setTargetAtTime(0.03,t,0.08);}
function startLoops(){if(!AC)return;
  for(const n of LOOPS){if(!buf[n])continue;const s=AC.createBufferSource();s.buffer=buf[n];s.loop=true;const g=AC.createGain();g.gain.value=0;const pn=panner();
    s.connect(g);if(pn){g.connect(pn);pn.connect(sfx);}else g.connect(sfx);s.start();loops[n]={s,g,pn};}
}
/* ---------- Musik aus de Lautsprecher-Säulen: a Liedl nach'm andern (Liste in musik.js) ---------- */
const MUSIK=((typeof window!=='undefined'&&window.KRAMPUS_MUSIK)||[]).filter(m=>m&&m.datei);
let musEl=null,musGain=null,musPan=null,musLP=null,musIx=-1,musErr=0,musOn=true;try{musOn=localStorage.getItem('krampus-musik')!=='aus';}catch(e){}
function musStart(){if(!AC||!MUSIK.length||musEl||typeof Audio==='undefined')return;
  try{musEl=new Audio();musEl.preload='auto';const src=AC.createMediaElementSource(musEl);
    musLP=AC.createBiquadFilter();musLP.type='lowpass';musLP.frequency.value=16000;musGain=AC.createGain();musGain.gain.value=0;
    src.connect(musLP);musLP.connect(musGain);if(AC.createStereoPanner){musPan=AC.createStereoPanner();musGain.connect(musPan);musPan.connect(musBus);}else musGain.connect(musBus);
    musBus.gain.value=0.6;}catch(e){musEl=null;return;}
  musEl.addEventListener('ended',()=>{musErr=0;musNext();});
  musEl.addEventListener('playing',()=>{musErr=0;});
  musEl.addEventListener('error',()=>{if(++musErr<MUSIK.length)setTimeout(musNext,300);});
  musNext();}
function musNext(){if(!musEl||!MUSIK.length)return;musIx=(musIx+1)%MUSIK.length;const m=MUSIK[musIx];musEl.src=m.datei;
  if(musOn&&!paused){const p=musEl.play();if(p&&p.catch)p.catch(()=>{});}
  if(running||free)msg('♪ '+(m.titel||m.datei.split('/').pop().replace(/\.[a-z0-9]+$/i,'')));updMusBtn();}
function musPlayPause(){if(!musEl)return;if(musOn&&!paused){const p=musEl.play();if(p&&p.catch)p.catch(()=>{});}else musEl.pause();}
function musToggle(){musOn=!musOn;try{localStorage.setItem('krampus-musik',musOn?'an':'aus');}catch(e){}if(musOn&&!musEl)musStart();else musPlayPause();updMusBtn();}
function updMusBtn(){const b=$('pMusik');if(b)b.textContent='Musik: '+(MUSIK.length?(musOn?'an':'aus'):'koane Liedln');const n=$('pNext');if(n)n.disabled=!MUSIK.length;
  const t=$('pTitel');if(t)t.textContent=musEl&&musIx>=0?'♪ '+(MUSIK[musIx].titel||MUSIK[musIx].datei.split('/').pop()):'';}
/* the boxes are loud near a pillar and muffled far away */
function musUpdate(){if(!musGain)return;
  if(!running&&!free&&!over){const t=AC.currentTime;musGain.gain.setTargetAtTime(musOn?0.5:0,t,0.3);musLP.frequency.setTargetAtTime(16000,t,0.3);if(musPan)musPan.pan.setTargetAtTime(0,t,0.3);return;}
  if(!PILLARS.length)return;const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z;let g=0,best=1e9,bp=null;
  for(const pl of PILLARS){const d=Math.hypot(pl.wx-cx,pl.wy-cy,pl.wz-cz);g+=1/(1+(d/13)**2);if(d<best){best=d;bp=pl;}}
  const t=AC.currentTime;musGain.gain.setTargetAtTime(musOn?Math.min(1,g)*0.85:0,t,0.15);musLP.frequency.setTargetAtTime(700+15000*Math.exp(-best/22),t,0.2);
  if(musPan&&bp){const sp=spatial(bp.x,bp.z,0,false);musPan.pan.setTargetAtTime(clamp(sp.pan*0.6,-0.8,0.8),t,0.15);}}
function setLoop(n,vol,x,z,world){const L=loops[n];if(!L)return;let g=vol,pan=0;if(x!==undefined){const sp=spatial(x,z,0,world);g*=sp.g;pan=sp.pan;}
  L.g.gain.setTargetAtTime(g,AC.currentTime,0.15);if(L.pn)L.pn.pan.setTargetAtTime(pan,AC.currentTime,0.15);}

const bellOf=g=>g.userData.snd||{n:'bell5',r:1};

/* ---------- state & UI ---------- */
let paused=false,pauseAt=0,running=false,over=false,time=0,score=0,caught=0,warns=0,cried=0,ran=0,farT=0,honkT=0,hudT=0,lastSeg='',refuseT=0,screamT=0;
let camYaw=0,camPitch=0.3;const camDist=6.5;
const K={};
function msg(t,cls){const box=$('msgs'),d=document.createElement('div');d.className='m '+(cls||'');d.textContent=t;box.prepend(d);
  while(box.children.length>4)box.lastChild.remove();setTimeout(()=>d.classList.add('out'),2800);setTimeout(()=>d.remove(),3500);}
const KID_CAP=55;
function scare(x,z,r,amt,npc){for(const p of people){const d=Math.hypot(p.x-x,p.z-z);if(d<r){let add=amt*(1-d/r);
    if(npc&&p.type==='kind'){if(p.fear<KID_CAP)p.fear=Math.min(KID_CAP,p.fear+add*0.3);continue;}p.fear=Math.min(110,p.fear+add);if(add>22&&p.type!=='kind'&&Math.random()<0.25)yelp(p);}}}
function yelp(p){if(time<screamT)return;screamT=time+0.6;play(pick(['yelp0','yelp1']),{x:p.x,z:p.z,vol:0.5,rate:p.type==='oudere'?0.8:R(0.95,1.15)});}
function power(){if(P.mode==='top'||P.mode==='ladder')return 1;const d=Math.hypot(P.x-T.x,P.z-T.z);return d<25?1:clamp(1-(d-25)/25,0.35,1);}
function nearLadder(){return Math.hypot(P.x-T.x,P.z-(T.z+3.5))<1.7;}
function tauntHere(){const s=segAt(P.z);if(Math.abs(P.x)<s.hw-1.4)return -1;const side=Math.sign(P.x)||1;
  for(const p of people)if(p.taunt&&!p.caught&&!p.chased&&p.side===side&&Math.abs(p.z-P.z)<4)return p.group;return -1;}
function pushOutTractor(o){for(const TT of tractors){const lx=o.x-TT.x,lz=o.z-TT.z,mx=1.85,z0=-2.75,z1=3.15;
  if(Math.abs(lx)<mx&&lz>z0&&lz<z1){const px=mx-Math.abs(lx),pf=lz-z0,pb=z1-lz,m=Math.min(px,pf,pb);
    if(m===px)o.x=TT.x+Math.sign(lx||1)*mx;else if(m===pf)o.z=TT.z+z0;else o.z=TT.z+z1;}}}
function nearFence(){return Math.abs(P.x)>segAt(P.z).hw-1.4;}
function nearFenceOut(){return Math.abs(P.x)<segAt(P.z).hw+1.7;}
/* over the barrier at any moment: teens close by run off, the people where you land jump back */
function vaultOut(){const s=segAt(P.z),g=tauntHere();P.side=Math.sign(P.x)||1;P.mode='climbF';P.a=0;P.vy=0;P.jumpT=0;P.fx=P.x;P.tx=P.side*(s.hw+0.9);P.ozMin=s.z1;P.ozMax=s.z0;P.stam=Math.max(0,P.stam-8);
  roarAnim(P.g);scare(P.side*(s.hw+1.6),P.z,4,40*power());
  if(g>=0){chaseGroup(g);msg('Übers Gitter! Schnapp da de Buam!','good');}else msg('Übers Gitter!');}
function vaultBack(){const s=segAt(P.z);P.mode='climbB';P.a=0;P.vy=0;P.jumpT=0;P.fx=P.x;P.tx=P.side*(s.hw-0.9);P.stam=Math.max(0,P.stam-5);}
function chaseGroup(g){for(const p of people)if(p.group===g&&!p.caught&&!p.chaser&&!p.chased){p.chased=true;p.chaser=null;p.ret=false;play(pick(['scream1','yelp0']),{x:p.x,z:p.z,vol:0.8,rate:R(1,1.15)});}}
function interact(){
  if(P.mode==='bua'&&P.inStreet){const h=segAt(P.z).hw;if(Math.abs(P.x)>h-1.3){P.side=Math.sign(P.x)||1;P.mode='buaHop';P.a=0;P.fx=P.x;P.tx=P.side*(h+2.6);}else msg('Geh zum Gitter und drück E.');return;}
  if(P.mode==='ground'){
    if(nearLadder()&&P.y===0&&T.ladder){msg('Wart a bissl – grad kraxlt a anderer Krampus auf da Loata.');return;}
    if(nearLadder()&&P.y===0){P.mode='ladder';P.a=0;msg('Gemütlich die Loata aufi …');return;}
    if(nearFence()&&P.y===0){vaultOut();return;}
    if(time>refuseT){refuseT=time+3;msg('Geh ans Gitter, dann kannst drüberspringen.');}
  }else if(P.mode==='out'){if(nearFenceOut())vaultBack();}
  else if(P.mode==='top'){P.mode='jump';P.a=0;P.fx=P.lx;P.fz=P.lz;}}
/* a small Rute for a child (fictie, gameplay): 8 in the bundle per Lauf; the child beams, parents relax */
let gifts=8,giftCd=0;const GIFT_MAX=40;
function giveRute(){if(!running||free||time<giftCd)return;giftCd=time+0.8;
  if(P.mode!=='ground'&&P.mode!=='out'){msg('Zum Schenkn muasst am Bodn steh.');return;}
  if(gifts<=0){msg('Koa Ruatn mehr im Buschn.');return;}
  let best=null,bd=2.6;for(const p of people){if(p.type!=='kind'||Math.abs(p.z-P.z)>3)continue;const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<bd){bd=d;best=p;}}
  if(!best){msg('Koa Kind in da Näh – geh zum Gitter, wo a Kind steht.');return;}
  if(best.gift){msg('Des Kind hat scho a Ruatn.');return;}
  const r=P.g.userData.rig;if(r)r.give=0;P.face=Math.atan2(-(best.x-P.x),-(best.z-P.z));
  setTimeout(()=>{best.gift=true;best.giftT=0;best.fear=0;best.cry=0;best.cool=25;gifts--;score+=20;
    if(giftIM.count<GIFT_MAX){best.gi=giftIM.count++;}
    play('laugh1',{x:best.x,z:best.z,vol:0.9,rate:1.45,important:true});
    for(const q of people)if(q!==best&&Math.abs(q.z-best.z)<3.5&&Math.hypot(q.x-best.x,q.z-best.z)<3.5)q.fear=Math.max(0,q.fear-25);
    msg('A Ruatn fürs Kind – es strahlt! ('+gifts+' übrig)','good');updGiftBtn();},450);}
function updGiftBtn(){const b=$('bGift');if(b){const t=b.querySelector('span')||b;t.textContent='Schenken ('+gifts+')';}}
/* Haubn: grab a child's hat; the child climbs over the barrier and chases you to get it back. Hitting that child makes it giggle, never cry (fictie) */
let hatKid=null,hatMesh=null,kidMesh=null,hatCd=0,hatsTaken=0,hatsBack=0;
function hatCandidate(){let best=null,bd=1.9;for(let bi=pbi(P.z-3),be=pbi(P.z+3);bi<=be;bi++)if(PBIN[bi])for(const p of PBIN[bi]){
    if(p.type!=='kind'||!p.v.geo.userData.hatGeo||p.ko)continue;const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<bd){bd=d;best=p;}}return best;}
function grabHat(){if(!running||free||time<hatCd)return;hatCd=time+0.6;
  if(hatKid&&hatMesh){if(Math.hypot(hatKid.x-P.x,hatKid.z-P.z)<7){giveHatBack('Du gibst d’Haubn zruck – des Kind grinst übers ganze Gsicht.');}else msg('Des Kind is z’weit weg – lass di dawischn!');return;}
  if(hatKid){msg('Wart, bis des Kind wieder hinterm Gitter is.');return;}
  if(P.mode!=='ground'){msg('Zum Haubn-Schnappn muasst auf da Straßn am Gitter steh.');return;}
  const p=hatCandidate();if(!p){msg('Koa Kind mit Haubn in da Näh.');return;}
  hatKid=p;p.ko='wait';p.koT=0;p.fear=0;p.cool=60;p.koStun=0;
  const r=P.g.userData.rig;if(r)r.give=0;P.face=Math.atan2(-(p.x-P.x),-(p.z-P.z));
  kidMesh=new THREE.Mesh(p.v.geo.userData.nohat,personMat);kidMesh.frustumCulled=false;scene.add(kidMesh);
  hatMesh=new THREE.Mesh(p.v.geo.userData.hatGeo,personMat);hatMesh.scale.setScalar(p.sc);hatMesh.position.set(-0.02,-0.36,0.07);
  if(r)r.b[7].add(hatMesh);else P.g.add(hatMesh);
  hatsTaken++;score+=5;play('yelp1',{x:p.x,z:p.z,vol:0.9,rate:1.6,important:true});
  msg('Du schnappst am Kind d’Haubn! Glei kimmt’s übers Gitter …','good');}
function giveHatBack(txt){const p=hatKid;if(!p)return;if(hatMesh&&hatMesh.parent)hatMesh.parent.remove(hatMesh);hatMesh=null;
  if(kidMesh)kidMesh.geometry=p.v.geo.userData.full;hatsBack++;score+=15;
  if(p.ko==='wait'||p.ko==='climbOut'){p.ko='climbIn';p.koT=0;p.koFrom=p.x;}else if(p.ko==='chase'){p.ko='back';p.koT=0;}
  play('laugh1',{x:p.x,z:p.z,vol:0.95,rate:1.55,important:true});if(txt)msg(txt,'good');}
function kidHit(p){play('rute_hit',{x:p.x,z:p.z,vol:0.55,rate:1.2,important:true});p.koStun=0.7;p.fear=0;
  const fx=-Math.sin(P.face),fz=-Math.cos(P.face);p.x+=fx*0.5;p.z+=fz*0.5;
  play(pick(['laugh0','laugh1']),{x:p.x,z:p.z,vol:0.85,rate:1.6,important:true,delay:0.15});score+=3;msg('Des Kind kichert und rennt weiter – koa Träne.','good');}
function kidStep(p,dt){const hw=segAt(p.bz).hw;p.koT+=dt;p.koY=0;p.fear=Math.min(p.fear,8);p.cry=0;
  if(p.koStun>0){p.koStun-=dt;return {m:false,ty:p.yaw};}
  const inner=p.side*(hw-0.55),outer=p.side*(hw+0.5);
  if(p.ko==='wait'){if(p.koT>0.6){p.ko='climbOut';p.koT=0;p.koFrom=p.x;}return {m:false,ty:-p.side*Math.PI/2};}
  if(p.ko==='climbOut'||p.ko==='climbIn'){const goingIn=p.ko==='climbIn',cty=goingIn?p.side*Math.PI/2:-p.side*Math.PI/2,q=Math.min(1,p.koT/1.1),to=goingIn?outer:inner;p.x=p.koFrom+(to-p.koFrom)*q;p.koY=Math.sin(q*Math.PI)*0.85;
    if(q>=1){if(p.ko==='climbOut'){p.ko=hatMesh?'chase':'back';p.koT=0;}else{p.ko=null;p.x=outer;hatKid=null;if(kidMesh){scene.remove(kidMesh);kidMesh=null;}p.ret=true;}}
    return {m:true,ty:cty};}
  let tx,tz,sp;
  if(p.ko==='chase'){
    if(!running||!hatMesh){p.ko='back';p.koT=0;return {m:false,ty:p.yaw};}
    if(p.koT>30||Math.abs(P.z-p.bz)>30){giveHatBack('Du wirfst d’Haubn übers Gitter zruck – des Kind fangt’s lachend auf.');return {m:false,ty:p.yaw};}
    tx=P.x;tz=P.z;sp=P.mode==='ground'?3.4:0;
    if(Math.hypot(P.x-p.x,P.z-p.z)<0.8&&P.mode==='ground'){giveHatBack('Dawischt! Des Kind reißt da d’Haubn aus da Hand.');return {m:false,ty:p.yaw};}}
  else{tx=inner;tz=p.bz;sp=2.6;if(Math.hypot(tx-p.x,tz-p.z)<0.2){p.ko='climbIn';p.koT=0;p.koFrom=p.x;return {m:false,ty:p.side*Math.PI/2};}}
  const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<0.05||sp===0)return {m:false,ty:Math.atan2(dx,dz)};
  const st=Math.min(d,sp*dt);p.x+=dx/d*st;p.z+=dz/d*st;p.x=clamp(p.x,-hw+0.3,hw-0.3);pushOutTractor(p);
  return {m:true,ty:Math.atan2(dx,dz)};}
function catchTeen(p,txt){p.caught=true;p.chased=false;p.bx=p.x;p.bz=p.z;p.fear=70;caught++;score+=40;p.col=SOOT;
  play('scream2',{x:p.x,z:p.z,vol:0.8,rate:1.2});msg(txt,'good');}
function mep(low){if(!running)return;
  const fx=-Math.sin(P.face),fz=-Math.cos(P.face),reach=P.mode==='top'?0:(low?1.8:2.1);let best=null,bd=9;
  for(const p of people){const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz);if(d<reach&&d<bd&&(dx*fx+dz*fz)/(d||1)>0.3){bd=d;best=p;}}
  if(!best){play('rute_miss',{vol:0.8,rate:R(0.95,1.08),important:true});scare(P.x+fx*1.5,P.z+fz*1.5,2.6,10*power());return;}
  if(best.ko){kidHit(best);return;}
  play('rute_hit',{vol:1,rate:R(0.95,1.08),important:true});
  best.fear=Math.min(110,best.fear+(best.type==='kind'?65:best.type==='tiener'?(low?30:38):(low?40:48))*power());
  if(best.type==='tiener'&&best.chased&&!best.caught&&P.mode==='out'){catchTeen(best,low?'Troffn! A Klapserl auf d’Haxn und an Ruaß auf d’Wangen.':'Troffn! A Hieb auf’n Buckl und an Ruaß auf d’Wangen.');}
  else if(best.type==='kind')msg('D’Ruatn bei an kloan Kind … obacht!','bad');
  else{msg(low?'A Klapserl mit da Ruatn auf d’Haxn.':'D’Ruatn saust übers Gitter – a Hieb auf’n Buckl.');if(best.type!=='kind')yelp(best);}}
function endGame(why){if(over||free)return;over=true;running=false;
  const out=why!=='klaar';$('endT').textContent=out?'Aussigschmissn!':'Aus is!';
  $('endS').textContent=why==='ver'?'Du warst z’lang z’weit weg vom Traktor.':why==='huilen'?'Drei Kinder ham wegen dir plärrt. D’Ordner greifn ein.':'Da Traktor steht still am Dorfplatz.';
  const rows=[['Spannung',Math.round(score)],['Buam dawischt',caught],['Ruatn verschenkt',8-gifts],['Haubn gschnappt',hatsTaken],['Plärrende Kinder',cried],['Davongrennte Touristen',ran],['Verwarnungen',warns+'/3']];
  $('sum').innerHTML=rows.map(r=>'<span>'+r[0]+'</span><span>'+r[1]+'</span>').join('');
  let v;if(out)v='Nächsts Jahr: bleib bei da Pass und geh’s bei de Kloan sanfter an.';
  else if(score>=900&&cried<=1)v='Beim Wirt redn’s no wochenlang vom neichn Krampus. Grad gruslig gnua.';
  else if(cried>=2)v='A Mordsgaudi – aber a paar Eltern schaun di beim Wirt nimma o.';
  else if(score>=400)v='A ordentlicher erster Lauf. Nächsts Jahr derf’s a bissl wilder sein.';
  else v='Kaum wer hat di bemerkt. Vielleicht öfter ans Gitter, ha?';
  $('verdict').textContent=v;$('end').classList.remove('hide');hsPrepare();}

/* ---------- input ---------- */
const GAMEKEYS=['KeyH','KeyQ','KeyT','KeyB','KeyG','KeyR','KeyF','KeyM','KeyW','KeyA','KeyS','KeyD','Space','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'];
window.addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT'){if(e.code==='Enter'&&e.target.id==='hsName')hsSendRun();return;}if(GAMEKEYS.includes(e.code))e.preventDefault();
  if(e.code==='Escape'){if(!e.repeat&&performance.now()-pauseAt>350)togglePause();return;}
  if(paused)return;K[e.code]=true;
  if(e.repeat)return;if(!running&&!free)return;
  if(e.code==='KeyE')interact();if(!running)return;if(e.code==='KeyR')doRoar();if(e.code==='KeyF')doMep(false);if(e.code==='KeyG')doMep(true);if(e.code==='Space')doJump();if(e.code==='KeyT')toggleProp('torch');if(e.code==='KeyB')toggleProp('bengal');if(e.code==='KeyQ')giveRute();if(e.code==='KeyH')grabHat();});
window.addEventListener('keyup',e=>{K[e.code]=false;});
/* ---------- pause menu (Esc, Menü button, Start on a controller) ---------- */
function canPause(){return (running||free)&&!over;}
function pauseGame(){if(paused||!canPause())return;paused=true;if(musEl)musEl.pause();updMusBtn();pauseAt=performance.now();for(const k in K)K[k]=false;JOY.m=0;
  $('pause').classList.remove('hide');try{if(AC&&AC.state==='running')AC.suspend();}catch(e){}
  if(locked())try{document.exitPointerLock();}catch(e){}setTimeout(()=>{try{$('pWeiter').focus();}catch(e){}},0);}
function resumeGame(){if(!paused)return;paused=false;musPlayPause();pauseAt=performance.now();$('pause').classList.add('hide');clock.getDelta();
  try{if(AC&&AC.state==='suspended')AC.resume();}catch(e){}canvas.focus();lockMouse();}
function togglePause(){paused?resumeGame():pauseGame();}
document.addEventListener('pointerlockchange',()=>{if(!locked()&&canPause()&&!paused&&performance.now()-pauseAt>350)pauseGame();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&canPause())pauseGame();});
$('bMenu').addEventListener('click',e=>{e.stopPropagation();togglePause();});
$('pWeiter').addEventListener('click',resumeGame);
$('pNeu').addEventListener('click',()=>location.reload());
if($('pMusik'))$('pMusik').addEventListener('click',musToggle);if($('pNext'))$('pNext').addEventListener('click',()=>{musErr=0;musNext();});updMusBtn();

window.addEventListener('blur',()=>{for(const k in K)K[k]=false;});
function doRoar(){if(running&&P.cd<=0&&P.stam>=10&&['ground','out','top'].includes(P.mode)){P.cd=1.2;P.stam-=10;P.roarF=0.45;roarAnim(P.g);
  scare(P.x,P.z,P.mode==='top'?9:7,42*power());play(pick(['growl0','growl1','growl2']),{vol:0.9,rate:R(0.94,1.05),important:true});}}
function doMep(low){if(running&&P.md<=0&&P.stam>=5&&['ground','out','top'].includes(P.mode)&&P.y===0){P.md=low?1.05:0.85;P.stam-=5;mepAnim(P.g,low);setTimeout(()=>mep(low),low?560:330);}}
function toggleProp(type){if(!running)return;P.prop=P.prop===type?null:type;setProp(P.g,P.prop);
  $('bFackel').classList.toggle('sel',P.prop==='torch');$('bBengal').classList.toggle('sel',P.prop==='bengal');
  play('rute_miss',{vol:0.6,rate:0.55,important:true});
  msg(P.prop==='torch'?'Fackl an – des leicht’ schee schaurig.':P.prop==='bengal'?'Bengalisches Feuer! Rot is’ s’ Dorf.':'Feuer aus.');}
function doJump(){
  if(running&&P.y===0&&P.jumpT<=0&&P.stam>=5){const h=segAt(P.z).hw,side=Math.sign(P.x)||1;
    if(P.mode==='ground'&&(Math.abs(P.x)>h-0.7||(Math.abs(P.x)>h-1.4&&P.vx*side>0.4))){vaultOut();return;}
    if(P.mode==='out'&&(Math.abs(P.x)<h+1.2||(nearFenceOut()&&P.vx*P.side<-0.4))){vaultBack();return;}}
  if(running&&(P.mode==='ground'||P.mode==='out')&&P.y===0&&P.vy===0&&P.jumpT<=0&&P.stam>=6){P.jumpT=0.11;P.stam-=6;}}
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
 tap('bJump',doJump);tap('bMep',()=>doMep(false));tap('bHax',()=>doMep(true));tap('bGrom',doRoar);tap('bKlim',()=>{if(running||free)interact();});tap('bCam',()=>{camManual=-9;W(P.x,P.z,_w3);camYaw=_w3.phi;});tap('bFackel',()=>toggleProp('torch'));tap('bBengal',()=>toggleProp('bengal'));tap('bGift',giveRute);tap('bHat',grabHat);
 document.addEventListener('gesturestart',e=>e.preventDefault());}
const PAD={x:0,y:0,m:0,cx:0,cy:0,prev:[]};
function pollPad(dt){let gp=null;try{const ps=navigator.getGamepads?navigator.getGamepads():[];for(const p of ps)if(p&&p.connected){gp=p;break;}}catch(e){}
  if(!gp){PAD.m=0;return;}
  const dz=v=>Math.abs(v)<0.15?0:v;PAD.x=dz(gp.axes[0]||0);PAD.y=dz(gp.axes[1]||0);PAD.m=Math.min(1,Math.hypot(PAD.x,PAD.y));
  if(dz(gp.axes[2]||0))camManual=time;camYaw-=dz(gp.axes[2]||0)*2.2*dt;camPitch=clamp(camPitch+dz(gp.axes[3]||0)*1.2*dt,0.08,0.9);
  const b=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),edge=i=>b(i)&&!PAD.prev[i];
  if(edge(9)&&canPause()){togglePause();PAD.prev=gp.buttons.map(x=>x.pressed);return;}
  if(paused){PAD.m=0;PAD.prev=gp.buttons.map(x=>x.pressed);return;}
  if(!running&&!over&&edge(9))$('go').click();
  if(over&&(edge(9)||edge(0)))location.reload();
  if(running){if(edge(0))doJump();if(edge(2))doMep(false);if(edge(3))doMep(true);if(edge(1))doRoar();if(edge(5))interact();if(edge(4))giveRute();if(edge(14))grabHat();if(edge(12))toggleProp('torch');if(edge(13))toggleProp('bengal');}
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
function menuMusic(e){if(running||free||musEl)return stopMenuMusic();const tg=e&&e.target;if(tg&&tg.closest&&tg.closest('a[href*="schnitz"]'))return;
  initAudio();if(!AC)return;if(AC.state==='suspended')try{AC.resume();}catch(_){}musStart();if(musEl)stopMenuMusic();}
function stopMenuMusic(){for(const ev of['pointerdown','keydown','touchend'])document.removeEventListener(ev,menuMusic,true);}
for(const ev of['pointerdown','keydown','touchend'])document.addEventListener(ev,menuMusic,true);
$('go').addEventListener('click',()=>{initAudio();loadSounds();musStart();$('start').classList.add('hide');running=true;canvas.focus();lockMouse();msg('Bleib beim Traktor. Pack ma’s – auf zum Gitter!');});
$('again').addEventListener('click',()=>location.reload());
/* ---------- start screen views: start / Krampus wählen / Bestenliste ---------- */
function setView(v){const st=$('start');if(!st||!st.setAttribute)return;st.setAttribute('data-view',v);
  for(const b of document.querySelectorAll('#start .modes button'))b.toggleAttribute&&b.toggleAttribute('aria-current',b.dataset.view===v);
  if(v==='best')hsShow($('hsStart'),null);
  try{const sc=document.querySelector('#start .card:not([hidden]) .scroll');if(sc)sc.scrollTop=0;}catch(e){}}
for(const b of document.querySelectorAll('#start [data-view]'))if(b.tagName==='BUTTON')b.addEventListener('click',()=>setView(b.dataset.view));
for(const b of document.querySelectorAll('#start .go2'))b.addEventListener('click',()=>$('go').click());
setView('home');

/* ---------- Bestenliste: Top 10 + dei eigener Platz. Online über Supabase (highscore.js), sonst nur auf dem Gerät ---------- */
const HSC=(typeof window!=='undefined'&&window.KRAMPUS_HIGHSCORE)||{};const HS_ON=!!(HSC.url&&HSC.key);const HS_T=HSC.tabelle||'highscores';
const hsH=extra=>Object.assign({apikey:HSC.key,Authorization:'Bearer '+HSC.key,'Content-Type':'application/json'},extra||{});
const hsBase=()=>HSC.url.replace(/\/+$/,'')+'/rest/v1/'+HS_T;
function lsGet(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
async function hsTop(){
  if(!HS_ON){return lsGet('krampus-hs-lokal',[]).slice().sort((a,b)=>b.score-a.score||a.t-b.t).slice(0,10);}
  const r=await fetch(hsBase()+'?select=id,name,score&order=score.desc,id.asc&limit=10',{headers:hsH()});if(!r.ok)throw new Error(r.status);return r.json();}
async function hsRank(score,id){
  if(!HS_ON){const L=lsGet('krampus-hs-lokal',[]);return {rank:L.filter(e=>e.score>score).length+1,total:L.length};}
  const r=await fetch(hsBase()+'?select=id&score=gt.'+Math.round(score),{headers:hsH({Prefer:'count=exact',Range:'0-0'})});
  const cr=(r.headers.get('content-range')||'').split('/')[1];const r2=await fetch(hsBase()+'?select=id',{headers:hsH({Prefer:'count=exact',Range:'0-0'})});
  const tot=(r2.headers.get('content-range')||'').split('/')[1];return {rank:(parseInt(cr,10)||0)+1,total:parseInt(tot,10)||0};}
async function hsSubmit(name,score){
  if(!HS_ON){const L=lsGet('krampus-hs-lokal',[]);const e={id:Date.now(),name,score,t:Date.now()};L.push(e);lsSet('krampus-hs-lokal',L.slice(-500));return e;}
  const r=await fetch(hsBase(),{method:'POST',headers:hsH({Prefer:'return=representation'}),body:JSON.stringify({name,score})});
  if(!r.ok)throw new Error(r.status);const j=await r.json();return j[0];}
function hsLi(rank,name,score,me){const li=document.createElement('li');if(me)li.className='me';
  const a=document.createElement('span');a.className='r';a.textContent=rank+'.';const b=document.createElement('span');b.textContent=name+(me?'  (du)':'');
  const c=document.createElement('span');c.className='s';c.textContent=score;li.append(a,b,c);return li;}
/* draws Top 10; "mine" = {id,name,score} of the entry to highlight (this run, or your best) */
async function hsShow(ol,mine){if(!ol)return;ol.hidden=false;ol.textContent='';const w=document.createElement('li');w.className='hsmsg';w.textContent='Wird glodn …';ol.append(w);
  const me=mine||lsGet('krampus-hs-best',null);
  const mode=$('hsMode');if(mode&&mode.textContent!==undefined)mode.textContent=HS_ON?'Alle Spieler – de besten zehn und dei eigener Platz.':'Nur auf dem Gerät gspeichert (de gemeinsame Bestenliste is no ned eingrichtet).';
  try{const top=await hsTop();ol.textContent='';
    if(!top.length){const e=document.createElement('li');e.className='hsmsg';e.textContent='No koa Eintrag – sei da Erste!';ol.append(e);return;}
    let inTop=false;top.forEach((e,i)=>{const isMe=!!(me&&e.id===me.id);if(isMe)inTop=true;ol.append(hsLi(i+1,e.name,e.score,isMe));});
    if(me&&!inTop){const rk=await hsRank(me.score,me.id);const g=document.createElement('li');g.className='gap';g.textContent='⋯';ol.append(g,hsLi(rk.rank,me.name,me.score,true));
      if(rk.total){const t=document.createElement('li');t.className='hsmsg';t.textContent='Platz '+rk.rank+' von '+rk.total;ol.append(t);}}
    const mr=ol.querySelector('.me');if(mr&&mr.scrollIntoView)try{mr.scrollIntoView({block:'nearest'});}catch(e){}}
  catch(err){ol.textContent='';const e=document.createElement('li');e.className='hsmsg';e.textContent='Bestenliste grad ned erreichbar ('+(err&&err.message||'Fehler')+').';ol.append(e);}}
let hsSent=false;
function hsPrepare(){hsSent=false;const n=$('hsName');if(n&&'value' in n)n.value=lsGet('krampus-name','');const s=$('hsSend');if(s)s.disabled=false;
  const i=$('hsInfo');if(i)i.textContent=Math.round(score)>0?'Mit '+Math.round(score)+' Punkt Spannung.':'Mit 0 Punkt kimmst ned auf d’Liste.';hsShow($('hsEnd'),null);}
async function hsSendRun(){if(hsSent)return;const n=$('hsName'),info=$('hsInfo');let name=((n&&n.value)||'').replace(/\s+/g,' ').trim().slice(0,16);
  if(!name){if(info)info.textContent='Gib zerst an Nam ei.';if(n&&n.focus)n.focus();return;}
  const sc=Math.round(score);if(sc<=0){if(info)info.textContent='Mit 0 Punkt kimmst ned auf d’Liste.';return;}
  hsSent=true;const b=$('hsSend');if(b)b.disabled=true;lsSet('krampus-name',name);if(info)info.textContent='Wird eintragn …';
  try{const e=await hsSubmit(name,sc);const mine={id:e.id,name,score:sc};const best=lsGet('krampus-hs-best',null);if(!best||sc>=best.score)lsSet('krampus-hs-best',mine);
    if(info)info.textContent='Eintragn!';await hsShow($('hsEnd'),mine);}
  catch(err){hsSent=false;if(b)b.disabled=false;if(info)info.textContent='Hat ned klappt ('+(err&&err.message||'Fehler')+') – probier’s no amoi.';}}
$('hsSend').addEventListener('click',hsSendRun);

let free=false,buaMesh=null;
function becomeBua(){$('end').classList.add('hide');if(!buaMesh){buaMesh=new THREE.Mesh(buildPerson('tiener'),personMat);scene.add(buaMesh);}
  if(!free){free=true;P.mode='bua';P.y=0;P.vy=0;P.vx=P.vz=0;if(P.prop){P.prop=null;setProp(P.g,null);}
    const s=segAt(P.z);P.side=Math.sign(P.x)||1;P.x=P.side*(s.hw+2.8);P.inStreet=false;P.g.visible=false;buaMesh.visible=true;$('bRes').hidden=false;
    msg('Larve obi – jetzt stehst als Bua hinterm Gitter. Schau da de Krampusse an … aber pass auf!','good');}
  canvas.focus();}
$('bua').addEventListener('click',becomeBua);
$('bRes').addEventListener('click',()=>{$('end').classList.remove('hide');});

/* ---------- update ---------- */
function moveInput(){let ix=(K.KeyD?1:0)-(K.KeyA?1:0),iz=(K.KeyW?1:0)-(K.KeyS?1:0);
  if(JOY.m>0.15){ix=JOY.x;iz=-JOY.y;}else if(PAD.m>0.15){ix=PAD.x;iz=-PAD.y;}if(!ix&&!iz)return null;
  const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);
  const wx=fx*iz+rx*ix,wz=fz*iz+rz*ix;W(P.x,P.z,_w3);
  const dx=-wx*_w3.tz+wz*_w3.tx,dz=-(wx*_w3.tx+wz*_w3.tz);const n=Math.hypot(dx,dz)||1;return[dx/n,dz/n];}
function lerpAng(a,b,k){let d=((b-a+Math.PI*3)%(Math.PI*2))-Math.PI;return a+d*k;}
function stepSound(g,x,z,run,vol){
  if(g.userData.bt==='rollen'){const n=g.userData.rn||3,me=g===P.g,m=me?n:Math.min(n,2),o=g.userData.rv||0;
    for(let k=0;k<m;k++){const v='schellenRolle'+((k+o)%4);
      play(v,{x,z,vol:(run?1.05:0.8)*(vol||1)*0.9,rate:R(0.96,1.04),delay:k?R(0.01,0.07):0,important:me});
      if(me||Math.random()<0.5)play(v,{x,z,vol:(run?0.6:0.42)*(vol||1),rate:R(0.95,1.05),delay:R(0.13,0.24),important:me});}
    return;}
  if(g.userData.bt==='ream'){const bl=g.userData.belt||[];if(!bl.length)return;const me=g===P.g,n=Math.min(bl.length,me?6:3);
    const order=bl.slice().sort((a,b)=>(a.id==='balken_kort'?0:1)-(b.id==='balken_kort'?0:1)||Math.random()-0.5);
    for(let k=0;k<n;k++){const e=order[k];
      /* the Balkenglocke sounds like the Krampus' big Rumpiglocke */
      if(e.id==='balken_kort'){const b=bellOf(g);play(b.n,{x,z,vol:(run?1.0:0.75)*(vol||1),rate:b.r*R(0.98,1.02),delay:k?R(0.008,0.09):0,important:me});continue;}
      play('g_'+e.id,{x,z,vol:(run?1:0.75)*(vol||1)*(GVOL[e.id]||0.7),rate:(e.r||1)*R(0.985,1.015),delay:k?R(0.008,0.09):0,important:me});}
    return;}
  const b=bellOf(g);play(b.n,{x,z,vol:(run?1.0:0.75)*(vol||1),rate:b.r*R(0.98,1.02),important:g===P.g});}

function updatePlayer(dt){
  if(K.ArrowLeft||K.ArrowRight)camManual=time;if(K.ArrowLeft)camYaw+=1.8*dt;if(K.ArrowRight)camYaw-=1.8*dt;
  P.cd-=dt;P.md-=dt;P.roarF=Math.max(0,P.roarF-dt);
  const mv=moveInput();let moving=false,run=false;
  if(P.mode==='carried'){if(hunter){P.x=hunter.x;P.z=hunter.z;P.y=1.2;}return;}
  if(P.mode==='buaHop'){P.a+=dt;const k=Math.min(1,P.a/0.9);P.x=P.fx+(P.tx-P.fx)*k;P.y=Math.sin(k*Math.PI)*1.1;place(buaMesh,P.x,P.z,P.y,P.yawP+Math.PI);
    if(k>=1){P.y=0;P.mode='bua';P.inStreet=false;}return;}
  if(P.mode==='bua'){run=!!mv&&isRun();const sp=run?3.8:1.5;if(P.stun>0)P.stun-=dt;
    const tvx=mv&&!(P.stun>0)?mv[0]*sp:0,tvz=mv&&!(P.stun>0)?mv[1]*sp:0;P.vx+=(tvx-P.vx)*Math.min(1,10*dt);P.vz+=(tvz-P.vz)*Math.min(1,10*dt);
    if(Math.hypot(P.vx,P.vz)>0.08){moving=Math.hypot(P.vx,P.vz)>0.3;if(mv)P.face=Math.atan2(-mv[0],-mv[1]);
      let nz=clamp(P.z+P.vz*dt,ZEND+0.5,ZSTART-0.5);P.z=nz;P.x+=P.vx*dt;
      if(P.inStreet){const h=segAt(nz).hw;P.x=clamp(P.x,-h+0.45,h-0.45);pushOutTractor(P);}else outClamp(P,P.side);}
    if(moving){P.walk+=dt*(run?12:8);}
    P.yawP=lerpAng(P.yawP,P.face,Math.min(1,dt*9));if(buaMesh)place(buaMesh,P.x,P.z,moving?Math.abs(Math.sin(P.walk))*0.05:0,P.yawP+Math.PI);
    return;}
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
    P.stam=clamp(P.stam+(run?-16*(1+(P.kg||0)*0.05):9)*dt,0,100);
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
    P.a+=dt;const k=Math.min(1,P.a/0.8);P.x=P.fx+(P.tx-P.fx)*k;P.y=Math.sin(k*Math.PI)*1.25;P.face=Math.atan2(-(P.tx-P.fx),0);
    if(k>=1){P.y=0;stepSound(P.g,P.x,P.z,true,0.9);if(P.mode==='climbF')P.mode='out';else{P.mode='ground';for(const p of people)if(p.chased){p.chased=false;p.ret=true;}}}}
  if(moving){const before=Math.floor(P.walk/Math.PI);P.walk+=dt*(run?11:8)*clamp(Math.hypot(P.vx,P.vz)/(run?4.6:1.9),0.4,1.1);if(Math.floor(P.walk/Math.PI)!==before&&P.y===0&&P.mode!=='ladder')stepSound(P.g,P.x,P.z,run);}
  P.yawP=lerpAng(P.yawP,P.face,Math.min(1,dt*7));place(P.g,P.x,P.z,P.y,P.yawP);
  const inAir=P.mode==='climbF'||P.mode==='climbB'||P.mode==='jump'||((P.mode==='ground'||P.mode==='out')&&P.y>0.05);
  animate(P.g,dt,{speed:moving&&P.mode!=='ladder'?(run?1.6:1):0,air:inAir?1:0,crouch:(P.jumpT>0||P.landT>0)?1:0,climb:P.mode==='ladder'?P.a*5:0,t:time,ph:P.walk});
  swingBells(P.g,P.walk,P.g.userData.rig?P.g.userData.rig.A:0);if(P.g.userData.bell)P.g.userData.bell.rotation.x=Math.sin(P.walk)*0.45*(P.g.userData.swing||1)*Math.min(1,P.g.userData.rig?P.g.userData.rig.A:1);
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
  TT.roarT-=dt;if(TT.roarT<=0&&TT.top.length){TT.roarT=R(3,6);const k=pick(TT.top);roarAnim(k);scare(TT.x,TT.z+1.4,9,15,true);play(pick(['growl0','growl1','growl2']),{x:TT.x,z:TT.z+1.4,vol:0.45,rate:R(0.85,1.1)});}
  if(near){for(const t of TT.torches){t.getWorldPosition(_wp);fireAt(_wp.x,_wp.y,_wp.z,dt,1);}
    TT.exhaust.getWorldPosition(_wp);if(Math.random()<dt*(moving?9:4))emit(SMOKE,{x:_wp.x,y:_wp.y,z:_wp.z,vx:R(-0.1,0.1),vy:R(0.8,1.3),vz:R(0.4,0.8),t:0,life:R(1.8,2.8),s0:0.2,s1:1.5,a:0.45,c:[0.08,0.08,0.08],fin:0.1,fo:0.4,drag:0.4});}
  if(TT.light)TT.light.intensity=1.2+Math.random()*0.4;
  return moving;}
function updateTractor(dt){
  for(const TT of tractors)stepTractor(TT,dt);
  const d=Math.hypot(P.x-T.x,P.z-T.z);setLoop('engine',T.arr||T.stopT>0?0.14:0.28,T.x,T.z-1);
  if(!free&&P.mode!=='top'&&P.mode!=='ladder'){
    if(d>25){honkT-=dt;if(honkT<=0){honkT=4;honk();msg('Z’weit weg von da Pass – zruck zum Traktor!','bad');}}else honkT=0;
    farT=d>40?farT+dt:Math.max(0,farT-dt*2);if(farT>10)endGame('ver');}}
function honk(){play('horn',{x:T.x,z:T.z-1,vol:0.9});}

/* ---------- after the Lauf: a Krampus jumps the barrier, chases the Bua and carries him off on his shoulder ---------- */
let hunter=null,huntCool=3,teenHunter=null,teenCool=10;
function outClamp(o,side){const h=segAt(o.z).hw;o.x=side*clamp(Math.abs(o.x)*(Math.sign(o.x)===side?1:-1),h+0.6,h+4.4);}
function endHunt(n){if(n.prey){for(const p of n.prey)if(p.chaser===n){p.chased=false;p.chaser=null;if(!p.caught)p.ret=true;}n.prey=null;teenHunter=null;teenCool=R(16,28);n.hitDone=false;n.choice=undefined;n.st=null;n.y=0;n.t=0;if(n.g.userData.rig)n.g.userData.rig.carry=!!n.g.userData.prop;return;}
  n.hitDone=false;n.choice=undefined;n.st=null;n.y=0;n.t=0;hunter=null;huntCool=R(6,10);if(n.g.userData.rig)n.g.userData.rig.carry=!!n.g.userData.prop;}
function dropBua(n){scene.add(buaMesh);buaMesh.rotation.set(0,0,0);buaMesh.scale.setScalar(1);P.mode='bua';P.inStreet=true;P.y=0;P.vx=P.vz=0;
  const h=segAt(n.z).hw;P.x=clamp(n.x+1.2,-h+0.5,h-0.5);P.z=n.z+1;msg('Da Krampus lasst di beim Traktor obi. Schnell zruck hinters Gitter (E)!','bad');endHunt(n);}
function preyOf(n){if(!n.prey)return P;let best=null,bd=1e9;for(const p of n.prey){if(p.caught)continue;const d=(p.x-n.x)**2+(p.z-n.z)**2;if(d<bd){bd=d;best=p;}}return best;}
function huntStep(n,dt){
  const side=n.prey?n.preySide:(P.side||1);let mv=false,run=false,air=0;n.stT+=dt;const Q=preyOf(n);
  if(n.prey&&!Q&&n.st==='chase'){n.st='backFence';n.stT=0;}
  const go=(tx,tz,sp,out)=>{const dx=tx-n.x,dz=tz-n.z,d=Math.hypot(dx,dz);if(d>0.2){n.x+=dx/d*Math.min(d,sp*dt);n.z+=dz/d*Math.min(d,sp*dt);n.face=Math.atan2(-dx,-dz);mv=true;run=sp>3;}
    if(out)outClamp(n,side);else{const h=segAt(n.z).hw;n.x=clamp(n.x,-h+0.45,h-0.45);pushOutTractor(n);}return d;};
  if(n.st==='toFence'){const tz=Q?Q.z:n.z,h=segAt(tz).hw;if(go(side*(h-0.5),tz,3.8,false)<0.3||n.stT>10){if(n.prey)for(const p of n.prey)if(!p.caught){p.chased=true;p.chaser=n;p.ret=false;}n.st='jumpOut';n.stT=0;n.fx=n.x;n.tx2=side*(segAt(n.z).hw+0.9);
      roarAnim(n.g);play(pick(['growl0','growl1','growl2']),{x:n.x,z:n.z,vol:1,important:true});}}
  else if(n.st==='jumpOut'||n.st==='jumpIn'){const k=Math.min(1,n.stT/0.75);n.x=n.fx+(n.tx2-n.fx)*k;n.y=Math.sin(k*Math.PI)*1.25;n.face=Math.atan2(-(n.tx2-n.fx),0);air=1;
    if(k>=1){n.y=0;stepSound(n.g,n.x,n.z,true,1.1);n.st=n.st==='jumpOut'?'chase':(n.carry?'return':'done');n.stT=0;}}
  else if(n.st==='chase'&&n.prey){const d=Q?Math.hypot(Q.x-n.x,Q.z-n.z):99;
    if(Q&&d<0.95&&Math.random()<0.5){mepAnim(n.g,true);setTimeout(()=>play('rute_hit',{x:n.x,z:n.z,vol:0.7}),560);yelp(Q);Q.fear=Math.min(110,Q.fear+40);n.st='backFence';n.stT=0;}
    else if(Q&&d<0.95){Q.caught=true;Q.chased=false;Q.chaser=null;Q.bx=Q.x;Q.bz=Q.z;Q.fear=70;Q.col=SOOT;
      mepAnim(n.g,true);play('scream2',{x:Q.x,z:Q.z,vol:0.8,rate:1.15});if(Math.abs(n.z-P.z)<18)msg('A anderer Krampus hat an Buam dawischt – Ruaß auf d’Wangen!');
      n.st='backFence';n.stT=0;}
    else if(n.stT>12){n.st='backFence';n.stT=0;}
    else if(Q){go(Q.x,Q.z,3.6,true);if((n.buaT=(n.buaT||0)-dt)<=0){n.buaT=R(1.5,3);roarAnim(n.g);play(pick(['growl0','growl1','growl2']),{x:n.x,z:n.z,vol:0.6});}}}
  else if(n.st==='chase'){const d=Math.hypot(P.x-n.x,P.z-n.z);
    if(n.choice===undefined)n.choice=Math.random()<0.5?'hit':'carry';
    if(d<1.1&&P.mode==='bua'&&!P.inStreet&&n.choice==='hit'&&!n.hitDone){ /* either a whack on the legs … */
      n.hitDone=true;mepAnim(n.g,true);n.st='hit';n.stT=0;
      setTimeout(()=>{play('rute_hit',{x:n.x,z:n.z,vol:1,important:true});play('yelp1',{x:P.x,z:P.z,vol:1,rate:0.85,important:true});
        msg('Klatsch! A Hieb mit da Ruatn auf d’Haxn.','bad');P.stun=0.6;const dx=P.x-n.x,dz=P.z-n.z,l=Math.hypot(dx,dz)||1;P.vx=dx/l*3;P.vz=dz/l*3;},560);}
    else if(d<0.9&&P.mode==='bua'&&!P.inStreet){ /* … or onto the shoulder */
      n.carry=true;n.st='carryFence';n.stT=0;P.mode='carried';n.g.add(buaMesh);
      buaMesh.position.set(-1.05,1.42,0.05);buaMesh.rotation.set(0,0,-Math.PI/2);if(n.g.userData.rig)n.g.userData.rig.carry=true;
      play('scream1',{x:n.x,z:n.z,vol:1,rate:0.8,important:true});msg('Dawischt! Da Krampus packt di und tragt di auf da Schulter davo!','bad');}
    else if(d>18||n.stT>14||P.inStreet){n.st='backFence';n.stT=0;}
    else{go(P.x,P.z,3.8,true);if((n.buaT=(n.buaT||0)-dt)<=0){n.buaT=R(1.5,3);roarAnim(n.g);play(pick(['growl0','growl1','growl2']),{x:n.x,z:n.z,vol:0.9});}}}
  else if(n.st==='hit'){if(n.stT>1.1){n.st='backFence';n.stT=0;}}
  else if(n.st==='carryFence'||n.st==='backFence'){const h=segAt(n.z).hw;if(go(side*(h+0.9),n.z,n.carry?2.4:3,true)<0.3||n.stT>6){n.st='jumpIn';n.stT=0;n.fx=n.x;n.tx2=side*(h-0.5);}}
  else if(n.st==='return'){if(go(n.T.x+1.2,n.T.z+4.2,2.2,false)<0.6||n.stT>9){n.carry=false;dropBua(n);}}
  else if(n.st==='done'){endHunt(n);}
  if(n.carry){buaMesh.rotation.y=Math.sin(time*9)*0.12;buaMesh.rotation.x=Math.sin(time*7)*0.08;}
  if(mv){const b=Math.floor(n.ph/Math.PI);n.ph+=dt*(run?11:8);if(Math.floor(n.ph/Math.PI)!==b)stepSound(n.g,n.x,n.z,run,0.9);}
  n.yawP=lerpAng(n.yawP||0,n.face,Math.min(1,dt*8));place(n.g,n.x,n.z,n.y||0,n.yawP);
  animate(n.g,dt,{speed:mv?(run?1.6:1):0,air,t:time,ph:n.ph});swingBells(n.g,n.ph,mv?1.2:0.2);
  if(n.g.userData.bell)n.g.userData.bell.rotation.x=Math.sin(n.ph)*0.4*(n.g.userData.swing||1);}
function npcMep(n,low){const fx=-Math.sin(n.yawP||0),fz=-Math.cos(n.yawP||0);let best=null,bd=9;
  for(const p of people){if(p.type==='kind')continue;const dx=p.x-n.x,dz=p.z-n.z,d=Math.hypot(dx,dz);if(d<2.1&&d<bd&&(dx*fx+dz*fz)/(d||1)>0.2){bd=d;best=p;}}
  play(best?'rute_hit':'rute_miss',{x:n.x,z:n.z,vol:0.6});
  if(best){best.fear=Math.min(110,best.fear+(low?35:42));yelp(best);}}
/* ---------- Krampusse on the stellage: ride, walk up there, climb down (or jump), climb up ---------- */
const SPOTS=[[-0.8,0.8],[0.75,1.3],[-0.1,2.1],[0.85,2.2],[-0.95,1.75],[0.15,0.6]],LADDER_T=3.0;
function freeSpot(TT,self){let best=SPOTS[0],bs=-1;for(const sp of SPOTS){let m=9;
    for(const n of npcs)if(n!==self&&n.T===TT&&(n.top==='ride'||n.top==='topWalk'))m=Math.min(m,Math.hypot(n.lx-sp[0],n.lz-sp[1]));
    if(TT===T&&P.mode==='top')m=Math.min(m,Math.hypot(P.lx-sp[0],P.lz-sp[1]));if(m>bs){bs=m;best=sp;}}return best;}
function toTop(n,TT){TT.g.add(n.g);n.g.position.set(n.lx,2.46,n.lz);n.g.rotation.set(0,n.face,0);if(!TT.top.includes(n.g))TT.top.push(n.g);}
function leaveTop(n,TT){const i=TT.top.indexOf(n.g);if(i>=0)TT.top.splice(i,1);scene.add(n.g);n.g.rotation.set(0,0,0);}
function swapRiders(TT,dt){
  if((TT.swapT-=dt)>0||TT.ladder)return;TT.swapT=R(7,15);
  if(TT===T&&(P.mode==='ladder'||(P.mode==='top'&&Math.random()<0.5)))return;
  const riders=npcs.filter(n=>n.T===TT&&n.top==='ride'),going=npcs.filter(n=>n.T===TT&&(n.top==='toLadder'||n.top==='ladderUp')).length,cnt=TT.top.length+going;
  if(riders.length&&(cnt>=4||(cnt>1&&Math.random()<0.5))){const n=pick(riders);
    if(Math.random()<0.3){n.top='topWalk';n.next='jump';n.tlx=clamp(n.lx,-1,1);n.tlz=2.55;}
    else{n.top='topWalk';n.next='down';n.tlx=0;n.tlz=2.6;TT.ladder=n;}n.stT=0;return;}
  if(cnt<4){let best=null,bd=12;for(const n of npcs){if(n.T!==TT||n.st||n.top)continue;const d=Math.hypot(n.x-TT.x,n.z-(TT.z+3.7));if(d<bd){bd=d;best=n;}}
    if(best){best.top='toLadder';best.stT=0;TT.ladder=best;}}}
function topStep(n,dt){const TT=n.T,k=n.g;let mv=false,climb=0,air=0;n.stT=(n.stT||0)+dt;
  if(n.top==='ride'||n.top==='topWalk'){
    if(n.top==='topWalk'){const dx=n.tlx-n.lx,dz=n.tlz-n.lz,d=Math.hypot(dx,dz);
      if(d>0.05){const st=Math.min(d,1.3*dt);n.lx+=dx/d*st;n.lz+=dz/d*st;n.face=Math.atan2(-dx,-dz);mv=true;}
      else if(n.next==='down'){leaveTop(n,TT);n.top='ladderDown';n.a=0;}
      else if(n.next==='jump'){leaveTop(n,TT);n.top='jumpDown';n.a=0;n.fz=n.lz;roarAnim(k);play(pick(['growl0','growl1','growl2']),{x:TT.x,z:TT.z+2.5,vol:0.6});}
      else{n.top='ride';n.ry=n.face;}}
    if(n.top==='ride'||n.top==='topWalk'){
      if(n.top==='ride'&&(n.wT=(n.wT||R(4,9))-dt)<=0){n.wT=R(5,11);const sp=freeSpot(TT,n);if(Math.hypot(sp[0]-n.lx,sp[1]-n.lz)>0.4){n.top='topWalk';n.next=null;n.tlx=sp[0];n.tlz=sp[1];}}
      const w=n.top==='ride'?1:0.4,i=n.ph;k.position.set(n.lx,2.46,n.lz);
      n.yawP=lerpAng(n.yawP||0,n.top==='ride'?n.ry:n.face,Math.min(1,dt*5));k.rotation.set(Math.sin(time*2.3+i)*0.08*w,n.yawP,Math.sin(time*3+i*1.7)*0.16*w);
      n.x=TT.x+n.lx;n.z=TT.z+n.lz;
      if(mv){const b=Math.floor(n.ph/Math.PI);n.ph+=dt*7;if(Math.floor(n.ph/Math.PI)!==b&&Math.hypot(n.x-P.x,n.z-P.z)<16)stepSound(k,n.x,n.z,false,0.4);}
      if(k.visible)animate(k,dt,{speed:mv?0.8:0,t:time+i*2,ph:mv?n.ph:undefined});
      if(k.visible&&k.userData.bellsNear)swingBells(k,n.ph,mv?0.8:0.15);return;}}
  if(n.top==='ladderDown'||n.top==='ladderUp'){n.a+=dt;const q=Math.min(1,n.a/LADDER_T),y=2.46*(n.top==='ladderDown'?1-q:q);
    n.x=TT.x;n.z=TT.z+3.32;n.face=0;n.yawP=0;place(k,n.x,n.z,y,0);climb=n.a*5;
    if(Math.floor(n.a*2.5)!==Math.floor((n.a-dt)*2.5)&&Math.hypot(n.x-P.x,n.z-P.z)<16)stepSound(k,n.x,n.z,false,0.35);
    if(q>=1){TT.ladder=null;
      if(n.top==='ladderDown'){n.z=TT.z+3.9;n.top=null;n.st=null;n.t=0;n.y=0;}
      else{n.lx=0;n.lz=2.35;n.face=Math.PI;n.yawP=Math.PI;toTop(n,TT);const sp=freeSpot(TT,n);n.top='topWalk';n.next=null;n.tlx=sp[0];n.tlz=sp[1];
        if(Math.random()<0.6){roarAnim(k);play(pick(['growl0','growl1','growl2']),{x:n.x,z:n.z,vol:0.55,rate:R(0.9,1.05)});}}}}
  else if(n.top==='jumpDown'){n.a+=dt;const q=Math.min(1,n.a/0.75);n.x=TT.x+n.lx;n.z=TT.z+n.fz+q*(3.9-n.fz);const y=2.46*(1-q)+Math.sin(q*Math.PI)*0.6;
    n.face=Math.PI;n.yawP=Math.PI;place(k,n.x,n.z,y,Math.PI);air=1;
    if(q>=1){n.top=null;n.st=null;n.t=0;n.y=0;stepSound(k,n.x,n.z,true,1);scare(n.x,n.z,5,14,true);}}
  else if(n.top==='toLadder'){const tx=TT.x,tz=TT.z+3.7,dx=tx-n.x,dz=tz-n.z,d=Math.hypot(dx,dz);
    if(d>0.25){const st=Math.min(d,2.6*dt);n.x+=dx/d*st;n.z+=dz/d*st;n.face=Math.atan2(-dx,-dz);mv=true;}
    else{n.top='ladderUp';n.a=0;}
    if(n.stT>15){n.top=null;TT.ladder=null;n.t=0;}
    if(mv){const b=Math.floor(n.ph/Math.PI);n.ph+=dt*8;if(Math.floor(n.ph/Math.PI)!==b&&Math.hypot(n.x-P.x,n.z-P.z)<16)stepSound(k,n.x,n.z,false,0.45);}
    n.yawP=lerpAng(n.yawP||0,n.face,Math.min(1,dt*6));place(k,n.x,n.z,0,n.yawP);}
  if(k.visible)animate(k,dt,{speed:mv?1:0,air,climb,t:time,ph:n.ph});
  if(k.visible&&k.userData.bellsNear)swingBells(k,n.ph,mv?1:0.2);}
/* draw only the Krampusse that can be seen: far away or behind the camera they are hidden, bells only close by */
const _cv=new THREE.Vector3(),_cf=new THREE.Vector3(),KFAR=TOUCH?48:64;
function cullK(){camera.getWorldDirection(_cf);
  for(const g of allK){if(g===P.g){g.visible=true;continue;}g.getWorldPosition(_cv);
    const dx=_cv.x-camera.position.x,dy=_cv.y-camera.position.y,dz=_cv.z-camera.position.z,d=Math.hypot(dx,dy,dz);
    const vis=d<KFAR&&(d<7||(dx*_cf.x+dy*_cf.y+dz*_cf.z)/d>0.3);g.visible=vis;
    const nb=vis&&d<20;if(g.userData.bells&&g.userData.bellsNear!==nb){for(const b of g.userData.bells)b.sw.visible=nb;}g.userData.bellsNear=nb;}}
const PBW=4,PBIN=[];function pbi(z){return Math.max(0,Math.floor((z-ZEND+30)/PBW));}
function binPeople(){for(const b of PBIN)if(b)b.length=0;for(const p of people){const i=pbi(p.z);(PBIN[i]||(PBIN[i]=[])).push(p);}}
function updateNPCs(dt){
  binPeople();
  if(P.mode==='out')for(let bi=pbi(P.z-4),be=pbi(P.z+4);bi<=be;bi++)if(PBIN[bi])for(const p of PBIN[bi])
    if(p.taunt&&!p.caught&&!p.chased&&p.side===P.side&&Math.hypot(p.x-P.x,p.z-P.z)<4.5){chaseGroup(p.group);msg('De Buam rennan davo!','good');}
  for(const TT of tractors)swapRiders(TT,dt);
  if(free&&!hunter&&P.mode==='bua'&&!P.inStreet&&(huntCool-=dt)<=0){let best=null,bd=18;
    for(const n of npcs){if(n.st||n.top)continue;const d=Math.abs(n.z-P.z);if(d<bd){bd=d;best=n;}}
    if(best){hunter=best;best.st='toFence';best.stT=0;msg('A Krampus hat di gsehn …','bad');}else huntCool=1;}
  if(running&&!teenHunter&&(teenCool-=dt)<=0){teenCool=2;
    const groups={};for(const p of people)if(p.taunt&&!p.caught&&!p.chased)(groups[p.group]=groups[p.group]||[]).push(p);
    for(const gi in groups){const grp=groups[gi],z=grp[0].z;if(Math.abs(z-P.z)<4&&P.mode==='out')continue;
      let best=null,bd=14;for(const n of npcs){if(n.st||n.top)continue;const d=Math.abs(n.z-z);if(d<bd){bd=d;best=n;}}
      if(best){teenHunter=best;best.prey=grp;best.preySide=grp[0].side;best.st='toFence';best.stT=0;break;}}}
  for(const n of npcs){
    if(n.top){topStep(n,dt);continue;}
    if(n.st){huntStep(n,dt);continue;}
    n.t-=dt;if(n.t<=0){n.t=R(2.5,5);n.tz=clamp(n.T.z+R(-19,13),ZEND+2,ZSTART-2);const hw=segAt(n.tz).hw;
      n.tx=Math.random()<0.6?(Math.random()<0.5?-1:1)*(hw-0.6):R(-hw+0.6,hw-0.6);n.sp=R(1.6,3.8);}
    const dx=n.tx-n.x,dz=n.tz-n.z,d=Math.hypot(dx,dz);let mv=false;
    if(d>0.3){mv=true;let nx=n.x+dx/d*n.sp*dt,nz=n.z+dz/d*n.sp*dt;if(Math.abs(nx)>segAt(nz).hw-0.45&&segAt(nz)!==segAt(n.z))nz=n.z;
      const hw=segAt(nz).hw;n.x=clamp(nx,-hw+0.45,hw-0.45);n.z=nz;n.face=Math.atan2(-dx,-dz);}
    for(const o of npcs){if(o===n||o.top||o.st)continue;const ddz=o.z-n.z;if(ddz>0.85||ddz<-0.85)continue;const ddx=o.x-n.x,dd=Math.hypot(ddx,ddz);
      if(dd<0.85&&dd>0.001){const q=(0.85-dd)*0.5/dd;n.x-=ddx*q;n.z-=ddz*q;}}
    {const h2=segAt(n.z).hw;n.x=clamp(n.x,-h2+0.45,h2-0.45);}
    pushOutTractor(n);
    const hw=segAt(n.z).hw;
    if(Math.abs(n.x)>hw-1.2){n.roarT-=dt;if(n.roarT<=0){n.roarT=R(3.5,8);scare(n.x,n.z,6.5,30,true);
      if(Math.random()<0.4){const lo=Math.random()<0.5;mepAnim(n.g,lo);setTimeout(()=>npcMep(n,lo),lo?560:330);}
      else{roarAnim(n.g);play(pick(['growl0','growl1','growl2']),{x:n.x,z:n.z,vol:0.5,rate:R(0.88,1.08)});}}}
    {const fire=n.prop?(n.prop==='bengal'?6:3):0;for(let bi=pbi(n.z-4),be=pbi(n.z+4);bi<=be;bi++)if(PBIN[bi])for(const p of PBIN[bi]){if(Math.abs(p.z-n.z)<4){const e=Math.hypot(p.x-n.x,p.z-n.z);if(e<4){const add=((4-e)*3.5+(e<3.2?fire*(1-e/3.2):0))*dt;if(p.type==='kind'){if(p.fear<KID_CAP)p.fear=Math.min(KID_CAP,p.fear+add*0.3);}else p.fear=Math.min(110,p.fear+add);}}}}
    if(mv){const b=Math.floor(n.ph/Math.PI);n.ph+=dt*(n.sp>3?11:8);const nb=Math.floor(n.ph/Math.PI);if(nb!==b&&nb%2===0&&Math.hypot(n.x-P.x,n.z-P.z)<16)stepSound(n.g,n.x,n.z,n.sp>3,n.own?0.5:0.4);}
    n.yawP=lerpAng(n.yawP||0,n.face,Math.min(1,dt*5));place(n.g,n.x,n.z,0,n.yawP);
    if(n.g.visible)animate(n.g,dt,{speed:mv?(n.sp>3?1.5:1):0,t:time,ph:n.ph});
    if(n.g.userData.bellsNear)swingBells(n.g,n.ph,mv?1:0.1);if(n.g.userData.bell)n.g.userData.bell.rotation.x=Math.sin(n.ph)*0.35*(n.g.userData.swing||1)*(mv?1:0.2);}
  /* hand-held fire */
  let tN=null,tD=1e9,bN=null,bD=1e9;
  for(const h of handLights){const f=h.k.userData.flame||h.k.userData.tip;f.getWorldPosition(_wp);
    h.l.position.copy(_wp);h.l.intensity=h.type==='bengal'?1.8+Math.random()*0.9:1.2+Math.random()*0.5;
    if(h.type==='bengal')bengalAt(_wp.x,_wp.y,_wp.z,dt);else fireAt(_wp.x,_wp.y,_wp.z,dt,0.8);
    W(P.x,P.z,_w3);const d=Math.hypot(_wp.x-_w3.x,_wp.z-_w3.z);if(h.type==='bengal'){if(d<bD){bD=d;bN=_wp.clone();}}else if(d<tD){tD=d;tN=_wp.clone();}}
  for(const h of propFx){if(!h.k.visible)continue;const f=h.k.userData.flame||h.k.userData.tip;f.getWorldPosition(_wp);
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

const giftIM=(()=>{const g=new THREE.CylinderGeometry(0.012,0.03,0.55,5);g.translate(0,0.27,0);
  const m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({color:0x5a3a20}),GIFT_MAX);m.count=0;m.frustumCulled=false;scene.add(m);return m;})();
let laughGap=0,peopleDone=false;
const KPOS=[];
const KBIN=[];function kbi(z){return Math.max(0,Math.floor((z-ZEND+30)/10));}
function nearK(p){let best=null,bd=100;const i=kbi(p.z);for(let bi=i-1;bi<=i+1;bi++){const B=KBIN[bi];if(!B)continue;for(const k of B){if(Math.abs(k.z-p.z)>10)continue;const d=(k.x-p.x)**2+(k.z-p.z)**2;if(d<bd){bd=d;best=k;}}}return best;}
function updatePeople(dt){
  KPOS.length=0;if(!free)KPOS.push({x:P.x,z:P.z});for(const n of npcs)if(Math.abs(n.z-P.z)<95)KPOS.push({x:n.x,z:n.z});
  for(const b of KBIN)if(b)b.length=0;for(const k of KPOS){const i=kbi(k.z);(KBIN[i]||(KBIN[i]=[])).push(k);}
  const pw=power(),runB=isRun()?1.4:1,ground=P.mode==='ground'||P.mode==='out';let near=0;
  laughGap-=dt;let hiUsed=0;for(const v of variants){v.nH=0;v.nL=0;}
  for(const p of people){
    const dzP=Math.abs(p.z-P.z);if(dzP<14)near++;
    p.fear=Math.max(0,p.fear-7*dt);if(p.gift){p.giftT+=dt;if(p.fear>25)p.fear=25;}
    if(ground&&dzP<4){const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<4)p.fear=Math.min(110,p.fear+(4-d)*7*dt*pw*runB);}
    let moving=false,ty=-p.side*Math.PI/2;
    if(p.ko){const r=kidStep(p,dt);moving=r.m;ty=r.ty;}
    else if(p.chased&&!p.caught){
      const C=p.chaser||P,dx=p.x-C.x,dz=p.z-C.z,d=Math.hypot(dx,dz)||1,hot=p.chaser?p.chaser.st==='chase':P.mode==='out';
      if(hot&&d<9){let vx=dx/d,vz=dz/d+(dz>0?0.6:-0.6);const n=Math.hypot(vx,vz);p.x+=vx/n*4.1*dt;p.z+=vz/n*4.1*dt;moving=true;ty=Math.atan2(vx,vz);}
      const s=segAt(p.bz);p.x=p.side*clamp(Math.abs(p.x),s.hw+0.6,s.hw+4.6);p.z=clamp(p.z,s.z1+0.5,s.z0-0.5);
      if(!p.chaser&&P.mode==='out'&&d<1.05)catchTeen(p,'Dawischt! An Ruaß auf d’Wangen.');
    }else if(p.ret){const dx=p.bx-p.x,dz=p.bz-p.z,d=Math.hypot(dx,dz);if(d<0.2)p.ret=false;else{const k=Math.min(d,1.6*dt)/d;p.x+=dx*k;p.z+=dz*k;moving=true;ty=Math.atan2(dx,dz);}}
    else if(p.flee>0){p.flee-=dt;const out=p.side;p.x+=out*3.6*dt;moving=true;ty=out>0?Math.PI/2:-Math.PI/2;
      const s=segAt(p.bz);p.x=p.side*clamp(Math.abs(p.x),s.hw+0.5,s.hw+4.2);}
    else{const tx=p.side*(Math.abs(p.bx)+(p.caught?0:p.fear/100*0.9));const k=Math.min(1,dt*3);p.x+=(tx-p.x)*k;p.z+=(p.bz-p.z)*k;
      const kz=nearK(p);if(kz){const a=Math.atan2(kz.x-p.x,kz.z-p.z);ty=-p.side*Math.PI/2+clamp(((a+p.side*Math.PI/2+Math.PI*3)%(Math.PI*2))-Math.PI,-0.8,0.8);}}
    const Z=ZONE[p.type],st=p.fear<Z[0]?0:p.fear<Z[1]?1:2;p.cool-=dt;
    if(st===2&&p.state!==2&&p.cool<=0){p.cool=10;
      const mine=!free&&Math.hypot(p.x-P.x,p.z-P.z)<7;
      if(p.type==='kind'){play(pick(['cry0','cry1']),{x:p.x,z:p.z,vol:1.9,reach:16,rate:R(0.95,1.08),important:true});duck(4.5);p.cry=5;
        if(mine){warns++;cried++;msg('A Kind plärrt. Da Ordner verwarnt di ('+warns+'/3).','bad');if(warns>=3)endGame('huilen');}}
      else if(p.type==='toerist'){p.flee=1.3;p.bx=p.side*(Math.abs(p.bx)+2.2);play(pick(['scream0','scream1','scream2']),{x:p.x,z:p.z,vol:0.75,rate:R(0.95,1.1),important:true});if(mine){ran++;score=Math.max(0,score-10);msg('A Tourist rennt davo.','bad');}}
      else{if(p.type!=='tiener'){p.flee=0.6;}play(pick(['scream0','scream1','scream2','yelp0']),{x:p.x,z:p.z,vol:0.6,rate:p.type==='oudere'?0.85:R(0.95,1.1)});
        if(p.type==='oudere'&&mine){score=Math.max(0,score-5);msg('A Oider vom Dorf schüttelt in Kopf.');}}}
    p.state=st;if(st===1&&dzP<12)score+=dt*0.5*WEIGHT[p.type];
    const bob=p.taunt&&!p.chased&&!p.caught;
    if(bob&&dzP<9&&p.fear<35&&laughGap<=0&&(p.laughT-=dt)<=0){p.laughT=R(5,9);laughGap=2;play(pick(['laugh0','laugh1']),{x:p.x,z:p.z,vol:0.6,rate:R(0.95,1.1)});}
    if(p.cry>0)p.cry-=dt;
    /* instance transform */
    p.yaw=lerpAng(p.yaw,ty,Math.min(1,dt*6));if(moving)p.runPh+=dt*13;
    let y=0;if(bob)y=Math.abs(Math.sin(time*6+p.ph))*0.18;if(moving)y=Math.abs(Math.sin(p.runPh))*0.07;if(p.ko)y+=p.koY||0;
    const lean=-(st===2?0.18:st===1?0.07:0)+(moving?0.12:0),shake=(st===2||p.cry>0)?Math.sin(time*40+p.ph)*0.035:0;
    /* body language for the vertex shader */
    {const k=Math.min(1,dt*5),tS=st===2||p.cry>0?1:st===1?0.28:0,tT=bob?1:0;
      const tC=(p.type==='kind'||(p.type==='toerist'&&!p.v.spec.phone)||(p.type==='tiener'&&!p.taunt))&&st===0&&!moving&&dzP<11&&p.cheerP>0.5?1:0;
      p.aW+=((moving?1:0)-p.aW)*Math.min(1,dt*8);p.aS+=(tS-p.aS)*k;p.aC+=(tC-p.aC)*k*0.6;p.aT+=(tT-p.aT)*k;
      p.aH=Math.sin(time*0.37+p.ph*3)*0.45*(1-p.aS)*(dzP<40?1:0);}
    if(dzP>90&&peopleDone){const fx=p.m16[12]-camera.position.x,fz=p.m16[14]-camera.position.z;if(!p.ko&&fx*fx+fz*fz<PFAR*PFAR){const im=p.v.imLo,i=p.v.nL++;im.instanceMatrix.array.set(p.m16,i*16);im.setColorAt(i,p.col||WHITE);
        const AA=im.geometry.attributes.animA.array,BB=im.geometry.attributes.animB.array;AA.fill(0,i*4,i*4+4);BB.fill(0,i*4,i*4+4);}continue;}
    W(p.x+shake,p.z,_w3);
    dummy.position.set(_w3.x,_w3.y+y,_w3.z);dummy.rotation.order='YXZ';dummy.rotation.set(lean,p.yaw+_w3.phi,0);dummy.scale.setScalar(p.sc);dummy.updateMatrix();
    p.m16.set(dummy.matrix.elements);
    if(p.ko&&kidMesh){kidMesh.position.copy(dummy.position);kidMesh.quaternion.copy(dummy.quaternion);kidMesh.scale.copy(dummy.scale);}
    else if((_w3.x-camera.position.x)**2+(_w3.z-camera.position.z)**2<PFAR*PFAR){const cx=_w3.x-camera.position.x,cz=_w3.z-camera.position.z,hiOK=cx*cx+cz*cz<HID*HID&&hiUsed<HIMAX&&p.v.nH<p.v.im.cap;
      const im=hiOK?p.v.im:p.v.imLo,i=hiOK?p.v.nH++:p.v.nL++;if(hiOK)hiUsed++;
      im.setMatrixAt(i,dummy.matrix);im.setColorAt(i,p.col||WHITE);
      const AA=im.geometry.attributes.animA.array,BB=im.geometry.attributes.animB.array,o=i*4;
      AA[o]=p.runPh;AA[o+1]=p.aW;AA[o+2]=p.aS;AA[o+3]=p.aC;BB[o]=p.aT;BB[o+1]=p.aH;BB[o+2]=time*1.6+p.ph;BB[o+3]=0;}
    dummy.rotation.set(0,0,0);dummy.scale.setScalar(dzP<30?1:0.001);dummy.position.set(_w3.x,_w3.y+y+(p.type==='kind'?1.3:1.95)*p.sc*(p.type==='kind'?1.05:1),_w3.z);dummy.updateMatrix();
    if(p.gift&&p.gi!==undefined){const hs=-p.side;W(p.x+hs*0.18,p.z+0.12,_w3);dummy.position.set(_w3.x,_w3.y+y+0.55*p.sc,_w3.z);
      dummy.rotation.set(0,p.yaw+_w3.phi,hs*(0.5+Math.sin(time*7+p.ph)*0.45*Math.max(0.25,1-p.giftT/6)));dummy.scale.setScalar(1);dummy.updateMatrix();giftIM.setMatrixAt(p.gi,dummy.matrix);
      dummy.rotation.set(0,0,0);dummy.position.set(_w3.x,_w3.y+y+(p.type==='kind'?1.3:1.95)*p.sc*(p.type==='kind'?1.05:1),_w3.z);dummy.scale.setScalar(dzP<30?1:0.001);dummy.updateMatrix();}
    markIM.setMatrixAt(p.mi,dummy.matrix);markIM.setColorAt(p.mi,bob?MC[3]:MC[st]);}
  peopleDone=true;
  for(const v of variants){v.im.count=v.nH;v.imLo.count=v.nL;
    for(const im of[v.im,v.imLo]){im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.geometry.attributes.animA.needsUpdate=true;im.geometry.attributes.animB.needsUpdate=true;}}
  markIM.instanceMatrix.needsUpdate=true;markIM.instanceColor.needsUpdate=true;giftIM.instanceMatrix.needsUpdate=true;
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
  b.textContent=free?'Als Bua unterwegs':P.mode==='top'?'Obn am Gerüst':far?'Z’weit vom Traktor':P.mode==='out'?'Hinterm Gitter':'Bei da Pass';b.className=far?'far':'';
  let pr='';
  if(running){if(P.mode==='ground'){if(nearLadder())pr='d’Loata aufi aufs Gerüst';else if(tauntHere()>=0)pr='übers Gitter, de Buam nach';else if(nearFence())pr='übers Gitter springen';}
    else if(P.mode==='out'&&Math.abs(P.x)<s.hw+1.7)pr='zruck übers Gitter springen';else if(P.mode==='top')pr='vom Gerüst obispringen';}
  if(free&&P.mode==='bua'&&P.inStreet&&Math.abs(P.x)>s.hw-1.3)pr='zruck hinters Gitter';
  {let kid=false;if(running&&gifts>0&&(P.mode==='ground'||P.mode==='out'))for(let bi=pbi(P.z-3),be=pbi(P.z+3);bi<=be&&!kid;bi++)if(PBIN[bi])for(const p of PBIN[bi])if(p.type==='kind'&&!p.gift&&Math.hypot(p.x-P.x,p.z-P.z)<2.6){kid=true;break;}
    $('bGift').classList.toggle('ready',kid);
  $('bKlim').classList.toggle('ready',!!pr);if(pr)pr=(TOUCH?'Klettern: ':'E: ')+pr;
  if(kid)pr=(pr?pr+'  ·  ':'')+(TOUCH?'Schenken: ':'Q: ')+'a Ruatn fürs Kind';}
  {let ht='';if(running&&!free){if(hatKid&&hatMesh){if(Math.hypot(hatKid.x-P.x,hatKid.z-P.z)<7)ht='d’Haubn zruckgebn';}else if(!hatKid&&P.mode==='ground'&&hatCandidate())ht='am Kind d’Haubn schnappn';}
    const hb=$('bHat');if(hb)hb.classList.toggle('ready',!!ht);if(ht)pr=(pr?pr+'  ·  ':'')+(TOUCH?'Haubn: ':'H: ')+ht;}
  const pe=$('prompt');pe.textContent=pr;pe.style.display=pr?'block':'none';}

ro.observe(canvas);resize();
const clock=new THREE.Clock();
W(P.x,P.z,_w3);camYaw=_w3.phi;camera.position.set(_w3.x+Math.sin(camYaw)*6,_w3.y+4,_w3.z+Math.cos(camYaw)*6);
const loadEl=$('load');
loadModels().then(()=>{loadEl.textContent='Krampus-Modell geladen.';}).catch(()=>{loadEl.textContent='Das Krampus-Modell konnte nicht geladen werden; du spielst mit Klotzfiguren.';});
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),0.05);time+=dt;pollPad(dt);
  if(paused){renderer.render(scene,camera);return;}
  if(running||free){updatePlayer(dt);updateTractor(dt);updateNPCs(dt);updatePeople(dt);updateMist(dt);}
  else{place(P.g,P.x,P.z,P.y,P.yawP);if(!over){updatePeople(0);}}
  updateCamera(dt);cullK();if(AC)musUpdate();W(P.x,P.z,_w3);updatePool(dt,_w3.x,_w3.z);updateSnow(dt);stepParticles(SMOKE,dt);stepParticles(FIRE,dt);updateHUD(dt);
  renderer.render(scene,camera);}
loop();
}
}
