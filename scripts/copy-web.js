import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const out=path.join(root,'www');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const item of ['index.html','style.css','src']){
  const source=path.join(root,item);
  if(!fs.existsSync(source))throw new Error('Missing web app file: '+item);
  fs.cpSync(source,path.join(out,item),{recursive:true});
}
console.log('Prepared Capacitor web bundle:',out);
