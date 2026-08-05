<script setup>
/**
 * Tela "Modos" do painel admin: lista + formulário com sub-abas
 * Configuração/Receitas/Grupos/Usuários — mesmo padrão de
 * garages/AdminPanel.vue e chest/App.vue, adaptado à paleta/componentes de
 * crafting/web-src. Receitas ficam num array local do form, só persistidas
 * no SaveMode final (RecipeDialog só edita o rascunho, nunca chama fetchNui).
 */
import { computed, onMounted, reactive, ref, watch } from "vue";
import Empty from "@components/Empty.vue";
import Input from "@components/Input.vue";
import SearchInput from "@components/SearchInput.vue";
import Dialog from "@components/Dialog.vue";
import RecipeDialog from "@components/RecipeDialog.vue";
import SettingsDialog from "@components/SettingsDialog.vue";
import ActionButton from "@components/ActionButton.vue";
import Craft from "@icons/Craft.vue";
import Clock from "@icons/Clock.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Check from "@icons/Check.vue";
import Corner from "@icons/Corner.vue";
import Factory from "@icons/Factory.vue";
import MapPin from "@icons/MapPin.vue";
import SettingsIcon from "@icons/Settings.vue";
import fetchNui from "@utils/fetchNui";
import { formatDuration } from "@utils/format";
import { notify } from "@stores/notifications";
import { theme, getItemImage, getItemDef } from "@stores/theme";
import { useSettingsStore } from "@stores/settings";
import {
  admin,
  upsertMode,
  removeModeLocal,
  pushDialog,
  popDialog,
} from "@stores/admin";
import { useItemCatalog, itemName } from "@composables/useItemCatalog";

const TABS = [
  { key: "stations", label: "Estações", icon: MapPin },
  { key: "modes", label: "Modos", icon: Craft },
];

const settings = useSettingsStore();
const { catalog, ensureCatalog } = useItemCatalog();
onMounted(() => {
  ensureCatalog();
});

const newForm = () => ({
  Id: null,
  Name: "",
  Title: "",
  Groups: [],
  Passports: [],
  Recipes: [],
});

const editing = ref(false);
const selectedName = ref();
const search = ref("");
const form = reactive(newForm());
const saving = ref(false);
const deleting = ref(false);
const showDelete = ref(false);
const showSettings = ref(false);
const formKey = ref(0);
const activeTab = ref("config");

const groupSearch = ref("");
const recipeSearch = ref("");
const passportSearch = ref("");
const passport = ref("");
const showAddUser = ref(false);
const addingUser = ref(false);

const showRecipeDialog = ref(false);
const editingRecipeIndex = ref(null);
const editingRecipe = computed(() =>
  editingRecipeIndex.value === null ? null : form.Recipes[editingRecipeIndex.value],
);

const filteredModes = computed(() => {
  const q = search.value.toLowerCase().trim();
  return admin.modes.filter(
    (mode) =>
      !q ||
      mode.Name.toLowerCase().includes(q) ||
      (mode.Title || "").toLowerCase().includes(q),
  );
});

const groupName = (group) => theme.value.groups?.[group]?.Name || group;
const allGroups = computed(() =>
  Object.keys(theme.value.groups || {}).sort((a, b) =>
    groupName(a).toLowerCase().localeCompare(groupName(b).toLowerCase()),
  ),
);
const filteredGroups = computed(() => {
  const q = groupSearch.value.toLowerCase().trim();
  return allGroups.value.filter(
    (group) =>
      !q || group.toLowerCase().includes(q) || groupName(group).toLowerCase().includes(q),
  );
});
const filteredPassports = computed(() => {
  const q = passportSearch.value.toLowerCase().trim();
  return form.Passports.filter(
    (user) =>
      !q || String(user.Passport).includes(q) || user.Name.toLowerCase().includes(q),
  );
});
const filteredRecipes = computed(() => {
  const q = recipeSearch.value.toLowerCase().trim();
  return form.Recipes
    .map((recipe, index) => ({ recipe, index }))
    .filter(({ recipe }) => !q || itemName(catalog.value, recipe.Item).toLowerCase().includes(q));
});

const tabs = computed(() => [
  { key: "config", label: "Configuração" },
  { key: "recipes", label: "Receitas", count: form.Recipes.length },
  { key: "users", label: "Usuários", count: form.Passports.length },
  { key: "groups", label: "Grupos", count: form.Groups.length },
]);

function setForm(value) {
  Object.assign(form, newForm(), value || {}, {
    Groups: [...(value?.Groups || [])],
    Passports: [...(value?.Passports || [])].map((user) => ({ ...user })),
    Recipes: [...(value?.Recipes || [])].map((recipe) => ({
      ...recipe,
      Required: [...(recipe.Required || [])].map((entry) => ({ ...entry })),
    })),
  });
  selectedName.value = value?.Name ?? undefined;
  editing.value = true;
  activeTab.value = "config";
  formKey.value++;
}

function cancel() {
  Object.assign(form, newForm());
  selectedName.value = undefined;
  editing.value = false;
  activeTab.value = "config";
}

async function save() {
  if (!form.Name.trim()) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe o nome do Modo." });
    activeTab.value = "config";
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveMode", JSON.parse(JSON.stringify(form)));
    if (!response?.Success) {
      notify({ type: "vermelho", title: "Atenção", text: response?.Message || "Não foi possível salvar." });
      return;
    }
    upsertMode(response.Mode);
    setForm(response.Mode);
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
  } finally {
    saving.value = false;
  }
}

async function removeMode() {
  if (!form.Name) return;
  deleting.value = true;
  try {
    const response = await fetchNui("DeleteMode", { Name: form.Name });
    if (!response?.Success) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível excluir o Modo.",
      });
      return;
    }
    removeModeLocal(form.Name);
    showDelete.value = false;
    cancel();
    notify({ type: "verde", title: "Tudo certo", text: "Modo excluído." });
  } finally {
    deleting.value = false;
  }
}

function toggleGroup(group) {
  const index = form.Groups.indexOf(group);
  if (index >= 0) form.Groups.splice(index, 1);
  else form.Groups.push(group);
}

function openAddUser() {
  passport.value = "";
  showAddUser.value = true;
}

async function addUser() {
  if (addingUser.value) return;
  const id = Number.parseInt(passport.value);
  if (!id || id < 1) {
    notify({ type: "vermelho", title: "Atenção", text: "Digite um passaporte válido." });
    return;
  }
  if (form.Passports.some((user) => user.Passport === id)) {
    showAddUser.value = false;
    notify({ type: "amarelo", title: "Atenção", text: "Este usuário já foi adicionado." });
    return;
  }

  addingUser.value = true;
  try {
    const user = await fetchNui("PlayerName", { Passport: id });
    if (!user) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: "Nenhum usuário encontrado com esse passaporte.",
      });
      return;
    }
    form.Passports.push(user);
    showAddUser.value = false;
  } finally {
    addingUser.value = false;
  }
}

function openNewRecipe() {
  editingRecipeIndex.value = null;
  showRecipeDialog.value = true;
}
function openEditRecipe(index) {
  editingRecipeIndex.value = index;
  showRecipeDialog.value = true;
}
function closeRecipeDialog() {
  showRecipeDialog.value = false;
  editingRecipeIndex.value = null;
}
function saveRecipe(recipe) {
  if (editingRecipeIndex.value === null) form.Recipes.push(recipe);
  else form.Recipes.splice(editingRecipeIndex.value, 1, recipe);
  closeRecipeDialog();
}
function removeRecipe(index) {
  form.Recipes.splice(index, 1);
}
function onImageError(e) {
  e.target.style.display = "none";
}

/**
 * Anel/ícone de raridade + tooltip no hover da imagem, mesmo tratamento
 * visual que a bancada de produção do jogador já usa (CraftCard.vue).
 */
const recipeRingClass = (item) => {
  switch (getItemDef(item)?.Rarity) {
    case "common":
      return "ring-common/25 bg-common/10";
    case "rare":
      return "ring-rare/25 bg-rare/10";
    case "epic":
      return "ring-epic/25 bg-epic/10";
    case "legendary":
      return "ring-legendary/25 bg-legendary/10";
    default:
      return "ring-white/10";
  }
};
const recipeIconClass = (item) => {
  switch (getItemDef(item)?.Rarity) {
    case "common":
      return "text-common";
    case "rare":
      return "text-rare";
    case "epic":
      return "text-epic";
    case "legendary":
      return "text-legendary";
    default:
      return "text-transparent";
  }
};

function onRecipeImageEnter(e, recipe) {
  settings.showTooltip(e, {
    key: recipe.Item,
    Amount: recipe.Amount,
    Required: Object.fromEntries(
      (recipe.Required || []).map((entry) => [
        entry.Item,
        { Target: entry.Qty },
      ]),
    ),
  });
}

watch(showDelete, (value) => (value ? pushDialog() : popDialog()));
watch(showAddUser, (value) => (value ? pushDialog() : popDialog()));
watch(showRecipeDialog, (value) => (value ? pushDialog() : popDialog()));
watch(showSettings, (value) => (value ? pushDialog() : popDialog()));

watch(
  () => admin.pendingModeForm,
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
          v-if="filteredModes.length === 0"
          text="Nenhum Modo encontrado. Crie um novo."
        />
        <div v-else class="space-y-2">
          <button
            v-for="mode in filteredModes"
            :key="mode.Name"
            type="button"
            :class="[
              'w-full flex items-center gap-2 py-3 px-4 rounded-md text-left ring-1 transition',
              selectedName === mode.Name
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            :disabled="selectedName === mode.Name"
            @click="setForm(mode)"
          >
            <span class="min-w-0 flex flex-col gap-0.5">
              <p class="truncate">{{ mode.Title || mode.Name }}</p>
              <p class="text-xs opacity-50">
                {{ mode.Name }} · {{ mode.Recipes.length }}
                {{ mode.Recipes.length === 1 ? "receita" : "receitas" }}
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
            {{ form.Id ? "MODO" : "NOVO MODO" }}
          </span>
          <h2 class="text-2xl font-semibold">
            {{ form.Id ? form.Title || form.Name || "Editar Modo" : "Criar Modo" }}
          </h2>
          <p class="text-white/40 text-sm">
            Defina o nome, as receitas e quem poderá acessar este Modo.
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
          <nav class="flex-none flex gap-6 border-b border-white/5">
            <button
              v-for="tab in tabs"
              :key="tab.key"
              type="button"
              :class="[
                'relative flex items-center gap-2 py-3 text-sm font-bold transition-colors',
                activeTab === tab.key ? 'text-white' : 'text-white/40 hover:text-white/70',
              ]"
              @click="activeTab = tab.key"
            >
              {{ tab.label }}
              <b
                v-if="tab.count !== undefined"
                class="min-w-5 px-1.5 py-0.5 rounded-full bg-white/5 text-xs text-white/50"
              >
                {{ tab.count }}
              </b>
              <span
                v-if="activeTab === tab.key"
                :class="[
                  'absolute left-0 right-0 -bottom-px h-0.5',
                  theme.grayscale ? 'bg-white' : 'bg-main',
                ]"
              />
            </button>
          </nav>

          <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
            <div v-if="activeTab === 'config'" class="space-y-6">
              <div class="space-y-2">
                <Input
                  v-model="form.Name"
                  label="Nome do Modo"
                  :max="80"
                  :disabled="!!form.Id"
                  placeholder="Ex.: bennys, furnace..."
                />
                <small class="block text-white/40 text-xs">
                  O nome não pode ser alterado depois de criado — ele também é usado
                  como identificador pelos itens colocáveis de bancada.
                </small>
              </div>
              <Input
                v-model="form.Title"
                label="Título de exibição (opcional)"
                :max="80"
                placeholder="Ex.: Oficina da Bennys"
              />
            </div>

            <div v-else-if="activeTab === 'recipes'" class="flex flex-col gap-4 min-h-full">
              <div class="w-full flex items-center gap-2 shrink-0">
                <div class="flex-1">
                  <SearchInput v-model="recipeSearch" placeholder="Buscar..." />
                </div>
                <ActionButton
                  type="primary"
                  size="md"
                  :icon="Plus"
                  tooltip="Adicionar receita"
                  @click="openNewRecipe"
                />
              </div>

              <Empty
                v-if="filteredRecipes.length === 0"
                class="flex-1"
                :text="
                  form.Recipes.length
                    ? 'Nenhuma receita encontrada na busca.'
                    : 'Nenhuma receita cadastrada ainda.'
                "
              />
              <div v-else class="grid grid-cols-3 auto-rows-min gap-2">
                <div
                  v-for="{ recipe, index } in filteredRecipes"
                  :key="`${recipe.Item}-${index}`"
                  class="flex items-center gap-2 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5"
                >
                  <span
                    :class="[
                      'relative size-12 min-w-12 rounded-md ring-1 flex items-center justify-center overflow-hidden cursor-pointer transition',
                      recipeRingClass(recipe.Item),
                    ]"
                    @mouseenter="(e) => onRecipeImageEnter(e, recipe)"
                    @mouseleave="settings.hideTooltip()"
                    @mousemove="(e) => settings.updateTooltipPosition(e)"
                  >
                    <img
                      v-if="getItemImage(recipe.Item)"
                      :src="getItemImage(recipe.Item)"
                      class="size-full object-contain p-1"
                      @error="onImageError"
                    />
                    <Craft
                      v-else
                      :class="theme.grayscale ? 'text-white size-5' : 'text-main size-5'"
                    />
                    <Corner
                      :class="[
                        'absolute bottom-0 right-0 z-0 size-3 opacity-60',
                        recipeIconClass(recipe.Item),
                      ]"
                    />
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-semibold truncate">
                      {{ itemName(catalog, recipe.Item) }} × {{ recipe.Amount }}
                    </p>
                    <p class="text-xs text-white/40 flex items-center gap-1.5">
                      <Clock class="size-3 min-w-3" />
                      {{ formatDuration(recipe.Duration) }}
                    </p>
                  </div>
                  <ActionButton
                    type="edit"
                    tooltip="Editar receita"
                    @click="openEditRecipe(index)"
                  />
                  <ActionButton
                    type="destroy"
                    tooltip="Remover receita"
                    @click="removeRecipe(index)"
                  />
                </div>
              </div>
            </div>

            <div v-else-if="activeTab === 'groups'" class="space-y-5">
              <SearchInput v-model="groupSearch" placeholder="Buscar grupo..." />
              <div class="grid grid-cols-3 gap-2">
                <div
                  v-for="group in filteredGroups"
                  :key="group"
                  :class="[
                    'flex items-center gap-2.5 py-3 px-5 rounded-md ring-1 cursor-pointer transition-colors',
                    form.Groups.includes(group)
                      ? theme.grayscale
                        ? 'ring-white/25 bg-white/10'
                        : 'ring-main/25 bg-main/5'
                      : 'ring-white/5 bg-white/5 hover:bg-white/10',
                  ]"
                  @click="toggleGroup(group)"
                >
                  <span
                    :class="[
                      'size-7 min-w-7 rounded flex items-center justify-center text-xs font-extrabold',
                      form.Groups.includes(group)
                        ? theme.grayscale
                          ? 'text-white bg-white/10'
                          : 'text-main bg-main/10'
                        : 'text-white/50 bg-white/5',
                    ]"
                  >
                    {{
                      groupName(group)
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((word) => word[0])
                        .join("")
                        .toUpperCase()
                    }}
                  </span>
                  <span class="min-w-0 flex flex-col gap-0.5">
                    <strong class="text-sm truncate block">{{ groupName(group) }}</strong>
                    <small class="text-xs text-white/40 truncate block">{{ group }}</small>
                  </span>
                  <div
                    :class="[
                      'ml-auto size-5 min-w-5 flex items-center justify-center ring-1 rounded-md transition',
                      form.Groups.includes(group)
                        ? theme.grayscale
                          ? 'bg-white text-from'
                          : 'bg-main text-mainText'
                        : 'ring-white/10 bg-white/5',
                    ]"
                  >
                    <Check
                      :class="[
                        'size-3.5 transition-opacity',
                        { 'opacity-0': !form.Groups.includes(group) },
                      ]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="stagger flex flex-col gap-5 size-full">
              <div class="w-full flex items-center gap-2">
                <div class="flex-1">
                  <SearchInput
                    v-model="passportSearch"
                    placeholder="Buscar por nome ou passaporte..."
                  />
                </div>
                <ActionButton
                  type="primary"
                  size="md"
                  :icon="Plus"
                  tooltip="Adicionar usuário"
                  @click="openAddUser"
                />
              </div>
              <div v-if="filteredPassports.length" class="flex-1 grid grid-cols-3 auto-rows-min gap-2">
                <div
                  v-for="user in filteredPassports"
                  :key="user.Passport"
                  class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
                >
                  <span
                    :class="[
                      'size-6 min-w-6 rounded flex items-center justify-center text-xs font-extrabold',
                      theme.grayscale ? 'text-white bg-white/10' : 'text-main bg-main/10',
                    ]"
                  >
                    #
                  </span>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold truncate">{{ user.Name }}</p>
                    <p class="text-xs text-white/40 truncate">{{ user.Passport }}</p>
                  </div>
                  <ActionButton
                    type="destroy"
                    tooltip="Remover acesso"
                    class="ml-auto"
                    @click="
                      form.Passports = form.Passports.filter(
                        (item) => item.Passport !== user.Passport,
                      )
                    "
                  />
                </div>
              </div>
              <Empty
                v-else
                class="flex-1"
                :text="
                  form.Passports.length
                    ? 'Nenhum usuário encontrado na busca.'
                    : 'O acesso ainda pode ser concedido por grupo.'
                "
              />
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 shrink-0">
            <button
              v-if="form.Id"
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold text-red-500 bg-red-500/10 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition-colors"
              @click="showDelete = true"
            >
              <Trash class="size-4 min-w-4" />
              <span>Excluir</span>
            </button>
            <div v-else />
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
          <Empty text="Selecione um Modo na lista para editar ou crie um novo.">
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
      title="Excluir Modo"
      :icon="Trash"
      confirm-text="Excluir"
      :loading="deleting"
      @close="showDelete = false"
      @confirm="removeMode"
    >
      <p class="text-sm text-white/60 text-center">
        Excluir “{{ form.Title || form.Name }}”? Estações que ainda usam esse Modo
        impedem a exclusão — reatribua-as antes de tentar novamente.
      </p>
    </Dialog>

    <Dialog
      :show="showAddUser"
      title="Adicionar usuário"
      :icon="Plus"
      confirm-text="Adicionar"
      :loading="addingUser"
      @close="showAddUser = false"
      @confirm="addUser"
    >
      <div class="space-y-3">
        <p class="text-sm text-white/60 text-center">
          Digite o passaporte do usuário que terá acesso individual a este Modo.
        </p>
        <Input v-model="passport" label="Passaporte (ID)" number @keydown.enter.prevent="addUser" />
      </div>
    </Dialog>

    <RecipeDialog
      :show="showRecipeDialog"
      :recipe="editingRecipe"
      :catalog="catalog"
      @close="closeRecipeDialog"
      @save="saveRecipe"
    />

    <SettingsDialog :show="showSettings" @close="showSettings = false" />
  </div>
</template>
