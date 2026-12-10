<script setup>
import PowerDescription from './PowerDescription.vue';
import {ref,computed,onMounted,onBeforeUnmount} from 'vue';
import {X,Check} from '@lucide/vue';
import {request} from '../lib/api';
import {activeCharacter,refreshCharacters,notify} from '../lib/store';
import {castingAbilities,magicPreview,signed} from '../lib/character-magic';
import {featCategory} from '../lib/feats';
const props=defineProps({featId:Number,entry:Object});const emit=defineEmits(['close','saved']);
const dialog=ref(),feat=ref(null),loading=ref(true),error=ref(''),busy=ref(false),options=ref(null),optionLoading=ref(false);
const firstAbility=ref(''),secondAbility=ref(''),castingAbility=ref('int'),classId=ref(''),spells=ref({}),repeatChoice=ref(''),confirmed=ref(false),notes=ref('');let controller;
const canChoose=computed(()=>activeCharacter.value&&feat.value&&activeCharacter.value.level>=feat.value.minLevel);
const abilityOptions=computed(()=>castingAbilities.filter(a=>feat.value?.rules.abilityIncrease?.choices.includes(a.id)));
const increases=computed(()=>{
 if(!feat.value?.rules.abilityIncrease)return [];
 const map=new Map();for(const a of [firstAbility.value,...(feat.value.rules.abilityIncrease.points===2?[secondAbility.value]:[])])if(a)map.set(a,(map.get(a)||0)+1);
 return [...map].map(([ability,amount])=>({ability,amount}));
});
const preview=computed(()=>{
 const c=activeCharacter.value;if(!c)return null;
 const bonuses=(c.featBonuses||[]).filter(b=>b.entryId!==props.entry?.id);
 for(const a of increases.value)bonuses.push({...a,max:feat.value.rules.abilityIncrease.max,requiredLevel:c.level});
 return magicPreview({...c,featBonuses:bonuses});
});
const groupCount=group=>group.count==='proficiency'?(activeCharacter.value?.proficiencyBonus||2):group.count;
function abilityName(id){return castingAbilities.find(a=>a.id===id)?.name||id;}
async function loadOptions(preserve=false){
 optionLoading.value=true;error.value='';
 try{
  let r=await request(`/feats/${props.featId}/spell-options${classId.value?'?classId='+classId.value:''}`,{signal:controller.signal});
  if(r.data.classes.length&&!classId.value){classId.value=props.entry?.choices.classId||r.data.classes[0].id;r=await request(`/feats/${props.featId}/spell-options?classId=${classId.value}`,{signal:controller.signal});}
  const selected=preserve?(props.entry?.choices.spellIds||[]):[];const values={};
  for(const group of r.data.groups){const valid=selected.filter(id=>group.spells.some(s=>s.id===id));values[group.id]=Array.from({length:groupCount(group)},(_,i)=>valid[i]||'');}
  spells.value=values;options.value=r.data;
 }catch(e){if(e.name!=='AbortError')error.value=e.message;}finally{optionLoading.value=false;}
}
async function load(){
 controller?.abort();controller=new AbortController();loading.value=true;error.value='';
 try{const r=await request(`/feats/${props.featId}`,{signal:controller.signal});feat.value=r.data;
  const chosen=props.entry?.choices.increases||[];firstAbility.value=chosen[0]?.ability||(r.data.rules.abilityIncrease?.choices.includes(activeCharacter.value?.spellcastingAbility)?activeCharacter.value.spellcastingAbility:r.data.rules.abilityIncrease?.choices[0]||'');secondAbility.value=chosen.length>1?chosen[1].ability:firstAbility.value;
  castingAbility.value=props.entry?.choices.castingAbility||(['int','wis','cha'].includes(activeCharacter.value?.spellcastingAbility)?activeCharacter.value.spellcastingAbility:'int');classId.value=props.entry?.choices.classId||'';repeatChoice.value=props.entry?.choices.repeatChoice||'';confirmed.value=!!props.entry;notes.value=props.entry?.notes||'';
  if(r.data.rules.magic)await loadOptions(true);
 }catch(e){if(e.name!=='AbortError')error.value=e.message;}finally{loading.value=false;}
}
async function save(){
 if(!canChoose.value||busy.value||optionLoading.value)return;
 const id=activeCharacter.value.id;busy.value=true;error.value='';
 const body={featId:props.featId,increases:increases.value,spellIds:Object.values(spells.value).flat().map(Number),confirmPrerequisites:confirmed.value,notes:notes.value,repeatChoice:repeatChoice.value,...(feat.value.rules.magic?{castingAbility:castingAbility.value,...(classId.value?{classId:Number(classId.value)}:{})}:{})};
 try{await request(`/characters/${id}/feats${props.entry?'/'+props.entry.id:''}`,{method:props.entry?'PUT':'POST',body});await refreshCharacters();notify('Talento salvo. Bônus e magias disponíveis foram atualizados.');emit('saved');}
 catch(e){error.value=e.message;}finally{busy.value=false;}
}
onMounted(()=>{dialog.value.showModal();load();});onBeforeUnmount(()=>controller?.abort());
</script>
<template><dialog ref="dialog" class="spell-dialog" aria-labelledby="feat-title" @cancel="busy&&$event.preventDefault()" @close="emit('close')"><div class="panel-header"><span>Detalhes do talento</span><button class="icon-button" aria-label="Fechar talento" :disabled="busy" autofocus @click="dialog.close()"><X :size="20"/></button></div>
<div class="panel-body"><p v-if="loading" class="hint" role="status">Carregando talento…</p><template v-if="feat"><div class="tags"><span class="tag">{{featCategory(feat.category)}}</span><span v-if="feat.minLevel" class="tag">Nível {{feat.minLevel}}+</span><span v-if="feat.rules.repeat" class="tag">Repetível</span></div><h2 id="feat-title" class="spell-title">{{feat.name}}</h2><p class="hint">{{feat.source}} · página {{feat.sourcePage}}</p><p v-if="feat.prerequisites"><strong>Pré-requisitos:</strong> {{feat.prerequisites}}</p><PowerDescription :text="feat.description"/>
<section class="feat-automation"><h3>O que será aplicado</h3><p v-if="feat.rules.abilityIncrease">O aumento escolhido entra no cálculo do atributo de conjuração, da CD e do ataque mágico quando esse atributo está configurado.</p><p v-if="feat.rules.magic">As magias concedidas ficam disponíveis nas preparadas. Usos gratuitos compatíveis são controlados ao conjurar.</p><p v-if="feat.rules.spellRecall">Ao usar espaços do 1º ao 4º círculo, o sistema joga 1d4 e preserva o espaço quando o resultado coincide com o círculo. O resultado aparece após a conjuração.</p><p v-if="feat.rules.concentrationAdvantage">A Vantagem para manter Concentração aparece junto à magia em concentração.</p><p class="hint">Benefícios de combate, perícias, equipamentos e outras informações ausentes da ficha ficam descritos acima para aplicação na mesa.</p></section>
<form autocomplete="off" v-if="activeCharacter" class="feat-form" @submit.prevent="save"><h3>{{entry?'Editar escolhas':'Adicionar a '+activeCharacter.name}}</h3><p v-if="!canChoose" class="alert">Este talento exige nível {{feat.minLevel}}. O personagem está no nível {{activeCharacter.level}}.</p>
<template v-if="feat.rules.abilityIncrease"><label>Atributo que recebe +1<select autocomplete="off" aria-label="Atributo do talento" v-model="firstAbility" :disabled="busy||!canChoose" required><option v-for="a in abilityOptions" :key="a.id" :value="a.id">{{a.name}}</option></select></label><label v-if="feat.rules.abilityIncrease.points===2">Segundo aumento de +1<select autocomplete="off" aria-label="Segundo atributo do talento" v-model="secondAbility" :disabled="busy||!canChoose" required><option v-for="a in abilityOptions" :key="a.id" :value="a.id">{{a.name}}{{a.id===firstAbility?' (total de +2)':''}}</option></select></label><p class="hint">Limite do talento: {{feat.rules.abilityIncrease.max}}. O valor-base salvo do personagem permanece disponível.</p><p v-if="preview" class="feat-preview" aria-live="polite">Após salvar: CD {{preview.spellSaveDc}} · Ataque {{signed(preview.spellAttackBonus)}} · {{abilityName(preview.spellcastingAbility)}} {{signed(preview.spellcastingModifier)}}</p></template>
<label v-if="feat.rules.repeatChoices">Escolha do talento<select autocomplete="off" aria-label="Escolha do talento" v-model="repeatChoice" required :disabled="busy||!canChoose"><option value="" disabled>Selecione</option><option v-for="choice in feat.rules.repeatChoices" :key="choice" :value="choice">{{choice}}</option></select></label>
<template v-if="feat.rules.magic"><label v-if="options?.classes.length">Lista de magias<select autocomplete="off" aria-label="Lista de magias do talento" v-model="classId" @change="loadOptions(false)" :disabled="busy||optionLoading||!canChoose" required><option v-for="cl in options.classes" :key="cl.id" :value="cl.id">{{cl.name}}</option></select></label><label v-if="feat.rules.magic.castingChoices">Atributo para as magias<select autocomplete="off" aria-label="Atributo das magias do talento" v-model="castingAbility" required :disabled="busy||!canChoose"><option v-for="id in feat.rules.magic.castingChoices" :key="id" :value="id">{{abilityName(id)}}</option></select></label>
<p v-if="optionLoading" class="hint" role="status">Carregando escolhas de magia…</p><p v-if="options?.fixed.length" class="hint">Concedidas automaticamente: {{options.fixed.map(s=>s.name).join(', ')}}.</p><template v-for="group in options?.groups||[]" :key="group.id"><label v-for="(_,i) in spells[group.id]" :key="i">{{group.level===0?'Truque':'Magia'}} {{i+1}}{{group.ritual?' (ritual)':''}}<select autocomplete="off" :aria-label="`${group.level===0?'Truque':'Magia'} do talento ${i+1}`" v-model="spells[group.id][i]" required :disabled="busy||optionLoading||!canChoose"><option value="" disabled>Escolha uma magia</option><option v-for="sp in group.spells" :key="sp.id" :value="sp.id">{{sp.name}}</option></select></label></template></template>
<label v-if="feat.rules.externalPrerequisites" class="checkbox-label"><input autocomplete="off" v-model="confirmed" type="checkbox" required :disabled="busy||!canChoose"/><span>Confirmo que o personagem atende aos demais pré-requisitos descritos acima. Confira no texto os requisitos que não são verificados automaticamente.</span></label><label>Escolhas e lembretes pessoais<textarea autocomplete="off" aria-label="Notas do talento" v-model="notes" maxlength="4000" rows="3" :disabled="busy" placeholder="Ex.: perícias, resistências e condições de uso escolhidas."/></label>
<p class="hint">Os aumentos são aplicados aos atributos com valor-base informado. As demais escolhas deste talento ficam na edição da ficha.</p><button class="button primary" :disabled="busy||optionLoading||!canChoose"><Check :size="17"/>{{busy?'Salvando…':entry?'Salvar escolhas':'Adicionar talento'}}</button></form><RouterLink v-else to="/personagens" class="button primary" @click="emit('close')">Criar personagem para escolher talentos</RouterLink></template><p v-if="error" class="alert" role="alert">{{error}} <button v-if="!busy" class="text-button" @click="load">Tentar novamente</button></p></div></dialog></template>
<style scoped>
.feat-description{white-space:pre-wrap;line-height:1.75;font-size:1rem;margin:24px 0;overflow-wrap:anywhere;max-width:75ch}.feat-automation{padding:18px 0;border-top:1px solid var(--border);border-bottom:1px solid var(--border);margin:24px 0}.feat-automation h3,.feat-form h3{font-size:1.05rem;margin:0 0 14px}.feat-automation p{line-height:1.6;margin:10px 0}.feat-form{display:grid;gap:16px}.feat-form label:not(.checkbox-label){display:grid;gap:7px}.feat-form>.button{justify-self:start}.feat-preview{padding:12px;background:var(--subtle);font-size:.9rem;line-height:1.6;margin:0}.feat-form .checkbox-label{align-items:flex-start;line-height:1.5}.feat-form textarea{resize:vertical;min-height:80px}
</style>
