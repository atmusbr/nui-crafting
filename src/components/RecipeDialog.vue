<script setup>
/**
 * Dialog de criar/editar uma Receita dentro do form de Modo. A lista de
 * receitas só é persistida no `SaveMode` final — este dialog só edita o
 * rascunho local (array `Recipes` do form pai), nunca chama fetchNui.
 */
import { reactive, watch } from "vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import ItemSelect from "@components/ItemSelect.vue";
import ActionButton from "@components/ActionButton.vue";
import Craft from "@icons/Craft.vue";
import Plus from "@icons/Plus.vue";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import vTooltip from "@directives/tooltip";

const props = defineProps({
  show: { type: Boolean, default: false },
  recipe: { default: null }, // null = nova receita
  catalog: { type: Array, default: () => [] },
});
const emit = defineEmits(["close", "save"]);

const newDraft = () => ({ Item: "", Amount: 1, Duration: 60, Required: [] });
const draft = reactive(newDraft());

watch(
  () => props.show,
  (value) => {
    if (!value) return;
    Object.assign(
      draft,
      newDraft(),
      props.recipe ? JSON.parse(JSON.stringify(props.recipe)) : {},
    );
  },
);

function addRequired() {
  draft.Required.push({ Item: "", Qty: 1 });
}
function removeRequired(index) {
  draft.Required.splice(index, 1);
}

function save() {
  if (!draft.Item) {
    notify({
      type: "vermelho",
      title: "Atenção",
      text: "Selecione o item produzido pela receita.",
    });
    return;
  }
  if (!draft.Amount || Number(draft.Amount) <= 0) {
    notify({
      type: "vermelho",
      title: "Atenção",
      text: "Informe uma quantidade produzida válida.",
    });
    return;
  }
  if (draft.Duration === "" || Number(draft.Duration) < 0) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe uma duração válida." });
    return;
  }
  const invalid = draft.Required.some(
    (entry) => !entry.Item || !entry.Qty || Number(entry.Qty) <= 0,
  );
  if (invalid) {
    notify({
      type: "vermelho",
      title: "Atenção",
      text: "Preencha item e quantidade de todos os insumos, ou remova-os.",
    });
    return;
  }

  emit("save", {
    Item: draft.Item,
    Amount: Number(draft.Amount),
    Duration: Number(draft.Duration),
    Required: draft.Required.map((entry) => ({
      Item: entry.Item,
      Qty: Number(entry.Qty),
    })),
  });
}
</script>

<template>
  <Dialog
    :show="show"
    :title="recipe ? 'Editar receita' : 'Nova receita'"
    :icon="Craft"
    confirm-text="Salvar receita"
    @close="emit('close')"
    @confirm="save"
  >
    <div class="space-y-5 text-left">
      <ItemSelect
        v-model="draft.Item"
        :catalog="catalog"
        label="Item produzido"
        placeholder="Selecione o item..."
      />

      <div class="grid grid-cols-2 gap-3">
        <Input v-model="draft.Amount" label="Quantidade produzida" number step="1" />
        <Input v-model="draft.Duration" label="Duração (segundos)" number step="1" />
      </div>

      <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
        <p class="text-sm font-semibold text-white/50">Insumos</p>
        <button
          v-tooltip="'Adicionar insumo'"
          type="button"
          :class="[
            'size-8 min-w-8 rounded-md flex items-center justify-center ring-1 transition-colors',
            theme.grayscale
              ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
              : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
          ]"
          @click="addRequired"
        >
          <Plus class="size-4 min-w-4" />
        </button>
      </div>

      <div
        v-if="draft.Required.length === 0"
        class="flex items-center justify-center gap-2 py-4 rounded-lg border border-dashed border-white/10 text-white/30 text-xs text-center"
      >
        <Craft class="size-3.5 min-w-3.5" />
        <span>Nenhum insumo — a receita não consome itens.</span>
      </div>
      <div v-else class="space-y-1 max-h-48 overflow-hidden overflow-y-auto scrollbar-hide pr-0.5">
        <div
          v-for="(entry, index) in draft.Required"
          :key="index"
          class="flex items-center gap-2 py-1 px-1 rounded-lg"
        >
          <div class="flex-1 min-w-0">
            <ItemSelect
              v-model="entry.Item"
              :catalog="catalog.filter((c) => c.Item !== draft.Item)"
              placeholder="Selecione o insumo..."
              compact
            />
          </div>
          <div class="w-16 shrink-0">
            <Input v-model="entry.Qty" placeholder="Qtd." number step="1" compact />
          </div>
          <ActionButton
            type="destroy"
            tooltip="Remover insumo"
            class="shrink-0"
            @click="removeRequired(index)"
          />
        </div>
      </div>
    </div>
  </Dialog>
</template>
