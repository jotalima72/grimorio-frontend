<script setup>
import FeatureChoices from './FeatureChoices.vue';
import PowerDescription from './PowerDescription.vue';
import { ref, watch, onBeforeUnmount, computed } from "vue";
import { request } from "../lib/api";
import { state } from "../lib/store";
import { ChevronRight } from "@lucide/vue";
const props = defineProps({ classId: Number, character: Object });
const emit = defineEmits(["spell", "ready", "changed"]);
const className = computed(() => props.character?.class || state.classes.find(c => c.id === props.classId)?.name || "Classe");
const baseFeatures = ref([]);
const baseVisible = computed(() =>
  baseFeatures.value.filter(
    (f) => showFuture.value || !props.character || f.unlocked,
  ),
);
const hasFuture = computed(() =>
  [...baseFeatures.value, ...(data.value?.features || [])].some(
    (f) => !f.unlocked,
  ),
);
const options = ref([]),
  selected = ref(""),
  data = ref(null),
  loading = ref(false),
  error = ref(""),
  showFuture = ref(false);
let controller,
  epoch = 0;
const features = computed(
  () =>
    data.value?.features.filter(
      (f) => showFuture.value || !props.character || f.unlocked,
    ) || [],
);
async function load() {
  controller?.abort();
  controller = new AbortController();
  const current = ++epoch;
  loading.value = true;
  error.value = "";
  data.value = null;
  baseFeatures.value = [];
  try {
    if (props.character) {
      const r = await request(`/characters/${props.character.id}/subclass`, {
        signal: controller.signal,
      });
      if (current === epoch) {
        data.value = r.data;
        baseFeatures.value = r.data.classFeatures || [];
      }
    } else {
      const [r, base] = await Promise.all([
        request(`/classes/${props.classId}/subclasses`, {
          signal: controller.signal,
        }),
        request(`/classes/${props.classId}/features`, {
          signal: controller.signal,
        }),
      ]);
      if (current === epoch) {
        options.value = r.data;
        baseFeatures.value = base.data;
        selected.value = "";
      }
    }
  } catch (e) {
    if (current === epoch && e.name !== "AbortError") error.value = e.message;
  } finally {
    if (current === epoch) {
      loading.value = false;
      emit("ready");
    }
  }
}
async function consult() {
  controller?.abort();
  controller = new AbortController();
  const current = ++epoch;
  data.value = null;
  if (!selected.value) return;
  loading.value = true;
  error.value = "";
  try {
    const r = await request(`/subclasses/${selected.value}`, {
      signal: controller.signal,
    });
    if (current === epoch) data.value = r.data;
  } catch (e) {
    if (current === epoch && e.name !== "AbortError") error.value = e.message;
  } finally {
    if (current === epoch) loading.value = false;
  }
}
watch(
  () => [
    props.classId,
    props.character?.id,
    props.character?.subclassId,
    props.character?.subclassVariant,
    props.character?.level,
  ],
  load,
  { immediate: true },
);
onBeforeUnmount(() => {
  epoch++;
  controller?.abort();
});
</script>
<template>
  <section
    v-if="
      character?.subclassId ||
      baseFeatures.length ||
      options.length ||
      loading ||
      error
    "
    class="subclass-library"
    aria-label="Poderes de classe e subclasse"
  >
    <div class="subclass-heading">
      <h2>
        {{
          character
            ? "Poderes de " + (character.subclassName || character.class)
            : "Subclasses e poderes de classe"
        }}
      </h2>
      <button
        v-if="character && hasFuture"
        class="text-button"
        @click="showFuture = !showFuture"
      >
        {{ showFuture ? "Ocultar níveis futuros" : "Ver níveis futuros" }}
      </button>
    </div>
    <label v-if="!character && options.length"
      >Consultar subclasse<select autocomplete="off"
        aria-label="Consultar subclasse"
        v-model="selected"
        @change="consult"
      >
        <option value="">Escolha uma subclasse</option>
        <option v-for="sub in options" :key="sub.id" :value="sub.id">
          {{ sub.name }}
        </option>
      </select></label
    >
    <p v-if="loading" class="hint" role="status">Carregando subclasse…</p>
    <p v-if="error" class="alert" role="alert">
      {{ error }}
      <button class="text-button" @click="character ? load() : consult()">
        Tentar novamente
      </button>
    </p>
    <details v-if="baseFeatures.length || data?.subclass" class="class-powers">
      <summary>
        <ChevronRight
          :size="16"
          class="disclosure-icon"
          aria-hidden="true"
        />{{data?.subclass ? "Características de classe e subclasse" : "Características de classe"}}
      </summary>
      <section v-if="baseFeatures.length" class="feature-group class-feature-group" :aria-label="`Características de classe: ${className}`"><h3>Classe · {{className}}</h3><p class="hint">{{ baseFeatures[0].source }}</p>
        <details
          v-for="feature in baseVisible"
          :key="'base-' + feature.id"
          class="subclass-feature"
        >
          <summary>
            <ChevronRight
              :size="16"
              class="disclosure-icon"
              aria-hidden="true"
            /><span>{{ feature.name }}</span
            ><small
              >Classe · Nível {{ feature.level
              }}{{
                character && !feature.unlocked ? " · Ainda não disponível" : ""
              }}</small
            >
          </summary>
          <FeatureChoices v-if="character&&feature.choice" :feature="feature" kind="class" :character="character" @saved="feature.choice=$event;emit('changed')" @reload="load"/>
          <details v-if="character&&feature.choice" class="feature-rules"><summary>Regras e texto completo de {{feature.name}}</summary><PowerDescription :text="feature.description"/></details>
          <PowerDescription v-else :text="feature.description"/>
          <p v-if="feature.note" class="hint">{{ feature.note }}</p>
          <p class="hint">
            {{ feature.source }} · página {{ feature.sourcePage }}
          </p>
        </details></section>
      <section v-if="data?.subclass" class="feature-group subclass-feature-group" :aria-label="`Características de subclasse: ${data.subclass.name}`"><h3>Subclasse · {{data.subclass.name}}</h3><p class="hint">
          {{ data.subclass.source }} · página {{ data.subclass.sourcePage }}
        </p>
        <details
          v-for="feature in features"
          :key="feature.id"
          class="subclass-feature"
        >
          <summary>
            <ChevronRight
              :size="16"
              class="disclosure-icon"
              aria-hidden="true"
            /><span>{{ feature.name }}</span
            ><small
              >Subclasse · Nível {{ feature.level
              }}{{
                character && !feature.unlocked ? " · Ainda não disponível" : ""
              }}</small
            >
          </summary>
          <FeatureChoices v-if="character&&feature.choice" :feature="feature" kind="subclass" :character="character" @saved="feature.choice=$event;emit('changed')" @reload="load"/>
          <details v-if="character&&feature.choice" class="feature-rules"><summary>Regras e texto completo de {{feature.name}}</summary><PowerDescription :text="feature.description"/></details>
          <PowerDescription v-else :text="feature.description"/>
          <p class="hint">
            {{ data.subclass.source }} · página {{ feature.sourcePage }}
          </p>
        </details>
        <details v-if="data.spells.length" class="subclass-feature">
          <summary>
            <ChevronRight
              :size="16"
              class="disclosure-icon"
              aria-hidden="true"
            />Magias da subclasse
            <small>{{
              character
                ? "Disponibilidade por nível e opção escolhida"
                : "Lista de acesso"
            }}</small>
          </summary>
          <ul class="subclass-spells">
            <li v-for="spell in data.spells" :key="spell.id">
              <button class="text-button" @click="emit('spell', spell.spellId)">
                {{ spell.name }}</button
              ><span
                >Nível {{ spell.minLevel
                }}{{
                  spell.variant
                    ? " · " +
                      (data.subclass.variants.find(
                        (v) => v.id === spell.variant,
                      )?.name || spell.variant)
                    : ""
                }}
                · {{ spell.alwaysPrepared ? "Sempre disponível" : "À escolha"
                }}{{
                  character && !spell.unlocked
                    ? " · Indisponível no momento"
                    : ""
                }}</span
              >
            </li>
          </ul>
        </details>
      </section>
    </details>
  </section>
</template>
<style scoped>
.feature-rules{margin:14px 0}.feature-rules>summary{cursor:pointer;font-size:.85rem;line-height:1.6;color:var(--muted)}

.feature-group{margin-top:18px;min-width:0}.feature-group+.feature-group{margin-top:28px;padding-top:16px;border-top:1px solid var(--border)}.feature-group>h3{color:var(--green);font-size:1rem;margin:0 0 10px;overflow-wrap:anywhere}.feature-group>.hint{margin-bottom:14px;max-width:75ch}

.class-powers > summary,
.subclass-feature > summary {
  list-style: none;
}
.class-powers > summary::-webkit-details-marker,
.subclass-feature > summary::-webkit-details-marker {
  display: none;
}
.disclosure-icon {
  margin-right: 6px;
  transform: rotate(0deg);
}
.class-powers[open] > summary > .disclosure-icon,
.subclass-feature[open] > summary > .disclosure-icon {
  transform: rotate(90deg);
}
.class-powers {
  margin: 16px 0;
}
.class-powers > summary {
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  padding: 12px 0;
}
.subclass-library {
  margin: 0 0 28px;
  padding: 20px 0;
  border-top: 1px solid var(--border);

}
.subclass-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}
.subclass-heading h2 {
  font-size: 1.1rem;
  margin: 0;
}
.subclass-library > label {
  max-width: 480px;
  display: grid;
  gap: 8px;
  margin-bottom: 16px;
}
.subclass-feature {
  padding: 13px 0;
  border-top: 1px solid var(--border);
}
.subclass-feature summary {
  cursor: pointer;
  line-height: 1.5;
}
.subclass-feature summary small {
  display: block;
  font-size: 0.8rem;
  color: var(--muted);
  margin: 3px 0 0 16px;
}
.feature-description {
  white-space: pre-wrap;
  line-height: 1.7;
  font-size: 1rem;
  max-width: 75ch;
  overflow-wrap: anywhere;
  margin: 16px 0;
}
.subclass-spells {
  padding-left: 20px;
}
.subclass-spells li {
  margin: 12px 0;
}
.subclass-spells span {
  display: block;
  color: var(--muted);
  font-size: 0.82rem;
  line-height: 1.5;
}
.subclass-library > .hint {
  margin-bottom: 16px;
}
@media (max-width: 600px) {
  .subclass-heading {
    align-items: flex-start;
    flex-direction: column;
  }
  .subclass-heading h2 {
    font-size: 1.05rem;
  }
}
</style>
