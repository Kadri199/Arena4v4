import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(hover:none)').matches || navigator.maxTouchPoints > 0;
const root = $('game-root');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ba9ad);
scene.fog = new THREE.FogExp2(0x9ba9ad, 0.0085);
const camera = new THREE.PerspectiveCamera(76, innerWidth/innerHeight, 0.08, 260);
camera.position.set(0,1.72,23);
scene.add(camera);
const renderer = new THREE.WebGLRenderer({antialias:!isTouch, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch?1.0:1.35));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled = !isTouch;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdce8ed,0x424b4d,2.0));
const sun = new THREE.DirectionalLight(0xffe5bd,3.0);
sun.position.set(-32,55,24);
sun.castShadow = !isTouch;
sun.shadow.mapSize.set(512,512);
sun.shadow.camera.left=-34;sun.shadow.camera.right=34;sun.shadow.camera.top=34;sun.shadow.camera.bottom=-34;
scene.add(sun);

function makeBrickTexture(){
 const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');
 g.fillStyle='#9a9180';g.fillRect(0,0,512,512);
 for(let row=0;row<18;row++){
  const y=row*29,offset=row%2?0:28;
  for(let x=-56;x<560;x+=56){
   const shade=115+Math.floor(Math.random()*48);
   g.fillStyle=`rgb(${shade+20},${shade+12},${shade-1})`;g.fillRect(x+offset+2,y+2,52,25);
   g.fillStyle='rgba(35,34,29,.18)';g.fillRect(x+offset+2,y+22,52,4);
   for(let k=0;k<8;k++){g.fillStyle='rgba(48,43,36,.10)';g.fillRect(x+offset+Math.random()*50,y+Math.random()*23,1+Math.random()*4,1+Math.random()*3);}
  }
 }
 for(let i=0;i<45;i++){g.fillStyle='rgba(48,55,51,'+(Math.random()*.12)+')';g.beginPath();g.ellipse(Math.random()*512,Math.random()*512,5+Math.random()*28,3+Math.random()*15,Math.random()*3,0,Math.PI*2);g.fill();}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1.2,1.1);return t;
}
function makePlasterTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');g.fillStyle='#99958a';g.fillRect(0,0,256,256);
 for(let i=0;i<1800;i++){const v=Math.random()>.5?255:35;g.fillStyle=`rgba(${v},${v},${v},${Math.random()*.12})`;g.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*7,1+Math.random()*5);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);return t;
}
const brickMaterial=new THREE.MeshStandardMaterial({map:makeBrickTexture(),color:0xffffff,roughness:.98});
const plasterMaterial=new THREE.MeshStandardMaterial({map:makePlasterTexture(),color:0xffffff,roughness:.97});
const mats = {
ground:new THREE.MeshStandardMaterial({color:0x626c6c,roughness:.96}),
concrete:plasterMaterial,
darkConcrete:brickMaterial,
metal:new THREE.MeshStandardMaterial({color:0x35434a,metalness:.72,roughness:.48}),
container:new THREE.MeshStandardMaterial({color:0x52615d,metalness:.35,roughness:.7}),
sandbag:new THREE.MeshStandardMaterial({color:0x777565,roughness:1}),
yellow:new THREE.MeshStandardMaterial({color:0xc39a4c,roughness:.72}),
glass:new THREE.MeshStandardMaterial({color:0x263b43,metalness:.7,roughness:.25}),
};
const boxGeo = new THREE.BoxGeometry(1,1,1);
const ARENA_SCALE=.5;
const arenaCollisionObjects=[],walkableRamps=[],jumpSurfaces=[];
const DEFAULT_ARENA=[
 {kind:'wall',x:-24,z:-18,rotation:Math.PI/2},{kind:'wall',x:-24,z:-6,rotation:Math.PI/2},{kind:'wall',x:-24,z:6,rotation:Math.PI/2},{kind:'wall',x:-24,z:18,rotation:Math.PI/2},
 {kind:'wall',x:24,z:-18,rotation:Math.PI/2},{kind:'wall',x:24,z:-6,rotation:Math.PI/2},{kind:'wall',x:24,z:6,rotation:Math.PI/2},{kind:'wall',x:24,z:18,rotation:Math.PI/2},
 {kind:'wall',x:-17,z:-28},{kind:'wall',x:-5,z:-28},{kind:'wall',x:7,z:-28},{kind:'wall',x:19,z:-28},
 {kind:'wall',x:-17,z:28},{kind:'wall',x:-5,z:28},{kind:'wall',x:7,z:28},{kind:'wall',x:19,z:28},
 {kind:'truck',x:-10,z:-9,rotation:0},{kind:'truck',x:10,z:9,rotation:Math.PI},
 {kind:'platform',x:-12,z:5,rotation:0},{kind:'platform',x:12,z:-5,rotation:0},
 {kind:'ramp',x:-12,z:8,rotation:0},{kind:'ramp',x:12,z:-8,rotation:Math.PI},
 {kind:'tank',x:-18,z:0,rotation:0},{kind:'tank',x:18,z:0,rotation:0},
 {kind:'barrel',x:-5,z:-2,rotation:0},{kind:'barrel',x:5,z:2,rotation:0},
 {kind:'barrel',x:-17,z:-14,rotation:0},{kind:'barrel',x:17,z:14,rotation:0}
];
function box(x,y,z,sx,sy,sz,mat,shadow=true){const m=new THREE.Mesh(boxGeo,mat);m.position.set(x*.5,y*.5,z*.5);m.scale.set(sx*.5,sy*.5,sz*.5);m.castShadow=shadow;m.receiveShadow=true;scene.add(m);arenaCollisionObjects.push(m);return m;}
function colliderBox(x,y,z,sx,sy,sz){const m=new THREE.Mesh(boxGeo,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));m.position.set(x*.5,y*.5,z*.5);m.scale.set(sx*.5,sy*.5,sz*.5);scene.add(m);arenaCollisionObjects.push(m);return m;}
function visualBox(x,y,z,sx,sy,sz,mat,shadow=true){const m=new THREE.Mesh(boxGeo,mat);m.position.set(x*.5,y*.5,z*.5);m.scale.set(sx*.5,sy*.5,sz*.5);m.castShadow=shadow;m.receiveShadow=true;scene.add(m);return m;}
function cylinder(x,y,z,rt,rb,h,mat,segments=16){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt*.5,rb*.5,h*.5,segments),mat);m.position.set(x*.5,y*.5,z*.5);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
// Floor dimensions exactly match the 2D editor bounds (54 × 62 metres).
box(0,-.3,0,108,.6,124,mats.ground);
const grid=new THREE.GridHelper(54,54,0x818b86,0x818b86);grid.position.y=.006;grid.material.transparent=true;grid.material.opacity=.075;scene.add(grid);
const wallFinish=new THREE.MeshStandardMaterial({color:0x8f8a7d,roughness:.96});
const wallCap=new THREE.MeshStandardMaterial({color:0x39474b,metalness:.55,roughness:.5});
const machineMat=new THREE.MeshStandardMaterial({color:0x465258,metalness:.62,roughness:.58});
const machineAccent=new THREE.MeshStandardMaterial({color:0xb47b37,metalness:.48,roughness:.55});
const truckPaint=new THREE.MeshStandardMaterial({color:0x59645e,metalness:.35,roughness:.78});
const truckCab=new THREE.MeshStandardMaterial({color:0x777b72,metalness:.32,roughness:.72});
const truckGlass=new THREE.MeshStandardMaterial({color:0x263d45,metalness:.5,roughness:.28});
const rubber=new THREE.MeshStandardMaterial({color:0x15191b,roughness:1});
const barrelMat=new THREE.MeshStandardMaterial({color:0x72513d,metalness:.48,roughness:.76});
// walkableRamps and jumpSurfaces are declared with arenaCollisionObjects above.
function wall(x,z,rotation=0){
 const body=box(x,4,z,14,8,2.4,wallFinish);body.rotation.y=rotation;
 const cap=box(x,8.12,z,14.3,.24,2.7,wallCap);cap.rotation.y=rotation;return body;
}
function addRamp(x,z,width,length,height,rotation=0){
 const m=visualBox(x,height/2,z,width,.18,length,mats.concrete);m.rotation.set(Math.atan2(height,length),rotation,0);
 walkableRamps.push({x:x*.5,z:z*.5,width:width*.5,length:length*.5,height:height*.5,rotation});return m;
}
function groundHeightAt(x,z){
 let highest=0;for(const r of walkableRamps){const dx=x-r.x,dz=z-r.z,c=Math.cos(r.rotation),sn=Math.sin(r.rotation),lx=c*dx-sn*dz,lz=sn*dx+c*dz;
 if(Math.abs(lx)<=r.width/2&&Math.abs(lz)<=r.length/2)highest=Math.max(highest,THREE.MathUtils.clamp((.5-lz/r.length)*r.height,0,r.height));}return highest;
}
function addJumpPlatform(x,z,width,depth,sourceHeight,mat=machineMat){
 const h=sourceHeight*.5,m=box(x,sourceHeight/2,z,width,sourceHeight,depth,mat);
 jumpSurfaces.push({x:x*.5,z:z*.5,halfX:width*.25,halfZ:depth*.25,top:h});return m;
}
function jumpSurfaceAt(x,z,feetY){
 let top=-Infinity;for(const p of jumpSurfaces)if(Math.abs(p.top-feetY)<.22&&Math.abs(x-p.x)<=p.halfX&&Math.abs(z-p.z)<=p.halfZ)top=Math.max(top,p.top);return top;
}
function landingSurfaceAt(x,z,fromFeet,toFeet){
 let top=-Infinity;for(const p of jumpSurfaces)if(p.top<=fromFeet+.12&&p.top>=toFeet&&Math.abs(x-p.x)<=p.halfX&&Math.abs(z-p.z)<=p.halfZ)top=Math.max(top,p.top);return top;
}
function cargoTruck(x,z,rotation=0){
 const world=(px,pz)=>[x+px*Math.cos(rotation)+pz*Math.sin(rotation),z-px*Math.sin(rotation)+pz*Math.cos(rotation)];
 const base=colliderBox(x,.72,z,18,1.44,6.8);base.rotation.y=rotation;
 const cargo=colliderBox(x-2.2,3.05,z,11.2,4.1,6.5);cargo.rotation.y=rotation;
 const cab=colliderBox(x+7,2.45,z,4.2,3.1,6.5);cab.rotation.y=rotation;
 const add=(px,py,pz,sx,sy,sz,mat)=>{const [wx,wz]=world(px,pz),o=visualBox(wx,py,wz,sx,sy,sz,mat);o.rotation.y=rotation;return o;};
 add(0,1,0,18,1.5,6.8,truckPaint);add(-2.2,3.05,0,11.2,4.1,6.5,truckPaint);add(7,2.45,0,4.2,3.1,6.5,truckCab);
 add(7.1,3.1,-3.29,2.1,1.2,.12,truckGlass);add(7.1,3.1,3.29,2.1,1.2,.12,truckGlass);add(9.3,2.15,0,1.4,1,6.2,mats.metal);
 for(const side of [-1,1])for(const axle of [-6.3,1.4,7.2]){const [wx,wz]=world(axle,side*3.45),[hx,hz]=world(axle,side*3.82);
  const w=cylinder(wx,.65,wz,1,1,.7,rubber,16);w.rotation.z=Math.PI/2;w.rotation.y=rotation;
  const h=cylinder(hx,.65,hz,.42,.42,.08,mats.metal,14);h.rotation.z=Math.PI/2;h.rotation.y=rotation;}
 add(-2.2,5.18,0,11.5,.24,6.8,mats.metal);
}
function bigBarrel(x,z){
 colliderBox(x,2.2,z,2.4,4.4,2.4);cylinder(x,2.2,z,1.2,1.2,4.4,barrelMat,20);
 for(const y of [.18,4.12])cylinder(x,y,z,1.3,1.3,.16,mats.metal,20);
 cylinder(x,4.34,z,1.05,1.05,.12,mats.darkConcrete,20);
}
function storageTank(x,z){
 colliderBox(x,4.5,z,5.6,9,5.6);cylinder(x,4.5,z,2.8,2.8,9,machineMat,24);
 cylinder(x,9.08,z,3,3,.22,machineAccent,24);cylinder(x,9.25,z,2.1,2.1,.18,mats.metal,24);
}
// The saved 2D editor layout is the ONLY source of battlefield obstacles.
try{
 const raw=localStorage.getItem('arena4v4-custom-map-v1'),custom=raw===null?DEFAULT_ARENA:JSON.parse(raw);
 if(Array.isArray(custom))for(const o of custom){
  if(!o||!Number.isFinite(o.x)||!Number.isFinite(o.z))continue;
  const x=o.x*2,z=o.z*2,r=Number.isFinite(o.rotation)?o.rotation:0;
  try{
   if(o.kind==='wall')wall(x,z,r);
   else if(o.kind==='truck')cargoTruck(x,z,r);
   else if(o.kind==='barrel')bigBarrel(x,z);
   else if(o.kind==='platform')addJumpPlatform(x,z,8,7,2.4,machineMat);
   else if(o.kind==='ramp')addRamp(x,z,6,10,2.2,r);
   else if(o.kind==='tank')storageTank(x,z);
  }catch(objectError){console.warn('Skipped invalid custom map object:',o.kind,objectError)}
 }
}catch(e){console.warn('Custom map layout could not be loaded',e)}
// Weapon view model — compact, detailed rifle silhouette
const weapon=new THREE.Group();camera.add(weapon);weapon.position.set(.43,-.20,-.50);weapon.rotation.set(-.025,-.035,0);
const gunMat=new THREE.MeshStandardMaterial({color:0x20282d,metalness:.82,roughness:.34});
const polymer=new THREE.MeshStandardMaterial({color:0x303a3e,roughness:.76});
const edgeMat=new THREE.MeshStandardMaterial({color:0x59666a,metalness:.8,roughness:.3});
function gunBox(parent,x,y,z,sx,sy,sz,mat){const m=new THREE.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
gunBox(weapon,0,0,0,.16,.17,.55,gunMat);
gunBox(weapon,0,-.115,-.12,.105,.2,.17,polymer);
gunBox(weapon,0,.085,-.02,.11,.045,.38,edgeMat);
gunBox(weapon,0,.015,-.37,.055,.055,.42,gunMat);
gunBox(weapon,0,-.11,.13,.11,.12,.3,polymer);
gunBox(weapon,0,-.22,-.04,.075,.19,.1,gunMat).rotation.x=-.16;
gunBox(weapon,0,.15,-.1,.035,.055,.18,gunMat);
const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.023,.023,.35,12),gunMat);barrel.rotation.x=Math.PI/2;barrel.position.set(0,.015,-.57);weapon.add(barrel);
const sight=gunBox(weapon,0,.14,-.12,.07,.09,.12,polymer);
gunBox(weapon,0,.195,-.12,.025,.018,.07,edgeMat);
const viewSleeve=new THREE.MeshStandardMaterial({color:0x3a4548,roughness:.94});
const viewGlove=new THREE.MeshStandardMaterial({color:0x202629,roughness:.9});
function viewArm(parent,a,b,r,material){
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A);
 const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.04,delta.length()-r*2),4,8),material);
 m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());parent.add(m);return m;
}
function attachTwoHandGrip(parent,frontHandZ=-.34){
 viewArm(parent,[-.38,-.30,.10],[-.10,-.12,frontHandZ],.105,viewSleeve);
 viewArm(parent,[.39,-.31,.12],[.11,-.12,-.02],.105,viewSleeve);
 for(const p of [[-.10,-.12,frontHandZ],[.11,-.12,-.02]]){
  const hand=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),viewGlove);hand.position.set(...p);parent.add(hand);
  for(let finger=0;finger<3;finger++){
   const f=new THREE.Mesh(new THREE.CapsuleGeometry(.018,.055,3,6),viewGlove);
   f.position.set(p[0]+(finger-1)*.025,p[1]-.055,p[2]-.025);f.rotation.x=.9;parent.add(f);
  }
 }
}
attachTwoHandGrip(weapon,-.34);
const muzzleFlash=new THREE.PointLight(0xffb65b,0,5);muzzleFlash.position.set(0,.02,-.78);weapon.add(muzzleFlash);
const flashMesh=new THREE.Mesh(new THREE.ConeGeometry(.09,.24,8),new THREE.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.9}));flashMesh.rotation.x=-Math.PI/2;flashMesh.position.set(0,.02,-.76);flashMesh.visible=false;weapon.add(flashMesh);
function addMuzzleEffect(parent,z){
 const light=new THREE.PointLight(0xffa33b,0,4.5);light.position.set(0,.015,z);parent.add(light);
 const flash=new THREE.Mesh(new THREE.ConeGeometry(.075,.22,8),new THREE.MeshBasicMaterial({color:0xffc04d,transparent:true,opacity:.98,depthWrite:false}));
 flash.rotation.x=-Math.PI/2;flash.position.set(0,.015,z-.04);flash.visible=false;parent.add(flash);
 const core=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),new THREE.MeshBasicMaterial({color:0xfff0b0,transparent:true,opacity:0,depthWrite:false}));
 core.position.set(0,.015,z-.02);parent.add(core);
 return {light,flash,core};
}
function triggerMuzzle(effect){
 effect.light.intensity=3.6;effect.flash.visible=true;effect.core.material.opacity=1;
 setTimeout(()=>{effect.light.intensity=0;effect.flash.visible=false;effect.core.material.opacity=0;},65);
}

// Hand-held grenade, red ballistic preview lane and thrown grenade projectiles.
const heldGrenade=new THREE.Group();heldGrenade.position.set(.30,-.27,-.48);heldGrenade.rotation.set(.2,.1,-.25);camera.add(heldGrenade);
const grenadeShell=new THREE.Mesh(new THREE.SphereGeometry(.125,14,12),new THREE.MeshStandardMaterial({color:0x536044,roughness:.82,metalness:.12}));heldGrenade.add(grenadeShell);
const grenadeBand=new THREE.Mesh(new THREE.TorusGeometry(.128,.018,6,16),new THREE.MeshStandardMaterial({color:0x9a9d7a,metalness:.65,roughness:.4}));grenadeBand.rotation.x=Math.PI/2;heldGrenade.add(grenadeBand);
const grenadePin=new THREE.Mesh(new THREE.TorusGeometry(.045,.009,5,12),edgeMat);grenadePin.position.set(.1,.07,.02);heldGrenade.add(grenadePin);heldGrenade.visible=false;
let grenadeHeld=false,grenadeHoldTime=0,grenadeCount=2,trajectoryLine=null;const thrownGrenades=[],explosions=[],deathLoot=[];
const trajectoryMaterial=new THREE.MeshBasicMaterial({color:0xff3434,transparent:true,opacity:.88});

// Target figures: grounded tactical silhouettes, neutral armor materials
const targets=[];
let charactersReady=false;
let characterLoadPromise=null;
const tracers=[];let redScore=0,playerRespawning=false;
const characterLoader=new GLTFLoader();
const characterTemplates={blue:null,red:null};
const characterClips={blue:[],red:[]};
function chooseClip(clips,pattern,fallback=null){return clips.find(c=>pattern.test(c.name||''))||fallback}
function attachBotRifle(model){
 let hand=null;model.traverse(o=>{if(!hand&&o.isBone&&/(right|r)[ _.-]*(hand|wrist)|hand[ _.-]*r/i.test(o.name||''))hand=o;});
 if(!hand)return null;
 const rifle=new THREE.Group(),metal=new THREE.MeshStandardMaterial({color:0x20282d,metalness:.78,roughness:.38}),poly=new THREE.MeshStandardMaterial({color:0x303a3e,roughness:.78});
 const part=(x,y,z,sx,sy,sz,mat)=>{const m=new THREE.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;rifle.add(m);};
 part(0,0,0,.10,.12,.48,metal);part(0,-.09,.10,.075,.16,.13,poly);part(0,.07,-.04,.075,.035,.34,metal);part(0,-.07,-.12,.055,.12,.10,metal);
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.32,8),metal);barrel.rotation.x=Math.PI/2;barrel.position.set(0,.01,-.37);rifle.add(barrel);
 rifle.position.set(0,.015,-.10);rifle.rotation.set(-.12,0,0);rifle.scale.setScalar(.72);hand.add(rifle);return rifle;
}
function makeUpperBodyFireAction(t){
 const source=chooseClip(t.characterClips,/fire|shoot|aim/i);if(!source||!t.mixer)return null;
 const tracks=source.tracks.filter(track=>/(spine|chest|shoulder|arm|forearm|hand|wrist|clavicle)/i.test(track.name));
 if(!tracks.length)return null;
 const overlay=new THREE.AnimationClip('upper-body-fire',source.duration,tracks.map(track=>track.clone()));
 THREE.AnimationUtils.makeClipAdditive(overlay,0,source);
 const action=t.mixer.clipAction(overlay);action.setLoop(THREE.LoopRepeat);action.setEffectiveWeight(.82);return action;
}
function setBotAnimation(t,kind){
 if(!t.mixer||!t.characterClips?.length)return;
 const patterns={idle:/idle|stand|breath/i,walk:/walk/i,crouchWalk:/(crouch|crouched|low)[ _-]*(walk|move)|(walk|move)[ _-]*(crouch|crouched|low)/i,run:/run|sprint|jog/i,crouch:/crouch|kneel/i,jump:/jump|leap/i,fire:/fire|shoot|aim/i,slide:/slide|sliding/i};
 let clip=chooseClip(t.characterClips,patterns[kind]||/idle/i);
 if(!clip&&kind==='crouchWalk')clip=chooseClip(t.characterClips,/walk/i);
 if(!clip)clip=chooseClip(t.characterClips,/idle|stand/i)||t.characterClips[0];
 if(t.activeClip===clip)return;
 if(t.activeAction)t.activeAction.fadeOut(.12);
 t.activeAction=t.mixer.clipAction(clip);t.activeAction.reset().fadeIn(.12).play();
 // Hold idle and crouch poses on a stable frame: these imported clips contain foot/root motion.
 if(kind==='idle'||kind==='crouch'){t.activeAction.time=Math.min(.12,clip.duration*.15);t.activeAction.paused=true;}
 else t.activeAction.paused=false;
 t.activeClip=clip;
}
async function loadTeamCharacter(team){
 const file=team==='blue'?'Arena_Hero_Blue.glb':'Arena_Hero_Red.glb';
 const url='https://raw.githubusercontent.com/Kadri199/Arena4v4/character-assets/assets/characters/'+file;
 try{
  const gltf=await characterLoader.loadAsync(url);
  characterTemplates[team]=gltf.scene;characterClips[team]=gltf.animations||[];
  const bounds=new THREE.Box3().setFromObject(gltf.scene),size=bounds.getSize(new THREE.Vector3());
  const maxFootprint=Math.max(size.x,size.z,.01);
  const scale=Math.min(1.72/Math.max(size.y,.01),.82/maxFootprint);
  for(const t of targets.filter(x=>x.team===team)){
   const model=cloneSkinned(gltf.scene);model.scale.setScalar(scale);
   // The blue and red GLBs have opposite authored forward axes. Normalize each independently.
   model.rotation.y=Math.PI;
   const b=new THREE.Box3().setFromObject(model),center=b.getCenter(new THREE.Vector3());
   model.position.set(-center.x,-b.min.y,-center.z);
   model.updateMatrixWorld(true);
   const groundedBounds=new THREE.Box3().setFromObject(model);
   model.position.y-=groundedBounds.min.y;
   model.traverse(o=>{if(o.isMesh){o.castShadow=!isTouch;o.receiveShadow=true}});
   while(t.group.children.length)t.group.remove(t.group.children[0]);
   t.group.add(model);
   // Use only the character model's original arms and hands; no synthetic overlays.
   const bodyHit=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.62,4,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
   bodyHit.position.set(0,.91,0);bodyHit.userData.target=t;bodyHit.userData.isHead=false;t.group.add(bodyHit);
   const headHit=new THREE.Mesh(new THREE.SphereGeometry(.17,8,6),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
   headHit.position.set(0,1.57,0);headHit.userData.target=t;headHit.userData.isHead=true;t.group.add(headHit);t.hitMeshes=[bodyHit,headHit];
   t.model=model;t.modelRootX=model.position.x;t.modelRootZ=model.position.z;t.mixer=new THREE.AnimationMixer(model);t.characterClips=characterClips[team];t.activeAction=null;t.activeClip=null;t.botRifle=attachBotRifle(model);t.fireOverlay=makeUpperBodyFireAction(t);setBotAnimation(t,'idle');
  }
  console.info(team+' GLB character loaded',file,'clips:',characterClips[team].map(c=>c.name));
  return true;
 }catch(error){console.error('Could not load '+team+' GLB character.',error);return false}
}

const armorBlue=new THREE.MeshStandardMaterial({color:0x326b8c,roughness:.78});
const armorRed=new THREE.MeshStandardMaterial({color:0x8c3934,roughness:.78});
const armorDark=new THREE.MeshStandardMaterial({color:0x252e32,roughness:.72});
const helmetMat=new THREE.MeshStandardMaterial({color:0x303a3d,roughness:.68});
const jointMat=new THREE.MeshStandardMaterial({color:0x171e21,roughness:.9});
const skinMat=new THREE.MeshStandardMaterial({color:0x777b76,roughness:.9});
function capsule(parent,material,radius,length,x,y,z){
 const m=new THREE.Mesh(new THREE.CapsuleGeometry(radius,length,4,8),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
}
function createTarget(x,z,index){
 const team=index<3?'blue':'red';const teamMat=team==='blue'?armorBlue:armorRed;
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=team==='blue'?0:Math.PI;scene.add(g);
 const torso=capsule(g,teamMat,.31,.55,0,1.22,0);torso.scale.set(1,1.1,.68);
 const plate=new THREE.Mesh(new THREE.BoxGeometry(.48,.35,.12),armorDark);plate.position.set(0,1.35,-.19);g.add(plate);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),helmetMat);head.position.set(0,1.82,0);head.scale.set(1,.95,.95);head.castShadow=true;g.add(head);
 const visor=new THREE.Mesh(new THREE.BoxGeometry(.25,.07,.035),gunMat);visor.position.set(0,1.84,-.17);g.add(visor);
 const limbs=[];
 for(const side of [-1,1]){
  const arm=capsule(g,armorDark,.105,.42,side*.39,1.22,-.015);arm.rotation.z=side*-.12;limbs.push(arm);
  const leg=capsule(g,jointMat,.13,.48,side*.16,.48,0);leg.rotation.z=side*.035;limbs.push(leg);
  const boot=new THREE.Mesh(new THREE.BoxGeometry(.22,.12,.34),gunMat);boot.position.set(side*.16,.12,-.07);g.add(boot);
 }
 const pack=new THREE.Mesh(new THREE.BoxGeometry(.39,.48,.2),teamMat);pack.position.set(0,1.31,.2);g.add(pack);
 // Field equipment: segmented shoulder protection, belt pouches, knee guards and sling-mounted rifle.
 for(const side of [-1,1]){
  const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.145,10,8),teamMat);shoulder.position.set(side*.39,1.48,0);shoulder.scale.set(1,.72,1);g.add(shoulder);
  const knee=new THREE.Mesh(new THREE.BoxGeometry(.23,.2,.16),teamMat);knee.position.set(side*.16,.43,-.105);g.add(knee);
  const pouch=new THREE.Mesh(new THREE.BoxGeometry(.13,.17,.12),polymer);pouch.position.set(side*.2,1.02,-.2);g.add(pouch);
  const bootToe=new THREE.Mesh(new THREE.BoxGeometry(.23,.13,.24),jointMat);bootToe.position.set(side*.16,.12,-.18);g.add(bootToe);
 }
 const belt=new THREE.Mesh(new THREE.BoxGeometry(.57,.11,.36),gunMat);belt.position.set(0,.91,0);g.add(belt);
 // Muzzle flash and light are independent of the model; no duplicate rifle is rendered.
 const botMuzzle=new THREE.Mesh(new THREE.ConeGeometry(.075,.2,7),new THREE.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.95}));
 botMuzzle.rotation.x=-Math.PI/2;botMuzzle.position.set(0,1.29,-.84);botMuzzle.visible=false;g.add(botMuzzle);
 const botMuzzleLight=new THREE.PointLight(0xffad55,0,3);botMuzzleLight.position.set(0,1.29,-.82);g.add(botMuzzleLight);
 const hitMeshes=[torso,plate,head,...limbs,visor];
 hitMeshes.forEach(m=>{m.userData.target=g;m.userData.isHead=m===head});
 const target={group:g,team,health:100,alive:true,knockedDown:false,ammo:30,reserve:60,botGrenadeCount:2,grenadeAt:performance.now()+2500+Math.random()*2500,baseX:x,baseZ:z,botMuzzle,botMuzzleLight,phase:Math.random()*6.28,hitMeshes,respawn:0,fireAt:performance.now()+350+Math.random()*500,walk:Math.random(),sightTarget:null,sightPlayer:false,nextSense:0,mixer:null,characterClips:[],activeAction:null,activeClip:null,evadeUntil:0,evadeSide:Math.random()<.5?-1:1,coverUntil:0,coverPoint:null,coverThreat:null,inCover:false,navHeading:team==='blue'?0:Math.PI,navBlockedSince:0,slideUntil:0,slideCooldown:0,lastEnemyPosition:null,lastEnemySeen:0};
 hitMeshes.forEach(m=>{m.userData.target=target});
 targets.push(target);
 return target;
}
[[-4.2,20],[0,20],[4.2,20],[-5,-23],[-1.7,-23],[1.7,-23],[5,-23]].forEach((p,i)=>createTarget(p[0],p[1],i));
// Fast startup: load the smaller blue character set first so the player can deploy
// without waiting for the larger red GLB. Red characters finish loading in the background.
characterLoadPromise=loadTeamCharacter('blue').then(async blueReady=>{
 if(!blueReady)return false;
 charactersReady=true;
 $('deploy').disabled=false;
 const loading=$('loading');
 if(loading){loading.style.opacity='0';setTimeout(()=>loading.remove(),350);}
 loadTeamCharacter('red').then(redReady=>{
  if(!redReady)console.warn('Red character model is still unavailable; fallback characters remain active.');
 });
 return true;
});
$('deploy').disabled=true;
const loadingText=$('loading')?.querySelector('p');if(loadingText)loadingText.textContent='LOADING PLAYER CHARACTERS · FAST START';
const raycaster=new THREE.Raycaster();raycaster.far=100;
const sightRaycaster=new THREE.Raycaster();
const clock=new THREE.Clock();
const keys={};let lootRequested=false;let yaw=0,pitch=0,ammo=30,reserve=120,health=100,kills=0,score=0,timeLeft=240;
let running=false,paused=false,reloading=false,fireHeld=false,lastShot=0,recoil=0,damageFlash=0;
let movingFireBlend=0;
const velocity=new THREE.Vector3(),direction=new THREE.Vector3(),move=new THREE.Vector3();
const toast=$('toast');
function showToast(msg){toast.textContent=msg;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1300)}
function updateAmmo(){$('ammo').textContent=ammo;$('reserve').textContent=reserve}
function reload(){if(selectedWeapon==='sniper'){if(reloading||sniperAmmo===5||sniperReserve<=0)return;reloading=true;showToast('RELOADING SNIPER');setTimeout(()=>{const n=Math.min(5-sniperAmmo,sniperReserve);sniperAmmo+=n;sniperReserve-=n;reloading=false;selectWeapon('sniper')},1550);return;}if(reloading||ammo===30||reserve<=0)return;reloading=true;showToast('RELOADING');setTimeout(()=>{const n=Math.min(30-ammo,reserve);ammo+=n;reserve-=n;reloading=false;updateAmmo()},1250)}
let audioContext=null,audioUnlocked=false;
const realSoundFiles={shot:'https://sfxmint.com/dl/impact-gunshot-30.mp3',botShot:'https://sfxmint.com/dl/impact-gunshot-33.mp3',explosion:'https://sfxmint.com/dl/impact-explosion-43.mp3'};
const realSoundTemplates={};
function unlockGameAudio(){
 try{
  audioContext??=new (window.AudioContext||window.webkitAudioContext)();
  if(audioContext.state==='suspended')audioContext.resume();
  audioUnlocked=true;
 }catch(e){}
}
// Restore the original in-game hit, death and respawn voice set.
const voiceUrls={
 hit:['https://raw.githubusercontent.com/transitive-bullshit/ai-safety-doom/main/public/game/audio/player-pain-1.wav','https://raw.githubusercontent.com/transitive-bullshit/ai-safety-doom/main/public/game/audio/player-pain-2.wav'],
 death:['https://raw.githubusercontent.com/transitive-bullshit/ai-safety-doom/main/public/game/audio/player-death.wav'],
 respawn:['https://raw.githubusercontent.com/transitive-bullshit/ai-safety-doom/main/public/game/audio/player-pain-2.wav']
};
function playVoice(type){
 const choices=voiceUrls[type];if(!choices?.length)return;
 const url=choices[Math.floor(Math.random()*choices.length)];
 const clip=new Audio(url);clip.preload='auto';clip.volume=type==='death'?.78:type==='respawn'?.22:.48;clip.playbackRate=.96+Math.random()*.08;clip.play().catch(()=>{});
}
function sound(type){
 try{
  if(realSoundFiles[type]){const clip=new Audio(realSoundFiles[type]);clip.volume=type==='explosion'?.82:type==='shot'?.55:.34;clip.playbackRate=.96+Math.random()*.08;clip.preload='auto';clip.play().catch(()=>{});return;}
  if(voiceUrls[type]){playVoice(type);return;}
 }catch(e){}
}
window.addEventListener('pointerdown',unlockGameAudio,{once:true});
window.addEventListener('keydown',unlockGameAudio,{once:true});
function updateGrenadeTrajectory(){
 if(!grenadeHeld)return;
 const dir=new THREE.Vector3();camera.getWorldDirection(dir);
 const start=camera.position.clone().addScaledVector(dir,.58);start.y-=.22;
 const velocity=dir.multiplyScalar(16);velocity.y+=4.2;
 const points=[];
 for(let i=0;i<=30;i++){const t=i*.065;const p=start.clone().addScaledVector(velocity,t);p.y-=4.9*t*t;points.push(p);if(p.y<.18)break;}
 if(trajectoryLine){scene.remove(trajectoryLine);trajectoryLine.geometry.dispose();}
 if(points.length>1){const curve=new THREE.CatmullRomCurve3(points);trajectoryLine=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(16,points.length*3),.075,7,false),trajectoryMaterial);scene.add(trajectoryLine);}
}
function releaseGrenade(){
 if(!grenadeHeld)return;const fuseAge=grenadeHoldTime;grenadeHoldTime=0;grenadeHeld=false;heldGrenade.visible=false;syncWeaponVisibility();
 if(trajectoryLine){scene.remove(trajectoryLine);trajectoryLine.geometry.dispose();trajectoryLine=null;}
 if(grenadeCount<=0){showToast('NO GRENADES LEFT');return;}
 const dir=new THREE.Vector3();camera.getWorldDirection(dir);
 const start=camera.position.clone().addScaledVector(dir,.58);start.y-=.22;
 const velocity=dir.multiplyScalar(16);velocity.y+=4.2;
 const projectile=new THREE.Group();
 const shell=new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),new THREE.MeshStandardMaterial({color:0x526044,roughness:.8,metalness:.15}));projectile.add(shell);
 const band=new THREE.Mesh(new THREE.TorusGeometry(.142,.018,6,14),new THREE.MeshStandardMaterial({color:0xb4ad83,metalness:.5,roughness:.45}));band.rotation.x=Math.PI/2;projectile.add(band);projectile.position.copy(start);scene.add(projectile);
 thrownGrenades.push({mesh:projectile,velocity,age:fuseAge,team:'blue',owner:null});grenadeCount--;if($('mobile-grenade'))$('mobile-grenade').textContent='G '+grenadeCount;showToast('GRENADE OUT · '+grenadeCount+' LEFT');
}
function detonateGrenade(g){
 const pos=g.mesh.position.clone();scene.remove(g.mesh);
 const blast=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),new THREE.MeshBasicMaterial({color:0xff9a45,transparent:true,opacity:.72,depthWrite:false}));blast.position.copy(pos);blast.scale.setScalar(.25);scene.add(blast);
 const light=new THREE.PointLight(0xff6b2e,5,15);light.position.copy(pos);scene.add(light);explosions.push({mesh:blast,light,age:0});
 for(const t of targets){if(!t.alive||t.team===g.team)continue;const d=t.group.position.distanceTo(pos);if(d>7)continue;t.health-=Math.round(165*(1-d/7));t.coverUntil=performance.now()+1000;t.coverPoint=null;t.coverThreat=pos.clone();if(t.health<=0)knockDownBot(t,performance.now());}
 if(g.team==='red'&&pos.distanceTo(camera.position)<7){const blastDamage=Math.round(110*(1-pos.distanceTo(camera.position)/7));health=Math.max(0,health-blastDamage);if(blastDamage>0){sound('hit');$('damage-overlay').classList.add('active');setTimeout(()=>$('damage-overlay').classList.remove('active'),220);}$('health').textContent=health;$('health-fill').style.width=health+'%';if(health<=0&&!playerRespawning){playerRespawning=true;createDeathLoot(camera.position.x,camera.position.z,ammo,reserve,grenadeCount);ammo=30;reserve=120;grenadeCount=2;updateAmmo();if($('mobile-grenade'))$('mobile-grenade').textContent='G 2';sound('death');showToast('RESPAWNING');redScore++;document.querySelector('.red-score').textContent=redScore;playerVerticalVelocity=0;playerGrounded=true;setTimeout(()=>{camera.position.set(0,1.72+groundHeightAt(0,23),23);health=100;$('health').textContent='100';$('health-fill').style.width='100%';playerRespawning=false;sound('respawn');},1050);}}
 sound('explosion');showToast('GRENADE DETONATED');
}
function updateGrenades(dt){
 updateTracers(dt);
 let nearestLoot=null,nearestLootDistance=Infinity;
 for(let i=deathLoot.length-1;i>=0;i--){const l=deathLoot[i];l.age+=dt;l.flower.rotation.y+=dt*.7;l.flower.position.y=.38+Math.sin(l.age*2.2)*.08;const d=Math.hypot(l.flower.position.x-camera.position.x,l.flower.position.z-camera.position.z);if(d<nearestLootDistance){nearestLoot=l;nearestLootDistance=d;}if(l.age>10){l.flower.visible=false;scene.remove(l.flower);l.flower.traverse(o=>{o.geometry?.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()});deathLoot.splice(i,1);}}
 const lootPrompt=$('loot-prompt');const canLoot=nearestLoot&&nearestLootDistance<=1;
 if(lootPrompt){lootPrompt.classList.toggle('show',!!canLoot&&running&&!paused);lootPrompt.textContent='✚  LOOT  [F]';}
 if(keys.KeyF||lootRequested){keys.KeyF=false;lootRequested=false;if(canLoot){ammo=Math.min(30,ammo+nearestLoot.ammo);reserve+=nearestLoot.reserve;grenadeCount=Math.min(2,grenadeCount+nearestLoot.grenades);updateAmmo();if($('mobile-grenade'))$('mobile-grenade').textContent='G '+grenadeCount;showToast('LOOT COLLECTED');nearestLoot.flower.visible=false;scene.remove(nearestLoot.flower);nearestLoot.flower.traverse(o=>{o.geometry?.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()});deathLoot.splice(deathLoot.indexOf(nearestLoot),1);if(lootPrompt)lootPrompt.classList.remove('show');}}

 if(grenadeHeld){grenadeHoldTime+=dt;updateGrenadeTrajectory();if(grenadeHoldTime>=5)releaseGrenade();}
 for(let i=thrownGrenades.length-1;i>=0;i--){const g=thrownGrenades[i];g.age+=dt;g.velocity.y-=9.8*dt;g.mesh.position.addScaledVector(g.velocity,dt);g.mesh.rotation.x+=dt*7;g.mesh.rotation.z+=dt*5;if(g.mesh.position.y<=.22){g.mesh.position.y=.22;g.velocity.y=Math.abs(g.velocity.y)*.38;g.velocity.x*=.72;g.velocity.z*=.72;}if(g.age>=5){detonateGrenade(g);thrownGrenades.splice(i,1);}}
 for(let i=explosions.length-1;i>=0;i--){const e=explosions[i];e.age+=dt;const k=Math.min(1,e.age/.48);e.mesh.scale.setScalar(.25+k*5.5);e.mesh.material.opacity=.72*(1-k);e.light.intensity=5*(1-k);if(k>=1){scene.remove(e.mesh,e.light);e.mesh.geometry.dispose();e.mesh.material.dispose();explosions.splice(i,1);}}
}
function createDeathLoot(x,z,ammoDrop=12,reserveDrop=24,grenadeDrop=0){
 const flower=new THREE.Group();flower.position.set(x,.38,z);
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.42,7),new THREE.MeshStandardMaterial({color:0x3b8d43,roughness:.8}));stem.position.y=.05;flower.add(stem);
 for(let i=0;i<6;i++){const petal=new THREE.Mesh(new THREE.SphereGeometry(.13,9,7),new THREE.MeshStandardMaterial({color:i%2?0xffdf62:0xfff3c4,roughness:.65,emissive:0x5b4210,emissiveIntensity:.18}));const a=i*Math.PI/3;petal.position.set(Math.cos(a)*.15,.28,Math.sin(a)*.15);petal.scale.set(1,.48,.7);flower.add(petal);}
 const center=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),new THREE.MeshStandardMaterial({color:0x9c6b26,roughness:.7}));center.position.y=.29;flower.add(center);scene.add(flower);deathLoot.push({flower,ammo:ammoDrop,reserve:reserveDrop,grenades:grenadeDrop,age:0});
}
function shouldBotThrowGrenade(t,target,isPlayer){
 if((t.botGrenadeCount||0)<=0)return false;
 const now=performance.now();if(now<(t.grenadeAt||0)||now<(t.grenadeDecisionAt||0))return false;
 t.grenadeDecisionAt=now+750;
 const p=new THREE.Vector3(target.x,0,target.z),distance=Math.hypot(p.x-t.group.position.x,p.z-t.group.position.z);
 if(distance<8||distance>20)return false;
 let enemies=1,allies=0;
 for(const other of targets){
  if(!other.alive||other===t)continue;
  const d=Math.hypot(other.group.position.x-p.x,other.group.position.z-p.z);
  if(d<6){if(other.team===t.team)allies++;else enemies++;}
 }
 if(t.team==='red'&&Math.hypot(camera.position.x-p.x,camera.position.z-p.z)<6)enemies++;
 if(t.team==='blue'&&Math.hypot(camera.position.x-p.x,camera.position.z-p.z)<7)allies++;
 if(allies>0)return false;
 const throwChance=enemies>=3?.88:enemies===2?.68:.28;
 return Math.random()<throwChance;
}
function launchBotGrenade(t,target){
 if((t.botGrenadeCount||0)<=0||performance.now()<(t.grenadeAt||0))return;
 const start=new THREE.Vector3(t.group.position.x,1.25,t.group.position.z),aim=new THREE.Vector3(target.x,1.1,target.z),delta=aim.clone().sub(start);const distance=delta.length();if(distance<6||distance>21)return;
 const dir=delta.normalize(),velocity=dir.multiplyScalar(10.8);velocity.y+=4.6;
 const mesh=new THREE.Group();const shell=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),new THREE.MeshStandardMaterial({color:0x58654a,roughness:.82}));mesh.add(shell);const band=new THREE.Mesh(new THREE.TorusGeometry(.142,.018,5,12),new THREE.MeshStandardMaterial({color:0xb6aa7d,metalness:.4}));band.rotation.x=Math.PI/2;mesh.add(band);mesh.position.copy(start);scene.add(mesh);
 thrownGrenades.push({mesh,velocity,age:0,team:t.team,owner:t});t.botGrenadeCount--;t.grenadeAt=performance.now()+11000+Math.random()*5000;t.grenadeDecisionAt=t.grenadeAt;sound('botShot');
}
function knockDownBot(t,now){
 if(!t.alive||t.knockedDown)return;t.alive=false;t.knockedDown=true;t.group.visible=true;t.fallAge=0;t.fallStartY=t.group.position.y;t.respawn=now+1550;t.isMoving=false;
 createDeathLoot(t.group.position.x,t.group.position.z,Math.max(6,Math.floor((t.ammo||24)*.45)),Math.max(10,Math.floor((t.reserve||40)*.4)),t.botGrenadeCount||0);
 if(t.team==='blue'){redScore++;document.querySelector('.red-score').textContent=redScore;if(redScore>=30)endMatch()}else{score++;document.querySelector('.blue-score').textContent=score;if(score>=30)endMatch()}
}
function spawnBotTracer(bot,targetPoint){
 const muzzle=new THREE.Vector3(0,1.29,-.84);bot.group.localToWorld(muzzle);
 const geometry=new THREE.BufferGeometry().setFromPoints([muzzle,targetPoint.clone()]);
 const material=new THREE.LineBasicMaterial({color:bot.team==='blue'?0x8edbff:0xffb36b,transparent:true,opacity:.92});
 const line=new THREE.Line(geometry,material);scene.add(line);tracers.push({line,age:0});
}
function updateTracers(dt){
 for(let i=tracers.length-1;i>=0;i--){const t=tracers[i];t.age+=dt;t.line.material.opacity=Math.max(0,1-t.age/.12);if(t.age>=.12){scene.remove(t.line);t.line.geometry.dispose();t.line.material.dispose();tracers.splice(i,1);}}
}
function ensureSniperHitboxes(target){
 if(target.sniperHitMeshes)return target.sniperHitMeshes;
 const proxyMat=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false});
 const chest=new THREE.Mesh(new THREE.BoxGeometry(.82,.88,.62),proxyMat);
 chest.position.set(0,1.18,0);chest.userData.target=target;chest.userData.isHead=false;
 const head=new THREE.Mesh(new THREE.SphereGeometry(.235,12,10),proxyMat);
 head.position.set(0,1.73,0);head.userData.target=target;head.userData.isHead=true;
 target.group.add(chest,head);
 target.sniperHitMeshes=[chest,head];
 return target.sniperHitMeshes;
}
function distanceDamage(base, distance, range=75, maxDrop=.7){const falloff=THREE.MathUtils.clamp(Math.max(0,distance-5)/Math.max(1,range-5),0,1);return Math.max(1,Math.round(base*(1-maxDrop*falloff)));}
function shoot(){
 const now=performance.now();
 if(selectedWeapon==='sniper'){
  if(now-lastShot<850||reloading||sniperAmmo<=0)return;lastShot=now;sniperAmmo--;sound('shot');recoil=.16;triggerMuzzle(sniperMuzzle);
  raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
  const meshes=targets.filter(t=>t.alive&&t.team==='red').flatMap(t=>ensureSniperHitboxes(t)),hits=raycaster.intersectObjects(meshes,false),blockers=raycaster.intersectObjects(arenaCollisionObjects,false);
  if(hits.length&&(!blockers.length||blockers[0].distance>hits[0].distance)){const hit=hits[0].object,target=hit.userData.target;const baseDamage=hit.userData.isHead?200:100;target.health-=distanceDamage(baseDamage,hits[0].distance,160,.45);target.coverUntil=now+3200;target.coverPoint=null;target.coverThreat=new THREE.Vector3(camera.position.x,1.45,camera.position.z);$('hitmarker').classList.add('show');setTimeout(()=>$('hitmarker').classList.remove('show'),190);if(target.health<=0){knockDownBot(target,now);kills++;showToast(hit.userData.isHead?'SNIPER HEADSHOT':'SNIPER ELIMINATION')}else showToast('SNIPER HIT')}
  $('ammo').textContent=sniperAmmo;$('reserve').textContent=sniperReserve;return;
 }
 if(now-lastShot<105||reloading||ammo<=0)return;
 sound('shot');
 for(const bot of targets){if(bot.alive&&bot.team==='red'){const dx=bot.group.position.x-camera.position.x,dz=bot.group.position.z-camera.position.z,dist=Math.hypot(dx,dz);const aimX=-Math.sin(yaw),aimZ=-Math.cos(yaw);if(dist<30&&(dx*aimX+dz*aimZ)/Math.max(dist,.01)>.55){bot.evadeUntil=now+700;bot.coverUntil=now+1700;bot.coverPoint=null;bot.evadeSide=Math.random()<.5?-1:1;}}}

 lastShot=now;ammo--;updateAmmo();recoil=Math.min(recoil+.12,.25);muzzleFlash.intensity=3.6;flashMesh.visible=true;
 setTimeout(()=>{muzzleFlash.intensity=0;flashMesh.visible=false},48);
 raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
 const meshes=targets.filter(t=>t.alive&&t.team==='red').flatMap(t=>t.hitMeshes);
 const hits=raycaster.intersectObjects(meshes,false);
 const blockers=raycaster.intersectObjects(arenaCollisionObjects,false);
 if(hits.length&&(!blockers.length||blockers[0].distance>hits[0].distance)){const hit=hits[0].object;const target=hit.userData.target;const baseDamage=hit.userData.isHead?100:38;target.health-=distanceDamage(baseDamage,hits[0].distance,55,.72);target.coverUntil=now+3200;target.coverPoint=null;target.coverThreat=new THREE.Vector3(camera.position.x,1.45,camera.position.z);target.evadeUntil=now+550;
  $('hitmarker').classList.add('show');setTimeout(()=>$('hitmarker').classList.remove('show'),190);
  if(target.health<=0){knockDownBot(target,now);kills++;showToast(hit.userData.isHead?'HEADSHOT':'ENEMY ELIMINATED')}
  else showToast(hit.userData.isHead?'HEAD HIT':'HIT CONFIRMED');
 }
}
function endMatch(){if(!running)return;running=false;paused=false;fireHeld=false;$('hud').classList.add('hidden');$('pause').classList.add('hidden');$('match-end').classList.remove('hidden');const result=score===redScore?'MATCH DRAW':score>redScore?'BLUE TEAM WINS':'RED TEAM WINS';$('match-result').textContent=result;$('match-summary').textContent=`FINAL SCORE  ${score} — ${redScore}`;document.exitPointerLock?.()}
let playerVerticalVelocity=0,playerGrounded=true,isCrouching=false,playerPlatformHeight=0;
let isSliding=false,slideUntil=0,slideCooldown=0,slideDirection=new THREE.Vector3();
let selectedWeapon='rifle',sniperAmmo=5,sniperReserve=25,isAiming=false;
const defaultFov=camera.fov;
const sniperWeapon=new THREE.Group();sniperWeapon.visible=false;camera.add(sniperWeapon);sniperWeapon.position.set(.43,-.20,-.54);
gunBox(sniperWeapon,0,0,0,.15,.16,.82,gunMat);gunBox(sniperWeapon,0,-.11,.16,.11,.19,.25,polymer);
const sniperBarrel=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.72,12),gunMat);sniperBarrel.rotation.x=Math.PI/2;sniperBarrel.position.set(0,.015,-.55);sniperWeapon.add(sniperBarrel);
const sniperScope=new THREE.Group();sniperScope.position.set(0,.17,-.13);sniperWeapon.add(sniperScope);
const scopeTube=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.34,16),gunMat);scopeTube.rotation.x=Math.PI/2;sniperScope.add(scopeTube);
for(const z of [-.19,0]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.078,.012,8,20),edgeMat);ring.position.z=z;sniperScope.add(ring);}
gunBox(sniperWeapon,0,-.20,.08,.08,.18,.14,polymer);
attachTwoHandGrip(sniperWeapon,-.48);
const sniperMuzzle=addMuzzleEffect(sniperWeapon,-.94);
const scopeOverlay=document.createElement('div');scopeOverlay.id='sniper-scope-overlay';scopeOverlay.innerHTML='<div class="scope-ring"></div><i class="scope-v"></i><i class="scope-h"></i><b class="scope-center"></b>';
Object.assign(scopeOverlay.style,{position:'fixed',inset:'0',zIndex:'30',display:'none',pointerEvents:'none',background:'radial-gradient(circle,transparent 0 34%,rgba(0,0,0,.88) 35% 100%)'});
scopeOverlay.querySelector('.scope-ring').style.cssText='position:absolute;left:50%;top:50%;width:min(76vw,76vh);height:min(76vw,76vh);transform:translate(-50%,-50%);border:2px solid rgba(15,18,18,.9);border-radius:50%;box-shadow:0 0 0 200vmax rgba(0,0,0,.86)';
for(const el of scopeOverlay.querySelectorAll('.scope-v,.scope-h'))el.style.cssText='position:absolute;background:rgba(18,22,22,.9);left:50%;top:50%;transform:translate(-50%,-50%)';
scopeOverlay.querySelector('.scope-v').style.width='1px';scopeOverlay.querySelector('.scope-v').style.height='min(76vw,76vh)';
scopeOverlay.querySelector('.scope-h').style.height='1px';scopeOverlay.querySelector('.scope-h').style.width='min(76vw,76vh)';
scopeOverlay.querySelector('.scope-center').style.cssText='position:absolute;left:50%;top:50%;width:5px;height:5px;border:1px solid #171b1b;border-radius:50%;transform:translate(-50%,-50%)';document.body.appendChild(scopeOverlay);
function syncWeaponVisibility(){weapon.visible=selectedWeapon==='rifle'&&!grenadeHeld;sniperWeapon.visible=selectedWeapon==='sniper'&&!grenadeHeld;heldGrenade.visible=grenadeHeld;}
function selectWeapon(type){selectedWeapon=type;syncWeaponVisibility();camera.fov=isAiming&&type==='sniper'?25:defaultFov;camera.updateProjectionMatrix();scopeOverlay.style.display=isAiming&&type==='sniper'?'block':'none';const label=$('weapon-label');if(label)label.textContent=type==='sniper'?'SNIPER RIFLE':'ASSAULT RIFLE';$('ammo').textContent=type==='sniper'?sniperAmmo:ammo;$('reserve').textContent=type==='sniper'?sniperReserve:reserve;}
function setAim(value){isAiming=!!value;selectWeapon(selectedWeapon);}
function beginSlide(){const now=performance.now();if(isSliding||now<slideCooldown||!playerGrounded||direction.lengthSq()<.1)return false;isSliding=true;slideUntil=now+430;slideCooldown=now+1250;slideDirection.copy(move.lengthSq()>.01?move:direction).normalize();isCrouching=true;return true;}
function startGame(){
 if(!charactersReady){showToast('CHARACTERS ARE STILL LOADING');return;}
 sound('respawn');
 score=0;redScore=0;kills=0;timeLeft=240;health=100;ammo=30;reserve=120;updateAmmo();playerRespawning=false;grenadeCount=2;grenadeHeld=false;heldGrenade.visible=false;syncWeaponVisibility();sniperAmmo=5;sniperReserve=25;selectWeapon(selectedWeapon);if($('mobile-grenade'))$('mobile-grenade').textContent='G 2';camera.position.set(0,1.72+groundHeightAt(0,23),23);document.querySelector('.blue-score').textContent='0';document.querySelector('.red-score').textContent='0';$('health').textContent='100';$('health-fill').style.width='100%';for(const bot of targets){bot.respawn=0;respawnBot(bot,performance.now());bot.fireAt=performance.now()+250+Math.random()*350}
 $('menu').classList.add('hidden');$('pause').classList.add('hidden');$('hud').classList.remove('hidden');running=true;paused=false;
 if(!isTouch)renderer.domElement.requestPointerLock?.();
}
function pauseGame(){if(!running)return;if(grenadeHeld){grenadeHeld=false;heldGrenade.visible=false;syncWeaponVisibility();if(trajectoryLine){scene.remove(trajectoryLine);trajectoryLine.geometry.dispose();trajectoryLine=null;}}paused=true;$('pause').classList.remove('hidden');document.exitPointerLock?.()}
function resumeGame(){paused=false;$('pause').classList.add('hidden');if(!isTouch)renderer.domElement.requestPointerLock?.()}
$('deploy')?.addEventListener('click',startGame);$('resume')?.addEventListener('click',resumeGame);
$('exit')?.addEventListener('click',()=>{running=false;paused=false;$('pause').classList.add('hidden');$('hud').classList.add('hidden');$('menu').classList.remove('hidden');document.exitPointerLock?.()});
$('match-menu')?.addEventListener('click',()=>{$('match-end').classList.add('hidden');$('menu').classList.remove('hidden');document.exitPointerLock?.()});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==renderer.domElement&&running&&!isTouch&&!paused)pauseGame()});
function beginGrenade(){if(!running||paused||grenadeHeld||grenadeCount<=0)return;grenadeHeld=true;grenadeHoldTime=0;syncWeaponVisibility();updateGrenadeTrajectory();showToast('AIM GRENADE · RELEASE TO THROW')}
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyG'&&!e.repeat)beginGrenade();if(e.code==='KeyR')reload();if(e.code==='Digit1')selectWeapon('rifle');if(e.code==='Digit2')selectWeapon('sniper');if(e.code==='KeyC'){if((keys.ShiftLeft||keys.ShiftRight)&&beginSlide()){}else isCrouching=true;}if(e.code==='Escape'&&running&&!paused)pauseGame()});
document.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyG')releaseGrenade();if(e.code==='KeyC'&&!isSliding)isCrouching=false});

document.addEventListener('mousedown',e=>{if(e.button===2&&running&&!paused){setAim(true);return}if(running&&!paused&&e.button===0){if(!isTouch&&document.pointerLockElement!==renderer.domElement){renderer.domElement.requestPointerLock?.();return}fireHeld=true;shoot()}});
document.addEventListener('mouseup',e=>{if(e.button===0)fireHeld=false;if(e.button===2)setAim(false)});document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('mousemove',e=>{if(running&&!paused&&document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0021;pitch-=e.movementY*.0018;pitch=THREE.MathUtils.clamp(pitch,-1.25,1.25)}});
let touchLook=null;
renderer.domElement.addEventListener('touchstart',e=>{if(!running||paused)return;for(const t of e.changedTouches){if(t.clientX>innerWidth*.38)touchLook={id:t.identifier,x:t.clientX,y:t.clientY}}},{passive:true});
renderer.domElement.addEventListener('touchmove',e=>{if(!touchLook)return;for(const t of e.changedTouches)if(t.identifier===touchLook.id){yaw-=(t.clientX-touchLook.x)*.004;pitch-=(t.clientY-touchLook.y)*.003;pitch=THREE.MathUtils.clamp(pitch,-1.2,1.2);touchLook.x=t.clientX;touchLook.y=t.clientY}},{passive:true});
renderer.domElement.addEventListener('touchend',e=>{for(const t of e.changedTouches)if(t.identifier===touchLook?.id)touchLook=null},{passive:true});
// Mobile movement pad
const joystick=$('joystick'),knob=joystick?.querySelector('.joy-knob');let joy={x:0,y:0},joyId=null,joySprint=false,alwaysRun=false;
function joyMovePoint(clientX,clientY){if(!joystick)return;const r=joystick.getBoundingClientRect(),dx=clientX-(r.left+r.width/2),dy=clientY-(r.top+r.height/2),len=Math.min(r.width*.39,Math.hypot(dx,dy)),a=Math.atan2(dy,dx),range=Math.max(1,r.width*.39);joy.x=Math.cos(a)*len/range;joy.y=Math.sin(a)*len/range;joySprint=joy.y<-.82&&Math.abs(joy.x)<.58;if(knob)knob.style.transform=`translate(${joy.x*range*.8}px,${joy.y*range*.8}px)`}
function resetJoystick(){joyId=null;joy={x:0,y:0};joySprint=false;if(knob)knob.style.transform='translate(0,0)'}
joystick?.addEventListener('pointerdown',e=>{if(!running||paused)return;e.preventDefault();joyId=e.pointerId;joystick.setPointerCapture?.(e.pointerId);joyMovePoint(e.clientX,e.clientY)},{passive:false});
joystick?.addEventListener('pointermove',e=>{if(e.pointerId!==joyId)return;e.preventDefault();joyMovePoint(e.clientX,e.clientY)},{passive:false});
joystick?.addEventListener('pointerup',e=>{if(e.pointerId===joyId)resetJoystick()});
joystick?.addEventListener('pointercancel',resetJoystick);
joystick?.addEventListener('lostpointercapture',resetJoystick);
window.addEventListener('blur',resetJoystick);
$('mobile-fire')?.addEventListener('touchstart',e=>{e.preventDefault();fireHeld=true;shoot()},{passive:false});$('mobile-fire')?.addEventListener('touchend',()=>fireHeld=false);
$('mobile-aim')?.addEventListener('touchstart',e=>{e.preventDefault();setAim(true)},{passive:false});$('mobile-aim')?.addEventListener('touchend',()=>setAim(false));$('mobile-aim')?.addEventListener('touchcancel',()=>setAim(false));$('mobile-snipe')?.addEventListener('click',()=>selectWeapon(selectedWeapon==='sniper'?'rifle':'sniper'));
$('mobile-grenade')?.addEventListener('touchstart',e=>{e.preventDefault();beginGrenade()},{passive:false});$('mobile-grenade')?.addEventListener('touchend',e=>{e.preventDefault();releaseGrenade()},{passive:false});$('mobile-grenade')?.addEventListener('touchcancel',()=>releaseGrenade());
$('mobile-reload')?.addEventListener('click',reload);
$('mobile-jump')?.addEventListener('touchstart',e=>{e.preventDefault();keys.Space=true},{passive:false});
$('mobile-jump')?.addEventListener('touchend',()=>keys.Space=false);
$('mobile-crouch')?.addEventListener('touchstart',e=>{e.preventDefault();isCrouching=true},{passive:false});
$('mobile-crouch')?.addEventListener('touchend',()=>isCrouching=false);
function bindTouchAction(id,down,up=()=>{}){const el=$(id);if(!el)return;el.addEventListener('pointerdown',e=>{e.preventDefault();down();el.setPointerCapture?.(e.pointerId)},{passive:false});const release=e=>{e.preventDefault?.();up()};el.addEventListener('pointerup',release);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);}
bindTouchAction('mobile-slide',()=>{if(!beginSlide())isCrouching=true},()=>{if(!isSliding)isCrouching=false});
bindTouchAction('mobile-interact',()=>{lootRequested=true});
$('mobile-controls')?.querySelectorAll('button').forEach(el=>el.addEventListener('pointerdown',e=>e.stopPropagation()));
$('mobile-fire-left')?.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(running&&!paused){fireHeld=true;shoot()}},{passive:false});
$('mobile-fire-left')?.addEventListener('pointerup',()=>{fireHeld=false});$('mobile-fire-left')?.addEventListener('pointercancel',()=>{fireHeld=false});
$('mobile-always-run')?.addEventListener('click',()=>{alwaysRun=!alwaysRun;$('mobile-always-run').classList.toggle('active',alwaysRun);showToast(alwaysRun?'AUTO RUN ON':'AUTO RUN OFF')});
$('mobile-switch')?.addEventListener('click',()=>selectWeapon(selectedWeapon==='sniper'?'rifle':'sniper'));

function findCoverPoint(bot,enemyPoint){
 const origin=new THREE.Vector3(bot.group.position.x,1.45,bot.group.position.z);
 let best=null,bestDistance=Infinity;
 for(const solid of arenaCollisionObjects){
  const sx=solid.scale.x,sz=solid.scale.z,sy=solid.scale.y;
  if(sx>18||sz>18||sy<.55||sy>9)continue;
  const cx=solid.position.x,cz=solid.position.z;
  const candidates=[[cx-sx/2-.85,cz],[cx+sx/2+.85,cz],[cx,cz-sz/2-.85],[cx,cz+sz/2+.85]];
  for(const [x,z] of candidates){
   const d=Math.hypot(x-bot.group.position.x,z-bot.group.position.z);
   if(d<1.1||d>15||d>=bestDistance)continue;
   let blocked=false;
   const end=new THREE.Vector3(x,1.35,z),rayOrigin=enemyPoint.clone();
   const delta=end.clone().sub(rayOrigin),distance=delta.length();
   sightRaycaster.set(rayOrigin,delta.normalize());sightRaycaster.far=Math.max(.1,distance-.35);
   blocked=sightRaycaster.intersectObjects(arenaCollisionObjects,false).length>0;
   if(!blocked)continue;
   let occupied=false;
   for(const wall of arenaCollisionObjects){
    if(Math.abs(x-wall.position.x)<wall.scale.x/2+.48&&Math.abs(z-wall.position.z)<wall.scale.z/2+.48&&wall.position.y+wall.scale.y/2>.2&&wall.position.y-wall.scale.y/2<1.8){occupied=true;break}
   }
   if(!collidesWithArena(x,z,.48,0,1.72)){best=new THREE.Vector3(x,0,z);bestDistance=d}
  }
 }
 return best;
}

function collidesWithArena(x,z,radius=.45,feetY=0,bodyHeight=1.72){
 for(const solid of arenaCollisionObjects){
  const minY=solid.position.y-solid.scale.y/2,maxY=solid.position.y+solid.scale.y/2;
  if(maxY<=feetY+.08||minY>=feetY+bodyHeight-.08)continue;
  const dx=x-solid.position.x,dz=z-solid.position.z,angle=-(solid.rotation?.y||0);
  const c=Math.cos(angle),sn=Math.sin(angle);
  const localX=dx*c-dz*sn,localZ=dx*sn+dz*c;
  const halfX=solid.scale.x/2,halfZ=solid.scale.z/2;
  const closestX=THREE.MathUtils.clamp(localX,-halfX,halfX),closestZ=THREE.MathUtils.clamp(localZ,-halfZ,halfZ);
  const outsideX=localX-closestX,outsideZ=localZ-closestZ;
  if(outsideX*outsideX+outsideZ*outsideZ<radius*radius)return true;
 }
 return false;
}
function botCanOccupy(x,z,feetY=0){
 return !collidesWithArena(x,z,.58,feetY,1.78)&&x>-26&&x<26&&z>-30&&z<30;
}
function moveBotToward(t,gx,gz,speed,dt){
 const x=t.group.position.x,z=t.group.position.z,dx=gx-x,dz=gz-z,distance=Math.hypot(dx,dz);
 if(distance<.22){t.isMoving=false;return false;}
 const desired=Math.atan2(dx,dz),now=performance.now();
 const goalChanged=!Number.isFinite(t.navGoalX)||Math.hypot(gx-t.navGoalX,gz-t.navGoalZ)>1.15;
 let best=null;
 // Reuse a short-lived heading between frames; only perform the expensive obstacle scan when needed.
 if(!goalChanged&&now<(t.navRepathAt||0)&&Number.isFinite(t.navCachedAngle)){
  const angle=t.navCachedAngle,vx=Math.sin(angle),vz=Math.cos(angle);
  if(botCanOccupy(x+vx*.48,z+vz*.48,t.group.position.y))best={vx,vz,angle};
  else t.navRepathAt=0;
 }
 if(!best&&now>=(t.navRetryAt||0)){
  let bestCost=Infinity;
  for(let i=-6;i<=6;i++){
   const angle=desired+i*(Math.PI/36),vx=Math.sin(angle),vz=Math.cos(angle);let clear=true;
   for(let probe=.22;probe<=.92;probe+=.22)if(!botCanOccupy(x+vx*probe,z+vz*probe,t.group.position.y)){clear=false;break}
   if(!clear)continue;
   const travel=Math.min(speed*.12,distance,.5),remaining=Math.hypot(gx-(x+vx*travel),gz-(z+vz*travel));
   const turn=Math.abs(Math.atan2(Math.sin(angle-(t.navHeading??desired)),Math.cos(angle-(t.navHeading??desired))));
   const cost=remaining+Math.abs(i)*.035+turn*.07;
   if(cost<bestCost){bestCost=cost;best={vx,vz,angle};}
  }
  if(best){
   t.navCachedAngle=best.angle;t.navGoalX=gx;t.navGoalZ=gz;t.navRepathAt=now+145;t.navRetryAt=0;
  }else{
   t.navRetryAt=now+120;
  }
 }
 if(!best){
  t.navBlockedSince=(t.navBlockedSince||0)+dt;t.isMoving=false;
  if(t.group.position.y<=.04&&t.navBlockedSince>.16&&now>=(t.botJumpCooldown||0)){
   t.botJumpVelocity=5.1;t.botJumpCooldown=now+1900+Math.random()*900;t.isJumping=true;
  }
  if(t.navBlockedSince>.28&&now>=(t.navEscapeRetryAt||0)){
   t.navEscapeRetryAt=now+180;
   let escape=null,escapeCost=Infinity;
   for(const ring of [1.25,2.5,3.5]){
    for(let j=0;j<24;j++){
     const a=j*Math.PI/12,px=x+Math.sin(a)*ring,pz=z+Math.cos(a)*ring;
     if(!botCanOccupy(px,pz,t.group.position.y))continue;
     const remaining=Math.hypot(gx-px,gz-pz),turn=Math.abs(Math.atan2(Math.sin(a-desired),Math.cos(a-desired)));
     const cost=remaining+turn*.9+ring*.08;
     if(cost<escapeCost){escapeCost=cost;escape={x:px,z:pz,angle:a};}
    }
    if(escape)break;
   }
   if(escape){
    const step=Math.min(speed*dt,.32,Math.hypot(escape.x-x,escape.z-z));
    const ex=escape.x-x,ez=escape.z-z,len=Math.max(.001,Math.hypot(ex,ez));
    t.group.position.x+=ex/len*step;t.group.position.z+=ez/len*step;
    t.navHeading=escape.angle;t.navCachedAngle=escape.angle;t.navRepathAt=now+100;
    t.isMoving=step>.015;return t.isMoving;
   }
  }
  return false;
 }
 t.navBlockedSince=0;t.navRetryAt=0;t.navHeading=best.angle;
 t.group.rotation.y=Math.atan2(-best.vx,-best.vz);t.isMoving=true;
 const travel=Math.min(speed*dt,distance,.5);
 t.group.position.x+=best.vx*travel;t.group.position.z+=best.vz*travel;
 return true;
}
function lateralXFallback(t,strafe,vx,vz){return -vz*strafe*.9;}
function lateralZFallback(t,strafe,vx,vz){return vx*strafe*.9;}
function chooseFlankPoint(t,targetX,targetZ,now){
 if(!t.flankUntil||now>=t.flankUntil){
  t.flankSide=t.flankSide||((targets.indexOf(t)%2===0)?1:-1);
  // Switch sides periodically so squads do not repeatedly attack from one lane.
  if(Math.random()<.42)t.flankSide*=-1;
  t.flankUntil=now+4200+Math.random()*2400;
 }
 const dx=targetX-t.group.position.x,dz=targetZ-t.group.position.z,d=Math.max(.01,Math.hypot(dx,dz));
 const ux=dx/d,uz=dz/d,side=t.flankSide||1;
 // Move to the target's side and slightly behind its current line, then engage.
 return {x:targetX+(-uz*side*6.5)-ux*2.5,z:targetZ+(ux*side*6.5)-uz*2.5};
}
function fleeEnemyGrenade(t,dt){
 let threat=null,closest=Infinity;
 for(const g of thrownGrenades){
  if(g.team===t.team)continue;
  const d=Math.hypot(g.mesh.position.x-t.group.position.x,g.mesh.position.z-t.group.position.z);
  if(d<10&&d<closest){closest=d;threat=g;}
 }
 if(!threat)return false;
 const dx=t.group.position.x-threat.mesh.position.x,dz=t.group.position.z-threat.mesh.position.z;
 const len=Math.max(.01,Math.hypot(dx,dz));
 const escape= Math.min(14,Math.max(7,10+(10-closest)*.7));
 const gx=t.group.position.x+dx/len*escape,gz=t.group.position.z+dz/len*escape;
 t.isCrouching=false;t.isSliding=false;t.grenadeEvadeUntil=performance.now()+900;
 moveBotToward(t,gx,gz,13.5,dt);
 setBotAnimation(t,'run');
 return true;
}
function respawnBot(t,now,playCue=false){
 t.health=100;t.alive=true;t.knockedDown=false;t.group.rotation.set(0,0,0);t.group.visible=true;t.isCrouching=false;t.ammo=30;t.reserve=60;t.botGrenadeCount=2;t.isCrouching=false;t.isSliding=false;t.slideUntil=0;t.slideCooldown=0;t.lastEnemyPosition=null;t.lastEnemySeen=0;t.flankUntil=0;t.flankSide=targets.indexOf(t)%2===0?1:-1;t.group.position.set(t.baseX,0,t.baseZ);t.botJumpVelocity=0;t.isJumping=false;t.botJumpCooldown=0;t.isMoving=false;t.nextBurstAt=now+450+Math.random()*500;t.burstUntil=0;
 t.group.rotation.y=t.team==='blue'?0:Math.PI;t.sightTarget=null;t.sightPlayer=false;t.nextSense=0;
 t.coverUntil=0;t.coverPoint=null;t.coverThreat=null;t.inCover=false;t.evadeUntil=0;
 t.fireAt=now+250+Math.random()*250;t.ammo=30;t.reserve=60;t.botGrenadeCount=2;t.grenadeAt=now+3500+Math.random()*2500;t.knockedDown=false;t.navHeading=t.team==='blue'?0:Math.PI;t.navBlockedSince=0;
}

function update(dt){
 if(running&&!paused){
  const forward=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy.y;
  const side=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x;
  const inputDeadzone=.16;
  const cleanForward=Math.abs(forward)<inputDeadzone?0:forward;
  const cleanSide=Math.abs(side)<inputDeadzone?0:side;
  direction.set(cleanSide,0,-cleanForward);
  if(direction.lengthSq()>1)direction.normalize();
  const sprint=(keys.ShiftLeft||keys.ShiftRight||joySprint||alwaysRun)&&!isCrouching;
  if(isSliding&&performance.now()>=slideUntil){isSliding=false;isCrouching=false;}const speed=isSliding?13.5:sprint?10.5:(isCrouching?1.65:6.2);
  move.set(direction.x,0,direction.z).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
  const step=(isSliding?slideDirection.clone():move.clone()).multiplyScalar(speed*dt);
  const radius=.43;
  const eyeOffset=isSliding ? .78 : (isCrouching ? 1.08 : 1.72);
  const bodyHeight=isSliding?1.05:(isCrouching?1.16:1.72);
  const feetY=camera.position.y-eyeOffset;
  const canOccupy=(x,z)=>!collidesWithArena(x,z,radius,feetY,bodyHeight);
  const moveAxis=(axis,amount)=>{
   const steps=Math.max(1,Math.ceil(Math.abs(amount)/.14)),increment=amount/steps;
   for(let i=0;i<steps;i++){
    const nx=axis==='x'?camera.position.x+increment:camera.position.x;
    const nz=axis==='z'?camera.position.z+increment:camera.position.z;
    const cx=THREE.MathUtils.clamp(nx,-25.5,25.5),cz=THREE.MathUtils.clamp(nz,-29.5,29.5);
    if(!canOccupy(cx,cz))break;
    camera.position.x=cx;camera.position.z=cz;
   }
  };
  moveAxis('x',step.x);moveAxis('z',step.z);
  const rampHeight=groundHeightAt(camera.position.x,camera.position.z);
  if(playerGrounded){
   const standingSurface=jumpSurfaceAt(camera.position.x,camera.position.z,camera.position.y-(isCrouching?1.08:1.72));
   playerPlatformHeight=standingSurface>=0?standingSurface:0;
  }
  const supportHeight=Math.max(rampHeight,playerPlatformHeight);
  if(keys.Space&&playerGrounded){playerVerticalVelocity=7.2;playerGrounded=false;setTimeout(()=>{keys.Space=false},80)}
  const previousFeet=camera.position.y-eyeOffset;
  playerVerticalVelocity-=19*dt;camera.position.y+=playerVerticalVelocity*dt;
  let landingHeight=rampHeight;
  if(playerVerticalVelocity<=0){
   const platformTop=landingSurfaceAt(camera.position.x,camera.position.z,previousFeet,camera.position.y-eyeOffset);
   const currentFeet=camera.position.y-eyeOffset;
   if(platformTop>=0&&currentFeet<=platformTop&&previousFeet>=platformTop-.12)landingHeight=Math.max(landingHeight,platformTop);
  }
  const eyeHeight=Math.max(supportHeight,landingHeight)+eyeOffset;
  if(camera.position.y<=eyeHeight){camera.position.y=eyeHeight;playerVerticalVelocity=0;playerGrounded=true;playerPlatformHeight=landingHeight}
  if(!playerGrounded)camera.position.y=Math.max(.72,camera.position.y);
  
  camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
  if(fireHeld)shoot();
  updateGrenades(dt);
  for(const t of targets){
   if(!t.alive&&t.knockedDown){t.fallAge+=dt;const k=Math.min(1,t.fallAge/1.05);t.group.rotation.x=-k*1.48;t.group.position.y=t.fallStartY-.08*k;if(k>=1){t.group.visible=false;t.knockedDown=false;}}
   if(!t.alive&&performance.now()>t.respawn)respawnBot(t,performance.now(),true)
   if(!t.alive)continue;
   if(t.botJumpVelocity||t.group.position.y>.001){
    t.botJumpVelocity=(t.botJumpVelocity||0)-16*dt;t.group.position.y+=t.botJumpVelocity*dt;
    if(t.group.position.y<=0){t.group.position.y=0;t.botJumpVelocity=0;t.isJumping=false;}
   }
   // Grenade awareness overrides combat: sprint away from any nearby hostile grenade.
   if(fleeEnemyGrenade(t,dt)){if(t.mixer)t.mixer.update(dt);continue;}
   // Combat priority: acquire the nearest enemy in a full scan, provided hard cover does not block line of sight.
   if(performance.now()>=t.nextSense){
    t.nextSense=performance.now()+150;
    t.sightTarget=null;t.sightPlayer=false;t.targetVisible=false;
    const eye=new THREE.Vector3(t.group.position.x,1.58,t.group.position.z);
    let nearest=Infinity,nearestBlocked=null,nearestBlockedDistance=Infinity,blockedPlayer=false;
    const canSee=(point,distance)=>{
     if(distance>72)return false;
     const rayDir=point.clone().sub(eye).normalize();
     sightRaycaster.set(eye,rayDir);sightRaycaster.far=distance-.35;
     return sightRaycaster.intersectObjects(arenaCollisionObjects,false).length===0;
    };
    if(t.team==='red'&&!playerRespawning){
     const playerPoint=new THREE.Vector3(camera.position.x,camera.position.y,camera.position.z);
     const pd=eye.distanceTo(playerPoint);
     if(pd<nearest&&canSee(playerPoint,pd)){nearest=pd;t.sightPlayer=true;t.targetVisible=true;}
     else if(pd<nearestBlockedDistance&&pd<72){nearestBlockedDistance=pd;nearestBlocked=null;blockedPlayer=true;}
    }
    for(const other of targets){
     if(!other.alive||other.team===t.team)continue;
     const point=new THREE.Vector3(other.group.position.x,1.48,other.group.position.z);
     const d=eye.distanceTo(point);
     if(d<nearest&&canSee(point,d)){nearest=d;t.sightTarget=other;t.sightPlayer=false;t.targetVisible=true;}
     else if(d<nearestBlockedDistance&&d<72){nearestBlockedDistance=d;nearestBlocked=other;blockedPlayer=false;}
    }
    // Pursue opponents behind cover; weapons remain line-of-sight gated.
    if(!t.sightTarget&&!t.sightPlayer&&nearestBlockedDistance<Infinity){
     if(blockedPlayer){t.sightPlayer=true;t.sightTarget=null;}
     else {t.sightTarget=nearestBlocked;t.sightPlayer=false;}
     t.targetVisible=false;
    }
   }
   const victim=t.sightTarget;
   const isPlayer=t.sightPlayer;
   if(t.coverUntil>performance.now()){
    t.isMoving=false;
    const enemyPoint=isPlayer?new THREE.Vector3(camera.position.x,1.45,camera.position.z):victim?new THREE.Vector3(victim.group.position.x,1.45,victim.group.position.z):t.coverThreat;
    if(!t.coverPoint&&enemyPoint)t.coverPoint=findCoverPoint(t,enemyPoint);
    if(t.coverPoint){
     const dx=t.coverPoint.x-t.group.position.x,dz=t.coverPoint.z-t.group.position.z,d=Math.hypot(dx,dz);
     if(d>.65){t.inCover=false;t.isCrouching=false;moveBotToward(t,t.coverPoint.x,t.coverPoint.z,4.2,dt);setBotAnimation(t,t.isMoving?'run':'walk')}
     else {t.inCover=true;t.isMoving=false;t.isCrouching=true;if(enemyPoint)t.group.rotation.y=Math.atan2(-(enemyPoint.x-t.group.position.x),-(enemyPoint.z-t.group.position.z));setBotAnimation(t,'crouch')}
     
     if(d>.65){if(t.mixer)t.mixer.update(dt);continue;}
    }
   }else {t.coverPoint=null;t.coverThreat=null;t.inCover=false;t.isCrouching=false}
   const victimDistance=victim?Math.hypot(victim.group.position.x-t.group.position.x,victim.group.position.z-t.group.position.z):isPlayer?Math.hypot(camera.position.x-t.group.position.x,camera.position.z-t.group.position.z):Infinity;
   if(victim||isPlayer){
    const vx=(isPlayer?camera.position.x:victim.group.position.x)-t.group.position.x;
    const vz=(isPlayer?camera.position.z:victim.group.position.z)-t.group.position.z;
    const inv=1/Math.max(victimDistance,.001),approach=!t.targetVisible||victimDistance>7?1:victimDistance<5?-.2:0;
    const dodging=performance.now()<t.evadeUntil;
    const now=performance.now();
    if((victim||isPlayer)&&victimDistance>4&&victimDistance<11){const grenadeTarget=isPlayer?camera.position:victim.group.position;if(shouldBotThrowGrenade(t,grenadeTarget,isPlayer))launchBotGrenade(t,grenadeTarget);}
    if(now>=t.nextBurstAt){t.burstUntil=now+1050;t.nextBurstAt=now+1250+Math.random()*450;}
    const firingBurst=now<t.burstUntil;
    const strafe=(dodging?t.evadeSide*1.25:Math.sin(clock.elapsedTime*1.25+t.phase)*.28);
    if(Number.isFinite(victimDistance)){
     if(!t.inCover){
      if(approach>0){
       const targetX=isPlayer?camera.position.x:victim.group.position.x,targetZ=isPlayer?camera.position.z:victim.group.position.z;
       const flank=chooseFlankPoint(t,targetX,targetZ,now);
       const flankDistance=Math.hypot(flank.x-t.group.position.x,flank.z-t.group.position.z);
       // First take a side route; only close directly once the flank point is reached.
       const goalX=flankDistance>2.2?flank.x:targetX+lateralXFallback(t,strafe,vx,vz);
       const goalZ=flankDistance>2.2?flank.z:targetZ+lateralZFallback(t,strafe,vx,vz);
       if(now>=t.slideCooldown&&victimDistance>4.5&&victimDistance<17&&Math.random()<.035){t.slideUntil=now+430;t.slideCooldown=now+2600+Math.random()*1800;t.isSliding=true;t.slideDirection=new THREE.Vector3(goalX-t.group.position.x,0,goalZ-t.group.position.z).normalize();}
       if(now>=t.slideUntil)t.isSliding=false;
       moveBotToward(t,goalX,goalZ,t.isSliding?11.5:dodging?8.5:7.2,dt);
      }else{
       const sx=-vz*strafe,sz=vx*strafe;
       moveBotToward(t,t.group.position.x+sx*3,t.group.position.z+sz*3,dodging?7.2:4.2,dt);
      }
     }
     if(firingBurst||t.inCover){
      // Keep the torso/rifle facing the enemy while the legs can continue strafing.
      t.group.rotation.y=Math.atan2(-vx,-vz);
      
     }
     if(t.isMoving){t.isCrouching=false;setBotAnimation(t,t.isJumping?'jump':t.isSliding?'slide':'run');}
     else {t.group.rotation.y=Math.atan2(-vx,-vz);t.isCrouching=false;setBotAnimation(t,t.isJumping?'jump':firingBurst?'fire':'idle');}
    }
    if(victim&&t.targetVisible){t.lastEnemyPosition=victim.group.position.clone();t.lastEnemySeen=now;}
    else if(isPlayer&&t.targetVisible){t.lastEnemyPosition=camera.position.clone();t.lastEnemySeen=now;}
    if(t.fireOverlay){const firingPose=!!(firingBurst&&t.targetVisible);if(firingPose&&!t.fireOverlayActive){t.fireOverlay.reset().play();t.fireOverlayActive=true;}else if(!firingPose&&t.fireOverlayActive){t.fireOverlay.fadeOut(.14);t.fireOverlayActive=false;}if(firingPose)t.fireOverlay.setEffectiveWeight(.82);}
    if(t.targetVisible&&victimDistance<25&&firingBurst&&performance.now()>t.fireAt&&t.ammo>0){
     t.fireAt=performance.now()+300+Math.random()*180;sound('botShot');t.ammo=Math.max(0,(t.ammo||30)-1);if(t.ammo===0){t.ammo=30;t.reserve=Math.max(0,(t.reserve||60)-30);}
     if(t.botMuzzle){t.botMuzzle.visible=true;t.botMuzzleLight.intensity=3.8;setTimeout(()=>{if(t.botMuzzle){t.botMuzzle.visible=false;t.botMuzzleLight.intensity=0}},105)}
     const shotPoint=isPlayer?new THREE.Vector3(camera.position.x,camera.position.y,camera.position.z):victim?new THREE.Vector3(victim.group.position.x,1.25,victim.group.position.z):null;if(shotPoint)spawnBotTracer(t,shotPoint);
     
     const accuracy=THREE.MathUtils.clamp(1-Math.max(0,victimDistance-4)/52*.88,.12,1);
     if(Math.random()<accuracy){
      if(isPlayer){
       health=Math.max(0,health-distanceDamage(13,victimDistance,26,.72));sound('hit');$('health').textContent=health;$('health-fill').style.width=health+'%';
       $('damage-overlay').classList.add('active');setTimeout(()=>$('damage-overlay').classList.remove('active'),160);
       if(health<=0&&!playerRespawning){
        playerRespawning=true;createDeathLoot(camera.position.x,camera.position.z,ammo,reserve,grenadeCount);ammo=30;reserve=120;grenadeCount=2;updateAmmo();if($('mobile-grenade'))$('mobile-grenade').textContent='G 2';sound('death');showToast('RESPAWNING');redScore++;document.querySelector('.red-score').textContent=redScore;
        if(redScore>=30)endMatch();
        playerVerticalVelocity=0;playerGrounded=true;setTimeout(()=>{camera.position.set(0,1.72+groundHeightAt(0,23),23);health=100;$('health').textContent=health;$('health-fill').style.width='100%';playerRespawning=false;sound('respawn');},1050);
       }
      }else{
       victim.health-=distanceDamage(28,victimDistance,26,.72);victim.coverUntil=performance.now()+1300;victim.coverPoint=null;victim.coverThreat=new THREE.Vector3(t.group.position.x,1.45,t.group.position.z);victim.evadeUntil=performance.now()+500;
       if(victim.health<=0)knockDownBot(victim,performance.now());
      }
     }
    }
   }else if(t.inCover){
    setBotAnimation(t,'crouch');
   }else{
    const now=performance.now();
    if(!t.searchPoint||now>(t.searchUntil||0)||Math.hypot(t.searchPoint.x-t.group.position.x,t.searchPoint.z-t.group.position.z)<1.8){
     const last=t.lastEnemyPosition&&now-(t.lastEnemySeen||0)<18000?t.lastEnemyPosition:null;
     const enemySide=t.team==='blue'?-1:1;
     const anchorX=last?last.x: t.baseX*.25,anchorZ=last?last.z:enemySide*12;
     t.searchPoint={x:THREE.MathUtils.clamp(anchorX+(Math.random()-.5)*18,-21,21),z:THREE.MathUtils.clamp(anchorZ+(Math.random()-.5)*16,-25,25)};
     t.searchUntil=now+2800+Math.random()*1800;
    }
    const sx=t.searchPoint.x-t.group.position.x,sz=t.searchPoint.z-t.group.position.z;
    t.group.rotation.y=Math.atan2(-sx,-sz);
    const moved=moveBotToward(t,t.searchPoint.x,t.searchPoint.z,6.4,dt);
    setBotAnimation(t,t.isJumping?'jump':moved?'run':'idle');
   }
   if(t.mixer){t.mixer.update(dt);if(t.model){t.model.position.x=t.modelRootX;t.model.position.z=t.modelRootZ;}}
  }
  timeLeft=Math.max(0,timeLeft-dt);if(timeLeft===0)endMatch();
  const mm=Math.floor(timeLeft/60),ss=Math.floor(timeLeft%60);$('clock').textContent=String(mm).padStart(2,'0')+':'+String(ss).padStart(2,'0');
 }
 recoil=THREE.MathUtils.lerp(recoil,0,Math.min(1,dt*11));
 // Dedicated two-hand braced firing pose while moving upright. Both hands stay
 // parented to the rifle, so their grip remains locked through movement and recoil.
 const movingAndFiring=running&&!paused&&fireHeld&&direction.lengthSq()>.02&&!isCrouching&&!isSliding&&selectedWeapon==='rifle';
 movingFireBlend=THREE.MathUtils.lerp(movingFireBlend,movingAndFiring?1:0,Math.min(1,dt*9));
 const stride=direction.lengthSq()>.02?1:0,phase=clock.elapsedTime*10.5;
 const fireSway=Math.sin(phase)*.012*movingFireBlend*stride;
 weapon.position.x=.43-.035*movingFireBlend+fireSway;
 weapon.position.y=-.20-.035*movingFireBlend-recoil*.4+Math.abs(Math.sin(phase))*.009*movingFireBlend*stride;
 weapon.position.z=-.50+.035*movingFireBlend+recoil;
 weapon.rotation.x=-.025-.045*movingFireBlend+recoil*.8;
 weapon.rotation.y=-.035+fireSway*.9;
 weapon.rotation.z=-.012*movingFireBlend+Math.sin(phase*.5)*.008*movingFireBlend*stride;
 sniperWeapon.position.y=(isAiming?-.14:-.20)-recoil*.22;sniperWeapon.position.z=(isAiming?-.40:-.54)+recoil*.5;
 if(grenadeHeld){heldGrenade.rotation.z=-.25+Math.sin(clock.elapsedTime*3)*.025;}
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.025);update(dt);renderer.render(scene,camera)}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1.0:1.35));renderer.setSize(innerWidth,innerHeight)});
characterLoadPromise.then(ready=>{
 if(!ready){
  const p=$('loading')?.querySelector('p');if(p)p.textContent='PLAYER CHARACTER DOWNLOAD FAILED · CHECK CONNECTION AND RELOAD';
  const retry=document.createElement('button');retry.textContent='RETRY';retry.onclick=()=>location.reload();Object.assign(retry.style,{padding:'12px 22px',background:'#d9a84f',border:0,fontWeight:700,cursor:'pointer'});$('loading')?.appendChild(retry);
 }
});
if(isTouch)$('controls-hint').textContent='LEFT STICK MOVE  ·  DRAG RIGHT SIDE TO AIM  ·  FIRE';
