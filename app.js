'use strict';
const get=id=>document.getElementById(id);
const form=get('editor'), preset=get('preset'), project=get('project'), accent=get('accent'), url=get('url');
const logo=get('logo'), statusText=get('status');
const custom=()=>preset.value==='custom';
const projectName=()=>custom()?project.value.trim():preset.value==='converge'?'CONVERGE 1.0':'';
const logoURL=()=>custom()?url.value.trim():'';
let loadedURL='';
function update(){
 for(const field of form.elements)get(field.name).textContent=field.value.trim() || (field.required?field.placeholder:'');
 get('mail').href='mailto:'+get('mail').textContent;
 get('phone').href='tel:'+get('phone').textContent.replace(/[^+0-9]/g,'');
 get('number').style.display=get('phone').textContent?'inline':'none';
 get('title').textContent=projectName()?' · '+projectName():'';
 const colour='#'+(custom()?accent.value:preset.value==='converge'?'A61E23':'762878');
 get('position').style.color=colour;
 get('bar').style.borderLeftColor=colour;
 document.documentElement.style.setProperty('--accent',colour);
 statusText.textContent='Includes the logo and clickable contact details.';
}
function brand(){
 get('custom').hidden=!custom();
 get('link').hidden=true;
 get('shared').textContent='Share the branding with your team. Sender details stay out of the link.';
 const external=logoURL() && logoURL()===loadedURL;
 const converge=preset.value==='converge';
 const src=external?loadedURL:new URL(converge?'converge.png':'chapter.png',location.href).href;
 get('load').hidden=!logoURL() || !!external;
 get('logoState').textContent=logoURL()&&!external?'Load the logo to use it, or clear the URL for the chapter logo.':'';
 if(logo.src!==src)logo.src=src;
 logo.alt=external||converge?projectName():'IEEE EMBS IIT';
 logo.width=external?Math.min(220,Math.max(1,Math.round(110*logo.naturalWidth/logo.naturalHeight)||100)):converge?200:274;
 get('download').href=src;
 update();
}
logo.onload=()=>{
 if(logoURL() && loadedURL===logoURL()){
   logo.width=Math.min(220,Math.max(1,Math.round(110*logo.naturalWidth/logo.naturalHeight)));
   get('logoState').textContent='Project logo loaded.';
 }
};
logo.onerror=()=>{
 if(logoURL()&&loadedURL){
   loadedURL='';brand();
   get('logoState').textContent='Could not load that image. Check the URL or clear it to use the chapter logo.';
 }else statusText.textContent='Logo unavailable. Reload this page before copying.';
};
function validateProject(){
 if(!custom())return true;
 project.value=project.value.trim();
 if(!project.reportValidity())return false;
 if(!logoURL())return true;
 let image;
 try{image=new URL(logoURL())}catch{}
 url.setCustomValidity(image && image.protocol==='https:' && !image.username && !image.password?'':'Use a public HTTPS image address without credentials.');
 return url.reportValidity();
}
get('load').onclick=()=>{
 if(!validateProject())return;
 loadedURL=logoURL();brand();
 get('logoState').textContent='Loading image…';
};
function isHosted(value){
 return /^https:\/\/raw\.githubusercontent\.com\/IEEE-EMBS-IIT\/signature-logos\/main\/logos\/[0-9a-f]{64}\.png$/.test(value);
}
let upload;
function enableUploads(publishLogo){
 get('uploadArea').hidden=false;
 get('legacy').open=!!url.value&&!loadedURL;
 upload=setupUpload(async blob=>{
   if(!validateProject())throw Error('Check the project details first.');
   const result=await publishLogo(blob);
   const u=new URL(result);
   if(u.protocol!=='https:' || u.host!=='raw.githubusercontent.com' ||
      !u.pathname.startsWith('/IEEE-EMBS-IIT/') || u.username || u.password)
     throw Error('The upload service returned an unexpected logo address.');
   return u.href;
 },hosted=>{
   url.value=loadedURL=hosted;
   url.setCustomValidity('');
   brand();
 });
}
function ready(out){
 if(custom()&&upload?.pending()){
   out.textContent='Publish or cancel the selected logo before continuing.';
   return false;
 }
 if(!validateProject())return false;
 if(logoURL()&&loadedURL!==logoURL()){
   out.textContent='Load the project logo first or clear its URL.';
   return false;
 }
 if(!logo.complete || !logo.naturalWidth){
   out.textContent='Wait for the logo to load, then try again.';
   return false;
 }
 return true;
}
function projectLink(){
 const result=new URL(location.pathname,location.origin);
 const fields=new URLSearchParams({preset:preset.value});
 if(custom()){
   fields.set('project',projectName());
   fields.set('accent',accent.value);
   if(logoURL())fields.set('logo',logoURL());
 }
 result.hash=fields.toString();
 return result.href;
}
get('guide').onclick=()=>get('gmail').scrollIntoView();
function restore(){
 const fields=new URLSearchParams(location.hash.slice(1));
 if(!fields.has('preset'))return;
 preset.value=fields.get('preset');
 if(!preset.value)preset.value='chapter';
 if(custom()){
   project.value=(fields.get('project')||'').slice(0,70);
   accent.value=fields.get('accent');
   if(!accent.value)accent.selectedIndex=0;
   url.value=(fields.get('logo')||'').slice(0,1000);
   loadedURL=isHosted(url.value)?url.value:'';url.setCustomValidity('');get('legacy').open=!!url.value&&!loadedURL;
 }
 brand();
}
get('share').onclick=async()=>{
 const out=get('shared');
 if(!ready(out))return;
 const value=projectLink();
 try{
   await navigator.clipboard.writeText(value);
   out.textContent='Project link copied. Everyone starts with blank sender fields.';
 }catch{
   get('link').hidden=false;get('link').value=value;get('link').select();
   out.textContent='Copy the selected link with Ctrl+C or ⌘C.';
 }
};
form.oninput=update;
form.onsubmit=e=>e.preventDefault();
preset.onchange=brand;
project.oninput=brand;
accent.onchange=brand;
url.oninput=()=>{loadedURL='';url.setCustomValidity('');brand()};
window.addEventListener('hashchange',restore);
restore();brand();
function clipboardHTML(){
 const table=get('signature').firstElementChild.cloneNode(true);
 if(!get('phone').textContent)table.querySelector('#number').remove();
 table.querySelector('img').src=logo.src;
 table.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
 return table.outerHTML;
}
get('copy').onclick=async()=>{
 for(const field of form.elements)field.value=field.value.trim();update();if(!form.reportValidity())return;
 const status=get('status');if(!ready(status)||get('copy').disabled)return;
 const selectPreview=()=>{
   const r=document.createRange(),s=getSelection();
   r.selectNodeContents(get('preview'));s.removeAllRanges();s.addRange(r);
 };
 try{

   const html=clipboardHTML(),plain=get('signature').innerText;

   const controls=[...document.querySelectorAll('input,select,button')].filter(c=>!c.disabled);
   controls.forEach(c=>c.disabled=true);
   status.textContent='Saving signature…';
   try{
    await checkConnections();
    if(loggingEnabled)await recordSignature();
   }
   catch(e){
    status.textContent='Save not confirmed. '+(e.name==='Error'?e.message:'Check your connection and try again.');
    return;
   }finally{controls.forEach(c=>c.disabled=false)}
   if(html!==clipboardHTML()){status.textContent='Saved. The preview changed before copying.';return}
   let copied=false;
   const write=e=>{
     e.clipboardData.setData('text/html',html);
     e.clipboardData.setData('text/plain',plain);
     e.preventDefault();copied=true;
   };
   selectPreview();
   document.addEventListener('copy',write,{once:true});
   try{document.execCommand('copy')}finally{document.removeEventListener('copy',write)}
   if(!copied)await navigator.clipboard.write([new ClipboardItem({
     'text/html':new Blob([html],{type:'text/html'}),
     'text/plain':new Blob([plain],{type:'text/plain'})
   })]);
   getSelection().removeAllRanges();
   status.textContent=(loggingEnabled?'Saved. ':'')+'Signature and logo copied. Paste in Gmail with Ctrl+V or ⌘V.';
 }catch{
   selectPreview();
   status.textContent=(loggingEnabled?'Saved. ':'')+'Press Ctrl+C (Mac ⌘C) to copy the selected signature and logo.';
 }
};





