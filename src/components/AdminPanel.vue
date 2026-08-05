<script setup>
/**
 * Casca do painel administrativo (Estações/Modos/Configurações). Sibling do
 * fluxo do jogador em App.vue — nunca entra no <router-view>, tem seu próprio
 * overlay full-viewport (mesmo padrão "absolute inset-0" já usado pelos
 * AdminPanel de garages/chest). Sem faixa de topo compartilhada (mesmo padrão
 * de doors/App.vue): cada tela cheia (StationsScreen/ModesScreen) desenha
 * seu próprio ícone+"PRODUÇÃO" e seu próprio título+abas. Configurações
 * globais não são uma tela — são um SettingsDialog aberto pelo botão de
 * engrenagem no cabeçalho de cada tela. Estado compartilhado vive em
 * @stores/admin (singleton reativo, sem Pinia, mesmo espírito de
 * @stores/theme e @stores/notifications).
 */
import { onMounted } from "vue";
import registerTheme from "@utils/registerTheme";
import { theme } from "@stores/theme";
import {
  admin,
  upsertStation,
  removeStationLocal,
  upsertMode,
  removeModeLocal,
} from "@stores/admin";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import fetchNui from "@utils/fetchNui";
import Creative from "@icons/Creative.vue";
import StationsScreen from "@components/StationsScreen.vue";
import ModesScreen from "@components/ModesScreen.vue";

useNuiEvent("AdminOpen", (payload) => {
  admin.modes = payload?.Modes || [];
  admin.stations = payload?.Stations || [];
  admin.settings = payload?.Settings || { Slots: 0, RefoundPercentage: 0 };
  admin.pendingStationForm = null;
  admin.pendingModeForm = null;

  if (payload?.Form) {
    if ("ModeName" in payload.Form) {
      admin.screen = "stations";
      admin.pendingStationForm = payload.Form;
    } else {
      admin.screen = "modes";
      admin.pendingModeForm = payload.Form;
    }
  } else if (admin.screen === "modes" && admin.modes.length) {
    admin.pendingModeForm = admin.modes[0];
  } else if (admin.screen === "stations" && admin.stations.length) {
    admin.pendingStationForm = admin.stations[0];
  }

  admin.isOpen = true;
});

useNuiEvent("AdminClose", () => {
  admin.isOpen = false;
});

useNuiEvent("StationUpdated", (station) => upsertStation(station, true));
useNuiEvent("StationRemoved", (id) => removeStationLocal(id));
useNuiEvent("ModeUpdated", (mode) => upsertMode(mode, true));
useNuiEvent("ModeRemoved", (name) => removeModeLocal(name));

function close() {
  admin.isOpen = false;
  fetchNui("AdminClose", {});
}

useKeyboard("Escape", () => {
  // Não fecha o painel por cima de um dialog local (excluir/adicionar
  // usuário/receita) — o dialog filho é fechado pelo X ou clique fora.
  if (admin.isOpen && admin.openDialogs === 0) close();
});

onMounted(() => {
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#5865f2",
    },
    mainText: { rgb: true, default: "#ffffff" },
    groups: { variable: "groups", default: {} },
  });
});
</script>

<template>
  <div
    :class="[
      'absolute inset-0 size-full flex items-center justify-center',
      admin.isOpen ? 'pointer-events-auto' : 'pointer-events-none',
    ]"
  >
    <Transition name="fade">
      <div
        v-if="admin.isOpen"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Creative
            :class="[
              'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
        </div>
      </div>
    </Transition>

    <Transition name="zoom">
      <div
        v-if="admin.isOpen"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex items-stretch gap-8 bg-from/90 ring-1 ring-white/10"
      >
        <StationsScreen v-if="admin.screen === 'stations'" />
        <ModesScreen v-else />
      </div>
    </Transition>
  </div>
</template>
