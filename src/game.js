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
camera.position.set(0,1.72,19);
scene.add(camera);
const renderer = new THREE.WebGLRenderer({antialias:!isTouch, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch?1.25:1.7));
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
sun.shadow.mapSize.set(1024,1024);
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
const worldSolids=[];
const ARENA_SCALE=.38;
function box(x,y,z,sx,sy,sz,mat,shadow=true){
 const m=new THREE.Mesh(boxGeo,mat);m.position.set(x*ARENA_SCALE,y*ARENA_SCALE,z*ARENA_SCALE);m.scale.set(sx*ARENA_SCALE,sy*ARENA_SCALE,sz*ARENA_SCALE);m.castShadow=shadow;m.receiveShadow=true;scene.add(m);worldSolids.push(m);return m;
}
function cylinder(x,y,z,rt,rb,h,mat,segments=12){
 const m=new THREE.Mesh(new THREE.CylinderGeometry(rt*ARENA_SCALE,rb*ARENA_SCALE,h*ARENA_SCALE,segments),mat);m.position.set(x*ARENA_SCALE,y*ARENA_SCALE,z*ARENA_SCALE);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
}
// Arena layout based on the supplied top-down reference:
// red spawn north, blue spawn south, central warehouse, two side courtyards,
// diagonal raised platforms and scattered low cover.
box(0,-.3,0,108,.6,124,mats.ground);
const grid=new THREE.GridHelper(41,41,0x818b86,0x818b86);
grid.position.y=.006;grid.material.transparent=true;grid.material.opacity=.09;scene.add(grid);

// Distinct obstacle finishes: faded brick, pale plaster, olive concrete and rust-stained panels.
const obstacleFinishes=[
 new THREE.MeshStandardMaterial({color:0xb0a18a,map:makeBrickTexture(),roughness:.98}),
 new THREE.MeshStandardMaterial({color:0xaaa99c,map:makePlasterTexture(),roughness:.98}),
 new THREE.MeshStandardMaterial({color:0x777d70,roughness:.96}),
 new THREE.MeshStandardMaterial({color:0x78675a,roughness:.96}),
 new THREE.MeshStandardMaterial({color:0x5d6b70,roughness:.9})
];
const obstacleTrim=[
 new THREE.MeshStandardMaterial({color:0x343f42,roughness:.82}),
 new THREE.MeshStandardMaterial({color:0x9b7441,roughness:.78}),
 new THREE.MeshStandardMaterial({color:0x68766b,roughness:.92})
];
let obstacleIndex=0;
function wall(x,z,length,height=5,thickness=1.15,alongX=true,mat=mats.darkConcrete){
 const index=obstacleIndex++,finish=obstacleFinishes[(index*3+Math.abs(Math.round(x+z)))%obstacleFinishes.length];
 const m=alongX?box(x,height/2,z,length,height,thickness,finish):box(x,height/2,z,thickness,height,length,finish);
 // Give every wall a readable silhouette: contrasting coping, corner piers and occasional painted bands.
 const trim=obstacleTrim[index%obstacleTrim.length],cap=.16,post=Math.max(.34,thickness*.42);
 if(alongX){
  box(x,height+.04,z,length+.12,cap,thickness+.16,trim,false);
  box(x-length/2+post/2,height*.48,z,post,height*.96,thickness+.12,obstacleFinishes[(index+2)%obstacleFinishes.length],false);
  box(x+length/2-post/2,height*.48,z,post,height*.96,thickness+.12,obstacleFinishes[(index+4)%obstacleFinishes.length],false);
  if(index%3===0)box(x,height*.52,z-thickness*.51,length*.34,.22,.045,trim,false);
 }else{
  box(x,height+.04,z,thickness+.16,cap,length+.12,trim,false);
  box(x,height*.48,z-length/2+post/2,thickness+.12,height*.96,post,obstacleFinishes[(index+2)%obstacleFinishes.length],false);
  box(x,height*.48,z+length/2-post/2,thickness+.12,height*.96,post,obstacleFinishes[(index+4)%obstacleFinishes.length],false);
  if(index%3===0)box(x-thickness*.51,height*.52,z,.045,.22,length*.34,trim,false);
 }
 return m;
}
function lowCover(x,z,sx=4,sz=1.3,h=1.15,mat=mats.concrete,rot=0){
 const palette=[mats.sandbag,mats.container,mats.concrete,obstacleFinishes[2],obstacleFinishes[3]];
 const chosen=mat===mats.concrete?palette[obstacleIndex++%palette.length]:mat;
 const m=box(x,h/2,z,sx,h,sz,chosen);m.rotation.y=rot;
 // A contrasting upper lip makes low cover visible against the ground at a distance.
 const lip=box(x,h+.035,z,sx+.08,.07,sz+.08,obstacleTrim[(Math.round(Math.abs(x+z)))%obstacleTrim.length],false);lip.rotation.y=rot;
 return m;
}
function diamondCover(x,z,size=2.3){
 const m=box(x,.62,z,size,1.24,size,mats.concrete);m.rotation.y=Math.PI/4;
 const cap=box(x,1.27,z,size+.12,.08,size+.12,mats.yellow,false);cap.rotation.y=Math.PI/4;
}
function raisedPlatform(x,z,w=10,d=9,h=1.25){
 box(x,h/2,z,w,h,d,mats.concrete);
 box(x,h+.045,z,w+.12,.09,d+.12,mats.yellow,false);
 // Short, broad diagonal approach ramp; the low profile keeps it jump-accessible.
 const ramp=new THREE.Mesh(new THREE.BoxGeometry(w*.78*ARENA_SCALE,.16*ARENA_SCALE,d*.72*ARENA_SCALE),mats.concrete);
 ramp.position.set((x-(w*.72))*ARENA_SCALE,h*.43*ARENA_SCALE,(z+d*.55)*ARENA_SCALE);ramp.rotation.z=-Math.atan2(h,w*.9);
 ramp.castShadow=true;ramp.receiveShadow=true;scene.add(ramp);
}

// Outer side boundaries; the end walls are formed by the two spawn compounds.
wall(-53,0,120,7,1.6,false);
wall(53,0,120,7,1.6,false);

// RED spawn compound — north/top. Four separated entrance gaps face the arena.
wall(0,-59,70,5.2,1.6,true);
wall(-35,-50,18,5.2,1.6,false);
wall(35,-50,18,5.2,1.6,false);
wall(-35,-41.5,10,4.8,1.3,true);
wall(-10,-41.5,10,4.8,1.3,true);
wall(10,-41.5,10,4.8,1.3,true);
wall(35,-41.5,10,4.8,1.3,true);

// BLUE spawn compound — south/bottom, mirrored.
wall(0,59,70,5.2,1.6,true);
wall(-35,50,18,5.2,1.6,false);
wall(35,50,18,5.2,1.6,false);
wall(-35,41.5,10,4.8,1.3,true);
wall(-10,41.5,10,4.8,1.3,true);
wall(10,41.5,10,4.8,1.3,true);
wall(35,41.5,10,4.8,1.3,true);

// Central warehouse footprint: deliberately broken walls leave several entries.
wall(-14,0,22,4.3,1.2,false);
wall(14,0,22,4.3,1.2,false);
wall(-7,-11,14,4.3,1.2,true);
wall(8,-11,12,4.3,1.2,true);
wall(-8,11,12,4.3,1.2,true);
wall(8,11,12,4.3,1.2,true);
// Interior warehouse barriers and a central circular drum.
lowCover(-7,-3,5,1.15,1.05);
lowCover(7,3,5,1.15,1.05);
lowCover(0,-6,4.4,1.1,1.05,mats.sandbag);
lowCover(0,6,4.4,1.1,1.05,mats.sandbag);
cylinder(0,.72,0,.95,.95,1.44,mats.metal,16);
cylinder(0,1.47,0,.68,.68,.1,mats.yellow,16);

// WEST and EAST courtyards, each with an opening toward the middle lanes.
wall(-39,0,13,4.2,1.15,false);
wall(-39,-10,13,4.2,1.15,true);
wall(-39,10,13,4.2,1.15,true);
wall(39,0,13,4.2,1.15,false);
wall(39,-10,13,4.2,1.15,true);
wall(39,10,13,4.2,1.15,true);
lowCover(-39,0,4.2,1.2,1.05,mats.sandbag);
lowCover(39,0,4.2,1.2,1.05,mats.sandbag);

// Two diagonal raised positions, upper-right and lower-left, as in the sketch.
raisedPlatform(35,-29,10,9,1.25);
raisedPlatform(-35,29,10,9,1.25);
wall(35,-34,10,2.6,.7,false,mats.concrete);
wall(-35,34,10,2.6,.7,false,mats.concrete);

// Scattered diamond-shaped concrete obstacles and lower-lane barricades.
diamondCover(-22,-18,2.4);
diamondCover(22,-18,2.4);
diamondCover(-22,18,2.4);
diamondCover(22,18,2.4);
lowCover(-8,25,7,1.25,1.05);
lowCover(8,25,7,1.25,1.05);
lowCover(0,31,5.5,1.2,.95,mats.sandbag);
lowCover(-27,-29,5,1.25,1.0);
lowCover(27,29,5,1.25,1.0);

// Small industrial details around the perimeter without cluttering the combat lanes.
for(const x of [-47,47])for(const z of [-34,34]){
 box(x,2.1,z,2.4,4.2,2.4,mats.darkConcrete);
 box(x,4.28,z,2.8,.18,2.8,mats.metal,false);
}
const lineMat=new THREE.MeshBasicMaterial({color:0xc4a66e,transparent:true,opacity:.28});
for(const x of [-46,-18,18,46]){
 const line=new THREE.Mesh(new THREE.BoxGeometry(.035,.006,38),lineMat);
 line.position.set(x*.38,.006,0);scene.add(line);
}

// Tall brick and damaged-plaster barriers: 2.6–3.4m high, with broken gaps between them.
wall(-22,-5,10,6.2,1.1,true,mats.darkConcrete);
wall(-22,7,7,6.6,1.1,true,mats.darkConcrete);
wall(22,-7,8,6.4,1.1,true,mats.darkConcrete);
wall(22,5,10,6.2,1.1,true,mats.darkConcrete);
wall(-10,-24,11,6.5,1.1,true,mats.darkConcrete);
wall(10,24,11,6.5,1.1,true,mats.darkConcrete);
wall(-3,-17,7,5.8,1.0,false,mats.concrete);
wall(3,17,7,5.8,1.0,false,mats.concrete);
wall(-30,0,8,6.4,1.2,true,mats.darkConcrete);
wall(30,0,8,6.4,1.2,true,mats.darkConcrete);

// Wrecked civilian cars with crushed bodywork, missing panels, glass and exposed wheels.
const rustMat=new THREE.MeshStandardMaterial({color:0x58473b,metalness:.55,roughness:.9});
const fadedBlue=new THREE.MeshStandardMaterial({color:0x596a6b,metalness:.42,roughness:.72});
const rubberMat=new THREE.MeshStandardMaterial({color:0x171a1b,roughness:1});
const glassBroken=new THREE.MeshStandardMaterial({color:0x34464a,metalness:.5,roughness:.28,transparent:true,opacity:.72});
function wreckCar(x,z,rotation=0,paint=fadedBlue){
 const parts=[];
 const add=(px,py,pz,sx,sy,sz,mat)=>{const m=box(px,py,pz,sx,sy,sz,mat);m.rotation.y=rotation;parts.push(m);return m;};
 add(x,.72,z,7.2,1.15,3.05,paint);
 add(x-.2,1.55,z,3.55,1.35,2.75,paint);
 add(x+2.45,1.02,z,2.1,.62,3.12,rustMat);
 add(x-2.5,1.03,z,1.7,.58,3.12,rustMat);
 const windshield=add(x-.25,1.63,z-1.22,1.75,.82,.08,glassBroken);windshield.rotation.z=-.18;
 add(x-.25,1.63,z+1.22,1.75,.82,.08,glassBroken);
 for(const side of [-1,1])for(const axle of [-2.35,2.25]){
  const wheel=cylinder(x+axle,.47,z+side*1.52,.56,.56,.32,rubberMat,14);wheel.rotation.z=Math.PI/2;wheel.rotation.y=rotation;
  const hub=cylinder(x+axle,.47,z+side*1.70,.23,.23,.04,mats.metal,12);hub.rotation.z=Math.PI/2;hub.rotation.y=rotation;
 }
 // Bent open door and scattered detached panel.
 const door=add(x+1.1,1.08,z+2.0,1.7,.14,1.0,rustMat);door.rotation.y=rotation+.55;door.rotation.z=-.12;
 add(x-3.5,.34,z+2.3,1.9,.22,.7,rustMat).rotation.y=rotation-.3;
}
wreckCar(-31,-16,.18,rustMat);
wreckCar(31,15,-.28,fadedBlue);
wreckCar(-12,34,.12,rustMat);
wreckCar(13,-34,-.16,fadedBlue);

// Rusted oil drums with rolled rims, dents and dark tops; solid cores block movement.
function oilDrum(x,z,rot=0){
 const core=box(x,.92,z,.82,1.85,.82,rustMat);core.rotation.y=rot;
 const drum=cylinder(x,.92,z,.43,.43,1.82,rustMat,16);
 for(const y of [.28,1.5]){const rim=cylinder(x,y,z,.45,.45,.10,mats.metal,16);}
 cylinder(x,1.88,z,.39,.39,.06,mats.darkConcrete,16);
}
[[-16,-31],[-18,-29],[18,31],[16,29],[-33,8],[33,-8],[0,20],[0,-20]].forEach((p,i)=>oilDrum(p[0],p[1],i*.2));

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
function viewArm(a,b,r,material){
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A);
 const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.04,delta.length()-r*2),4,8),material);
 m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());weapon.add(m);return m;
}
viewArm([-.38,-.30,.10],[-.10,-.12,-.34],.105,viewSleeve);
viewArm([.39,-.31,.12],[.11,-.12,-.02],.105,viewSleeve);
for(const p of [[-.10,-.12,-.34],[.11,-.12,-.02]]){const hand=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),viewGlove);hand.position.set(...p);weapon.add(hand);}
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
function setBotAnimation(t,kind){
 if(!t.mixer||!t.characterClips?.length)return;
 const patterns={idle:/idle|stand|breath/i,walk:/walk/i,crouchWalk:/(crouch|crouched|low)[ _-]*(walk|move)|(walk|move)[ _-]*(crouch|crouched|low)/i,run:/run|sprint|jog/i,crouch:/crouch|kneel/i,jump:/jump|leap/i,fire:/fire|shoot|aim/i};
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
   // Reattach the rifle after replacing the fallback mesh with the GLB character.
   if(t.botRifle){
    t.botRifle.position.set(0,1.27,-.39);t.botRifle.rotation.set(-.04,0,0);t.group.add(t.botRifle);
    // Overlay forearms and hands so both hands visibly hold the rifle regardless of GLB arm animation.
    if(!t.weaponArms){
     const sleeveMat=new THREE.MeshStandardMaterial({color:team==='blue'?0x354b54:0x51413a,roughness:.92});
     const gloveMat=new THREE.MeshStandardMaterial({color:0x202629,roughness:.9});
     const makeArm=(a,b,r,mat)=>{
      const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A);
      const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.04,delta.length()-r*2),4,8),mat);
      mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());mesh.castShadow=true;t.group.add(mesh);return mesh;
     };
     t.weaponArms=[makeArm([-.35,1.48,.02],[-.13,1.28,-.31],.085,sleeveMat),makeArm([.35,1.48,.02],[.13,1.28,-.31],.085,sleeveMat)];
     for(const x of [-.13,.13]){const hand=new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),gloveMat);hand.position.set(x,1.25,-.34);t.group.add(hand);t.weaponArms.push(hand);}
    }
   }
   const bodyHit=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.62,4,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
   bodyHit.position.set(0,.91,0);bodyHit.userData.target=t;bodyHit.userData.isHead=false;t.group.add(bodyHit);
   const headHit=new THREE.Mesh(new THREE.SphereGeometry(.17,8,6),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
   headHit.position.set(0,1.57,0);headHit.userData.target=t;headHit.userData.isHead=true;t.group.add(headHit);t.hitMeshes=[bodyHit,headHit];
   t.model=model;t.modelRootX=model.position.x;t.modelRootZ=model.position.z;t.mixer=new THREE.AnimationMixer(model);t.characterClips=characterClips[team];t.activeAction=null;t.activeClip=null;setBotAnimation(t,'idle');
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
 const sling=new THREE.Mesh(new THREE.BoxGeometry(.045,.66,.045),edgeMat);sling.position.set(.17,1.34,.04);sling.rotation.z=-.3;g.add(sling);
 const botRifle=new THREE.Group();botRifle.position.set(0,1.27,-.39);botRifle.rotation.set(-.04,0,0);g.add(botRifle);
 const botBody=new THREE.Mesh(new THREE.BoxGeometry(.11,.12,.48),gunMat);botRifle.add(botBody);
 const botBarrel=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.34,8),edgeMat);botBarrel.rotation.x=Math.PI/2;botBarrel.position.z=-.36;botRifle.add(botBarrel);
 const botStock=new THREE.Mesh(new THREE.BoxGeometry(.1,.13,.18),polymer);botStock.position.z=.27;botRifle.add(botStock);
 const botMuzzle=new THREE.Mesh(new THREE.ConeGeometry(.075,.2,7),new THREE.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.95}));botMuzzle.rotation.x=-Math.PI/2;botMuzzle.position.set(0,.02,-.64);botMuzzle.visible=false;botRifle.add(botMuzzle);
 const botMuzzleLight=new THREE.PointLight(0xffad55,0,3);botMuzzleLight.position.set(0,.02,-.62);botRifle.add(botMuzzleLight);
 const hitMeshes=[torso,plate,head,...limbs,visor];
 hitMeshes.forEach(m=>{m.userData.target=g;m.userData.isHead=m===head});
 const target={group:g,team,botRifle,health:100,alive:true,knockedDown:false,ammo:30,reserve:60,botGrenadeCount:2,grenadeAt:performance.now()+2500+Math.random()*2500,baseX:x,baseZ:z,botMuzzle,botMuzzleLight,phase:Math.random()*6.28,hitMeshes,respawn:0,fireAt:performance.now()+350+Math.random()*500,walk:Math.random(),sightTarget:null,sightPlayer:false,nextSense:0,mixer:null,characterClips:[],activeAction:null,activeClip:null,evadeUntil:0,evadeSide:Math.random()<.5?-1:1,coverUntil:0,coverPoint:null,coverThreat:null,inCover:false,navHeading:team==='blue'?0:Math.PI,navBlockedSince:0,slideUntil:0,slideCooldown:0,lastEnemyPosition:null,lastEnemySeen:0};
 hitMeshes.forEach(m=>{m.userData.target=target});
 targets.push(target);
 return target;
}
[[-8.4,18.2],[0,18.2],[8.4,18.2],[-9.9,-18.6],[-3.4,-18.6],[3.4,-18.6],[9.9,-18.6]].forEach((p,i)=>createTarget(p[0],p[1],i));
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
const keys={};let yaw=0,pitch=0,ammo=30,reserve=120,health=100,kills=0,score=0,timeLeft=240;
let running=false,paused=false,reloading=false,fireHeld=false,lastShot=0,recoil=0,damageFlash=0;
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
function playSynthSound(type){
 if(!audioContext||audioContext.state!=='running')return;
 const now=audioContext.currentTime;
 const tone=(freq,endFreq,duration,wave,volume,delay=0)=>{
  const o=audioContext.createOscillator(),g=audioContext.createGain();o.type=wave;o.frequency.setValueAtTime(freq,now+delay);
  if(endFreq)o.frequency.exponentialRampToValueAtTime(Math.max(1,endFreq),now+delay+duration);
  g.gain.setValueAtTime(.0001,now+delay);g.gain.exponentialRampToValueAtTime(volume,now+delay+.012);g.gain.exponentialRampToValueAtTime(.0001,now+delay+duration);
  o.connect(g);g.connect(audioContext.destination);o.start(now+delay);o.stop(now+delay+duration+.025);
 };
 const vocal=(startHz,endHz,duration,volume,formant,delay=0)=>{
  const osc=audioContext.createOscillator(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
  osc.type='sawtooth';osc.frequency.setValueAtTime(startHz,now+delay);osc.frequency.exponentialRampToValueAtTime(Math.max(35,endHz),now+delay+duration);
  filter.type='bandpass';filter.frequency.setValueAtTime(formant,now+delay);filter.Q.value=3.2;
  gain.gain.setValueAtTime(.0001,now+delay);gain.gain.linearRampToValueAtTime(volume,now+delay+.035);gain.gain.exponentialRampToValueAtTime(.0001,now+delay+duration);
  osc.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);osc.start(now+delay);osc.stop(now+delay+duration+.03);
 };
 const noise=(duration,volume,filterType,frequency,delay=0)=>{
  const length=Math.ceil(audioContext.sampleRate*duration),buffer=audioContext.createBuffer(1,length,audioContext.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length*.55);
  const src=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),g=audioContext.createGain();src.buffer=buffer;filter.type=filterType;filter.frequency.value=frequency;
  g.gain.setValueAtTime(.0001,now+delay);g.gain.linearRampToValueAtTime(volume,now+delay+.018);g.gain.exponentialRampToValueAtTime(.0001,now+delay+duration);
  src.connect(filter);filter.connect(g);g.connect(audioContext.destination);src.start(now+delay);
 };
 if(type==='hit'){vocal(155,78,.24,.095,620);tone(105,48,.16,'sine',.32);noise(.12,.2,'lowpass',520,.005);tone(780,210,.06,'triangle',.085,.008);}
 else if(type==='death'){vocal(125,48,.72,.16,430);tone(92,25,.9,'sine',.34);noise(.58,.17,'lowpass',300,.035);tone(190,42,.7,'triangle',.11,.12);}
 else if(type==='respawn'){vocal(82,165,.34,.075,760,.08);noise(.48,.11,'bandpass',680,.05);tone(145,205,.42,'sine',.07,.05);noise(.62,.10,'bandpass',430,.62);tone(175,125,.55,'sine',.065,.62);}
 else if(type==='step')tone(72,42,.035,'triangle',.035);
 else tone(420,280,.08,'triangle',.05);
}
function sound(type){
 try{
  if(realSoundFiles[type]){
   const clip=new Audio(realSoundFiles[type]);clip.volume=type==='explosion'?.82:type==='shot'?.55:.34;clip.playbackRate=.96+Math.random()*.08;clip.preload='auto';clip.play().catch(()=>{});return;
  }
  audioContext??=new (window.AudioContext||window.webkitAudioContext)();
  if(audioContext.state==='suspended'){audioContext.resume().then(()=>playSynthSound(type)).catch(()=>{});return;}
  playSynthSound(type);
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
 if(g.team==='red'&&pos.distanceTo(camera.position)<7){const blastDamage=Math.round(110*(1-pos.distanceTo(camera.position)/7));health=Math.max(0,health-blastDamage);if(blastDamage>0)sound('hit');$('health').textContent=health;$('health-fill').style.width=health+'%';if(health<=0&&!playerRespawning){playerRespawning=true;createDeathLoot(camera.position.x,camera.position.z,ammo,reserve,grenadeCount);ammo=30;reserve=120;grenadeCount=2;updateAmmo();if($('mobile-grenade'))$('mobile-grenade').textContent='G 2';sound('death');showToast('RESPAWNING');redScore++;document.querySelector('.red-score').textContent=redScore;playerVerticalVelocity=0;playerGrounded=true;setTimeout(()=>{camera.position.set(0,1.72,19);health=100;$('health').textContent='100';$('health-fill').style.width='100%';playerRespawning=false;sound('respawn');},1050);}}
 sound('explosion');showToast('GRENADE DETONATED');
}
function updateGrenades(dt){
 updateTracers(dt);
 let nearestLoot=null,nearestLootDistance=Infinity;
 for(let i=deathLoot.length-1;i>=0;i--){const l=deathLoot[i];l.age+=dt;l.flower.rotation.y+=dt*.7;l.flower.position.y=.38+Math.sin(l.age*2.2)*.08;const d=Math.hypot(l.flower.position.x-camera.position.x,l.flower.position.z-camera.position.z);if(d<nearestLootDistance){nearestLoot=l;nearestLootDistance=d;}if(l.age>10){l.flower.visible=false;scene.remove(l.flower);l.flower.traverse(o=>{o.geometry?.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()});deathLoot.splice(i,1);}}
 const lootPrompt=$('loot-prompt');const canLoot=nearestLoot&&nearestLootDistance<=1;
 if(lootPrompt){lootPrompt.classList.toggle('show',!!canLoot&&running&&!paused);lootPrompt.textContent='✚  LOOT  [F]';}
 if(keys.KeyF){keys.KeyF=false;if(canLoot){ammo=Math.min(30,ammo+nearestLoot.ammo);reserve+=nearestLoot.reserve;grenadeCount=Math.min(2,grenadeCount+nearestLoot.grenades);updateAmmo();if($('mobile-grenade'))$('mobile-grenade').textContent='G '+grenadeCount;showToast('LOOT COLLECTED');nearestLoot.flower.visible=false;scene.remove(nearestLoot.flower);nearestLoot.flower.traverse(o=>{o.geometry?.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()});deathLoot.splice(deathLoot.indexOf(nearestLoot),1);if(lootPrompt)lootPrompt.classList.remove('show');}}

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
 sound('death');if(t.team==='blue'){redScore++;document.querySelector('.red-score').textContent=redScore;if(redScore>=30)endMatch()}else{score++;document.querySelector('.blue-score').textContent=score;if(score>=30)endMatch()}
}
function spawnBotTracer(bot,targetPoint){
 const muzzle=new THREE.Vector3(0,.02,-.64);if(bot.botRifle&&bot.botRifle.parent)bot.botRifle.localToWorld(muzzle);else muzzle.set(bot.group.position.x,1.3,bot.group.position.z);
 const geometry=new THREE.BufferGeometry().setFromPoints([muzzle,targetPoint.clone()]);
 const material=new THREE.LineBasicMaterial({color:bot.team==='blue'?0x8edbff:0xffb36b,transparent:true,opacity:.92});
 const line=new THREE.Line(geometry,material);scene.add(line);tracers.push({line,age:0});
}
function updateTracers(dt){
 for(let i=tracers.length-1;i>=0;i--){const t=tracers[i];t.age+=dt;t.line.material.opacity=Math.max(0,1-t.age/.12);if(t.age>=.12){scene.remove(t.line);t.line.geometry.dispose();t.line.material.dispose();tracers.splice(i,1);}}
}
function distanceDamage(base, distance, range=75, maxDrop=.7){const falloff=THREE.MathUtils.clamp(Math.max(0,distance-5)/Math.max(1,range-5),0,1);return Math.max(1,Math.round(base*(1-maxDrop*falloff)));}
function shoot(){
 const now=performance.now();
 if(selectedWeapon==='sniper'){
  if(now-lastShot<850||reloading||sniperAmmo<=0)return;lastShot=now;sniperAmmo--;sound('shot');recoil=.16;triggerMuzzle(sniperMuzzle);
  raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
  const meshes=targets.filter(t=>t.alive&&t.team==='red').flatMap(t=>t.hitMeshes),hits=raycaster.intersectObjects(meshes,false),blockers=raycaster.intersectObjects(worldSolids,false);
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
 const blockers=raycaster.intersectObjects(worldSolids,false);
 if(hits.length&&(!blockers.length||blockers[0].distance>hits[0].distance)){const hit=hits[0].object;const target=hit.userData.target;const baseDamage=hit.userData.isHead?100:38;target.health-=distanceDamage(baseDamage,hits[0].distance,55,.72);target.coverUntil=now+3200;target.coverPoint=null;target.coverThreat=new THREE.Vector3(camera.position.x,1.45,camera.position.z);target.evadeUntil=now+550;
  $('hitmarker').classList.add('show');setTimeout(()=>$('hitmarker').classList.remove('show'),190);
  if(target.health<=0){knockDownBot(target,now);kills++;showToast(hit.userData.isHead?'HEADSHOT':'ENEMY ELIMINATED')}
  else showToast(hit.userData.isHead?'HEAD HIT':'HIT CONFIRMED');
 }
}
function endMatch(){if(!running)return;running=false;paused=false;fireHeld=false;$('hud').classList.add('hidden');$('pause').classList.add('hidden');$('match-end').classList.remove('hidden');const result=score===redScore?'MATCH DRAW':score>redScore?'BLUE TEAM WINS':'RED TEAM WINS';$('match-result').textContent=result;$('match-summary').textContent=`FINAL SCORE  ${score} — ${redScore}`;document.exitPointerLock?.()}
let playerVerticalVelocity=0,playerGrounded=true,isCrouching=false;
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
 score=0;redScore=0;kills=0;timeLeft=240;health=100;ammo=30;reserve=120;updateAmmo();playerRespawning=false;grenadeCount=2;grenadeHeld=false;heldGrenade.visible=false;syncWeaponVisibility();sniperAmmo=5;sniperReserve=25;selectWeapon(selectedWeapon);if($('mobile-grenade'))$('mobile-grenade').textContent='G 2';camera.position.set(0,1.72,19);document.querySelector('.blue-score').textContent='0';document.querySelector('.red-score').textContent='0';$('health').textContent='100';$('health-fill').style.width='100%';for(const bot of targets){bot.respawn=0;respawnBot(bot,performance.now());bot.fireAt=performance.now()+250+Math.random()*350}
 $('menu').classList.add('hidden');$('pause').classList.add('hidden');$('hud').classList.remove('hidden');running=true;paused=false;
 if(!isTouch)renderer.domElement.requestPointerLock?.();
}
function pauseGame(){if(!running)return;if(grenadeHeld){grenadeHeld=false;heldGrenade.visible=false;syncWeaponVisibility();if(trajectoryLine){scene.remove(trajectoryLine);trajectoryLine.geometry.dispose();trajectoryLine=null;}}paused=true;$('pause').classList.remove('hidden');document.exitPointerLock?.()}
function resumeGame(){paused=false;$('pause').classList.add('hidden');if(!isTouch)renderer.domElement.requestPointerLock?.()}
$('deploy').addEventListener('click',startGame);$('resume').addEventListener('click',resumeGame);
$('exit').addEventListener('click',()=>{running=false;paused=false;$('pause').classList.add('hidden');$('hud').classList.add('hidden');$('menu').classList.remove('hidden');document.exitPointerLock?.()});
$('match-menu').addEventListener('click',()=>{$('match-end').classList.add('hidden');$('menu').classList.remove('hidden');document.exitPointerLock?.()});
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
const joystick=$('joystick'),knob=joystick.querySelector('.joy-knob');let joy={x:0,y:0},joyId=null;
joystick.addEventListener('touchstart',e=>{const t=e.changedTouches[0];joyId=t.identifier;joyMove(t);e.preventDefault()},{passive:false});
joystick.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===joyId)joyMove(t);e.preventDefault()},{passive:false});
function joyMove(t){const r=joystick.getBoundingClientRect(),dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2),len=Math.min(42,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);joy.x=Math.cos(a)*len/42;joy.y=Math.sin(a)*len/42;knob.style.transform=`translate(${joy.x*34}px,${joy.y*34}px)`}
function joyEnd(e){for(const t of e.changedTouches)if(t.identifier===joyId){joyId=null;joy={x:0,y:0};knob.style.transform='translate(0,0)'}}
joystick.addEventListener('touchend',joyEnd);joystick.addEventListener('touchcancel',joyEnd);
$('mobile-fire').addEventListener('touchstart',e=>{e.preventDefault();fireHeld=true;shoot()},{passive:false});$('mobile-fire').addEventListener('touchend',()=>fireHeld=false);
$('mobile-aim')?.addEventListener('touchstart',e=>{e.preventDefault();setAim(true)},{passive:false});$('mobile-aim')?.addEventListener('touchend',()=>setAim(false));$('mobile-aim')?.addEventListener('touchcancel',()=>setAim(false));$('mobile-snipe')?.addEventListener('click',()=>selectWeapon(selectedWeapon==='sniper'?'rifle':'sniper'));
$('mobile-grenade')?.addEventListener('touchstart',e=>{e.preventDefault();beginGrenade()},{passive:false});$('mobile-grenade')?.addEventListener('touchend',e=>{e.preventDefault();releaseGrenade()},{passive:false});$('mobile-grenade')?.addEventListener('touchcancel',()=>releaseGrenade());
$('mobile-reload').addEventListener('click',reload);$('mobile-sprint').addEventListener('touchstart',()=>keys.ShiftLeft=true);$('mobile-sprint').addEventListener('touchend',()=>keys.ShiftLeft=false);
$('mobile-jump')?.addEventListener('touchstart',e=>{e.preventDefault();keys.Space=true},{passive:false});
$('mobile-jump')?.addEventListener('touchend',()=>keys.Space=false);
$('mobile-crouch')?.addEventListener('touchstart',e=>{e.preventDefault();isCrouching=true},{passive:false});
$('mobile-crouch')?.addEventListener('touchend',()=>isCrouching=false);
function findCoverPoint(bot,enemyPoint){
 const origin=new THREE.Vector3(bot.group.position.x,1.45,bot.group.position.z);
 let best=null,bestDistance=Infinity;
 for(const solid of worldSolids){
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
   blocked=sightRaycaster.intersectObjects(worldSolids,false).length>0;
   if(!blocked)continue;
   let occupied=false;
   for(const wall of worldSolids){
    if(Math.abs(x-wall.position.x)<wall.scale.x/2+.48&&Math.abs(z-wall.position.z)<wall.scale.z/2+.48&&wall.position.y+wall.scale.y/2>.2&&wall.position.y-wall.scale.y/2<1.8){occupied=true;break}
   }
   if(!occupied){best=new THREE.Vector3(x,0,z);bestDistance=d}
  }
 }
 return best;
}

function botCanOccupy(x,z){
 const radius=.58;
 for(const solid of worldSolids){
  const minY=solid.position.y-solid.scale.y/2,maxY=solid.position.y+solid.scale.y/2;
  if(maxY<.15||minY>1.85)continue;
  if(Math.abs(x-solid.position.x)<solid.scale.x/2+radius&&Math.abs(z-solid.position.z)<solid.scale.z/2+radius)return false;
 }
 return x>-30&&x<30&&z>-30&&z<30;
}
function moveBotToward(t,gx,gz,speed,dt){
 const x=t.group.position.x,z=t.group.position.z,dx=gx-x,dz=gz-z,distance=Math.hypot(dx,dz);
 if(distance<.22){t.isMoving=false;return false;}
 const desired=Math.atan2(dx,dz);let best=null,bestCost=Infinity;
 for(let i=-8;i<=8;i++){
  const angle=desired+i*(Math.PI/16),vx=Math.sin(angle),vz=Math.cos(angle);let clear=true;
  for(const probe of [.42,.82,1.22,1.62])if(!botCanOccupy(x+vx*probe,z+vz*probe)){clear=false;break}
  if(!clear)continue;
  const travel=Math.min(speed*dt,distance),remaining=Math.hypot(gx-(x+vx*travel),gz-(z+vz*travel));
  const turn=Math.abs(Math.atan2(Math.sin(angle-(t.navHeading??desired)),Math.cos(angle-(t.navHeading??desired))));
  const cost=remaining+Math.abs(i)*(speed*dt*.18)+turn*.10;
  if(cost<bestCost){bestCost=cost;best={vx,vz,angle}}
 }
 if(!best){t.navBlockedSince=(t.navBlockedSince||0)+dt;t.navHeading=(t.navHeading??desired)+(Math.random()<.5?1:-1)*.32;return false}
 t.navBlockedSince=0;t.navHeading=best.angle;t.group.rotation.y=Math.atan2(-best.vx,-best.vz);t.isMoving=true;const travel=Math.min(speed*dt,distance);
 t.group.position.x+=best.vx*travel;t.group.position.z+=best.vz*travel;return true;
}
function respawnBot(t,now,playCue=false){
 t.health=100;t.alive=true;t.knockedDown=false;t.group.rotation.set(0,0,0);t.group.visible=true;t.isCrouching=false;t.ammo=30;t.reserve=60;t.botGrenadeCount=2;t.isCrouching=false;t.isSliding=false;t.slideUntil=0;t.slideCooldown=0;t.lastEnemyPosition=null;t.lastEnemySeen=0;t.group.position.set(t.baseX,0,t.baseZ);t.isMoving=false;t.nextBurstAt=now+450+Math.random()*500;t.burstUntil=0;
 t.group.rotation.y=t.team==='blue'?0:Math.PI;t.sightTarget=null;t.sightPlayer=false;t.nextSense=0;
 t.coverUntil=0;t.coverPoint=null;t.coverThreat=null;t.inCover=false;t.evadeUntil=0;
 t.fireAt=now+250+Math.random()*250;t.ammo=30;t.reserve=60;t.botGrenadeCount=2;t.grenadeAt=now+3500+Math.random()*2500;t.knockedDown=false;t.navHeading=t.team==='blue'?0:Math.PI;t.navBlockedSince=0;if(playCue)sound('respawn');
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
  const sprint=(keys.ShiftLeft||keys.ShiftRight)&&!isCrouching;
  if(isSliding&&performance.now()>=slideUntil){isSliding=false;isCrouching=false;}const speed=isSliding?13.5:sprint?10.5:(isCrouching?1.65:6.2);
  move.set(direction.x,0,direction.z).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
  const step=(isSliding?slideDirection.clone():move.clone()).multiplyScalar(speed*dt);
  const radius=.43;
  const canOccupy=(x,z)=>{
   for(const solid of worldSolids){
    const minY=solid.position.y-solid.scale.y/2,maxY=solid.position.y+solid.scale.y/2;
    if(maxY<.05||minY>1.85)continue;
    const halfX=solid.scale.x/2+radius,halfZ=solid.scale.z/2+radius;
    if(Math.abs(x-solid.position.x)<halfX&&Math.abs(z-solid.position.z)<halfZ)return false;
   }
   return true;
  };
  const nextX=THREE.MathUtils.clamp(camera.position.x+step.x,-19.5,19.5);
  const nextZ=THREE.MathUtils.clamp(camera.position.z+step.z,-21.5,21.5);
  if(canOccupy(nextX,camera.position.z))camera.position.x=nextX;
  if(canOccupy(camera.position.x,nextZ))camera.position.z=nextZ;
  if(keys.Space&&playerGrounded){playerVerticalVelocity=7.2;playerGrounded=false;setTimeout(()=>{keys.Space=false},80)}
  playerVerticalVelocity-=19*dt;camera.position.y+=playerVerticalVelocity*dt;
  const eyeHeight=isSliding ? 0.78 : (isCrouching ? 1.08 : 1.72);
  if(camera.position.y<=eyeHeight){camera.position.y=eyeHeight;playerVerticalVelocity=0;playerGrounded=true}
  if(!playerGrounded)camera.position.y=Math.max(.72,camera.position.y);
  
  camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
  if(fireHeld)shoot();
  updateGrenades(dt);
  for(const t of targets){
   if(!t.alive&&t.knockedDown){t.fallAge+=dt;const k=Math.min(1,t.fallAge/1.05);t.group.rotation.x=-k*1.48;t.group.position.y=t.fallStartY-.08*k;if(k>=1){t.group.visible=false;t.knockedDown=false;}}
   if(!t.alive&&performance.now()>t.respawn)respawnBot(t,performance.now(),true)
   if(!t.alive)continue;
   // Combat priority: acquire the nearest enemy in a full scan, provided hard cover does not block line of sight.
   if(performance.now()>=t.nextSense){
    t.nextSense=performance.now()+85;
    t.sightTarget=null;t.sightPlayer=false;
    const eye=new THREE.Vector3(t.group.position.x,1.58,t.group.position.z);
    let nearest=Infinity;
    const canSee=(point,distance)=>{
     if(distance>32)return false;
     const toward=point.clone().sub(eye);toward.y=0;
     if(toward.lengthSq()<.001)return true;
     toward.normalize();
     const rayDir=point.clone().sub(eye).normalize();
     sightRaycaster.set(eye,rayDir);sightRaycaster.far=distance-.35;
     return sightRaycaster.intersectObjects(worldSolids,false).length===0;
    };
    if(t.team==='red'&&!playerRespawning){
     const playerPoint=new THREE.Vector3(camera.position.x,camera.position.y,camera.position.z);
     const pd=eye.distanceTo(playerPoint);
     if(pd<nearest&&canSee(playerPoint,pd)){nearest=pd;t.sightPlayer=true}
    }
    for(const other of targets){
     if(!other.alive||other.team===t.team)continue;
     const point=new THREE.Vector3(other.group.position.x,1.48,other.group.position.z);
     const d=eye.distanceTo(point);
     if(d<nearest&&canSee(point,d)){nearest=d;t.sightTarget=other;t.sightPlayer=false}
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
     if(d>.65){t.inCover=false;t.isCrouching=true;moveBotToward(t,t.coverPoint.x,t.coverPoint.z,3.4,dt);setBotAnimation(t,'crouchWalk')}
     else {t.inCover=true;t.isMoving=false;t.isCrouching=true;if(enemyPoint)t.group.rotation.y=Math.atan2(-(enemyPoint.x-t.group.position.x),-(enemyPoint.z-t.group.position.z));setBotAnimation(t,'crouch')}
     
     if(d>.65){if(t.mixer)t.mixer.update(dt);continue;}
    }
   }else {t.coverPoint=null;t.coverThreat=null;t.inCover=false;t.isCrouching=false}
   const victimDistance=victim?Math.hypot(victim.group.position.x-t.group.position.x,victim.group.position.z-t.group.position.z):isPlayer?Math.hypot(camera.position.x-t.group.position.x,camera.position.z-t.group.position.z):Infinity;
   if(victim||isPlayer){
    const vx=(isPlayer?camera.position.x:victim.group.position.x)-t.group.position.x;
    const vz=(isPlayer?camera.position.z:victim.group.position.z)-t.group.position.z;
    const inv=1/Math.max(victimDistance,.001),approach=victimDistance>17?1:victimDistance<10?-.35:0;
    const dodging=performance.now()<t.evadeUntil;
    const now=performance.now();
    if((victim||isPlayer)&&victimDistance>4&&victimDistance<11){const grenadeTarget=isPlayer?camera.position:victim.group.position;if(shouldBotThrowGrenade(t,grenadeTarget,isPlayer))launchBotGrenade(t,grenadeTarget);}
    if(now>=t.nextBurstAt){t.burstUntil=now+1050;t.nextBurstAt=now+1250+Math.random()*450;}
    const firingBurst=now<t.burstUntil;
    const strafe=(dodging?t.evadeSide*1.25:Math.sin(clock.elapsedTime*1.25+t.phase)*.28);
    if(victimDistance<30){
     if(!t.inCover&&!firingBurst){
      if(approach>0){
       const lateralX=(-vz*strafe)*.9,lateralZ=(vx*strafe)*.9;
       const goalX=(isPlayer?camera.position.x:victim.group.position.x)+lateralX,goalZ=(isPlayer?camera.position.z:victim.group.position.z)+lateralZ;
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
      if(t.botRifle){const targetY=isPlayer?camera.position.y-.25:1.25;t.botRifle.rotation.x=THREE.MathUtils.clamp(Math.atan2(targetY-1.14,Math.max(.1,victimDistance)),-.24,.32);}
     }
     if(t.isMoving){setBotAnimation(t,t.isSliding?'run':dodging?'run':'run');}
     else {t.group.rotation.y=Math.atan2(-vx,-vz);t.isCrouching=false;setBotAnimation(t,firingBurst?'fire':'idle');}
    }
    if(victimDistance<25&&firingBurst&&performance.now()>t.fireAt&&t.ammo>0){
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
        playerVerticalVelocity=0;playerGrounded=true;setTimeout(()=>{camera.position.set(0,1.72,19);health=100;$('health').textContent=health;$('health-fill').style.width='100%';playerRespawning=false;sound('respawn');},1050);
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
    const enemyLaneZ=t.team==='blue'?-8:8,seekX=t.baseX*.34,seekZ=enemyLaneZ;
    const seekDX=seekX-t.group.position.x,seekDZ=seekZ-t.group.position.z,seekDist=Math.hypot(seekDX,seekDZ);
    t.group.rotation.y=Math.atan2(-seekDX,-seekDZ);
    if(seekDist>1.4){moveBotToward(t,seekX,seekZ,6.5,dt);setBotAnimation(t,'run');}
    else {t.isMoving=false;setBotAnimation(t,'idle');}
   }
   if(t.mixer){t.mixer.update(dt);if(t.model){t.model.position.x=t.modelRootX;t.model.position.z=t.modelRootZ;}}
  }
  timeLeft=Math.max(0,timeLeft-dt);if(timeLeft===0)endMatch();
  const mm=Math.floor(timeLeft/60),ss=Math.floor(timeLeft%60);$('clock').textContent=String(mm).padStart(2,'0')+':'+String(ss).padStart(2,'0');
 }
 recoil=THREE.MathUtils.lerp(recoil,0,Math.min(1,dt*11));
 weapon.position.y=-.20-recoil*.4;weapon.position.z=-.50+recoil;sniperWeapon.position.y=(isAiming?-.14:-.20)-recoil*.22;sniperWeapon.position.z=(isAiming?-.40:-.54)+recoil*.5;
 weapon.rotation.x=-.025+recoil*.8;
 if(grenadeHeld){heldGrenade.rotation.z=-.25+Math.sin(clock.elapsedTime*3)*.025;}
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);update(dt);renderer.render(scene,camera)}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1.25:1.7));renderer.setSize(innerWidth,innerHeight)});
characterLoadPromise.then(ready=>{
 if(!ready){
  const p=$('loading')?.querySelector('p');if(p)p.textContent='PLAYER CHARACTER DOWNLOAD FAILED · CHECK CONNECTION AND RELOAD';
  const retry=document.createElement('button');retry.textContent='RETRY';retry.onclick=()=>location.reload();Object.assign(retry.style,{padding:'12px 22px',background:'#d9a84f',border:0,fontWeight:700,cursor:'pointer'});$('loading')?.appendChild(retry);
 }
});
if(isTouch)$('controls-hint').textContent='LEFT STICK MOVE  ·  DRAG RIGHT SIDE TO AIM  ·  FIRE';
