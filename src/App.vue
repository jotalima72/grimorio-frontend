<script setup>
import { watch, onBeforeUnmount, ref, nextTick } from "vue";
import {
  BookOpen,
  LogOut,
  Users,
  ScrollText,
  Plus,
  Sun,
  Shield,
  Moon,
} from "@lucide/vue";
import { useRouter } from "vue-router";
import { state, activeCharacter, chooseCharacter, logout, restore, useAnotherAccount } from "./lib/store";
import { theme, toggleTheme } from './lib/theme';
let noticeTimer;
watch(
  () => state.notice,
  () => {
    clearTimeout(noticeTimer);
    if (state.notice) noticeTimer = setTimeout(() => (state.notice = ""), 7000);
  },
);
onBeforeUnmount(() => clearTimeout(noticeTimer));
const router = useRouter();
const navigation = ref(null);
watch(()=>router.currentRoute.value.path,path=>{document.documentElement.dataset.workspace=path.startsWith('/ficha')?'sheet':'spells';},{immediate:true});
watch([() => router.currentRoute.value.path, () => state.ready, () => state.user], async () => {
  await nextTick();
  const nav = navigation.value;
  const current = nav?.querySelector('[aria-current="page"], .current');
  if (!current || nav.scrollWidth <= nav.clientWidth) return;
  const bounds = nav.getBoundingClientRect(), active = current.getBoundingClientRect();
  if (active.left < bounds.left) nav.scrollLeft += active.left - bounds.left;
  else if (active.right > bounds.right) nav.scrollLeft += active.right - bounds.right;
}, { immediate: true });
async function leave() {
  try{await logout();router.replace("/entrar");}catch(e){state.error="Não foi possível encerrar a sessão no servidor. Tente sair novamente. "+e.message;}
}
</script>
<template>
  <a class="skip-link" href="#main">Ir ao conteúdo</a>
  <header class="app-header">
    <RouterLink to="/" class="brand"
      ><BookOpen :size="23" /><span>Grimório</span></RouterLink
    ><span class="brand-caption">Seu livro de magias, à mão.</span>
    <div class="header-actions">
      <button class="icon-button theme-toggle" :aria-label="theme==='dark'?'Ativar tema claro':'Ativar tema escuro'" :title="theme==='dark'?'Ativar tema claro':'Ativar tema escuro'" :aria-pressed="theme==='dark'" @click="toggleTheme"><Sun v-if="theme==='dark'" :size="19"/><Moon v-else :size="19"/></button>
    <div v-if="state.ready&&state.user" class="account">
      <span>{{ state.user.name }}</span
      ><button
        class="icon-button"
        aria-label="Sair da conta"
        title="Sair"
        @click="leave"
      >
        <LogOut :size="18" />
      </button>
    </div>
    </div>
  </header>
  <main v-if="!state.ready&&!$route.meta.authStandalone" id="main" class="empty-state" tabindex="-1" aria-busy="true">
    <BookOpen :size="38" :stroke-width="1.3"/>
    <h1>Reconectando ao seu grimório</h1>
    <p role="status">{{state.restoreAttempt>1?'O servidor ainda está iniciando ou sem conexão. Tentaremos novamente automaticamente.':'Estamos conectando ao servidor para verificar sua sessão. Isso pode levar alguns instantes.'}}</p>
    <p>Sua sessão será mantida enquanto aguardamos.</p>
    <p v-if="state.restoreError" class="alert" role="alert">{{state.restoreError}}</p>
    <button v-if="!state.restoring" class="button primary" @click="restore()">Tentar novamente</button>
    <button class="text-button" @click="useAnotherAccount">Entrar com outra conta</button>
  </main>
  <template v-else-if="state.user&&!$route.meta.authStandalone">
    <div class="app-layout">
      <aside class="navigation">
        <label class="select-label" for="active-character"
          >Personagem em jogo</label
        ><select
          id="active-character"
          :value="state.activeId || ''"
          @change="chooseCharacter($event.target.value)"
        >
          <option value="" disabled>Escolha um personagem</option>
          <option v-for="c in state.characters" :key="c.id" :value="c.id">
            {{ c.name }}
          </option>
        </select>
        <div v-if="activeCharacter" class="character-meta">
          {{ activeCharacter.class }} · Nível {{ activeCharacter.level }}
        </div>
        <nav ref="navigation" aria-label="Navegação principal">
          <RouterLink to="/" exact-active-class="current" :class="{current:['/preparar','/talentos'].includes($route.path)}"><ScrollText :size="18"/>Grimório</RouterLink>
          <RouterLink to="/ficha" active-class="current" :class="{current:$route.path.startsWith('/ficha')}"><Shield :size="18"/>Ficha do personagem</RouterLink>
          <RouterLink to="/personagens" active-class="current"><Users :size="18"/>Personagens</RouterLink>
          <RouterLink to="/compendios" active-class="current"><BookOpen :size="18"/>Classes e compêndios</RouterLink>
        </nav>
        <RouterLink class="sidebar-new" to="/magias/nova"
          ><Plus :size="18" />Nova magia homebrew</RouterLink
        >
        <p class="sidebar-note">
          Cada personagem tem seu próprio repertório. A seleção fica salva na
          sua conta.
        </p>
      </aside>
      <main id="main" class="main-content" tabindex="-1">
        <p v-if="state.reconnecting" class="info-banner" role="status">Reconectando ao servidor… Sua sessão continua ativa. Aguarde enquanto tentamos novamente.</p>
        <div v-if="state.error" class="alert" role="alert">
          {{ state.error }}
          <button class="text-button" @click="state.error = ''">Fechar</button>
        </div>
        <RouterView :key="$route.path" />
      </main>
    </div>
  </template>
  <main v-else id="main" tabindex="-1"><RouterView /></main>
  <div v-if="state.notice" class="toast" role="status">
    <span>{{ state.notice }}</span
    ><button
      class="text-button"
      aria-label="Fechar notificação"
      @click="state.notice = ''"
    >
      Fechar
    </button>
  </div>
</template>
