import { defineStore } from "pinia";
import { ref } from "vue";

export const useSettingsStore = defineStore("settings", () => ({
  display: ref(false),
  player: ref({ Name: "", Avatar: "", Passport: 0 }),
  items: ref({}),
  queue: ref([]),
  title: ref(""),
  name: ref(""),
  slots: ref(0),
  refundPercentage: ref(50),
  now: ref(Math.floor(Date.now() / 1000)),
}));
