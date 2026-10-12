<script setup>
import { ref, computed, watch } from "vue";
import { Swiper, SwiperSlide } from "swiper/vue";
import { Mousewheel } from "swiper/modules";
import { useSettingsStore } from "@stores/settings";
import fetchNui from "@utils/fetchNui";
import { formatKey } from "@utils/format";
import { getItemName } from "@stores/theme";
import { useFavorites } from "@composables/useFavorites";

const { isFavorite } = useFavorites();

const settings = useSettingsStore();
import CraftCard from "@components/CraftCard.vue";
import QueueItem from "@components/QueueItem.vue";
import FabricarDialog from "@components/FabricarDialog.vue";
import Dialog from "@components/Dialog.vue";
import Container from "@components/Container.vue";
import Empty from "@components/Empty.vue";
import Factory from "@icons/Factory.vue";
import Close from "@icons/Close.vue";
import Search from "@/icons/Search.vue";
import { theme } from "@stores/theme";
import PageTitle from "@/components/PageTitle.vue";
import Card from "@/components/Card.vue";

const search = ref("");
const selectedItem = ref(null);

const itemList = computed(() =>
  Object.entries(settings.items || {}).map(([key, val]) => ({ key, ...val })),
);

const filteredItems = computed(() => {
  const q = search.value.trim().toLowerCase();
  return itemList.value.filter((i) => {
    if (!q) return true;
    return (
      formatKey(i.key).toLowerCase().includes(q) ||
      getItemName(i.key).toLowerCase().includes(q)
    );
  });
});

const swiperModules = [Mousewheel];
const swiperRef = ref(null);

const pages = computed(() => {
  const all = filteredItems.value;
  const chunks = [];
  for (let i = 0; i < all.length; i += 12) chunks.push(all.slice(i, i + 12));
  return chunks.length ? chunks : [[]];
});

watch(search, () => {
  swiperRef.value?.slideTo(0, 0);
});

const onProduce = (item) => {
  selectedItem.value = item;
};

const applyResponse = (response) => {
  if (!response) return;
  if (response.Queue) settings.queue = response.Queue;
  if (response.Items) settings.items = response.Items;
};

const onProduced = (response) => applyResponse(response);

const onClaim = (id) => {
  fetchNui("Claim", { Id: id }).then(applyResponse);
};

const cancelPendingId = ref(null);

const onCancel = (id) => {
  cancelPendingId.value = id;
};

const confirmCancel = () => {
  fetchNui("Cancel", { Id: cancelPendingId.value }).then(applyResponse);
  cancelPendingId.value = null;
};
</script>

<template>
  <div class="size-full flex flex-col gap-6">
    <!-- Header -->
    <PageTitle :icon="Factory" :title="settings.title || 'Mesa de Produção'" />

    <!-- Main content -->
    <div class="flex flex-1 gap-4 min-h-0">
      <!-- Products panel -->
      <div class="flex-1 overflow-hidden flex flex-col gap-4">
        <!-- Search + Filter -->
        <div class="flex items-center gap-2 shrink-0">
          <div class="relative flex-1">
            <Search
              class="absolute top-1/2 right-4 -translate-y-1/2 size-4 text-white/50 pointer-events-none"
            />
            <input
              type="text"
              :class="[
                'relative z-10 w-full bg-white/[0.025] ring-1 ring-white/5 rounded-md py-2 pl-4 pr-12 transition',
                theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
              ]"
              placeholder="Pesquisar..."
              v-model="search"
            />
          </div>
        </div>

        <!-- Slider -->
        <div class="flex-1 overflow-hidden">
          <Swiper
            v-if="filteredItems.length > 0"
            class="size-full"
            :modules="swiperModules"
            :slides-per-view="1"
            :mousewheel="true"
            @swiper="(s) => (swiperRef = s)"
          >
            <SwiperSlide v-for="(page, i) in pages" :key="i" class="h-full">
              <div class="grid grid-cols-3 gap-2 content-start p-0.5">
                <CraftCard
                  v-for="item in page"
                  :key="item.key"
                  :item="item"
                  @produce="onProduce"
                />
              </div>
            </SwiperSlide>
          </Swiper>
          <Empty
            v-else
            :text="
              search
                ? 'Nenhum resultado encontrado.'
                : 'Nenhum item disponível.'
            "
          />
        </div>
      </div>

      <Card class="w-[22rem] shrink-0 flex flex-col p-6 px-4 space-y-4">
        <div class="flex items-center justify-between px-2">
          <p class="font-semibold">Fila de Produção</p>
          <Container class="py-1.5 px-3 text-sm whitespace-nowrap">
            {{ settings.queue.length }}
            <span v-if="settings.slots > 0" class="text-white/50">
              / {{ settings.slots }}</span
            >
          </Container>
        </div>
        <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
          <div
            v-if="settings.queue.length > 0"
            class="h-full overflow-y-auto scrollbar-hide"
          >
            <QueueItem
              v-for="(qItem, index) in settings.queue"
              :key="qItem.Id"
              :item="qItem"
              :is-first="
                index ===
                settings.queue.findIndex(
                  (q) =>
                    !q.Ready && !(q.Time?.End && settings.now >= q.Time.End),
                )
              "
              @claim="onClaim"
              @cancel="onCancel"
            />
          </div>
          <Empty v-else text="Nenhum item na fila de produção." />
        </div>
      </Card>
    </div>

    <!-- Fabricar dialog -->
    <FabricarDialog
      :item="selectedItem"
      @close="selectedItem = null"
      @produced="onProduced"
    />

    <!-- Cancel confirmation dialog -->
    <Dialog
      :show="cancelPendingId !== null"
      title="Cancelar"
      :icon="Close"
      confirm-text="CONFIRMAR"
      @close="cancelPendingId = null"
      @confirm="confirmCancel"
    >
      <div class="text-center text-sm text-white/60 space-y-2">
        <p>Você tem certeza que deseja cancelar esta produção?</p>
        <p
          >Você receberá apenas
          <span class="text-main font-semibold"
            >{{ settings.refundPercentage }}%</span
          >
          dos insumos utilizados.</p
        >
      </div>
    </Dialog>
  </div>
</template>
