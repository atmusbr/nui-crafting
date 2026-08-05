import { reactive } from "vue";

/**
 * Estado reativo do painel de administração (Estações/Modos). Singleton
 * simples (mesmo padrão de theme.js/notifications.js) — sem Pinia,
 * consistente com o resto do projeto. AdminPanel.vue escreve aqui a partir
 * dos eventos NUI; as telas (StationsScreen/ModesScreen) leem e mutam
 * diretamente, evitando prop-drilling de listas grandes. Configurações
 * globais não têm tela própria — vivem no SettingsDialog, mas ainda leem
 * `admin.settings` como fonte de verdade.
 */
export const admin = reactive({
  isOpen: false,
  screen: "stations", // 'stations' | 'modes'
  stations: [],
  modes: [],
  settings: { Slots: 0, RefoundPercentage: 0 },
  pendingStationForm: null,
  pendingModeForm: null,
  // Contador (não booleano) para suportar dialogs aninhados (ex.: RecipeDialog
  // aberto sobre o form de Modo): só permite o Escape do AdminPanel fechar o
  // painel quando nenhum dialog filho está aberto.
  openDialogs: 0,
});

export function pushDialog() {
  admin.openDialogs++;
}

export function popDialog() {
  admin.openDialogs = Math.max(0, admin.openDialogs - 1);
}

export function upsertStation(station, merge = false) {
  const index = admin.stations.findIndex((item) => item.Id === station.Id);
  if (index >= 0) {
    admin.stations.splice(
      index,
      1,
      merge ? { ...admin.stations[index], ...station } : station,
    );
  } else {
    admin.stations.push(station);
  }
  admin.stations.sort((a, b) => a.Id - b.Id);
}

export function removeStationLocal(id) {
  admin.stations = admin.stations.filter((station) => station.Id !== id);
}

export function upsertMode(mode, merge = false) {
  const index = admin.modes.findIndex((item) => item.Name === mode.Name);
  if (index >= 0) {
    admin.modes.splice(
      index,
      1,
      merge ? { ...admin.modes[index], ...mode } : mode,
    );
  } else {
    admin.modes.push(mode);
  }
  admin.modes.sort((a, b) => a.Name.localeCompare(b.Name));
}

export function removeModeLocal(name) {
  admin.modes = admin.modes.filter((mode) => mode.Name !== name);
}
