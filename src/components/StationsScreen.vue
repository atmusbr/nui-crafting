<script setup>
/**
 * Tela "Estações" do painel admin: lista + formulário simples (Estação não
 * tem sub-abas). ModeName é um Dropdown fechado sobre os Modos já
 * cadastrados (sem criar-livre) — uma Estação não existe sem um Modo.
 */
import { computed, reactive, ref, watch } from "vue";
import Empty from "@components/Empty.vue";
import Input from "@components/Input.vue";
import SearchInput from "@components/SearchInput.vue";
import Dropdown from "@components/Dropdown.vue";
import Dialog from "@components/Dialog.vue";
import Container from "@components/Container.vue";
import ActionButton from "@components/ActionButton.vue";
import SettingsDialog from "@components/SettingsDialog.vue";
import ChevronDown from "@icons/ChevronDown.vue";
import MapPin from "@icons/MapPin.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Factory from "@icons/Factory.vue";
import Craft from "@icons/Craft.vue";
import SettingsIcon from "@icons/Settings.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import { admin, upsertStation, removeStationLocal, pushDialog, popDialog } from "@stores/admin";

const TABS = [
  { key: "stations", label: "Estações", icon: MapPin },
  { key: "modes", label: "Modos", icon: Craft },
];

const newForm = () => ({
  Id: null,
  ModeName: "",
  Coords: null,
  Circle: 0.5,
  InteractionDistance: 2.0,
});

const editing = ref(false);
const selectedId = ref();
const search = ref("");
const form = reactive(newForm());
const saving = ref(false);
const deleting = ref(false);
const showDelete = ref(false);
const showSettings = ref(false);
const formKey = ref(0);

const sortedModes = computed(() =>
  [...admin.modes].sort((a, b) => (a.Title || a.Name).localeCompare(b.Title || b.Name)),
);

function modeTitle(name) {
  const mode = admin.modes.find((item) => item.Name === name);
  return mode ? mode.Title || mode.Name : name;
}

const filteredStations = computed(() => {
  const q = search.value.toLowerCase().trim();
  return admin.stations.filter(
    (station) =>
      !q ||
      modeTitle(station.ModeName).toLowerCase().includes(q) ||
      station.ModeName.toLowerCase().includes(q) ||
      String(station.Id).includes(q),
  );
});

function setForm(value) {
  Object.assign(form, newForm(), value || {}, {
    Coords: value?.Coords ? { ...value.Coords } : null,
  });
  selectedId.value = value?.Id ?? undefined;
  editing.value = true;
  formKey.value++;
}

function cancel() {
  Object.assign(form, newForm());
  selectedId.value = undefined;
  editing.value = false;
}

async function selectZone() {
  // Fecha a NUI, entra em modo de posicionamento no mundo; client.lua reabre
  // via AdminOpen{ Form } quando o admin escolhe o ponto (ou cancela).
  await fetchNui("SelectStationZone", JSON.parse(JSON.stringify(form)));
}

async function save() {
  if (!form.ModeName) {
    notify({ type: "vermelho", title: "Atenção", text: "Selecione um Modo para a estação." });
    return;
  }
  if (!form.Coords) {
    notify({ type: "vermelho", title: "Atenção", text: "Selecione a localização da estação no mapa." });
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveStation", JSON.parse(JSON.stringify(form)));
    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível salvar." });
      return;
    }
    upsertStation(response.Station);
    setForm(response.Station);
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
  } finally {
    saving.value = false;
  }
}

async function removeStation() {
  if (!form.Id) return;
  deleting.value = true;
  try {
    const ok = await fetchNui("DeleteStation", { Id: form.Id });
    if (!ok) {
      notify({ type: "vermelho", title: "Atenção", text: "Não foi possível excluir a estação." });
      return;
    }
    removeStationLocal(form.Id);
    showDelete.value = false;
    cancel();
    notify({ type: "verde", title: "Tudo certo", text: "Estação excluída." });
  } finally {
    deleting.value = false;
  }
}

async function goToStation() {
  if (!form.Id) return;
  const ok = await fetchNui("GoToStation", { Id: form.Id });
  if (!ok) notify({ type: "vermelho", title: "Atenção", text: "Não foi possível localizar a estação." });
}

watch(showDelete, (value) => (value ? pushDialog() : popDialog()));
watch(showSettings, (value) => (value ? pushDialog() : popDialog()));

watch(
  () => admin.pendingStationForm,
  (value) => {
    if (value) setForm(value);
  },
  { immediate: true },
);
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div
            :class="[
              'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
              theme.grayscale
                ? 'bg-white/10 text-white ring-white/20'
                : 'bg-main/10 text-main ring-main/20',
            ]"
          >
            <Factory class="size-5" />
          </div>
          <div class="min-w-0">
            <h1 class="text-lg font-bold leading-4">PRODUÇÃO</h1>
            <span class="text-xs text-white/40 font-bold leading-4">
              PAINEL ADMINISTRATIVO
            </span>
          </div>
        </div>
        <ActionButton
          type="primary"
          size="md"
          :icon="SettingsIcon"
          tooltip="Configurações"
          @click="showSettings = true"
        />
      </div>

      <SearchInput v-model="search" placeholder="Buscar..." />
      <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
        <Empty
          v-if="filteredStations.length === 0"
          text="Nenhuma estação encontrada. Crie uma nova."
        />
        <div v-else class="space-y-2">
          <button
            v-for="station in filteredStations"
            :key="station.Id"
            type="button"
            :class="[
              'w-full flex items-center gap-2 py-3 px-4 rounded-md text-left ring-1 transition',
              selectedId === station.Id
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            :disabled="selectedId === station.Id"
            @click="setForm(station)"
          >
            <span class="min-w-0 flex flex-col gap-0.5">
              <p class="truncate">{{ modeTitle(station.ModeName) }}</p>
              <p class="text-xs opacity-50">
                #{{ String(station.Id).padStart(3, "0") }} · {{ station.ModeName }}
              </p>
            </span>
          </button>
        </div>
      </div>
      <button
        type="button"
        :class="[
          'w-full rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold p-3',
          theme.grayscale
            ? 'bg-white text-from hover:bg-neutral-300'
            : 'bg-main text-mainText hover:bg-mainHover',
        ]"
        @click="setForm()"
      >
        <Plus class="size-4 min-w-4" />
        <span>Adicionar</span>
      </button>
    </div>

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="editing" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            {{ form.Id ? `ESTAÇÃO #${String(form.Id).padStart(3, "0")}` : "NOVA ESTAÇÃO" }}
          </span>
          <h2 class="text-2xl font-semibold">
            {{ form.Id ? modeTitle(form.ModeName) || "Editar estação" : "Criar estação" }}
          </h2>
          <p class="text-white/40 text-sm">
            Defina o Modo, a zona e o raio de interação desta estação.
          </p>
        </div>
        <div v-else />

        <nav class="flex items-center gap-2 shrink-0">
          <button
            v-for="tab in TABS"
            :key="tab.key"
            type="button"
            :class="[
              'flex items-center gap-2 py-2.5 px-4 rounded-md text-sm font-bold transition-colors',
              admin.screen === tab.key
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'text-white/50 bg-white/5 hover:bg-white/10 hover:text-white',
            ]"
            @click="admin.screen = tab.key"
          >
            <component :is="tab.icon" class="size-4 min-w-4" />
            <span>{{ tab.label }}</span>
          </button>
        </nav>
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div
          v-if="editing"
          :key="formKey"
          class="flex-1 flex flex-col gap-4 overflow-hidden"
        >
          <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-6">
            <div class="relative">
              <Dropdown>
                <template #trigger="{ isOpen }">
                  <Container
                    :class="[
                      'relative z-0 w-full pl-5 pr-5 pt-7 pb-3 transition',
                      isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
                    ]"
                  >
                    <label class="absolute top-3 left-5 text-white/50 text-xs pointer-events-none">
                      Modo
                    </label>
                    <div class="flex items-center gap-2">
                      <p class="flex-1 truncate">
                        {{ form.ModeName ? modeTitle(form.ModeName) : "Selecione um Modo" }}
                      </p>
                      <ChevronDown class="text-white/50 size-4 min-w-4" />
                    </div>
                  </Container>
                </template>
                <template #content="{ close: closeDropdown }">
                  <div class="bg-from ring-1 p-2 ring-white/5 space-y-0.5 rounded-lg mt-1 max-h-56 overflow-hidden overflow-y-auto scrollbar-hide">
                    <Empty v-if="sortedModes.length === 0" text="Nenhum Modo cadastrado ainda." />
                    <button
                      v-for="mode in sortedModes"
                      :key="mode.Name"
                      type="button"
                      :class="[
                        'w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 transition text-sm',
                        form.ModeName === mode.Name
                          ? theme.grayscale
                            ? 'bg-white text-from ring-white'
                            : 'bg-main text-mainText ring-main'
                          : 'text-white/60 ring-transparent hover:bg-white/10 hover:text-white',
                      ]"
                      @click="
                        () => {
                          form.ModeName = mode.Name;
                          closeDropdown();
                        }
                      "
                    >
                      {{ mode.Title || mode.Name }}
                    </button>
                  </div>
                </template>
              </Dropdown>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <Input v-model="form.Circle" label="Raio (Circle)" number step="0.1" />
              <Input v-model="form.InteractionDistance" label="Distância de interação" number step="0.1" />
            </div>

            <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
              <p class="text-lg font-semibold text-white/50">Zona</p>
              <button
                type="button"
                :class="[
                  'py-2 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="selectZone"
              >
                <MapPin class="size-4 min-w-4" />
                <span>{{ form.Coords ? "Reposicionar no mapa" : "Selecionar no mapa" }}</span>
              </button>
            </div>
            <div class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5">
              <span class="text-sm text-white/70">
                <template v-if="form.Coords">
                  {{ Number(form.Coords.x).toFixed(2) }}, {{ Number(form.Coords.y).toFixed(2) }},
                  {{ Number(form.Coords.z).toFixed(2) }}
                </template>
                <template v-else>
                  <span class="text-white/40">Zona não definida.</span>
                </template>
              </span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 shrink-0">
            <div class="flex items-center gap-2">
              <button
                v-if="form.Id"
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold text-red-500 bg-red-500/10 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition-colors"
                @click="showDelete = true"
              >
                <Trash class="size-4 min-w-4" />
                <span>Excluir</span>
              </button>
              <button
                v-if="form.Id"
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="goToStation"
              >
                <MapPin class="size-4 min-w-4" />
                <span>Ir até o local</span>
              </button>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                @click="cancel"
              >
                Cancelar
              </button>
              <button
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold transition disabled:opacity-50',
                  theme.grayscale
                    ? 'bg-white text-from hover:bg-neutral-300'
                    : 'bg-main text-mainText hover:bg-mainHover',
                ]"
                :disabled="saving"
                @click="save"
              >
                {{ saving ? "Salvando" : "Salvar" }}
              </button>
            </div>
          </div>
        </div>

        <div v-else class="flex-1">
          <Empty text="Selecione uma estação na lista para editar ou crie uma nova.">
            <button
              :class="[
                'rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold py-2 px-4',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300'
                  : 'bg-main text-mainText hover:bg-mainHover',
              ]"
              @click="setForm()"
            >
              <Plus class="size-4 min-w-4" />
              <span>Adicionar</span>
            </button>
          </Empty>
        </div>
      </Transition>
    </section>

    <Dialog
      :show="showDelete"
      title="Excluir estação"
      :icon="Trash"
      confirm-text="Excluir"
      :loading="deleting"
      @close="showDelete = false"
      @confirm="removeStation"
    >
      <p class="text-sm text-white/60 text-center">
        Excluir a estação #{{ String(form.Id).padStart(3, "0") }}? Ela deixará de existir
        imediatamente para todos os jogadores. Essa ação não pode ser desfeita.
      </p>
    </Dialog>

    <SettingsDialog :show="showSettings" @close="showSettings = false" />
  </div>
</template>
