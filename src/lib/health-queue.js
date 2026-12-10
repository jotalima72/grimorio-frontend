export function createHealthQueue({initial,send,reload,onChange,delay=450,schedule=setTimeout,cancel=clearTimeout}) {
 const pick=s=>({currentHp:s.currentHp,temporaryHp:s.temporaryHp??0});
 const equal=(a,b)=>a.currentHp===b.currentHp&&(a.temporaryHp??0)===(b.temporaryHp??0);
 let confirmed=initial,desired=pick(initial),sent=null,timer=null,inFlight=null,recovering=false,blocked=false,error='',disposed=false,lastFailed=false;
 const changed=()=>!equal(desired,confirmed);
 const state=()=>({confirmed,...desired,pending:Boolean(timer!==null||changed()||inFlight||recovering),blocked,error});
 const emit=()=>{if(!disposed)onChange(state());};
 const clear=()=>{if(timer!==null){cancel(timer);timer=null;}};
 async function recover(){recovering=true;emit();try{confirmed=await reload();desired=pick(confirmed);blocked=false;lastFailed=false;return true;}catch{blocked=true;error='Não foi possível conferir a vida no servidor. Recarregue a vida antes de continuar.';return false;}finally{recovering=false;emit();}}
 function pump(){
  if(disposed||blocked||inFlight||!changed())return inFlight||Promise.resolve();
  const target={...desired},revision=confirmed.revision;sent=target;
  inFlight=Promise.resolve().then(async()=>{try{confirmed=await send({revision,...target});if(equal(desired,target))desired=pick(confirmed);sent=null;lastFailed=false;}catch{clear();sent=null;desired=pick(confirmed);blocked=true;lastFailed=true;error='Não foi possível confirmar a alteração. Confira a vida antes de tentar novamente.';await recover();lastFailed=true;}finally{inFlight=null;emit();if(changed()&&timer===null&&!blocked&&!disposed)void pump();}});
  emit();return inFlight;
 }
 function step(delta){
  if(disposed||blocked||recovering||confirmed.maxHp===null)return false;
  const next={...desired};
  if(delta<0){const absorbed=Math.min(next.temporaryHp,-delta);next.temporaryHp-=absorbed;next.currentHp=Math.max(-9999,next.currentHp+delta+absorbed);}
  else next.currentHp=Math.min(confirmed.maxHp,next.currentHp+delta);
  if(equal(next,desired))return false;desired=next;error='';lastFailed=false;clear();if(!equal(desired,sent||confirmed))timer=schedule(()=>{timer=null;void pump();},delay);emit();return true;
 }
 async function flush(){clear();while(inFlight||changed()){if(blocked)return false;if(inFlight)await inFlight;else await pump();clear();if(lastFailed)return false;}return !blocked&&!lastFailed;}
 function dispose(){clear();disposed=true;}
 emit();return {step,flush,recover,dispose,state};
}
