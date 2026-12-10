<script setup>
import {ref,watch,onBeforeUnmount} from 'vue';
import {request} from '../lib/api';
import {castingAbilities} from '../lib/character-magic';
const emit=defineEmits(['ready']);
const props=defineProps({character:Object,editInSheet:Boolean});const feats=ref([]),error=ref('');let epoch=0,controller;
const abilityName=id=>castingAbilities.find(a=>a.id===id)?.name||id;
async function load(){controller?.abort();controller=new AbortController();const current=++epoch;error.value='';try{const r=await request(`/characters/${props.character.id}/feats`,{signal:controller.signal});if(current===epoch)feats.value=r.data.filter(f=>f.active);}catch(e){if(current===epoch&&e.name!=='AbortError')error.value=e.message;}finally{if(current===epoch)emit('ready');}}
watch(()=>[props.character.id,props.character.level],load,{immediate:true});onBeforeUnmount(()=>{epoch++;controller?.abort();});
</script>
<template><details class="character-feats"><summary>Talentos do personagem <span>{{feats.length}}</span></summary><p v-if="error" class="alert">{{error}} <button class="text-button" @click="load">Tentar novamente</button></p><ul><li v-for="feat in feats" :key="feat.id"><strong>{{feat.name}}</strong><span v-if="feat.choices.increases.length">{{feat.choices.increases.map(a=>`+${a.amount} ${abilityName(a.ability)}`).join(' · ')}}</span><p v-if="feat.notes">{{feat.notes}}</p></li></ul><RouterLink class="text-button" :to="editInSheet?'/ficha/editar':'/talentos'">{{editInSheet?'Editar talentos na ficha':'Consultar efeitos e gerenciar talentos'}}</RouterLink></details></template>
<style scoped>
.character-feats{margin:0 0 24px;border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:15px 0}.character-feats>summary{cursor:pointer;font-size:1rem;font-weight:600}.character-feats>summary>span{font-size:.85rem;color:var(--muted);margin-left:8px}.character-feats ul{padding-left:20px}.character-feats li{margin:12px 0;font-size:.9rem}.character-feats li>span{display:block;color:var(--muted);font-size:.85rem;margin-top:3px}.character-feats li p{white-space:pre-wrap;margin:5px 0;font-size:.85rem}
</style>
