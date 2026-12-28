import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const dist=new URL('../dist/',import.meta.url);
const scope='https://example.test/classroom/looplab/';

async function offlineWorker(){
 const listeners={},entries=new Map();
 let online=true;
 const cache={
  put:async(request,response)=>entries.set(request.url,response.clone()),
  match:async url=>entries.get(typeof url==='string'?url:url.url)?.clone()
 };
 const types={html:'text/html',css:'text/css',js:'application/javascript',woff:'font/woff',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'};
 const fetch=async request=>{
  if(!online)throw new TypeError('Offline');
  const url=new URL(typeof request==='string'?request:request.url);
  const path=url.pathname.slice(new URL(scope).pathname.length)||'index.html';
  const bytes=await readFile(new URL(path,dist));
  return new Response(bytes,{headers:{'Content-Type':types[path.split('.').at(-1)]||'application/octet-stream'}});
 };
 const context=vm.createContext({
  URL,Request,Set,fetch,
  caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},
  self:{registration:{scope},addEventListener:(name,listener)=>listeners[name]=listener,clients:{claim:async()=>{}}}
 });
 vm.runInContext(await readFile(new URL('sw.js',dist),'utf8'),context);
 let installation;
 listeners.install({waitUntil:promise=>installation=promise});
 await installation;
 return {
  entries,
  disconnect:()=>online=false,
  request:async(url,mode='cors')=>{
   let response;
   listeners.fetch({request:{url,method:'GET',mode},respondWith:promise=>response=promise});
   return response;
  }
 };
}

test('the offline shell includes every local stylesheet, font and module dependency',async()=>{
 const {entries}=await offlineWorker();
 const visited=new Set();
 async function visit(url){
  url=new URL(url);url.search='';url.hash='';
  if(visited.has(url.href))return;
  visited.add(url.href);
  assert.equal(url.origin,new URL(scope).origin,'The app must not depend on an external font or script');
  assert.ok(entries.has(url.href),'Not cached for offline use: '+url.href);
  const path=url.pathname.slice(new URL(scope).pathname.length);
  if(!/\.(html|css|js|webmanifest)$/.test(path))return;
  const text=await readFile(new URL(path,dist),'utf8');
  let paths=[];
  if(path.endsWith('.html'))paths=[...text.matchAll(/(?:src|href)="([^"#]+)"/g)].map(match=>match[1]);
  if(path.endsWith('.css'))paths=[...text.matchAll(/url\(['"]?([^'"\s)]+)['"]?\)/g)].map(match=>match[1]);
  if(path.endsWith('.js'))paths=[...text.matchAll(/(?:from\s*|importScripts\(|new URL\()['"](\.\/[^'"]+)['"]/g)].map(match=>match[1]);
  if(path.endsWith('.webmanifest'))paths=JSON.parse(text).icons.map(icon=>icon.src);
  for(const child of paths)if(!child.startsWith('data:'))await visit(new URL(child,url));
 }
 await visit(new URL('index.html',scope));
 assert.ok([...visited].some(url=>url.endsWith('.woff')),'Font dependencies were checked');
});

test('offline navigation, revised controls and fonts work beneath a repository path',async()=>{
 const worker=await offlineWorker();
 worker.disconnect();
 const page=await worker.request(scope+'?launch=offline','navigate');
 assert.match(await page.text(),/id="primaryTransport"/);
 for(const path of ['studio-ui.css','app.js','vendor/fonts/dm-sans-600.woff','banks.js','listen/drums.ogg','listen/pbass.ogg','listen/piano.ogg','listen/epiano.ogg','listen/eguitar.ogg','listen/fuzzguitar.ogg','vendor/fonts/space-grotesk-500.woff']){
  const response=await worker.request(scope+path+'?version=45');
  assert.equal(response.status,200,path);
  assert.ok((await response.arrayBuffer()).byteLength>0,path);
 }
 assert.equal(await worker.request('https://example.test/other-app/','navigate'),undefined);
});
