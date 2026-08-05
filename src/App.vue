<script setup>
import { onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import registerTheme from "@utils/registerTheme";
import fetchNui from "@utils/fetchNui";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import { useFavorites } from "@composables/useFavorites";
import Toasts from "@components/Toasts.vue";
import AdminPanel from "@components/AdminPanel.vue";
import Tooltip from "@components/Tooltip.vue";
import Creative from "@icons/Creative.vue";

const { init: initFavorites } = useFavorites();

const router = useRouter();
const settings = useSettingsStore();

let nowInterval = null;
onMounted(() => {
  nowInterval = setInterval(() => {
    settings.now = Math.floor(Date.now() / 1000);
  }, 1000);
});
onUnmounted(() => clearInterval(nowInterval));

const avatarError = (e) => {
  e.target.src = "./images/user.svg";
};

const onClose = () => {
  fetchNui("Close");
  settings.display = false;
};

useNuiEvent("Open", (payload) => {
  router.push({ name: "Crafting" });

  const { Player, Name, Title, Slots, RefundPercentage, Items, Queue } =
    payload;
  settings.player.Name = Player?.Name || "";
  settings.player.Passport = Player?.Passport || 0;
  settings.name = Name || "";
  settings.title = Title;
  settings.slots = Slots || 0;
  settings.items = Items || {};
  settings.queue = Queue || [];
  settings.refundPercentage = RefundPercentage ?? 50;
  settings.display = true;
  fetchNui("Avatar", undefined, "mugshot").then((avatar) => {
    if (avatar) settings.player.Avatar = avatar;
  });
  initFavorites(Name || "default");
});

useNuiEvent("UpdateQueue", (payload) => {
  if (payload?.Queue) settings.queue = payload.Queue;
});

useNuiEvent("Notify", (payload) => {
  const { Title, Message, Type } = payload;
  notify({ type: Type, title: Title, text: Message });
});

useNuiEvent("Close", () => {
  settings.display = false;
});

useKeyboard("Escape", () => {
  if (settings.display) onClose();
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
    currency: { variable: "currency", default: "$" },
    items: { variable: "items", default: {} },
  });
});
</script>

<template>
  <div class="size-full flex items-center justify-center">
    <!-- Fundo decorativo (padrão bank) -->
    <Transition name="fade">
      <div
        v-if="settings.display"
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
          ></div>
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
          ></div>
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
          ></div>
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
          ></div>
        </div>
      </div>
    </Transition>

    <!-- Card principal (padrão bank) -->
    <Transition name="zoom">
      <div
        v-if="settings.display"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex flex-col gap-10 bg-from/90 ring-1 ring-white/10"
      >
        <div class="relative flex-1 overflow-hidden">
          <router-view v-slot="{ Component }">
            <Transition name="fade">
              <component
                :is="Component"
                class="absolute top-0 left-0 size-full"
              />
            </Transition>
          </router-view>
        </div>
      </div>
    </Transition>

    <!-- Painel de administração (Estações/Modos/Configurações). Sibling do
    fluxo do jogador — nunca entra no router-view, cuida da própria
    visibilidade via AdminOpen/AdminClose e não depende de settings.display. -->
    <AdminPanel />

    <Tooltip />

    <Toasts />
  </div>
</template>
