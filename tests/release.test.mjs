import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {events,isPast} from '../src/data/events.js';
import {members} from '../src/data/members.js';
import {sendContact,CONTACT_ENDPOINT} from '../src/lib/contact.js';
import {readConsent,writeConsent,CONSENT_KEY} from '../src/lib/preferences.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');

test('the last performance remains current until its local end of day',()=>{
 assert.equal(isPast(events[0],new Date('2025-10-19T23:59:58')),false);
 assert.equal(isPast(events[0],new Date('2025-10-20T00:00:00')),true);
 assert(events.every(e=>isPast(e,new Date('2026-09-07T12:00:00'))));
});
test('all events and company members have valid local images',()=>{
 assert.equal(new Set(events.map(e=>e.id)).size,events.length);
 assert.equal(members.length,17);
 for(const e of events){assert(e.start<=e.end);assert(fs.existsSync(path.join(root,'public',e.image)));}
 for(const m of members)assert(fs.existsSync(path.join(root,'public',m.img)));
});
test('contact delivery sends the original form to the configured service',async()=>{
 const data=new FormData();data.set('name','Test locale');data.set('email','test@example.invalid');data.set('message','Verifica locale senza invio esterno');
 let calls=0;
 await sendContact(data,{fetcher:async(url,options)=>{calls++;assert.equal(url,CONTACT_ENDPOINT);assert.equal(options.method,'POST');assert.equal(options.body,data);assert.equal(options.headers.Accept,'application/json');return new Response(JSON.stringify({ok:true}),{status:200});}});
 assert.equal(calls,1);
});
test('delivery errors never masquerade as confirmation',async()=>{
 for(const response of [new Response('{"errors":[{"message":"Invalid"}]}',{status:422}),new Response('Unavailable',{status:503}),new Response('<html>Error</html>',{status:200}),new Response('{"ok":false}',{status:200})]){
  await assert.rejects(sendContact(new FormData(),{fetcher:async()=>response}));
 }
});
test('network failure and timeout are recoverable errors',async()=>{
 await assert.rejects(sendContact(new FormData(),{fetcher:async()=>{throw new TypeError('offline');}}));
 await assert.rejects(sendContact(new FormData(),{timeoutMs:10,fetcher:(_url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new Error('timeout'))))}));
});
test('corrupt, absent or denied storage cannot enable YouTube',()=>{
 for(const v of [null,'{','{}','{"necessary":true,"youtube":"yes"}','true'])assert.equal(readConsent({getItem:()=>v}),null);
 assert.equal(readConsent({getItem(){throw Error('denied');}}),null);
 const store=new Map();const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 writeConsent(storage,true);assert.deepEqual(readConsent(storage),{necessary:true,youtube:true});
 writeConsent(storage,false);assert.equal(readConsent(storage).youtube,false);assert(store.has(CONSENT_KEY));
 assert.deepEqual(writeConsent({setItem(){throw Error('denied');}},true),{necessary:true,youtube:true});
});
test('social image, manifest and sitemap match shipped routes',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert(!html.includes('/og/sipario-og.jpg'));assert(fs.existsSync(path.join(root,'public/sipario-og.jpg')));
 const sitemap=fs.readFileSync(path.join(root,'generate-sitemap.mjs'),'utf8');assert(!sitemap.includes("'/gallery'"));
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'public/site.webmanifest'),'utf8'));assert.equal(manifest.theme_color,'#101010');
});
