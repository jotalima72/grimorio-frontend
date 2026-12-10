<script setup>
import CharacterMagicSummary from "../components/CharacterMagicSummary.vue";
import { castingAbilities, magicPreview } from "../lib/character-magic";
import { ref, computed, watch, onBeforeUnmount } from "vue";
import SlotTotalsFields from "../components/SlotTotalsFields.vue";
import { Users, Plus, Pencil, Trash2, ArrowRight, X } from "@lucide/vue";
import { request } from "../lib/api";
import {
  state,
  refreshCharacters,
  chooseCharacter,
  notify,
} from "../lib/store";
const editing = ref(false),
  editId = ref(null),
  form = ref({
    name: "",
    classId: "",
    level: 1,
    spellcastingAbility: "",
    spellcastingScore: "",
    subclassId: "",
    subclassVariant: "",
    clearPrepared: false,
  }),
  error = ref(""),
  busy = ref(false),
  deleteId = ref(null);
const slotTotals = ref(Array(9).fill(0)),
  slotsReady = ref(false),
  slotsLoading = ref(false);
let editSequence = 0,
  slotController;
const editingFeatBonuses=ref([]);
const subclasses=ref([]),subclassLoading=ref(false),subclassError=ref('');let subController,subSequence=0;
const selectedSubclass=computed(()=>subclasses.value.find(s=>s.id===Number(form.value.subclassId)));
const subclassVariants=computed(()=>selectedSubclass.value?.variants.filter(v=>(v.minLevel??3)<=Number(form.value.level))||[]);
async function loadSubclasses(){
 subController?.abort();subController=new AbortController();const seq=++subSequence;subclassLoading.value=true;subclassError.value='';subclasses.value=[];
 try{const r=await request(`/classes/${form.value.classId}/subclasses`,{signal:subController.signal});if(seq===subSequence){subclasses.value=r.data;if(!r.data.some(s=>s.id===Number(form.value.subclassId))){form.value.subclassId='';form.value.subclassVariant='';}}}
 catch(e){if(seq===subSequence&&e.name!=='AbortError')subclassError.value=e.message;}
 finally{if(seq===subSequence)subclassLoading.value=false;}
}
watch(()=>form.value.classId,()=>{if(editing.value)loadSubclasses();});
watch(()=>form.value.level,level=>{if(Number(level)<3){form.value.subclassId='';form.value.subclassVariant='';}else if(selectedSubclass.value?.variants.some(v=>v.id===form.value.subclassVariant&&(v.minLevel??3)>Number(level)))form.value.subclassVariant='';});
watch(()=>form.value.subclassId,()=>{if(!subclassLoading.value&&subclasses.value.length&&!selectedSubclass.value?.variants.some(v=>v.id===form.value.subclassVariant))form.value.subclassVariant='';});
async function edit(c) {
  if (busy.value) return;
  error.value = "";
  editId.value = c?.id || null;
  editingFeatBonuses.value=c?.featBonuses||[];
  form.value = {
    name: c?.name || "",
    classId: c?.classId || state.classes[0]?.id || "",
    level: c?.level || 1,
    spellcastingAbility: c?.spellcastingAbility || "",
    spellcastingScore: c?.spellcastingScore ?? "",
    subclassId: c?.subclassId || "",
    subclassVariant: c?.subclassVariant || "",
    clearPrepared: false,
  };
  editing.value = true;
  loadSubclasses();
  deleteId.value = null;
  slotTotals.value = Array(9).fill(0);
  slotsReady.value = !c;
  slotsLoading.value = !!c;
  const seq = ++editSequence;
  slotController?.abort();
  slotController = new AbortController();
  if (c) {
    try {
      const response = await request(`/characters/${c.id}/spell-slots`, {
        signal: slotController.signal,
      });
      if (seq === editSequence) {
        slotTotals.value = response.data.map((row) => row.total);
        slotsReady.value = true;
      }
    } catch (e) {
      if (seq === editSequence && e.name !== "AbortError")
        error.value = e.message;
    } finally {
      if (seq === editSequence) slotsLoading.value = false;
    }
  }
}
const preview = computed(() => magicPreview({...form.value,featBonuses:editingFeatBonuses.value}));
async function save() {
  if (busy.value || !slotsReady.value || subclassLoading.value || subclassError.value) return;
  busy.value = true;
  error.value = "";
  let characterSaved = false;
  const creating = !editId.value;
  try {
    const response = await request(
      editId.value ? `/characters/${editId.value}` : "/characters",
      {
        method: editId.value ? "PATCH" : "POST",
        body: {
          name: form.value.name,
          classId: Number(form.value.classId),
          level: Number(form.value.level),
          subclassId: form.value.subclassId?Number(form.value.subclassId):null,
          subclassVariant: form.value.subclassVariant||null,
          spellcastingAbility: form.value.spellcastingAbility || null,
          spellcastingScore: form.value.spellcastingAbility
            ? Number(form.value.spellcastingScore)
            : null,
          ...(editId.value ? { clearPrepared: form.value.clearPrepared } : {}),
        },
      },
    );
    editId.value = response.data.id;
    characterSaved = true;
    await request(`/characters/${editId.value}/spell-slots`, {
      method: "PUT",
      body: {
        slots: slotTotals.value.map((total, index) => ({
          level: index + 1,
          total: Number(total),
        })),
      },
    });
    await refreshCharacters();
    chooseCharacter(response.data.id);
    editing.value = false;
    notify(
      creating
        ? "Personagem criado com seus espaços de magia."
        : "Personagem e espaços atualizados.",
    );
  } catch (e) {
    error.value = characterSaved
      ? `Os dados do personagem foram salvos, mas não foi possível concluir os espaços: ${e.message} Ajuste e salve novamente.`
      : e.message;
    if (characterSaved) await refreshCharacters().catch(() => {});
  } finally {
    busy.value = false;
  }
}
function cancel() {
  if (busy.value) return;
  editSequence++;
  slotController?.abort();
  editing.value = false;
}
onBeforeUnmount(() => {
  editSequence++;
  slotController?.abort();
  subSequence++;subController?.abort();
});
async function remove(id) {
  busy.value = true;
  error.value = "";
  try {
    await request(`/characters/${id}`, { method: "DELETE" });
    await refreshCharacters();
    deleteId.value = null;
    notify("Personagem excluído.");
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="breadcrumb">Sua mesa de jogo</p>
      <h1>Personagens</h1>
      <p class="page-description">
        Um repertório independente para cada aventura.
      </p>
    </div>
    <button class="button primary" @click="edit(null)">
      <Plus :size="17" />Novo personagem
    </button>
  </div>
  <section v-if="editing" class="form-section">
    <div class="section-heading">
      <h2>{{ editId ? "Editar personagem" : "Novo personagem" }}</h2>
      <button
        class="icon-button"
        aria-label="Cancelar edição"
        @click="cancel"
        :disabled="busy"
      >
        <X :size="18" />
      </button>
    </div>
    <form autocomplete="off" @submit.prevent="save">
      <div class="form-grid">
        <label class="span-two"
          >Nome<input autocomplete="off"
            :disabled="busy"
            v-model="form.name"
            required
            maxlength="200"
            placeholder="Como seu personagem se chama?" /></label
        ><label
          >Classe<select autocomplete="off"
            :disabled="busy"
            aria-label="Classe"
            v-model="form.classId"
            required
          >
            <option v-for="c in state.classes" :key="c.id" :value="c.id">
              {{ c.name }} · {{ c.source }}
            </option>
          </select></label
        ><label
          >Nível<input autocomplete="off"
            :disabled="busy"
            v-model="form.level"
            type="number"
            min="1"
            max="20"
            required
        /></label>
      </div>
      <section class="character-magic"><h3>Subclasse</h3><p class="hint">Escolha uma subclasse das fontes cadastradas a partir do nível 3. Os poderes e as magias dela ficam vinculados ao personagem automaticamente.</p><p v-if="subclassLoading" class="hint" role="status">Carregando subclasses…</p><p v-if="subclassError" class="alert">{{subclassError}} <button type="button" class="text-button" @click="loadSubclasses">Tentar novamente</button></p><label>Subclasse<select autocomplete="off" aria-label="Subclasse" v-model="form.subclassId" :disabled="busy||subclassLoading||Number(form.level)<3"><option value="">Sem subclasse</option><option v-for="sub in subclasses" :key="sub.id" :value="sub.id">{{sub.name}}</option></select></label><p v-if="selectedSubclass" class="hint">Fonte: {{selectedSubclass.source}} · página {{selectedSubclass.sourcePage}}</p><label v-if="subclassVariants.length">Opção da subclasse<select autocomplete="off" aria-label="Opção da subclasse" v-model="form.subclassVariant" :disabled="busy" required><option value="" disabled>Escolha uma opção</option><option v-for="variant in subclassVariants" :key="variant.id" :value="variant.id">{{variant.name}}</option></select></label><p v-if="Number(form.level)<3" class="hint">A subclasse fica disponível no nível 3.</p><p v-if="!subclassLoading&&!subclasses.length&&!subclassError" class="hint">Esta classe não tem subclasses cadastradas nas fontes disponíveis.</p></section>
      <label v-if="editId" class="checkbox-label"
        ><input autocomplete="off"
          :disabled="busy"
          v-model="form.clearPrepared"
          type="checkbox"
        />Ao trocar a classe, limpar a lista de magias preparadas.</label
      >
      <section class="character-magic">
        <h3>Conjuração</h3>
        <div class="form-grid">
          <label
            >Atributo de conjuração<select autocomplete="off"
              aria-label="Atributo de conjuração"
              v-model="form.spellcastingAbility"
              :disabled="busy"
            >
              <option value="">Ainda não definido</option>
              <option
                v-for="ability in castingAbilities"
                :key="ability.id"
                :value="ability.id"
              >
                {{ ability.name }}
              </option>
            </select></label
          ><label v-if="form.spellcastingAbility"
            >Valor do atributo<input autocomplete="off"
              v-model="form.spellcastingScore"
              :disabled="busy"
              type="number"
              min="1"
              max="30"
              required
              placeholder="Ex.: 16"
          /></label>
        </div>
        <p class="hint">
          Informe o valor-base do atributo, sem somar os talentos cadastrados. Os aumentos dos talentos são aplicados automaticamente. A proficiência acompanha o nível. CD = 8 + proficiência + modificador
          do atributo. Ataque mágico = proficiência + modificador.
        </p>
        <CharacterMagicSummary v-if="preview" :character="preview" />
      </section>
      <section class="character-slots">
        <h3>Espaços de magia</h3>
        <p class="hint">
          Ajuste os totais da ficha por círculo. Use 0 nos círculos sem espaços.
          Os gastos atuais são preservados.
        </p>
        <p v-if="slotsLoading" class="hint" role="status">
          Carregando espaços…
        </p>
        <SlotTotalsFields
          v-else-if="slotsReady"
          v-model="slotTotals"
          :disabled="busy"
        />
        <p v-else class="alert">
          Não foi possível carregar os espaços. Cancele a edição e tente
          novamente antes de salvar.
        </p>
      </section>
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <div class="form-actions">
        <button class="button primary" :disabled="busy || !slotsReady || subclassLoading || !!subclassError">
          {{ busy ? "Salvando…" : "Salvar personagem" }}</button
        ><button type="button" class="button" @click="cancel" :disabled="busy">
          Cancelar
        </button>
      </div>
    </form>
  </section>
  <div v-if="!state.characters.length && !editing" class="empty-state">
    <Users :size="42" :stroke-width="1.3" />
    <h2>Quem vai viver esta aventura?</h2>
    <p>
      Crie um personagem para selecionar magias da sua classe e guardá-las na
      sua conta.
    </p>
    <button class="button primary" @click="edit(null)">
      Criar meu primeiro personagem<ArrowRight :size="17" />
    </button>
  </div>
  <div class="characters-list">
    <article v-for="c in state.characters" :key="c.id" class="character-item">
      <div class="character-avatar">{{ c.name.slice(0, 1).toUpperCase() }}</div>
      <div class="character-description">
        <h2>
          {{ c.name
          }}<span v-if="state.activeId === c.id" class="tag active-tag"
            >Em jogo</span
          >
        </h2>
        <p>
          {{ c.class }}{{c.subclassName?` · ${c.subclassName}`:''}} · Nível {{ c.level }} <span class="dot">·</span>
          {{ c.preparedCount }} magias preparadas
        </p>
      </div>
      <div class="character-actions"><RouterLink class="button" to="/ficha" @click="chooseCharacter(c.id)">Ficha</RouterLink>
        <RouterLink class="button" to="/" @click="chooseCharacter(c.id)"
          >Abrir grimório<ArrowRight :size="16" /></RouterLink
        ><button
          class="icon-button"
          :aria-label="`Editar ${c.name}`"
          @click="edit(c)"
        >
          <Pencil :size="17" /></button
        ><button
          class="icon-button"
          :aria-label="`Excluir ${c.name}`"
          @click="deleteId = c.id"
        >
          <Trash2 :size="17" />
        </button>
      </div>
      <div v-if="deleteId === c.id" class="delete-confirm">
        <p>
          Excluir {{ c.name }} e sua lista de magias preparadas? Essa ação não
          pode ser desfeita.
        </p>
        <button class="button danger" :disabled="busy" @click="remove(c.id)">
          Confirmar exclusão</button
        ><button class="button" @click="deleteId = null">Cancelar</button>
        <p v-if="error" role="alert">{{ error }}</p>
      </div>
    </article>
  </div>
</template>

<style scoped>
.character-magic,
.character-slots {
  display: flex;
  flex-direction: column;
  gap: 12px;
  border-top: 1px solid var(--border);
  padding-top: 20px;
}
</style>

<style scoped>
@media (max-width: 760px) {
  .character-description { min-width: 0; overflow-wrap: anywhere; }
  .character-actions { flex-wrap: wrap; justify-content: flex-start; }
  .character-actions > .button { margin-right: 0; max-width: 100%; white-space: normal; }
  .character-actions > .icon-button { flex-shrink: 0; min-width: 44px; min-height: 44px; }
  .delete-confirm { min-width: 0; overflow-wrap: anywhere; }
  .delete-confirm > .button { max-width: 100%; white-space: normal; }
}
</style>
