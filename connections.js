'use strict';
const portal='https://embs-iit-portal.thevindusenanayake76.workers.dev';
function publishViaPortal(blob){
 return new Promise((resolve,reject)=>{
  const popup=window.open(portal+'/signatures/upload','_blank','popup,width=570,height=690');
  if(!popup){reject(Error('Allow pop-ups for the portal and try again.'));return}
  const stop=()=>{window.removeEventListener('message',receive);clearInterval(check);clearTimeout(timeout)};
  const receive=e=>{
   if(e.source!==popup||e.origin!==portal)return;
   if(e.data==='ready')popup.postMessage(blob,portal);
   else if(typeof e.data?.url==='string' && isHosted(e.data.url)){
    stop();resolve(e.data.url);
   }
  };
  window.addEventListener('message',receive);
  const check=setInterval(()=>{if(popup.closed){stop();reject(Error('Portal closed. If you just signed in, click Publish again.'))}},1200);
  const timeout=setTimeout(()=>{stop();reject(Error('Portal timed out. Try again.'))},300000);
 });
}
async function recordSignature(){
 const values={
  project:projectName()||'IEEE EMBS IIT',
  name:get('person').textContent,role:get('job').textContent,
  email:get('mail').textContent,phone:get('phone').textContent,logo:logo.src
 };
 const response=await fetch(portal+'/signatures/log',{
  method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(values),signal:AbortSignal.timeout(20000)
 });
 const result=await response.json();
 if(!response.ok||!result.saved)throw Error(result.error||'Save not confirmed.');
}
let loggingEnabled=false;
async function checkConnections(){
 const response=await fetch(portal+'/signatures/log',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Cannot check signature connections.');
 const state=await response.json();
 if(typeof state.sheets!=='boolean'||typeof state.github!=='boolean')throw Error('Unknown connection status.');
 if(state.github&&!upload)enableUploads(publishViaPortal);
 get('uploadPending').hidden=state.github;
 if(state.sheets)loggingEnabled=true;
 get('copy').textContent=loggingEnabled?'Save to chapter log & copy signature':'Copy signature';
 get('copyInfo').hidden=loggingEnabled; get('copyInfo').textContent='Drive logging is not connected yet. Copying is local only.';
 return state;
}
checkConnections().catch(()=>{get('copyInfo').textContent='Could not verify connections. Try again before copying.'});


