<template>
  <dialog ref="dialog" class="spa-dialog" @cancel.prevent="dismiss" @click.self="dismiss">
    <slot v-if="visible"/>
  </dialog>
</template>
<script setup>
import {ref, watch} from 'vue'

const visible = defineModel({type: Boolean})
const props = defineProps({persistent: Boolean})
const emit = defineEmits(['hide'])
const dialog = ref(null)
function dismiss() {
  if (!props.persistent) visible.value = false
}
watch([visible, dialog], ([show, el]) => {
  if (!el) return
  if (show) el.showModal()
  else if (el.open) {
    el.close()
    emit('hide')
  }
}, {flush: 'post'})
</script>
<style>
html:has(.spa-dialog[open]) { overflow: hidden; }
.spa-dialog {
  padding: 0;
  border: 0;
  border-radius: 18px;
  background: white;
  max-width: 96vw;
  max-height: 90dvh;
  box-shadow: 0 16px 60px #27131233;
  color: inherit;
}
.spa-dialog::backdrop { background: #23141570; }
</style>
