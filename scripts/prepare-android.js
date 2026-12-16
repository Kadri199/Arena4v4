import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root=process.cwd();
const manifest=path.join(root,'android/app/src/main/AndroidManifest.xml');
if(!fs.existsSync(manifest))throw new Error('Capacitor Android manifest not found');
let xml=fs.readFileSync(manifest,'utf8');
if(!xml.includes('android:screenOrientation="landscape"')){
  xml=xml.replace(/<activity\b/, '<activity android:screenOrientation="landscape"');
}
if(!xml.includes('android.permission.INTERNET')){
  xml=xml.replace(/<application/, '<uses-permission android:name="android.permission.INTERNET" />\n    <application');
}
xml=xml.replace(/android:icon="@[^"]+"/, 'android:icon="@mipmap/ic_launcher"');
xml=xml.replace(/android:roundIcon="@[^"]+"/, 'android:roundIcon="@mipmap/ic_launcher"');
if(!xml.includes('android:icon='))xml=xml.replace(/<application\b/, '<application android:icon="@mipmap/ic_launcher" android:roundIcon="@mipmap/ic_launcher"');
fs.writeFileSync(manifest,xml);

const svg=path.join(root,'assets/arena4x4-icon.svg');
if(!fs.existsSync(svg))throw new Error('Arena4x4 SVG launcher artwork missing');
const res=path.join(root,'android/app/src/main/res');
const legacy=[['mdpi',48],['hdpi',72],['xhdpi',96],['xxhdpi',144],['xxxhdpi',192]];
for(const item of legacy){
  const density=item[0],size=item[1];
  const dir=path.join(res,'mipmap-'+density);
  fs.mkdirSync(dir,{recursive:true});
  execFileSync('rsvg-convert',['-w',String(size),'-h',String(size),svg,'-o',path.join(dir,'ic_launcher.png')]);
}
const drawable=path.join(res,'drawable-nodpi');
fs.mkdirSync(drawable,{recursive:true});
execFileSync('rsvg-convert',['-w','432','-h','432',svg,'-o',path.join(drawable,'ic_launcher_foreground.png')]);
const anydpi=path.join(res,'mipmap-anydpi-v26');
fs.mkdirSync(anydpi,{recursive:true});
fs.writeFileSync(path.join(anydpi,'ic_launcher.xml'),[
'<?xml version="1.0" encoding="utf-8"?>',
'<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">',
'    <background android:drawable="@color/ic_launcher_background"/>',
'    <foreground android:drawable="@drawable/ic_launcher_foreground"/>',
'</adaptive-icon>',''
].join('\n'));
const values=path.join(res,'values');
fs.mkdirSync(values,{recursive:true});
fs.writeFileSync(path.join(values,'ic_launcher_background.xml'),[
'<?xml version="1.0" encoding="utf-8"?>',
'<resources><color name="ic_launcher_background">#17191D</color></resources>',''
].join('\n'));
console.log('Configured landscape mode and generated native Arena4x4 launcher icons (legacy + adaptive).');
