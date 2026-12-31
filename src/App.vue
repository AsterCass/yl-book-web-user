<template>
  <router-view/>
  <div class="messages" popover="manual" ref="messages" role="status" aria-live="polite">
    <div v-for="note in notifications" :key="note.id" :class="note.type">{{ note.message }}</div>
  </div>
</template>

<script setup>
import {RouterView, useRoute} from "vue-router";
import {onBeforeUnmount, onMounted, ref, watch, watchEffect} from "vue";
import {notifications} from '@/utils/notification-tools'
import {i18n} from '@/i18n'
import emitter from "@/utils/bus.js";
import {initGlobalState} from "@/utils/global-tools.js";


const route = useRoute()
const messages = ref()
initGlobalState()
watchEffect(() => {
  if (route.meta.title) document.title = i18n.global.t(route.meta.title)
})
watch(() => notifications.value.length, count => {
  if (count) messages.value.showPopover?.()
  else messages.value.hidePopover?.()
}, {flush: 'post'})

function screenEventHandler() {
  emitter.emit("screenResizeEvent")
}


onMounted(() => {
  //resize
  window.addEventListener("resize", screenEventHandler);
})


onBeforeUnmount(() => {
  //resize
  window.removeEventListener("resize", screenEventHandler);
})
</script>

<style lang="scss">
@use "@fontsource/roboto-slab/index.css";
@use "@/styles/layout";
@use "@/styles/base-theme";
// markdown 渲染样式（政策弹窗 / 独立政策页共用，v-html 内容须全局命中）
@use "@/styles/base-marked";


.messages {
  position: fixed;
  inset: 16px 0 auto;
  width: min(90vw, 480px);
  margin: 0 auto;
  border: 0;
  background: transparent;
  z-index: 100;
  pointer-events: none;
  overflow: visible;
  text-align: center;
  font: 500 15px/1.45 system-ui, sans-serif;
  > div {
    padding: 12px 16px;
    margin-bottom: 8px;
    border-radius: 12px;
    color: white;
    background: #382929;
    box-shadow: 0 6px 18px #482e2826;
    &.negative, &.warning { background: #ad2827; }
    &.positive { background: #246745; }
  }
}
</style>
