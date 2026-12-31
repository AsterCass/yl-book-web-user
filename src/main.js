import {createApp} from 'vue'
import {i18n} from '@/i18n';
import router from "@/router";
import 'animate.css'
import App from './App.vue'
import {createPinia} from 'pinia'
import {createPersistedStatePlugin} from "@/utils/global-state";
import {initPixel} from '@/utils/pixel'


const app = createApp(App)

const pinia = createPinia()
pinia.use(createPersistedStatePlugin())

app.use(pinia)
app.use(i18n)

app.use(router)
initPixel()

app.mount('#app')
