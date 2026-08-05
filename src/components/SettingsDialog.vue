<script setup>
/**
 * Dialog de "Configurações" globais do resource (Slots/RefoundPercentage).
 * Aberto pelo botão de engrenagem fixo no cabeçalho de Estações/Modos —
 * substitui a antiga tela cheia (SettingsScreen.vue), já que só tem 2 campos.
 */
import { reactive, ref, watch } from "vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import SettingsIcon from "@icons/Settings.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { admin } from "@stores/admin";

const props = defineProps({
  show: { type: Boolean },
});
const emit = defineEmits(["close"]);

const form = reactive({ Slots: 0, RefoundPercentage: 0 });
const saving = ref(false);

watch(
  () => props.show,
  (value) => {
    if (!value) return;
    form.Slots = admin.settings?.Slots ?? 0;
    form.RefoundPercentage = admin.settings?.RefoundPercentage ?? 0;
  },
);

async function save() {
  const slots = Number(form.Slots);
  const refound = Number(form.RefoundPercentage);
  if (!slots || slots < 1) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe um número de slots válido." });
    return;
  }
  if (Number.isNaN(refound) || refound < 0 || refound > 100) {
    notify({
      type: "vermelho",
      title: "Atenção",
      text: "Informe uma porcentagem de reembolso entre 0 e 100.",
    });
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveSettings", {
      Slots: slots,
      RefoundPercentage: refound,
    });
    if (!response?.Success) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível salvar as configurações.",
      });
      return;
    }
    admin.settings = response.Settings || { Slots: slots, RefoundPercentage: refound };
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
    emit("close");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Dialog
    :show="show"
    title="Configurações"
    :icon="SettingsIcon"
    confirm-text="Salvar"
    :loading="saving"
    @close="emit('close')"
    @confirm="save"
  >
    <div class="space-y-4">
      <Input v-model="form.Slots" label="Slots da fila de produção" number step="1" />

      <Input
        v-model="form.RefoundPercentage"
        label="Reembolso ao cancelar (%)"
        number
        step="1"
      />
    </div>
  </Dialog>
</template>
