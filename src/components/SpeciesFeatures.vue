<script setup>
import {ref,computed,watch,onBeforeUnmount} from 'vue';
import {ChevronRight,BookOpen} from '@lucide/vue';
import {request} from '../lib/api';
const props=defineProps({character:Object});const emit=defineEmits(['ready','spell']);
const data=ref(null),loading=ref(true),error=ref(''),showFuture=ref(false);let controller,epoch=0;
const visible=computed(()=>data.value?.features.filter(f=>showFuture.value||f.unlocked)||[]);
const hasFuture=computed(()=>data.value?.features.some(f=>!f.unlocked));
async function load(){controller?.abort();controller=new AbortController();const current=++epoch;data.value=null;loading.value=true;error.value='';showFuture.value=false;try{const r=await request(`/characters/${props.character.id}/species`,{signal:controller.signal});if(current===epoch)data.value=r.data;}catch(e){if(current===epoch&&e.name!=='AbortError')error.value=e.message;}finally{if(current===epoch){loading.value=false;emit('ready');}}}
watch(()=>[props.character.id,props.character.level],load,{immediate:true});onBeforeUnmount(()=>{epoch++;controller?.abort();});
</script>
<template>
 <section v-if="loading||error||data?.species" class="species-library" aria-label="Características de espécie">
  <p v-if="loading" class="hint" role="status">Carregando características de espécie…</p>
  <p v-else-if="error" class="alert" role="alert">{{error}} <button class="text-button" @click="load">Tentar novamente</button></p>
  <template v-else-if="data?.species">
   <div class="species-heading"><h2>Características de {{data.species.name}}</h2><button v-if="hasFuture" class="text-button" @click="showFuture=!showFuture">{{showFuture?'Ocultar traços futuros':'Ver traços futuros'}}</button></div>
   <p class="hint species-choice">{{data.variant||data.species.name}}<template v-if="data.size"> · {{data.size}}</template></p>
   <details class="species-powers"><summary><ChevronRight :size="16" class="disclosure-icon" aria-hidden="true"/>Características de espécie</summary>
    <details v-for="feature in visible" :key="feature.id" class="species-feature"><summary><ChevronRight :size="16" class="disclosure-icon" aria-hidden="true"/><span>{{feature.name}}</span><small>Nível {{feature.minLevel}}{{!feature.unlocked?' · Ainda não disponível':''}}</small></summary><p class="species-feature-text">{{feature.description}}</p><div v-if="feature.spells.length" class="species-spells"><template v-for="spell in feature.spells" :key="spell.name"><button v-if="spell.spellId" class="text-button" :disabled="!feature.unlocked" @click="emit('spell',spell.spellId)"><BookOpen :size="15"/>{{spell.name}}</button><span v-else class="hint">{{spell.name}}</span></template></div><p class="hint species-source">{{data.species.source}} · página {{feature.sourcePage}}</p></details>
   </details>
   <p class="hint species-use-note">Os traços mostram as regras e condições de uso da espécie. As magias vinculadas abrem seus detalhes para consulta.</p>
  </template>
 </section>
</template>
<style scoped>
.species-library{margin:0 0 28px;padding:20px 0;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}.species-heading{display:flex;align-items:baseline;justify-content:space-between;gap:14px;margin-bottom:10px}.species-heading h2{font-size:1.1rem}.species-choice{margin-bottom:12px}.species-powers>summary{font-weight:600;padding:12px 0}.species-powers>summary,.species-feature>summary{list-style:none;cursor:pointer;line-height:1.6}.species-powers>summary::-webkit-details-marker,.species-feature>summary::-webkit-details-marker{display:none}.disclosure-icon{margin-right:6px;transform:rotate(0deg)}.species-powers[open]>summary>.disclosure-icon,.species-feature[open]>summary>.disclosure-icon{transform:rotate(90deg)}.species-feature{padding:13px 0;border-top:1px solid var(--border)}.species-feature summary small{display:block;font-size:.8rem;color:var(--muted);margin:3px 0 0 22px}.species-feature-text{white-space:pre-wrap;line-height:1.75;font-size:1rem;max-width:75ch;overflow-wrap:anywhere;margin:16px 0}.species-source{margin-top:14px}.species-spells{display:flex;flex-wrap:wrap;gap:12px 22px;margin:14px 0}.species-spells button{display:inline-flex;align-items:center;gap:7px;text-align:left;font-size:.88rem}.species-use-note{margin-top:14px}.species-heading .text-button{flex-shrink:0;font-size:.85rem}@media(max-width:600px){.species-heading{align-items:flex-start;flex-direction:column;gap:8px}}
</style>
