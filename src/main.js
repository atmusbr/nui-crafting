import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "@router";
import isBrowser from "@utils/isBrowser";
import "./style.css";
import "swiper/css";
import "swiper/css/free-mode";

async function bootstrap() {
  if (import.meta.env.DEV && isBrowser()) {
    await import("./mock/browser");
  }
  createApp(App).use(createPinia()).use(router).mount("#app");
}
bootstrap();
