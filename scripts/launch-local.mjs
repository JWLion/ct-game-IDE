import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const url='http://localhost:5173';
async function ready(){try{const r=await fetch(url,{signal:AbortSignal.timeout(10000)});return r.ok&&(await r.text()).includes('게임 만들기 연구소');}catch{return false;}}
function open(){if(process.argv.includes('--no-open'))return;if(process.platform==='win32')spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{detached:true,stdio:'ignore',windowsHide:true}).unref();else console.log(`Open ${url}`);}
if(await ready()){console.log(`Already running: ${url}`);open();process.exit(0);}
if(!existsSync(path.join(root,'node_modules','vinext'))){console.error('Dependencies are missing. Run pnpm install in the project folder first.');process.exit(1);}
console.log('Starting DECO Game Studio...');
console.log('Keep this window open while using the app. Press Ctrl+C to stop.');
const child=spawn(process.execPath,['scripts/run-framework.mjs','dev'],{cwd:root,stdio:'inherit',windowsHide:true});
let closed=false;child.on('exit',code=>{closed=true;process.exitCode=code??0;});
process.on('SIGINT',()=>child.kill('SIGINT'));process.on('SIGTERM',()=>child.kill('SIGTERM'));
for(let i=0;i<45&&!closed;i++){if(await ready()){console.log(`Ready: ${url}`);open();break;}await new Promise(resolve=>setTimeout(resolve,1000));}
