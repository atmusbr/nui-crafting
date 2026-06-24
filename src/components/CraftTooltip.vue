<script setup>
import { computed, ref, onMounted, onUnmounted } from "vue";
import itemImage from "@utils/itemImage";
import { getItemDef } from "@stores/theme";
import { theme } from "@stores/theme";
import Corner from "@icons/Corner.vue";

const rarityNames = {
  common: "Comum",
  rare: "Raro",
  epic: "Épico",
  legendary: "Lendário",
};

const props = defineProps({
  item: { type: Object, required: true },
  show: { type: Boolean, default: false },
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
});

const tooltipRef = ref(null);
const def = computed(() => getItemDef(props.item.key));

const ingredients = computed(() =>
  Object.entries(props.item.Required || {}).map(([key, val]) => ({
    key,
    def: getItemDef(key),
    target: val.Target ?? 1,
  })),
);

const style = computed(() => {
  if (!tooltipRef.value)
    return {
      left: `${props.x}px`,
      top: `${props.y}px`,
      transform: "translate(0, 0)",
    };
  const rect = tooltipRef.value.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = props.x + 12;
  let top = props.y + 12;
  if (left + rect.width > vw) left = vw - rect.width - 10;
  if (left < 0) left = 10;
  if (top + rect.height > vh) top = vh - rect.height - 10;
  if (top < 0) top = 10;
  return { left: `${left}px`, top: `${top}px`, transform: "translate(0, 0)" };
});

onMounted(() => {
  if (tooltipRef.value) document.body.appendChild(tooltipRef.value);
});
onUnmounted(() => {
  if (tooltipRef.value && tooltipRef.value.parentNode)
    tooltipRef.value.parentNode.removeChild(tooltipRef.value);
});
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="show && def"
        ref="tooltipRef"
        class="fixed z-[9999] bg-from/90 py-4 px-5 rounded-md pointer-events-none w-80 text-sm"
        :style="style"
      >
        <h3 class="text-lg font-semibold">{{ def.Name }}</h3>
        <p
          v-if="def.Description"
          class="text-white/50 text-xs mt-1"
          v-html="def.Description"
        />
        <div class="border-t border-white/10 my-3" />

        <!-- Ingredientes -->
        <template v-if="ingredients.length > 0">
          <div class="grid gap-2">
            <template
              v-for="ing in ingredients"
              :key="`crafting-${item.key}-${ing.key}`"
            >
              <div
                v-if="ing.def"
                :class="[
                  'relative overflow-hidden bg-white/5 ring-1 ring-white/[0.08] rounded-md py-1 px-2 text-xs text-white/50 leading-5 flex items-center gap-2 bg-gradient-to-l',
                  {
                    'from-common/10': ing.def.Rarity === 'common',
                    'from-rare/10': ing.def.Rarity === 'rare',
                    'from-epic/10': ing.def.Rarity === 'epic',
                    'from-legendary/10': ing.def.Rarity === 'legendary',
                  },
                ]"
              >
                <div
                  class="relative size-7 bg-center bg-contain bg-no-repeat"
                  :style="
                    ing.def.Index != null
                      ? { backgroundImage: `url(${itemImage(ing.def.Index)})` }
                      : {}
                  "
                />
                <p
                  :class="[
                    'relative truncate',
                    {
                      'text-common': ing.def.Rarity === 'common',
                      'text-rare': ing.def.Rarity === 'rare',
                      'text-epic': ing.def.Rarity === 'epic',
                      'text-legendary': ing.def.Rarity === 'legendary',
                    },
                  ]"
                >
                  {{ new Intl.NumberFormat("pt-BR").format(ing.target) }}x
                  {{ ing.def.Name }}
                </p>
                <Corner
                  v-if="ing.def.Rarity && rarityNames[ing.def.Rarity]"
                  :class="[
                    'absolute bottom-0 right-0 z-0 size-3',
                    {
                      'text-common': ing.def.Rarity === 'common',
                      'text-rare': ing.def.Rarity === 'rare',
                      'text-epic': ing.def.Rarity === 'epic',
                      'text-legendary': ing.def.Rarity === 'legendary',
                    },
                  ]"
                />
              </div>
            </template>
          </div>
          <div class="border-t border-white/10 my-3" />
        </template>

        <!-- Stats -->
        <div class="text-xs space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="text-white/50">Peso:</span>
            <span>
              {{
                new Intl.NumberFormat("pt-BR", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                }).format(def.Weight ?? 0)
              }}
              Kg
            </span>
          </div>
          <div
            v-if="def.Economy && def.Economy > 0"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Economia:</span>
            <span
              >{{ theme.currency
              }}{{ new Intl.NumberFormat("pt-BR").format(def.Economy) }}</span
            >
          </div>
          <div
            v-if="def.Rarity && rarityNames[def.Rarity]"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Raridade:</span>
            <span
              :class="{
                'text-common': def.Rarity === 'common',
                'text-rare': def.Rarity === 'rare',
                'text-epic': def.Rarity === 'epic',
                'text-legendary': def.Rarity === 'legendary',
              }"
              >{{ rarityNames[def.Rarity] }}</span
            >
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
