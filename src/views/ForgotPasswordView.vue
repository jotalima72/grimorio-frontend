<script setup>
import {ref,computed,onBeforeUnmount} from 'vue';
import {KeyRound,ArrowLeft,Mail} from '@lucide/vue';
import {request} from '../lib/api';
const email=ref(''),busy=ref(false),error=ref(''),message=ref(''),remaining=ref(0);let timer;
const disabled=computed(()=>busy.value||remaining.value>0);
async function submit(){if(disabled.value)return;busy.value=true;error.value='';message.value='';try{const r=await request('/auth/password-reset/request',{method:'POST',body:{email:email.value}});message.value=r.data.message;remaining.value=60;clearInterval(timer);timer=setInterval(()=>{remaining.value=Math.max(0,remaining.value-1);if(!remaining.value)clearInterval(timer);},1000);}catch(e){error.value=e.message;}finally{busy.value=false;}}
onBeforeUnmount(()=>clearInterval(timer));
</script>
<template><div class="recovery-page"><section class="auth-form recovery-form" aria-labelledby="recover-title"><KeyRound :size="28" class="recovery-icon"/><h1 id="recover-title">Recuperar senha</h1><p class="recovery-description">Informe o e-mail da sua conta. Enviaremos um link temporário para você criar uma nova senha.</p><form autocomplete="off" @submit.prevent="submit"><label>E-mail da conta<input v-model="email" aria-label="E-mail da conta" type="email" autocomplete="email" required maxlength="254" :disabled="busy" placeholder="voce@exemplo.com" @input="message=''"/></label><p v-if="message" class="recovery-success" role="status">{{message}}</p><p v-if="error" class="alert" role="alert">{{error}}</p><button type="submit" class="button primary full" :disabled="disabled"><Mail :size="18"/>{{busy?'Enviando…':remaining>0?`Enviar novamente em ${remaining}s`:'Enviar link de recuperação'}}</button></form><RouterLink to="/entrar" class="recovery-back"><ArrowLeft :size="16"/>Voltar para entrar</RouterLink></section></div></template>
<style scoped>
.recovery-page{max-width:540px;margin:56px auto;padding:0 20px}.recovery-form>h1{font-size:1.8rem;line-height:1.3;margin:18px 0 14px}.recovery-icon{color:var(--green)}.recovery-description{color:var(--muted);font-size:.94rem;line-height:1.75;margin:0 0 24px}.recovery-form label{font-size:.88rem;gap:8px}.recovery-success{padding:14px;border:1px solid var(--border);border-radius:7px;background:var(--subtle);font-size:.9rem;line-height:1.75}.recovery-back{display:inline-flex;align-items:center;gap:7px;font-size:.85rem;color:var(--muted);margin-top:24px}.recovery-form .button{white-space:normal;text-align:center;line-height:1.5}@media(max-width:600px){.recovery-page{margin:28px auto}.recovery-form>h1{font-size:1.6rem}}
</style>
