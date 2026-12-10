<script setup>
import {computed} from 'vue';
import {powerSections} from '../lib/power-sections';
const props=defineProps({text:{type:String,default:''},flat:Boolean});
const content=computed(()=>powerSections(props.text));
</script>
<template><div class="power-description"><p v-if="content.intro" class="power-text">{{content.intro}}</p><div v-if="content.sections.length" class="power-abilities"><component :is="flat?'section':'details'" v-for="(ability,index) in content.sections" :key="index" class="power-ability"><component :is="flat?'h4':'summary'">{{ability.name}}</component><p class="power-text">{{ability.text}}</p><slot name="ability" :ability="ability"/></component></div></div></template>
<style scoped>
.power-description{margin:14px 0}.power-text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.75;font-size:.96rem;max-width:75ch;margin:12px 0}.power-abilities{display:grid;gap:6px}.power-ability{padding:10px 0}.power-ability>summary{cursor:pointer;font-weight:600;color:var(--green);line-height:1.6}.power-ability[open]{padding-bottom:14px}
.power-ability>h4{font-size:.98rem;font-weight:600;color:var(--green);line-height:1.6}
</style>
