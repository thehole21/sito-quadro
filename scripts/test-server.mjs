import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'3017'},stdio:['ignore','pipe','pipe']});
try {
 await Promise.race([once(server.stdout,'data'),once(server,'error').then(([error])=>{throw error;}),new Promise((_,reject)=>{const timer=setTimeout(()=>reject(Error('Server startup timed out')),10000);timer.unref();})]);
 const original=await readFile('dist/video/quadro-luce.mp4');
 const base='http://127.0.0.1:3017/video/quadro-luce.mp4';
 const first=await fetch(base,{headers:{Range:'bytes=0-1023'}});
 assert.equal(first.status,206);assert.equal(first.headers.get('content-type'),'video/mp4');assert.equal(first.headers.get('content-range'),`bytes 0-1023/${original.length}`);
 assert.deepEqual(Buffer.from(await first.arrayBuffer()),original.subarray(0,1024));
 const last=await fetch(base,{headers:{Range:'bytes=-512'}});
 assert.equal(last.status,206);assert.deepEqual(Buffer.from(await last.arrayBuffer()),original.subarray(-512));
 const invalid=await fetch(base,{headers:{Range:`bytes=${original.length+1}-`}});assert.equal(invalid.status,416);
 const head=await fetch(base,{method:'HEAD'});assert.equal(head.headers.get('content-length'),String(original.length));assert.equal((await head.arrayBuffer()).byteLength,0);
 console.log('PASS: video MIME, byte-range seeking, suffix range, invalid range, HEAD response.');
} finally {server.kill();}
