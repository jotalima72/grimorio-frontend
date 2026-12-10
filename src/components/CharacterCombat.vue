<script setup>
import IntegerInput from "./IntegerInput.vue";
import {ref,computed,watch,onBeforeUnmount} from 'vue';
import {onBeforeRouteLeave} from 'vue-router';
import {Shield,Star,Heart,LoaderCircle,ArrowRight,ChevronLeft,ChevronsLeft,ChevronRight,ChevronsRight} from '@lucide/vue';
import {request} from '../lib/api';
import {state,notify} from '../lib/store';
import {distanceLabel} from '../lib/distance';
import {signed} from '../lib/character-magic';
import {createHealthQueue} from '../lib/health-queue';
import HealthBar from '../components/HealthBar.vue';
import HealthEditDialog from '../components/HealthEditDialog.vue';
const props=defineProps({initialSheet:Object});
const sheet=ref(null),loading=ref(false),error=ref(''),combatError=ref(''),busy=ref(false),temporaryHp=ref(0),healthEditing=ref(false),healthView=ref(null),healthTemporaryView=ref(0),healthPending=ref(false),healthBlocked=ref(false);
let controller,epoch=0,healthQueue=null;
const combat=computed(()=>sheet.value?{...sheet.value.combat,currentHp:healthView.value,temporaryHp:healthTemporaryView.value}:null);
const armorClass=computed(()=>sheet.value?.baseArmorClass===null||sheet.value?.baseArmorClass===undefined?null:sheet.value.baseArmorClass+(combat.value?.shield?2+(sheet.value.shieldMagicBonus||0):0));
const shieldBonus=computed(()=>2+(sheet.value?.shieldMagicBonus||0));
const controlsBusy=computed(()=>busy.value||healthPending.value||healthBlocked.value);
const dying=computed(()=>combat.value?.currentHp!==null&&combat.value?.currentHp<=0);
const format=n=>n===null||n===undefined?'—':signed(n);
function applyCombat(data){sheet.value.combat=data;temporaryHp.value=data.temporaryHp;healthQueue?.dispose();const id=state.activeId,current=epoch;healthQueue=createHealthQueue({initial:data,send:async body=>(await request(`/characters/${id}/combat`,{method:'PATCH',body})).data,reload:async()=>(await request(`/characters/${id}/sheet`)).data.combat,onChange:s=>{if(current!==epoch||state.activeId!==id||!sheet.value)return;sheet.value.combat=s.confirmed;healthView.value=s.currentHp;healthTemporaryView.value=s.temporaryHp;temporaryHp.value=s.temporaryHp;healthPending.value=s.pending;healthBlocked.value=s.blocked;combatError.value=s.error;}});}
async function load(){controller?.abort();controller=new AbortController();const current=++epoch,previous=healthQueue;healthQueue=null;sheet.value=null;error.value='';combatError.value='';healthEditing.value=false;healthPending.value=false;healthBlocked.value=false;loading.value=!!state.activeId;if(previous){const ok=await previous.flush();previous.dispose();if(!ok)notify('A última alteração de vida do personagem anterior não pôde ser confirmada. Confira a ficha dele.');}if(current!==epoch||!state.activeId)return;const id=state.activeId;try{const r=props.initialSheet?{data:props.initialSheet}:await request(`/characters/${id}/sheet`,{signal:controller.signal});if(current===epoch){sheet.value={...r.data};applyCombat(r.data.combat);}}catch(e){if(current===epoch&&e.name!=='AbortError')error.value=e.message;}finally{if(current===epoch)loading.value=false;}}
async function changeCombat(changes){if(busy.value||!combat.value)return false;const id=state.activeId;if(healthQueue&&!(await healthQueue.flush()))return false;if(busy.value||state.activeId!==id)return false;const current=epoch,revision=sheet.value.combat.revision;busy.value=true;combatError.value='';try{const r=await request(`/characters/${id}/combat`,{method:'PATCH',body:{revision,...changes}});if(current===epoch)applyCombat(r.data);return current===epoch;}catch(e){if(current===epoch){if(e.code==='COMBAT_CHANGED'){try{const r=await request(`/characters/${id}/sheet`);if(current===epoch)applyCombat(r.data.combat);}catch{}}combatError.value=e.message;}return false;}finally{busy.value=false;}}
async function updateHealth(value){if(await changeCombat({currentHp:value}))healthEditing.value=false;}
async function applyDamage(value){if(await changeCombat({damage:value}))healthEditing.value=false;}
async function editHealth(){if(busy.value||healthBlocked.value)return;const id=state.activeId,q=healthQueue;if(q&&await q.flush()&&q===healthQueue&&state.activeId===id)healthEditing.value=true;}
function adjustHealth(delta){if(busy.value||healthEditing.value||healthBlocked.value)return;healthQueue?.step(delta);}
function saveTemporaryHp(){const value=temporaryHp.value;if(!Number.isInteger(value)||value<0||value>9999||value===combat.value.temporaryHp)return;changeCombat({temporaryHp:value});}
function markDeath(key,index){if(controlsBusy.value)return;changeCombat({[key]:combat.value[key]===index?index-1:index});}
async function retryHealth(){if(healthQueue)await healthQueue.recover();}
function beforeUnload(event){if(healthPending.value){event.preventDefault();event.returnValue='';}}
window.addEventListener('beforeunload',beforeUnload);
onBeforeRouteLeave(async()=>healthQueue?await healthQueue.flush():true);
watch(()=>state.activeId,load,{immediate:true});onBeforeUnmount(()=>{epoch++;controller?.abort();window.removeEventListener('beforeunload',beforeUnload);const q=healthQueue;healthQueue=null;if(q)void q.flush().finally(()=>q.dispose());});
</script>
<template>
<p v-if="error" class="alert" role="alert">{{error}} <button class="text-button" @click="load">Tentar novamente</button></p>
<div v-if="loading" class="combat-loading skeleton-stack" aria-label="Carregando estado do personagem" aria-busy="true"><div class="skeleton row"/><div class="skeleton row"/></div>
<template v-if="sheet&&!loading">
  <section class="game-overview" aria-label="Estado do personagem">
   <div class="health-panel"><div class="health-title"><Heart :size="19"/><h2>Pontos de vida</h2><LoaderCircle v-if="busy||healthPending" class="saving-spinner" :size="17" aria-label="Salvando estado de jogo"/></div>
    <template v-if="combat.maxHp!==null"><HealthBar :current="combat.currentHp" :total="combat.maxHp" :temporary="combat.temporaryHp" :disabled="busy||healthBlocked" :editing="healthEditing" @edit="editHealth"><template #temporary><form autocomplete="off" class="temporary-health" @submit.prevent="saveTemporaryHp"><label>Vida temporária<IntegerInput :digits="4" autocomplete="off" min="0" max="9999" required :disabled="controlsBusy" v-model="temporaryHp" aria-label="Vida temporária" @change="saveTemporaryHp"/></label></form></template></HealthBar>
    <div class="health-steps" aria-label="Ajustar pontos de vida"><div><button type="button" class="hp-step" :disabled="busy||healthBlocked||healthEditing||(combat.currentHp<=-9999&&combat.temporaryHp===0)" aria-label="Reduzir vida em 5" title="Menos 5 PV" @click="adjustHealth(-5)"><ChevronsLeft :size="21"/></button><button type="button" class="hp-step" :disabled="busy||healthBlocked||healthEditing||(combat.currentHp<=-9999&&combat.temporaryHp===0)" aria-label="Reduzir vida em 1" title="Menos 1 PV" @click="adjustHealth(-1)"><ChevronLeft :size="21"/></button></div><span class="health-step-hint">1 / 5 PV</span><div><button type="button" class="hp-step" :disabled="busy||healthBlocked||healthEditing||combat.currentHp>=combat.maxHp" aria-label="Aumentar vida em 1" title="Mais 1 PV" @click="adjustHealth(1)"><ChevronRight :size="21"/></button><button type="button" class="hp-step" :disabled="busy||healthBlocked||healthEditing||combat.currentHp>=combat.maxHp" aria-label="Aumentar vida em 5" title="Mais 5 PV" @click="adjustHealth(5)"><ChevronsRight :size="21"/></button></div></div>
    <p class="health-sync" role="status">{{healthPending?'Salvando vida…':''}}</p></template>
    <div v-else class="health-setup"><p class="hint">Configure a vida total para acompanhar seus pontos de vida.</p><RouterLink class="text-button" to="/ficha/editar">Configurar vida total<ArrowRight :size="15"/></RouterLink></div>
  <section v-if="dying" class="death-saves" aria-labelledby="death-title"><div><h2 id="death-title">Salvaguardas contra a morte</h2><p class="hint">Vida em {{combat.currentHp}}. Marque os resultados das suas salvaguardas.</p></div><div class="death-tracks"><div v-for="track in [{key:'deathSuccesses',name:'Sucessos'},{key:'deathFailures',name:'Fracassos'}]" :key="track.key" class="death-track"><span>{{track.name}}</span><button v-for="n in 3" :key="n" type="button" class="death-mark" :class="{marked:combat[track.key]>=n}" :aria-label="`${track.name}: ${n} de 3`" :aria-pressed="combat[track.key]>=n" :disabled="controlsBusy" @click="markDeath(track.key,n)"><span aria-hidden="true"/></button></div></div><p v-if="combat.deathSuccesses===3||combat.deathFailures===3" class="death-result" role="status">{{combat.deathFailures===3?'Três fracassos marcados.':'Três sucessos: personagem estável.'}}</p><p class="hint">Ao recuperar vida acima de zero, os contadores são zerados.</p></section>
   </div>
   <div class="game-markers"><div class="armor-state"><div class="armor-score" aria-label="Classe de Armadura"><span>CA</span><output aria-label="CA atual">{{armorClass??'—'}}</output><small v-if="armorClass!==null">{{combat.shield?`Base ${sheet.baseArmorClass} + ${shieldBonus}`:'Sem escudo'}}</small><RouterLink v-else class="text-button" to="/ficha/editar">Configurar</RouterLink></div><button type="button" class="game-marker" :class="{active:combat.shield}" :aria-pressed="combat.shield" :aria-label="combat.shield?'Desativar escudo':'Ativar escudo'" :disabled="controlsBusy" @click="changeCombat({shield:!combat.shield})"><Shield :size="23" :fill="combat.shield?'currentColor':'none'"/><span>Usando escudo<strong>{{combat.shield?`Sim · +${shieldBonus} CA`:'Não'}}</strong></span></button></div><button type="button" class="game-marker" :class="{active:combat.inspiration}" :aria-pressed="combat.inspiration" :disabled="busy" @click="changeCombat({inspiration:!combat.inspiration})"><Star :size="23" :fill="combat.inspiration?'currentColor':'none'"/><span>Inspiração heroica<strong>{{combat.inspiration?'Disponível':'Sem inspiração'}}</strong></span></button></div>
   <dl class="game-numbers"><div><dt>Proficiência</dt><dd>{{signed(sheet.character.proficiencyBonus)}}</dd></div><div><dt>Iniciativa</dt><dd>{{format(sheet.initiative)}}</dd></div><div><dt>Percepção passiva</dt><dd>{{sheet.passivePerception??'—'}}</dd></div><div><dt>Deslocamento</dt><dd class="distance-value">{{distanceLabel(sheet.speed)}}</dd></div><div v-if="sheet.darkvision"><dt>Visão no Escuro</dt><dd class="distance-value">{{distanceLabel(sheet.darkvision)}}</dd></div></dl>
  </section>
  <p v-if="combatError" class="alert combat-error" role="alert">{{combatError}} <button class="text-button" @click="retryHealth">Recarregar vida</button></p>
 <HealthEditDialog v-if="healthEditing" :current="sheet.combat.currentHp" :total="combat.maxHp" :temporary="sheet.combat.temporaryHp" :busy="busy" :error="combatError" @close="healthEditing=false" @save="updateHealth" @damage="applyDamage"/>
</template>
</template>
<style scoped>
.armor-state{display:grid;grid-template-columns:minmax(76px,auto) minmax(0,1fr);gap:10px;grid-column:1/-1}
.armor-score{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--white);gap:3px}
.armor-score>span{font-size:.75rem;color:var(--muted)}
.armor-score output{font-size:1.7rem;font-weight:650;line-height:1.2;color:var(--green);font-variant-numeric:tabular-nums}
.armor-score small,.armor-score a{font-size:.7rem;color:var(--muted);text-align:center;line-height:1.5}
.armor-state .game-marker{min-width:0}
.game-markers>.game-marker{grid-column:1/-1}
.health-sync{font-size:.75rem;color:var(--muted);min-height:1.5em;margin:6px 0 0}
.temporary-health{width:104px;flex-shrink:0}
.temporary-health label{font-size:.76rem;font-weight:500;color:var(--muted);gap:5px}
.temporary-health input{min-height:40px;padding:6px 10px;font-size:1.1rem;text-align:center;font-weight:600;font-variant-numeric:tabular-nums}
.health-steps{display:flex;align-items:center;justify-content:space-between;gap:10px}
.health-steps>div{display:flex;gap:7px}
.hp-step{display:grid;place-items:center;min-width:44px;min-height:44px;border:1px solid var(--border);border-radius:6px;background:var(--white);color:var(--green);padding:0}
.hp-step:hover:not(:disabled){background:var(--subtle);border-color:var(--green)}
.health-step-hint{font-size:.75rem;color:var(--muted)}
.health-direct-edit{padding-top:16px;gap:12px}
.health-direct-edit>label{max-width:160px;font-size:.82rem}
.health-direct-edit>div{display:flex;flex-wrap:wrap;gap:8px}
.health-direct-edit .button{font-size:.82rem}
.health-panel>.death-saves{margin:18px 0 0;padding:16px}
.health-panel>.death-saves .death-tracks{gap:12px}
.game-overview{display:grid;grid-template-columns:minmax(280px,1.2fr) minmax(200px,1fr);gap:24px 32px;padding:22px 0;border-top:1px solid var(--border);margin-bottom:28px}
.health-title{display:flex;align-items:center;gap:10px;color:var(--green);margin-bottom:16px}
.health-title h2{font-size:1rem;color:var(--ink)}
.health-title .saving-spinner{margin-left:auto}
.health-form{gap:9px}
.health-values{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.8fr) minmax(0,1fr);gap:14px;align-items:start}
.health-values label,.health-total{font-size:.78rem;color:var(--muted);font-weight:500}
.health-values input{font-size:1.5rem;font-weight:650;text-align:center;font-variant-numeric:tabular-nums;padding:8px;min-width:0}
.health-total{display:flex;flex-direction:column;align-items:center;gap:7px}
.health-total strong{font-size:1.5rem;line-height:1.5;padding:8px;color:var(--ink);font-variant-numeric:tabular-nums}
.health-save{align-self:flex-start;font-size:.8rem;min-height:34px}
.health-setup{display:grid;gap:12px}
.game-markers{display:grid;gap:10px;align-content:start}
.game-marker{display:flex;gap:14px;align-items:center;padding:12px 16px;border:1px solid var(--border);border-radius:8px;background:var(--white);text-align:left;color:var(--muted);min-height:68px}
.game-marker.active{background:var(--nav-active);color:var(--green);border-color:var(--green)}
.game-marker span{font-size:.8rem}
.game-marker strong{display:block;font-size:.95rem;color:var(--ink);margin-top:3px}
.game-numbers{grid-column:1/-1;display:flex;gap:18px 32px;flex-wrap:wrap;margin:0;padding-top:18px;border-top:1px solid var(--border)}
.game-numbers dt{font-size:.75rem;color:var(--muted);margin-bottom:5px}
.game-numbers dd{font-size:1.15rem;font-weight:650;margin:0;color:var(--green);font-variant-numeric:tabular-nums}
.game-numbers dd.distance-value{font-size:.95rem}
.death-saves{padding:20px;border:1px solid var(--border);border-radius:8px;background:var(--white);margin-bottom:28px;display:grid;gap:15px}
.death-saves h2{font-size:1rem;margin-bottom:6px}
.death-tracks{display:flex;gap:22px;flex-wrap:wrap}
.death-track{display:flex;gap:8px;align-items:center}
.death-track>span{font-size:.85rem;min-width:75px}
.death-mark{display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--border);border-radius:6px;background:transparent}
.death-mark>span{width:13px;height:13px;border:1px solid var(--muted);border-radius:50%;background:var(--white)}
.death-mark.marked>span{background:var(--green);border-color:var(--green)}
.death-result{font-weight:600;color:var(--green)}
.combat-error{margin-bottom:24px}
.saving-spinner{animation:saving-spin .8s linear infinite}
@keyframes saving-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.saving-spinner{animation:none}
}
@media(max-width:1000px){.game-overview{grid-template-columns:1fr}
.game-markers{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:600px){.game-overview{gap:20px;padding-top:20px}
.game-markers{gap:8px}
.game-marker{padding:12px 10px;gap:8px;align-items:flex-start}
.game-marker>svg{width:18px;margin-top:2px}
.game-marker span{font-size:.72rem}
.game-marker strong{font-size:.8rem;line-height:1.5}
.game-numbers{gap:16px 22px}
.game-numbers dd{font-size:1rem}
.death-saves{padding:15px}
.death-track{gap:6px}
.death-track>span{min-width:70px}
.health-values{gap:10px}
}
.combat-loading{min-height:280px;margin-bottom:28px}
</style>
