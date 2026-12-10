<script setup>
import {ref,computed,watchPostEffect} from 'vue';
import {integerDraft} from '../lib/integer-input';
const props=defineProps({modelValue:[Number,String],digits:{type:Number,required:true},min:[Number,String],max:[Number,String]});
const emit=defineEmits(['update:modelValue']);
const input=ref(null),signed=computed(()=>Number(props.min)<0);
const limits=()=>({digits:props.digits,min:props.min,max:props.max});
function edit(event){const el=event.target,result=integerDraft(el.value,limits());if(!result.accepted){el.value=String(props.modelValue??'');return;}el.setCustomValidity(result.error);emit('update:modelValue',result.value);}
function paste(event){const el=event.target,text=event.clipboardData?.getData('text');if(text===undefined)return;const candidate=el.value.slice(0,el.selectionStart??0)+text+el.value.slice(el.selectionEnd??el.value.length);if(!integerDraft(candidate,limits()).accepted)event.preventDefault();}
watchPostEffect(()=>{if(input.value){const result=integerDraft(String(props.modelValue??''),limits());input.value.setCustomValidity(result.accepted?result.error:'Informe um número inteiro dentro do limite.');}});
</script>
<template><input ref="input" type="text" :inputmode="signed?'text':'numeric'" autocomplete="off" :value="modelValue" :maxlength="digits+(signed?1:0)" :pattern="`${signed?'-?':''}[0-9]{1,${digits}}`" @input="edit" @paste="paste"/></template>
