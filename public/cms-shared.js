(() => {
  const local=location.protocol==='file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const config=window.siparioFirebase || {};
  const coverPages=window.siparioPagine||{};
  const kinds=['news','press','photo','album','section','staff','guide','presskit','video','production','tour'];
  const routes={news:'notizie',press:'stampa',album:'album',section:'sezioni',video:'filmati',production:'produzioni'};
  const storePrefix='sipario-redazione-v3:';
  const previewKey=storePrefix+'preview-mode';
  let localPreview=location.protocol==='file:';
  if(local&&location.protocol!=='file:'){
    const mode=new URLSearchParams(location.search).get('anteprima');
    try{
      if(mode==='bozza'||mode==='pubblico')sessionStorage.setItem(previewKey,mode);
      localPreview=sessionStorage.getItem(previewKey)!=='pubblico';
    }catch{localPreview=mode!=='pubblico';}
  }
  const uid=value=>/^[a-z0-9][a-z0-9-]{0,88}$/i.test(value || '');
  const mime=/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/;
  function text(value,max) { return typeof value==='string'?value.trim().slice(0,max):''; }
  function url(value) {
    value=text(value,720);
    if (!value || /[\\\s]/.test(value)) return '';
    if (/^\/[a-z][a-z-]*(?:#[a-z-]+)?$/i.test(value))return value;
    if (/^#[\w-]+$|^[\w][\w/-]*\.html(?:[?#][^\s]*)?$/i.test(value)) return value;
    if (/^\/(?:notizie|stampa|album|sezioni|filmati|produzioni)\/[a-z0-9-]+$/i.test(value)) return value;
    try {
      const parsed=new URL(value);
      return parsed.protocol==='https:' && !parsed.username && !parsed.password ? parsed.href : '';
    } catch {return '';}
  }

  const tourNames={platea:'Platea',quinte:'Quinte',palcoscenico:'Palcoscenico'};
  const guideNames={arrivo:'Come arrivare',biglietti:'Prima dello spettacolo',accessibilita:'Accessibilità',scuole:'Scuole',famiglie:'Famiglie',gruppi:'Gruppi'};
  const studioKinds=new Set(['news','press','video','presskit','section','guide','production']);
  function isoDate(value){return typeof value==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)&&Number.isFinite(Date.parse(value))?value:'';}
  function documentRef(value){return typeof value==='string'&&/^doc:[a-z0-9-]{1,89}$/.test(value)?value:'';}
  const videoLimit=300*1024*1024;
  function videoRef(value){
    return typeof value==='string'&&/^video:[a-f0-9-]{36}\/video\.(mp4|webm)$/.test(value)?value:'';
  }
  function videoData(value){
    const file=videoRef(value?.file);
    if(!file)return null;
    const size=Number.isInteger(value.size)&&value.size>0&&value.size<=videoLimit?value.size:0;
    return {file,name:text(value.name,150),size};
  }
  async function videoSource(ref){
    const file=videoRef(ref);
    if(!file)return null;
    const preview=localPreview?await localImage(file).catch(()=>null):null;
    if(preview instanceof Blob){
      const src=URL.createObjectURL(preview);
      return {src,dispose:()=>URL.revokeObjectURL(src)};
    }
    const bucket=config.storageBucket;
    if(!/^[a-z0-9.-]+$/.test(bucket||''))return null;
    return {
      src:'https://firebasestorage.googleapis.com/v0/b/'+encodeURIComponent(bucket)+'/o/'+encodeURIComponent('editorialVideos/'+file.slice(6))+'?alt=media',
      dispose:()=>{}
    };
  }

  function media(value) {
    value=text(value,160);
    if(/^\/(?:direttore|(?:membri|people)\/[\w-]+)\.(?:png|jpe?g)$/i.test(value))return value;
    return /^(?:media\/[\w.-]+\.(?:webp|jpe?g|png|avif)|cms:[a-z0-9-]{1,89})$/i.test(value)?value:'';
  }
  function slugify(value) {
    return text(value,150).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,67).replace(/-$/,'');
  }
  function defaultSlug(title,id) {
    return /^[a-f0-9]{8}-[a-f0-9]{4}-/i.test(id) ? (slugify(title)||'contenuto')+'-'+id.slice(0,8) : id.toLowerCase();
  }
  function photos(value) {
    const seen=new Set();
    return (Array.isArray(value)?value:[]).slice(0,50).flatMap(photo=>{
      if(!photo || !uid(photo.id) || !media(photo.image) || seen.has(photo.id))return [];
      seen.add(photo.id);
      return [{id:photo.id,image:media(photo.image),alt:text(photo.alt,155)}];
    });
  }
  function item(value) {
    if (!value || !uid(value.id) || !kinds.includes(value.kind)) return null;
    const entry={
      id:value.id,kind:value.kind,title:text(value.title,130),body:text(value.body,16000),
      summary:text(value.summary,330),date:/^\d{4}-\d{2}-\d{2}$/.test(value.date || '')&&Number.isFinite(Date.parse(value.date))?value.date:'',
      author:text(value.author,120),source:text(value.source,100),role:text(value.role,130),
      image:media(value.image),alt:text(value.alt,155),link:url(value.link),label:text(value.label,76),
      visible:value.visible===true,home:value.home===true,menu:value.menu===true,
    };
    if (routes[entry.kind]) entry.slug=uid(value.slug)?value.slug.toLowerCase():(entry.title?defaultSlug(entry.title,entry.id):'');
    if(['album','press','production'].includes(entry.kind))entry.photos=photos(value.photos);
    if(entry.kind==='production'){
      entry.cast=text(value.cast,2600);
      entry.credits=text(value.credits,4000);
      entry.video=videoData(value.video);
    }
    if(entry.kind==='press')entry.legacyPress=!entry.body&&!entry.photos.length&&!!entry.link;
    if(entry.kind==='video'){
      entry.video=videoData(value.video);
      entry.link='';entry.label='';
      if(!entry.video&&value.link)entry.visible=false;
    }
    if(studioKinds.has(entry.kind)&&isoDate(value.scheduledAt)&&(entry.kind!=='video'||entry.video))entry.scheduledAt=value.scheduledAt;
    if(entry.kind==='guide')entry.zone=Object.hasOwn(guideNames,value.zone)?value.zone:'arrivo';
    if(entry.kind==='tour'){
      entry.zone=Object.hasOwn(tourNames,value.zone)?value.zone:'platea';
      entry.video=videoData(value.video);
    }
    if(entry.kind==='presskit')entry.document=documentRef(value.document);
    return entry;
  }
  function coverFocus(value) {
    return Array.isArray(value)&&value.length===2&&value.every(n=>Number.isFinite(n))?
      value.map(n=>Math.max(0,Math.min(100,Math.round(n)))):null;
  }
  function normalizeCovers(value) {
    const covers={};
    for(const key of Object.keys(coverPages)){
      const cover=value?.[key];
      const image=media(cover?.image);
      if(image) covers[key]={
        image,mobileImage:media(cover.mobileImage),alt:text(cover.alt,155),credit:text(cover.credit,100),
        desktopFocus:coverFocus(cover.desktopFocus),mobileFocus:coverFocus(cover.mobileFocus),
      };
      else if(cover?.hidden===true&&coverPages[key].image) covers[key]={hidden:true};
    }
    return covers;
  }

  function normalize(value) {
    const seen=new Set();
    const seenRoutes=new Set();
    const items=[];
    const values=Array.isArray(value?.items)?value.items.slice(0,180):[];
    for (const raw of values) {
      const entry=item(raw);
      if (!entry || seen.has(entry.id)) continue;
      seen.add(entry.id);
      if (entry.slug) {
        const key=entry.kind+'/'+entry.slug;
        if (seenRoutes.has(key)) entry.slug=defaultSlug(entry.title,entry.id).slice(0,76)+'-'+entry.id.slice(-10);
        seenRoutes.add(entry.kind+'/'+entry.slug);
      }
      items.push(entry);
    }
    const featured=items.some(entry=>entry.kind==='news' && entry.id===value?.featured)?value.featured:'';
    return {version:3,featured,featuredUntil:isoDate(value?.featuredUntil),items,pageCovers:normalizeCovers(value?.pageCovers)};
  }
  function sanitizePublished(value) {
    const normalized=normalize(value);
    return normalize({...normalized,items:normalized.items.filter(item=>item.visible&&item.kind!=='presskit'&&!item.scheduledAt&&(item.kind!=='video'||item.video)).map(item=>item.video?{...item,video:{file:item.video.file}}:item)});
  }
  function seed(){return normalize({version:3,items:[
  {
    "kind": "staff",
    "id": "staff-0",
    "title": "Carmine De Pascale",
    "role": "Direttore Artistico",
    "visible": true,
    "image": "/direttore.jpg",
    "alt": "Carmine De Pascale"
  },
  {
    "kind": "staff",
    "id": "staff-1",
    "title": "Valeria De Pascale",
    "role": "Attrice",
    "visible": true,
    "image": "/people/valeria.png",
    "alt": "Valeria De Pascale"
  },
  {
    "kind": "staff",
    "id": "staff-2",
    "title": "Alessandro De Pascale",
    "role": "Regista / Attore",
    "visible": true,
    "image": "/membri/alessandro.jpg",
    "alt": "Alessandro De Pascale"
  },
  {
    "kind": "staff",
    "id": "staff-3",
    "title": "Maria Rosaria Argentino",
    "role": "Attrice",
    "visible": true,
    "image": "/people/rosaria.png",
    "alt": "Maria Rosaria Argentino"
  },
  {
    "kind": "staff",
    "id": "staff-4",
    "title": "Cristina De Pascale",
    "role": "Attrice",
    "visible": true,
    "image": "/membri/cristina.png",
    "alt": "Cristina De Pascale"
  },
  {
    "kind": "staff",
    "id": "staff-5",
    "title": "Marco Amantea",
    "role": "Attore / Creatore Sito",
    "visible": true,
    "image": "/people/marco.jpg",
    "alt": "Marco Amantea"
  },
  {
    "kind": "staff",
    "id": "staff-6",
    "title": "Luigi Fortino",
    "role": "Attore / Regista",
    "visible": true,
    "image": "/membri/luigi.png",
    "alt": "Luigi Fortino"
  },
  {
    "kind": "staff",
    "id": "staff-7",
    "title": "Giuseppe Delfino",
    "role": "Attore",
    "visible": true,
    "image": "/membri/peppe.png",
    "alt": "Giuseppe Delfino"
  },
  {
    "kind": "staff",
    "id": "staff-8",
    "title": "Rosa Amodio",
    "role": "Attrice / Grafica",
    "visible": true,
    "image": "/membri/rosa.png",
    "alt": "Rosa Amodio"
  },
  {
    "kind": "staff",
    "id": "staff-9",
    "title": "Monica Civale",
    "role": "Attrice / Costumista",
    "visible": true,
    "image": "/membri/monica.png",
    "alt": "Monica Civale"
  },
  {
    "kind": "staff",
    "id": "staff-10",
    "title": "Pinetto Giordano",
    "role": "Collaboratore / Factotum",
    "visible": true,
    "image": "/membri/pinetto.png",
    "alt": "Pinetto Giordano"
  },
  {
    "kind": "staff",
    "id": "staff-11",
    "title": "Elisabetta Pisciotta",
    "role": "Attrice",
    "visible": true,
    "image": "/membri/elisabetta.jpg",
    "alt": "Elisabetta Pisciotta"
  },
  {
    "kind": "staff",
    "id": "staff-12",
    "title": "Enzo Crudele",
    "role": "Attore",
    "visible": true,
    "image": "/membri/enzo.png",
    "alt": "Enzo Crudele"
  },
  {
    "kind": "staff",
    "id": "staff-13",
    "title": "Gianmarco Volpicelli",
    "role": "Attore / Maestro D'Armi",
    "visible": true,
    "image": "/membri/jimmy.jpg",
    "alt": "Gianmarco Volpicelli"
  },
  {
    "kind": "staff",
    "id": "staff-14",
    "title": "Rosalba Canfora",
    "role": "Attrice",
    "visible": true,
    "image": "/membri/rosalba.jpg",
    "alt": "Rosalba Canfora"
  },
  {
    "kind": "staff",
    "id": "staff-15",
    "title": "Alessia Petrone",
    "role": "Attrice",
    "visible": true,
    "image": "/membri/alessia.jpg",
    "alt": "Alessia Petrone"
  },
  {
    "kind": "staff",
    "id": "staff-16",
    "title": "Fabrizio Manfredonia",
    "role": "Regista / Attore",
    "visible": true,
    "image": "/membri/fabrizio.jpg",
    "alt": "Fabrizio Manfredonia"
  }
]});}
  function entryUrl(entry) {
    if(!routes[entry.kind])return '';
    
    return '/'+routes[entry.kind]+'/'+encodeURIComponent(entry.slug||entry.id);
  }
  function routedEntry(entries, address=location) {
    const parts=address.pathname.split('/').filter(Boolean);
    const kind=Object.keys(routes).find(key=>routes[key]===parts[0]);
    if(kind && parts.length===2 && uid(parts[1]))return entries.find(entry=>entry.kind===kind && (entry.slug===parts[1]||entry.id===parts[1]));
    const id=new URLSearchParams(address.search).get('id');
    return uid(id) ? entries.find(entry=>entry.id===id && routes[entry.kind]) : undefined;
  }
  function readLocal(key) {
    try{return JSON.parse(localStorage.getItem(storePrefix+key)||'null');}catch{return null;}
  }
  function setLocal(key,value){localStorage.setItem(storePrefix+key,JSON.stringify(value));}
  let localDatabase;
  function openLocalImages() {
    localDatabase ||= new Promise((resolve,reject)=>{
      const request=indexedDB.open('sipario-redazione-immagini',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('immagini');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    return localDatabase;
  }
  async function localImage(id,image) {
    const database=await openLocalImages();
    return new Promise((resolve,reject)=>{
      const tx=database.transaction('immagini',image?'readwrite':'readonly');
      const collection=tx.objectStore('immagini');
      const request=image?collection.put(image,id):collection.get(id);
      tx.oncomplete=()=>resolve(request.result);
      tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(tx.error);
    });
  }
  const database=config.projectId?'https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(config.projectId)+'/databases/(default)/documents/':'';
  async function requestDocument(path,timeout=6500,priority='auto') {
    if(!database)throw Error('Configurazione Firebase assente.');
    const address=database+path;
    const response=await fetch(address,{signal:AbortSignal.timeout(timeout),priority});
    if(response.status===404)return null;
    if(!response.ok)throw Error('Firebase non disponibile ('+response.status+').');
    return (await response.json()).fields||null;
  }
  async function remote(path,timeout=6500) {
    try{return await requestDocument(path,timeout);}catch{return null;}
  }
  let publishedRequest;
  function publishedSnapshot(refresh=false){
    if(location.protocol==='file:')return Promise.resolve(null);
    const key='ultima-pubblicazione:'+config.projectId;
    if(refresh){publishedRequest=null;delete window.siparioPubblicazioneIniziale;}
    publishedRequest ||= (async()=>{
      try{
        const early=window.siparioPubblicazioneIniziale;
        const priority=document.body?.dataset.page==='index'?'low':'auto';
        const result=early?await early:{fields:await requestDocument('editoriale/public',8500,priority)};
        if(!result)throw Error('Pubblicazione non disponibile.');
        const fields=result.fields;
        if(!fields){
          try{
            localStorage.removeItem(storePrefix+key);
            localStorage.removeItem(storePrefix+key+':revisione');
          }catch{}
          return null;
        }
        const data=JSON.parse(fields.payload.stringValue);
        if(!Array.isArray(data.items))throw Error('La pubblicazione non è leggibile.');
        const snapshot={data,revision:Number(fields.revision?.integerValue)||0,updatedAt:Date.parse(fields.updatedAt?.timestampValue)||0};
        try{
          const marker=storePrefix+key+':revisione';
          if(localStorage.getItem(marker)!==String(snapshot.revision)){
            setLocal(key,snapshot);
            localStorage.setItem(marker,String(snapshot.revision));
          }
        }catch{}
        return snapshot;
      }catch(error){
        const cached=readLocal(key);
        if(cached?.data)return {...cached,offline:true};
        throw error;
      }
    })();
    return publishedRequest;
  }
  async function readPublic() {
    const preview=localPreview&&readLocal('public');
    if(preview?.data)return sanitizePublished(preview.data);
    // Senza una pubblicazione locale usa i contenuti pubblici, inclusi i profili della compagnia.
    try{
      const latest=await publishedSnapshot();
      return sanitizePublished(latest?.data||seed());
    }catch{
      return {...seed(),unavailable:true};
    }
  }
  async function readPageCover(key,refresh=false) {
    if(!Object.hasOwn(coverPages,key))return null;
    const preview=localPreview&&readLocal('public');
    const snapshot=preview?.data?preview:await publishedSnapshot(refresh);
    if(snapshot?.offline)return null;
    return normalizeCovers(snapshot?.data?.pageCovers)[key]||coverPages[key];
  }

  async function coverImage(ref) {
    if(!media(ref)||!ref.startsWith('cms:')||local||!('caches' in window))return publicImage(ref);
    const key=new URL('/.cache-sipario/cover/'+ref.slice(4),location.origin).href;
    const cache=await caches.open('sipario-hero-v1').catch(()=>null);
    const cached=cache&&await cache.match(key).catch(()=>null);
    if(cached){
      const source=await cached.text().catch(()=>'');
      if(mime.test(source))return source;
    }
    const source=await publicImage(ref);
    if(cache&&source)cache.put(key,new Response(source)).then(async()=>{
      const keys=await cache.keys();
      await Promise.all(keys.slice(0,Math.max(0,keys.length-32)).map(request=>cache.delete(request)));
    }).catch(()=>{});
    return source;
  }
  const images=new Map();
  async function publicImage(ref) {
    if(!media(ref))return '';
    if(!ref.startsWith('cms:'))return ref;
    if(images.has(ref))return images.get(ref);
    const id=ref.slice(4);
    const request=(async()=>{
      const cached=local?(await localImage(id).catch(()=>null)||readLocal('image:'+id)):'';
      if(mime.test(cached||''))return cached;
      const image=(await remote('editorialMedia/'+id))?.image?.stringValue;
      return mime.test(image||'')?image:'';
    })();
    images.set(ref,request);
    return request;
  }

  const highlightColors=new Set(['giallo','rosa','verde','azzurro','lilla']);
  const editorialFonts=new Set(['sans','serif','georgia']);

  function formattedInline(value) {
    const fragment=document.createDocumentFragment();
    const stack=[{node:fragment,marker:''}];
    const current=()=>stack.at(-1);

    function open(tag,source,marker=source,className=''){
      const node=document.createElement(tag);
      if(className)node.className=className;
      stack.push({node,source,marker});
    }

    function close(){
      const frame=stack.pop();
      current().node.append(frame.node);
    }

    const markers=/\*+|\+{2,}|\[(?:(evidenzia|font):([a-z]+)|\/(evidenzia|font))\]/g;
    let offset=0;
    for(const match of value.matchAll(markers)){
      const [token,kind,option,closing]=match;
      current().node.append(value.slice(offset,match.index));
      const end=match.index+token.length;
      const previous=value[match.index-1]||'';
      const afterText=/\S/.test(previous);
      const inlineBoundary=!/[\p{L}\p{N}]/u.test(previous);
      const beforeText=/\S/.test(value[end]||' ');
      if(token[0]==='*'&&token.length<=3){
        let size=token.length;
        while(afterText&&current().marker[0]==='*'&&current().marker.length<=size){
          size-=current().marker.length;
          close();
        }
        if(size&&beforeText&&(inlineBoundary||size===2)){
          if(size>=2)open('strong','**');
          if(size%2)open('em','*');
        }else if(size)current().node.append('*'.repeat(size));
      }else if(token==='++'&&afterText&&current().marker==='++'){
        close();
      }else if(token==='++'&&beforeText&&inlineBoundary){
        open('u',token);
      }else if(kind==='evidenzia'&&highlightColors.has(option)){
        open('mark',token,kind,'editorial-highlight-'+option);
      }else if(kind==='font'&&editorialFonts.has(option)){
        open('span',token,kind,'editorial-font-'+option);
      }else if(closing&&current().marker===closing){
        close();
      }else{
        current().node.append(token);
      }
      offset=end;
    }
    current().node.append(value.slice(offset));
    // Keep incomplete formatting readable as text.
    while(stack.length>1){
      const frame=stack.pop();
      current().node.append(frame.source,...frame.node.childNodes);
    }
    return fragment;
  }

  function formattedBody(body,heading='h2') {
    const make=(tag,cls,value)=>{
      const element=document.createElement(tag);
      if(cls)element.className=cls;
      if(value)element.append(formattedInline(value));
      return element;
    };
    const content=make('div','article-copy');
    for(const text of body.split(/\n\s*\n/).map(block=>block.trim()).filter(Boolean)){
      const lines=text.split('\n');
      if(/^##\s+\S/.test(lines[0])){
        content.append(make(heading,null,lines[0].replace(/^##\s+/,'')));
        if(lines.length>1)content.append(make('p',null,lines.slice(1).join('\n')));
      } else if(lines.every(line=>/^\s*[-•]\s+\S/.test(line))) {
        const list=make('ul');
        lines.forEach(line=>list.append(make('li',null,line.replace(/^\s*[-•]\s+/,''))));
        content.append(list);
      } else {
        content.append(make('p',null,text));
      }
    }
    return content;
  }
  async function publicDocument(ref) {
    if(!documentRef(ref))return '';
    const id=ref.slice(4);
    const cached=local?await localImage('document:'+id).catch(()=>null):'';
    if(cached)return cached;
    const fields=await remote('editorialDocuments/'+id,10000);
    return fields?.pdf?.stringValue||'';
  }
  async function downloadDocument(ref,title,load=publicDocument){
    const content=await load(ref);
    if(!/^JVBERi0[A-Za-z0-9+/=]+$/.test(content))throw Error('Documento al momento non disponibile.');
    const data=Uint8Array.from(atob(content),byte=>byte.charCodeAt(0));
    const blob=new Blob([data],{type:'application/pdf'});
    const address=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=address;
    link.download=(slugify(title)||'sipario')+'.pdf';
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(address),30000);
  }
  window.SiparioCMS={localPreview,coverPages,readPageCover,coverImage,videoRef,videoLimit,videoSource,publishedSnapshot,local,config,kinds,routes,normalize,item,seed,sanitizePublished,readLocal,setLocal,localImage,readPublic,publicImage,downloadDocument,formattedBody,formattedInline,guideNames,tourNames,isoDate,documentRef,uid,mime,media,url,entryUrl,routedEntry};
})();
