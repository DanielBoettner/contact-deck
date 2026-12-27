/* Pure validation, vCard data and card catalog. No I/O. */
const DeckCore = (() => {
  const L=typeof DeckI18n!=='undefined'?DeckI18n:require('./i18n.js');
  let language=L.browserLanguage();const T=key=>L.translate(key,language);
  const ids = ['phone','telegram','whatsapp','signal','web','email','linkedin'];
  const germanLabels = {all:'Alle',phone:'Telefon',telegram:'Telegram',whatsapp:'WhatsApp',signal:'Signal',web:'Website',email:'E-Mail',linkedin:'LinkedIn'};
  const labels={},titles={};
  function setLanguage(lang){language=L.normalize(lang);for(const [id,name] of Object.entries(germanLabels)){labels[id]=T(name);titles[id]=T(id==='all'?'Komplett':id==='phone'?'Mobilnummer':name)}}
  setLanguage(language);
  const clean = (x,n=240) => String(x??'').trim().replace(/[\x00-\x1f\x7f]/g,'').slice(0,n);
  const esc = x => String(x).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
  function value(id, raw) {
    const input=clean(raw);
    if(!input) return '';
    if(id==='phone') {
      const tel=input.replace(/[\s()-]/g,'');
      if(!/^\+[1-9]\d{6,14}$/.test(tel)) throw Error(T('Telefon bitte mit internationaler Vorwahl eingeben.'));
      return tel;
    }
    if(id==='email') {
      if(!/^[^\s@<>:;,]+@[^\s@<>:;,]+\.[^\s@<>:;,]+$/.test(input)) throw Error(T('Ungültige E-Mail-Adresse.'));
      return input;
    }
    let u; try{u=new URL(input)}catch{throw Error(labels[id]+T(' benötigt einen vollständigen HTTPS-Link.'))}
    if(u.protocol!=='https:'||u.username||u.password||u.port) throw Error(labels[id]+T(': Nur HTTPS-Links ohne Zugangsdaten.'));
    const hosts={telegram:['t.me','telegram.me'],whatsapp:['wa.me','api.whatsapp.com'],signal:['signal.me'],linkedin:['linkedin.com','www.linkedin.com']};
    if(hosts[id]&&!hosts[id].includes(u.hostname)) throw Error(labels[id]+T(': Link bitte aus der zugehörigen App kopieren.'));
    if(id!=='web'&&(!u.pathname||u.pathname==='/')&&!u.hash) throw Error(labels[id]+T(': Bitte einen persönlichen Kontakt-Link eingeben.'));
    if(u.href.length>240) throw Error(labels[id]+T(': Link ist zu lang.'));
    return u.href;
  }
  function profile(raw) {
    const p={name:clean(raw?.name,100)};
    for(const id of ids) p[id]=value(id,raw?.[id]);
    return p;
  }
  function route(id,p) { if(id==='phone') return 'tel:'+p[id];if(id==='email')return 'mailto:'+p[id];return p[id] }
  function field(id,p) { if(id==='phone')return 'TEL;TYPE=CELL:'+p[id];if(id==='email')return 'EMAIL;TYPE=INTERNET:'+esc(p[id]);return 'URL:'+esc(p[id]); }
  function fold(line) {const out=[];let chunk='',bytes=0;for(const c of line){const n=new TextEncoder().encode(c).length;if(bytes+n>75){out.push(chunk);chunk=' ';bytes=1;}chunk+=c;bytes+=n}out.push(chunk);return out.join('\r\n')}
  const validPhoto = x => typeof x==='string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x);
  function card(p,selected,photo='') {
    const parts=p.name.split(/\s+/),given=parts.shift()||'',last=parts.join(' ');
    const lines=['BEGIN:VCARD','VERSION:3.0','N:'+esc(last)+';'+esc(given)+';;;','FN:'+esc(p.name)];
    for(const id of ids)if(selected.includes(id)&&p[id])lines.push(field(id,p));
    if(validPhoto(photo))lines.push('PHOTO;ENCODING=b;TYPE=JPEG:'+photo.split(',')[1]);
    return [...lines.map(fold),'END:VCARD',''].join('\r\n');
  }
  const available=p=>ids.filter(id=>p[id]);
  function exposesNumber(p,selected){return selected.some(id=>id==='phone'||(id==='telegram'&&/\/\+\d/.test(p[id]))||(id==='whatsapp'&&(/wa\.me\/\d/.test(p[id])||/phone=\+?\d/.test(p[id])))||(id==='signal'&&/#p\/\+\d/.test(p[id])))}
  function state(raw={}) {
    const p=profile(raw.profile||{});
    const wanted=Array.isArray(raw.wanted)?raw.wanted.filter(id=>p[id]&&ids.includes(id)):available(p);
    const photo=raw.photo&&validPhoto(raw.photo.large)&&raw.photo.large.length<400000?{large:raw.photo.large,tiny:validPhoto(raw.photo.tiny)&&raw.photo.tiny.length<5000?raw.photo.tiny:'',tinySize:Number(raw.photo.tinySize)||0}:null;
    return {lang:L.normalize(raw.lang||L.browserLanguage()),profile:p,wanted:[...new Set(wanted)],photo,photoInQR:!!photo?.tiny&&!!raw.photoInQR,modes:Object.fromEntries(ids.map(id=>[id,raw.modes?.[id]==='direct'?'direct':'contact'])),active:raw.active==='all'||available(p).includes(raw.active)?raw.active:'all'};
  }
  return {ids,labels,titles,setLanguage,clean,profile,value,route,field,card,available,exposesNumber,state};
})();
if(typeof module!=='undefined')module.exports=DeckCore;
