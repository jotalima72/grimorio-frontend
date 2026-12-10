<script setup>
import CharacterSelections from '../components/CharacterSelections.vue';
import {ref,watch,onBeforeUnmount} from 'vue';
import {Pencil,Users} from '@lucide/vue';
import {request} from '../lib/api';
import {state,activeCharacter} from '../lib/store';
import {signed} from '../lib/character-magic';
import {toSquares,distanceNumber} from '../lib/distance';
import CharacterCombat from '../components/CharacterCombat.vue';
import CharacterFeats from '../components/CharacterFeats.vue';
import SpeciesFeatures from '../components/SpeciesFeatures.vue';
import SubclassLibrary from '../components/SubclassLibrary.vue';
import SpellPanel from '../components/SpellPanel.vue';
const sheet=ref(null),loading=ref(false),error=ref(''),selectedSpell=ref(null),meters=ref(9);
let controller,epoch=0;
const format=n=>n===null||n===undefined?'—':signed(n);
async function load(){controller?.abort();controller=new AbortController();const current=++epoch;sheet.value=null;error.value='';selectedSpell.value=null;loading.value=!!state.activeId;if(!state.activeId)return;try{const r=await request(`/characters/${state.activeId}/sheet`,{signal:controller.signal});if(current===epoch)sheet.value=r.data;}catch(e){if(current===epoch&&e.name!=='AbortError')error.value=e.message;}finally{if(current===epoch)loading.value=false;}}
watch(()=>state.activeId,load,{immediate:true});onBeforeUnmount(()=>{epoch++;controller?.abort();});
</script>
<template>
 <div v-if="!activeCharacter" class="empty-state"><Users :size="40"/><h1>Ficha do personagem</h1><p>Escolha um personagem para abrir sua ficha de jogo.</p><RouterLink class="button primary" to="/personagens">Criar personagem</RouterLink></div>
 <p v-if="error" class="alert" role="alert">{{error}} <button class="text-button" @click="load">Tentar novamente</button></p>
 <div v-if="loading" class="skeleton-stack" aria-label="Carregando ficha" aria-busy="true"><div class="skeleton title"/><div v-for="n in 5" :key="n" class="skeleton row"/></div>
 <template v-if="sheet&&!loading">
  <header class="sheet-heading"><div><h1>{{activeCharacter.name}}</h1><p>{{activeCharacter.class}}{{activeCharacter.subclassName?' · '+activeCharacter.subclassName:''}} · Nível {{activeCharacter.level}}<template v-if="sheet.species"> · {{sheet.species.name}}</template></p></div><RouterLink class="button" to="/ficha/editar"><Pencil :size="17"/>Editar ficha</RouterLink></header>
  <CharacterCombat :initial-sheet="sheet"/>

  <section class="presentation-attributes" aria-labelledby="attributes-title"><div class="section-heading"><h2 id="attributes-title">Atributos e perícias</h2><span class="hint">Bônus prontos para a mesa</span></div><div class="attribute-columns"><article v-for="a in sheet.abilities" :key="a.id" class="attribute-block"><header><div><h3>{{a.name}}</h3><span class="ability-value">{{a.effective===null?'Não configurado':`Valor ${a.effective}`}}</span></div><strong class="attribute-modifier">{{format(a.modifier)}}</strong></header><div class="attribute-save"><span>Salvaguarda<span v-if="a.proficient" class="sr-only"> proficiente</span></span><strong>{{format(a.modifier===null?null:a.modifier+(a.proficient?sheet.character.proficiencyBonus:0))}}</strong></div><ul class="attribute-skills" :aria-label="`Perícias de ${a.name}`"><li v-for="skill in sheet.skills.filter(s=>s.ability===a.id)" :key="skill.id"><span>{{skill.name}}</span><strong>{{format(skill.bonus)}}</strong></li></ul><p v-if="!sheet.skills.some(s=>s.ability===a.id)" class="hint no-skills">Nenhuma perícia associada.</p></article></div></section>
  <CharacterSelections :character="activeCharacter" @spell="selectedSpell=$event"/>
  <section class="sheet-powers" aria-label="Talentos e características"><CharacterFeats v-if="activeCharacter.hasFeats" :character="activeCharacter" edit-in-sheet @spell="selectedSpell=$event"/><div v-else class="no-feats"><h2>Talentos</h2><p class="hint">Nenhum talento vinculado a este personagem.</p><RouterLink class="text-button" to="/ficha/editar">Adicionar talentos</RouterLink></div><SubclassLibrary :character="activeCharacter" @spell="selectedSpell=$event"/><SpeciesFeatures :character="activeCharacter" @spell="selectedSpell=$event"/></section>
  <section class="sheet-references"><details v-if="sheet.notes"><summary>Anotações do personagem</summary><p class="reference-text">{{sheet.notes}}</p></details><div class="distance-converter"><label for="distance-meters">Converter distância</label><div><input id="distance-meters" aria-label="Distância em metros" type="number" min="0" step="any" v-model.number="meters"/><span>m</span><span aria-hidden="true">=</span><output for="distance-meters">{{meters===''||meters<0?'—':distanceNumber(toSquares(meters))}} q</output></div><p class="hint">1 quadrado = 1,5 metro.</p></div></section>
 </template>

 <SpellPanel v-if="selectedSpell" :id="selectedSpell" hide-preparation @close="selectedSpell=null"/>
</template>
<style scoped>
.sheet-heading{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:28px}
.sheet-heading p{color:var(--muted);margin-top:10px;font-size:.9rem}
.sheet-heading .button{flex-shrink:0}
.presentation-attributes{margin-bottom:32px}
.section-heading{gap:12px;flex-wrap:wrap}
.attribute-columns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px 28px}
.attribute-block{min-width:0;border-top:2px solid var(--green);padding-top:12px}
.attribute-block>header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:16px}
.attribute-block h3{font-size:1rem}
.ability-value{display:block;font-size:.76rem;color:var(--muted);margin-top:4px}
.attribute-modifier{font-size:1.9rem;line-height:1.2;color:var(--green);font-variant-numeric:tabular-nums}
.attribute-save{display:flex;align-items:center;justify-content:space-between;font-size:.8rem;color:var(--muted);padding-bottom:10px;border-bottom:1px solid var(--border)}
.attribute-save strong{color:var(--ink);font-size:.9rem}
.attribute-skills{list-style:none;margin:0;padding:0}
.attribute-skills li{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--border);font-size:.87rem}
.attribute-skills strong{color:var(--green);font-variant-numeric:tabular-nums}
.no-skills{padding-top:12px;font-size:.78rem}
.no-feats{display:grid;gap:12px;margin-bottom:24px;padding-top:20px;border-top:1px solid var(--border)}
.no-feats h2{font-size:1.1rem}
.no-feats .text-button{justify-self:start}
.sheet-references{display:grid;gap:20px}
.sheet-references details{padding:16px 0;border-top:1px solid var(--border)}
.sheet-references summary{color:var(--green);font-weight:600;cursor:pointer}
.reference-text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.75;font-size:.94rem;max-width:75ch;margin:18px 0}
.distance-converter{display:grid;gap:10px;max-width:320px;margin-top:10px}
.distance-converter>div{display:flex;align-items:center;gap:12px;font-size:.9rem}
.distance-converter input{width:110px}
.distance-converter output{white-space:nowrap;font-weight:650;color:var(--green)}
@media(min-width:1600px){.attribute-columns{grid-template-columns:repeat(6,minmax(0,1fr));gap:20px}
}
@media(max-width:1000px){.attribute-columns{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:600px){.sheet-heading{align-items:flex-start;flex-direction:column;gap:15px}
.sheet-heading h1{font-size:1.8rem}
.attribute-columns{gap:22px 18px}
.attribute-block h3{font-size:.88rem}
.attribute-modifier{font-size:1.55rem}
.attribute-skills li{font-size:.78rem;gap:6px}
.attribute-save{font-size:.72rem;gap:5px}
.sheet-heading p{line-height:1.7}
}
</style>
