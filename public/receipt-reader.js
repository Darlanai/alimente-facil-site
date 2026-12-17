(() => {
 const cents=n=>Math.round((n+Number.EPSILON)*100);
 const positive=n=>Number.isFinite(n)&&n>0&&n<1e8;
 function validKey(k){
  if(!/^\d{44}$/.test(k)||k.slice(20,22)!=='65')return false;
  let n=0;for(let i=42;i>=0;i--)n+=Number(k[i])*(2+(42-i)%8);
  const r=n%11;return Number(k[43])===(r<2?0:11-r);
 }
 const clean=s=>String(s??'').replace(/[<>&"`']/g,'').trim().slice(0,160);
 function normalize(r,source,hash){
  if(!r?.complete||!Array.isArray(r.products)||!r.products.length||r.products.length>500||r.count!=null&&r.count!==r.products.length)throw Error('Contagem de itens divergente. Confira se a nota está inteira.');
  const accessKey=String(r.accessKey||'').replace(/\s/g,'');
  if((source==='xml'||accessKey)&&!validKey(accessKey))throw Error('Chave NFC-e inválida. Confira o documento.');
  let sum=0;
  const products=r.products.map((x,i)=>{
    const name=clean(x.name),unit=clean(x.unit);
    if(!name||!unit||!positive(x.quantity)||!positive(x.unitPrice)||!positive(x.total)||Math.abs(cents(x.quantity*x.unitPrice)-cents(x.total))>1)throw Error('Confira a linha '+(i+1)+'. Quantidade, preço ou subtotal não conferem.');
    sum+=cents(x.total);
    return {id:String(i+1),name,originalName:name,quantity:x.quantity,unit,unitPrice:x.unitPrice,total:x.total};
  });
  if(![r.total,r.discount,r.extra].every(n=>Number.isFinite(n)&&n>=0&&n<1e8)||sum-cents(r.discount)+cents(r.extra)!==cents(r.total))throw Error('A soma dos itens, descontos e acréscimos não confere com o total. Nada foi importado.');
  return {products,accessKey:accessKey||'foto-'+hash,source,merchant:clean(r.merchant)||'Compra',issueDate:clean(r.issueDate),documentNumber:clean(r.documentNumber),total:r.total,discount:r.discount,extra:r.extra};
 }
 function xml(contents){
  if(/<!DOCTYPE|<!ENTITY/i.test(contents))throw Error('XML incompatível.');
  const doc=new DOMParser().parseFromString(contents,'application/xml');
  const all=(el,tag)=>Array.from(el?.getElementsByTagNameNS('*',tag)||[]);
  const one=(el,tag)=>all(el,tag)[0];
  const get=(el,tag)=>one(el,tag)?.textContent.trim()||'';
  const num=(el,tag)=>Number(get(el,tag)||NaN);
  const info=one(doc,'infNFe'),total=one(info,'ICMSTot'),id=one(info,'ide'),prot=one(doc,'infProt');
  if(doc.querySelector('parsererror')||all(doc,'infNFe').length!==1||!total||get(id,'mod')!=='65'||get(id,'tpAmb')!=='1'||(prot&&!['100','150'].includes(get(prot,'cStat'))))throw Error('Use o XML de uma única NFC-e de produção autorizada.');
  const accessKey=info.getAttribute('Id')?.replace(/^NFe/,'');
  if(prot&&get(prot,'chNFe')!==accessKey)throw Error('O protocolo não corresponde à chave.');
  const products=all(info,'det').map(d=>{const p=one(d,'prod');return {name:get(p,'xProd'),quantity:num(p,'qCom'),unit:get(p,'uCom'),unitPrice:num(p,'vUnCom'),total:num(p,'vProd')}});
  return normalize({accessKey,products,complete:true,merchant:get(one(info,'emit'),'xNome'),issueDate:get(id,'dhEmi').slice(0,10),documentNumber:get(id,'nNF'),total:num(total,'vNF'),discount:Number(get(total,'vDesc')),extra:['vFrete','vSeg','vOutro'].reduce((a,t)=>a+Number(get(total,t)),0)},'xml');
 }
 async function jpeg(file){
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
  const c=document.createElement('canvas');c.width=Math.round(bitmap.width*scale);c.height=Math.round(bitmap.height*scale);
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
  const data=c.toDataURL('image/jpeg',.9);
  if(data.length>2900000||c.width<300)throw Error('Ajuste o enquadramento e tente outra foto.');
  return data;
 }
 async function photo(files,token){
  if(!files.length||files.length>2||files.some(f=>f.size>16000000))throw Error('Use até duas fotos de no máximo 16 MB cada.');
  const images=[];for(const f of files)images.push(await jpeg(f));
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(images.join('')))),b=>b.toString(16).padStart(2,'0')).join('');
  const response=await fetch('/leitura/foto',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({images})});
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data?.ok)throw Error(data?.message||'Leitura por foto ainda indisponível.');
  return normalize(data.receipt,'foto',hash);
 }
 function extractKey(raw){
  let data=String(raw||'').trim();
  try{data=decodeURIComponent(data)}catch{}
  const key=data.match(/^(?:https?:\/\/[^\s#]*?[?&](?:p|chNFe)=)?(\d{44})(?=[|&#]|$)/i)?.[1];
  return key&&validKey(key)?key:'';
 }
 async function photoKey(file){
  if(!file||file.size>16*1024*1024)throw Error('Escolha uma foto de até 16 MB.');
  let bitmap;
  try{bitmap=await createImageBitmap(file)}catch{throw Error('Não consegui abrir a imagem. Tente uma foto JPG ou PNG.')}
  try{
   const canvas=document.createElement('canvas');
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   for(const limit of [1900,950]){
    const scale=Math.min(1,limit/Math.max(bitmap.width,bitmap.height));
    const w=canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    const h=canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    ctx.drawImage(bitmap,0,0,w,h);
    const key=extractKey(window.jsQR(ctx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'attemptBoth'})?.data);
    if(key)return key;
    if(Math.max(w,h)<=950)break;
   }
   throw Error('QR Code da NFC-e não identificado. Recorte a foto em volta do QR ou digite a chave.');
  }finally{bitmap.close?.()}
 }
 window.ReceiptReader={normalize,validKey,xml,photo,extractKey,photoKey};

})();
