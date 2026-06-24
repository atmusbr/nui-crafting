<script setup>
import { ref, computed, watch } from "vue";
import { vMaska } from "maska/vue";
import Dialog from "@components/Dialog.vue";
import fetchNui from "@utils/fetchNui";
import { useSettingsStore } from "@stores/settings";
import { notify } from "@stores/notifications";
import { getItemDef, getItemName, getItemImage } from "@stores/theme";
import { formatDuration } from "@utils/format";
import Factory from "@icons/Factory.vue";
import Clock from "@icons/Clock.vue";
import Plus from "@icons/Plus.vue";
import Minus from "@icons/Minus.vue";
import Corner from "@icons/Corner.vue";

const props = defineProps({
  item: { type: Object, default: null },
});

const emit = defineEmits(["close", "produced"]);

const quantity = ref(1);
const loading = ref(false);

const show = computed(() => !!props.item);
const def = computed(() => getItemDef(props.item?.key));
const rarity = computed(() => def.value?.Rarity ?? null);

const imageRingClass = computed(() => {
  switch (rarity.value) {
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
});

const iconClass = computed(() => {
  switch (rarity.value) {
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
});

watch(
  () => props.item,
  (val) => {
    if (val) {
      quantity.value = 1;
      loading.value = false;
    }
  },
);

const required = computed(() =>
  Object.entries(props.item?.Required || {}).map(([key, val]) => ({
    key,
    name: getItemName(key),
    image: getItemImage(key),
    rarity: getItemDef(key)?.Rarity ?? null,
    have: val.Current ?? 0,
    need: val.Target ?? 1,
  })),
);

const ingRingClass = (rarity) => {
  switch (rarity) {
    case "common":
      return "ring-common/25";
    case "rare":
      return "ring-rare/25";
    case "epic":
      return "ring-epic/25";
    case "legendary":
      return "ring-legendary/25";
    default:
      return "ring-white/10";
  }
};

const ingIconClass = (rarity) => {
  switch (rarity) {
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

const totalDuration = computed(() =>
  formatDuration((props.item?.Duration || 0) * quantity.value),
);

const settings = useSettingsStore();

const queueFull = computed(
  () => settings.slots > 0 && settings.queue.length >= settings.slots,
);

const canProduce = computed(() => !loading.value);

const decrement = () => {
  if (quantity.value > 1) quantity.value--;
};
const increment = () => {
  quantity.value++;
};

const produce = () => {
  if (loading.value) return;
  if (queueFull.value) {
    notify({
      type: "vermelho",
      title: "Atenção",
      text: "A fila de produção está cheia.",
    });
    return;
  }
  const missing = required.value.filter(
    (r) => r.have < r.need * quantity.value,
  );
  if (missing.length) {
    const parts = missing.map(
      (r) => `<b>${r.need * quantity.value - r.have}x ${r.name}</b>`,
    );
    const listed =
      parts.length > 1
        ? parts.slice(0, -1).join(", ") + " e " + parts.at(-1)
        : parts[0];
    notify({
      type: "amarelo",
      title: "Aviso",
      text: `Você precisa de ${listed}.`,
    });
    return;
  }
  loading.value = true;
  fetchNui("Create", { Item: props.item.key, Amount: quantity.value })
    .then((response) => {
      if (response) {
        emit("produced", response);
        emit("close");
      }
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false;
    });
};
</script>

<template>
  <Dialog
    :show="show"
    :icon="Factory"
    title="Produzir"
    width="w-[36rem]"
    :confirm-text="loading ? 'Produzindo...' : 'Produzir'"
    :loading="loading"
    :confirm-disabled="!canProduce"
    @close="emit('close')"
    @confirm="produce"
  >
    <!-- Item preview -->
    <div class="flex items-start gap-3 mb-6">
      <div
        :class="[
          'relative size-28 min-w-28 rounded-xl bg-white/5 ring-1 flex items-center justify-center overflow-hidden transition',
          imageRingClass,
        ]"
      >
        <img
          v-if="getItemImage(item?.key)"
          :src="getItemImage(item?.key)"
          class="size-full object-contain p-5"
          @error="(e) => (e.target.style.display = 'none')"
        />
        <Corner
          :class="[
            'absolute bottom-0 right-0 z-0 size-6 opacity-60',
            iconClass,
          ]"
        />
      </div>
      <div
        class="h-28 flex flex-col justify-start min-w-0 flex-1 overflow-hidden"
      >
        <p class="font-bold text-lg">{{ getItemName(item?.key) }}</p>
        <p
          v-if="def?.Description"
          class="text-sm text-white/50 mt-1 line-clamp-4"
          v-html="def.Description"
        />
      </div>
    </div>

    <!-- Quantity selector -->
    <div class="flex items-center bg-white/5 rounded-lg overflow-hidden mb-6">
      <button
        class="px-5 py-3.5 text-white/60 hover:bg-white/10 hover:text-white transition-colors"
        @click="decrement"
      >
        <Minus class="size-4" />
      </button>
      <input
        type="text"
        inputmode="numeric"
        v-maska="'#########'"
        :value="quantity"
        @maska="
          (e) => {
            const v = parseInt(e.detail.unmasked);
            quantity = v >= 1 ? v : 1;
          }
        "
        @blur="
          () => {
            if (!quantity || quantity < 1) quantity = 1;
          }
        "
        class="flex-1 w-0 text-center font-bold text-lg bg-transparent outline-none"
      />
      <button
        class="px-5 py-3.5 text-white/60 hover:bg-white/10 hover:text-white transition-colors"
        @click="increment"
      >
        <Plus class="size-4" />
      </button>
    </div>

    <!-- Total duration -->
    <div
      class="flex items-center justify-center gap-1.5 -mt-3 mb-5 text-xs text-white/40"
    >
      <Clock class="size-3.5 text-main" />
      <span
        >Tempo total:
        <span class="text-white/70 font-medium tabular-nums">{{
          totalDuration
        }}</span></span
      >
    </div>

    <!-- Materials -->
    <div>
      <p class="text-sm font-semibold text-white/50 mb-2"
        >Materiais necessários:</p
      >
      <div class="grid grid-cols-3 gap-2">
        <div
          v-for="r in required"
          :key="r.key"
          :class="[
            'flex items-center gap-2 p-2.5 rounded-md ring-1',
            r.have >= r.need * quantity
              ? 'bg-green-500/10 ring-green-500/20'
              : 'bg-red-500/10 ring-red-500/20',
          ]"
        >
          <div
            :class="[
              'relative size-8 min-w-8 rounded-md bg-white/5 ring-1 flex items-center justify-center overflow-hidden',
              ingRingClass(r.rarity),
            ]"
          >
            <img
              v-if="r.image"
              :src="r.image"
              class="size-full object-contain p-1.5"
              @error="(e) => (e.target.style.display = 'none')"
            />
            <Corner
              :class="[
                'absolute bottom-0 right-0 z-0 size-2.5 opacity-60',
                ingIconClass(r.rarity),
              ]"
            />
          </div>
          <div class="min-w-0 flex-1">
            <p class="font-semibold text-xs truncate">{{ r.name }}</p>
            <p
              :class="[
                'text-xs font-bold',
                r.have >= r.need * quantity ? 'text-green-400' : 'text-red-400',
              ]"
            >
              {{ r.have }}/{{ r.need * quantity }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </Dialog>
</template>
