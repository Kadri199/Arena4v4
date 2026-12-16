import fs from 'node:fs';
const manifest='android/app/src/main/AndroidManifest.xml';
if(!fs.existsSync(manifest))throw new Error('Capacitor Android manifest not found');
let xml=fs.readFileSync(manifest,'utf8');
if(!xml.includes('android:screenOrientation="landscape"')){
  xml=xml.replace(/<activity\\b/, '<activity android:screenOrientation="landscape"');
}
if(!xml.includes('android.permission.INTERNET')){
  xml=xml.replace(/<application/, '<uses-permission android:name="android.permission.INTERNET" />\\n    <application');
}
fs.writeFileSync(manifest,xml);
console.log('Configured Arena4v4 Android activity for landscape play.');
