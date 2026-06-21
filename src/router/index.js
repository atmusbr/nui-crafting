import { createRouter, createWebHashHistory } from "vue-router";
import Crafting from "@views/Crafting.vue";

const routes = [
  { path: "/", name: "Crafting", component: Crafting }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

export default router;
