(()=>{const KEY='arena4v4-custom-map-v1';const $=id=>document.getElementById(id);const panel=$('map-maker'),canvas=$('map-canvas');if(!panel||!canvas)return;const ctx=canvas.getContext('2d');const W=canvas.width,H=canvas.height;const bounds={x:27,z:31};const DEFAULT_ARENA=[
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
];let objects=[],selected=-1,dragging=-1,dragOffset={x:0,z:0},dragNew=null;
const specs={wall:{label:'WALL',w:7,d:1.2,color:'#c2a477'},truck:{label:'TRUCK',w:9,d:3.4,color:'#87958f'},barrel:{label:'BARREL',w:1.2,d:1.2,color:'#b47b50'},platform:{label:'CLIMB',w:4,d:3.5,color:'#8aa7b2'},ramp:{label:'RAMP',w:3,d:5,color:'#c3a96d'},tank:{label:'TANK',w:2.8,d:2.8,color:'#8e9e9b'}};
function load(){try{const raw=localStorage.getItem(KEY),v=raw===null?DEFAULT_ARENA:JSON.parse(raw);objects=Array.isArray(v)?v.filter(o=>specs[o.kind]&&Number.isFinite(o.x)&&Number.isFinite(o.z)).map(o=>({...o})):DEFAULT_ARENA.map(o=>({...o}))}catch{objects=[]}selected=-1;draw()}
function saveLocal(){localStorage.setItem(KEY,JSON.stringify(objects))}
function px(x){return (x+bounds.x)/(bounds.x*2)*W}function pz(z){return (z+bounds.z)/(bounds.z*2)*H}
function worldX(x){return x/W*bounds.x*2-bounds.x}function worldZ(y){return y/H*bounds.z*2-bounds.z}
function draw(){ctx.clearRect(0,0,W,H);ctx.fillStyle='#34423d';ctx.fillRect(0,0,W,H);
 for(let x=0;x<=W;x+=45){ctx.strokeStyle='rgba(225,235,225,.07)';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}for(let y=0;y<=H;y+=45){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
 ctx.strokeStyle='#9a9e8d';ctx.lineWidth=9;ctx.strokeRect(4,4,W-8,H-8);
 // A complete default arena is loaded until the user saves a different layout.
 objects.forEach((o,i)=>drawShape(o,i===selected));
 ctx.fillStyle='rgba(235,241,235,.7)';ctx.font='bold 16px Arial';ctx.textAlign='left';ctx.fillText('N',24,35);ctx.beginPath();ctx.moveTo(43,46);ctx.lineTo(35,63);ctx.lineTo(51,63);ctx.closePath();ctx.fillStyle='#d9a84f';ctx.fill();
 $('map-object-count').textContent=objects.length+' CUSTOM OBJECT'+(objects.length===1?'':'S')+' PLACED';
}
function drawShape(o,active){const sp=specs[o.kind],x=px(o.x),y=pz(o.z),a=o.rotation||0;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=sp.color;ctx.strokeStyle=active?'#fff1b5':'#18232a';ctx.lineWidth=active?7:4;
 if(o.kind==='barrel'||o.kind==='tank'){const r=(o.kind==='tank'?21:13);ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#17232a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-r*.65,0);ctx.lineTo(r*.65,0);ctx.stroke()}
 else if(o.kind==='ramp'){ctx.beginPath();ctx.moveTo(-sp.w*W/(bounds.x*2),sp.d*H/(bounds.z*2));ctx.lineTo(sp.w*W/(bounds.x*2),sp.d*H/(bounds.z*2));ctx.lineTo(sp.w*W/(bounds.x*2),-sp.d*H/(bounds.z*2));ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle='#18232a';ctx.lineWidth=3;for(let q=-2;q<=2;q++){ctx.beginPath();ctx.moveTo(q*10,-30);ctx.lineTo(q*10,30);ctx.stroke()}}
 else{const w=sp.w*W/(bounds.x*2),d=sp.d*H/(bounds.z*2);ctx.fillRect(-w/2,-d/2,w,d);ctx.strokeRect(-w/2,-d/2,w,d);if(o.kind==='truck'){ctx.fillStyle='#26343a';ctx.fillRect(w*.2,-d*.38,w*.24,d*.76);ctx.fillStyle='#c8d0c7';ctx.font='bold 17px Arial';ctx.textAlign='center';ctx.fillText('TRUCK',-w*.12,6)}if(o.kind==='platform'){ctx.strokeStyle='#e2e9dc';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-w*.35,0);ctx.lineTo(w*.35,0);ctx.stroke()}}
 if(active){ctx.strokeStyle='#f3c66d';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,Math.max(23,sp.w*W/(bounds.x*2)*.62),0,Math.PI*2);ctx.stroke()}ctx.restore()}
function pos(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
function hit(p){for(let i=objects.length-1;i>=0;i--){const o=objects[i],sp=specs[o.kind],dx=worldX(p.x)-o.x,dz=worldZ(p.y)-o.z,c=Math.cos(-(o.rotation||0)),s=Math.sin(-(o.rotation||0)),lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<sp.w/2+1&&Math.abs(lz)<sp.d/2+1)return i}return -1}
function add(kind,x,z){const o={kind,x:Math.max(-25,Math.min(25,x)),z:Math.max(-29,Math.min(29,z)),rotation:0};objects.push(o);selected=objects.length-1;draw()}
canvas.addEventListener('pointerdown',e=>{const p=pos(e),i=hit(p);if(i>=0){selected=i;dragging=i;dragOffset.x=objects[i].x-worldX(p.x);dragOffset.z=objects[i].z-worldZ(p.y);canvas.setPointerCapture(e.pointerId)}else{selected=-1}draw()});
canvas.addEventListener('pointermove',e=>{if(dragging<0)return;const p=pos(e),o=objects[dragging];o.x=Math.max(-25,Math.min(25,worldX(p.x)+dragOffset.x));o.z=Math.max(-29,Math.min(29,worldZ(p.y)+dragOffset.z));draw()});
canvas.addEventListener('pointerup',()=>{dragging=-1});canvas.addEventListener('pointercancel',()=>{dragging=-1});
document.querySelectorAll('.map-tool').forEach(btn=>{btn.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',btn.dataset.kind);e.dataTransfer.effectAllowed='copy'});btn.addEventListener('click',()=>{dragNew=btn.dataset.kind;document.querySelectorAll('.map-tool').forEach(b=>b.classList.toggle('tool-active',b===btn));$('map-save-status').textContent='Selected '+specs[dragNew].label+' — click an empty place on the map to add it.'})});
canvas.addEventListener('dragover',e=>e.preventDefault());canvas.addEventListener('drop',e=>{e.preventDefault();const k=e.dataTransfer.getData('text/plain');if(specs[k]){const p=pos(e);add(k,worldX(p.x),worldZ(p.y));}});
canvas.addEventListener('click',e=>{if(dragging>=0)return;if(dragNew){const p=pos(e);if(hit(p)<0)add(dragNew,worldX(p.x),worldZ(p.y));}});
function rotate(){if(selected<0)return;objects[selected].rotation=(objects[selected].rotation||0)+Math.PI/4;draw()}
function remove(){if(selected<0)return;objects.splice(selected,1);selected=-1;draw()}
$('map-rotate').addEventListener('click',rotate);$('map-delete').addEventListener('click',remove);$('map-default')?.addEventListener('click',()=>{objects=DEFAULT_ARENA.map(o=>({...o}));selected=-1;draw();$('map-save-status').textContent='Default arena restored. Save to apply it.'});$('map-clear').addEventListener('click',()=>{if(confirm('Remove all obstacles from this map?')){objects=[];selected=-1;draw();$('map-save-status').textContent='Empty arena. Save to apply it.'}});
document.addEventListener('keydown',e=>{if(panel.classList.contains('hidden'))return;if(e.key.toLowerCase()==='r')rotate();if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}});
$('open-map-maker').addEventListener('click',()=>{load();panel.classList.remove('hidden');$('menu').classList.add('editor-open')});
$('close-map-maker').addEventListener('click',()=>{panel.classList.add('hidden');$('menu').classList.remove('editor-open')});
$('map-save').addEventListener('click',()=>{try{saveLocal();$('map-save-status').textContent='SAVED. Reloading the arena with your custom objects…';$('map-save').disabled=true;setTimeout(()=>location.reload(),450)}catch(e){$('map-save-status').textContent='Could not save. Browser storage may be disabled.'}});
load();
})();