<template>
  <div ref="root" class="spa-select">
    <button type="button" class="select-trigger" role="combobox"
            :aria-label="label" :aria-expanded="open" :aria-controls="id"
            :aria-activedescendant="open ? id + '-' + active : undefined"
            @click="toggle" @keydown="navigate">
      <SpaIcon v-if="icon" :name="icon" size="20px"/>
      <span>{{ selected.short || selected.label }}</span>
      <SpaIcon name="expand_more" size="18px" class="select-arrow"/>
    </button>
    <ul v-show="open" :id="id" role="listbox" :aria-label="label" class="select-menu" :class="{above}">
      <li v-for="(option, index) in options" :key="option.value" :id="id + '-' + index"
          role="option" :aria-selected="modelValue === option.value" :class="{active: active === index}"
          @pointermove="active = index" @mousedown.prevent @click="choose(index)">
        {{ option.label }}
        <SpaIcon v-if="modelValue === option.value" name="check" size="18px"/>
      </li>
    </ul>
  </div>
</template>

<script setup>
import {computed, onBeforeUnmount, ref, useId, nextTick} from 'vue'
import SpaIcon from './SpaIcon.vue'

const props = defineProps({
  label: String,
  options: {type: Array, required: true},
  icon: String,
  modelValue: {type: [String, Number], required: true},
})
const emit = defineEmits(['update:modelValue'])
const id = useId()
const root = ref(null)
const open = ref(false)
const above = ref(false)
const active = ref(0)
const selected = computed(() => props.options.find(o => o.value === props.modelValue) || props.options[0])

function close() {
  open.value = false
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
}
function outside(e) {
  if (!root.value.contains(e.target)) close()
}
function reveal() {
  nextTick(() => document.getElementById(id + '-' + active.value)?.scrollIntoView({block: 'nearest'}))
}
function toggle() {
  if (open.value) return close()
  const rect = root.value.getBoundingClientRect()
  above.value = window.innerHeight - rect.bottom < 260 && rect.top > 320
  active.value = props.options.indexOf(selected.value)
  open.value = true
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
  reveal()
}
function choose(index) {
  // 选中与浏览器默认值相同的语言也算手动选择。
  emit('update:modelValue', props.options[index].value)
  close()
}
function navigate(e) {
  if (e.key === 'Tab' || e.key === 'Escape') return close()
  if (!['ArrowUp', 'ArrowDown', 'Enter', ' ', 'Home', 'End'].includes(e.key)) return
  e.preventDefault()
  if (!open.value) return toggle()
  if (e.key === 'Enter' || e.key === ' ') return choose(active.value)
  const last = props.options.length - 1
  if (e.key === 'Home') active.value = 0
  if (e.key === 'End') active.value = last
  if (e.key === 'ArrowUp') active.value = Math.max(0, active.value - 1)
  if (e.key === 'ArrowDown') active.value = Math.min(last, active.value + 1)
  reveal()
}
onBeforeUnmount(close)
</script>

<style scoped lang="scss">
.spa-select {
  position: relative;
  min-width: 0;
  color: #332524;
  font: 500 16px/1.35 'Segoe UI', system-ui, sans-serif;
}
.select-trigger, .select-menu li {
  display: flex;
  align-items: center;
  gap: 9px;
  cursor: pointer;
  text-align: left;
}
.select-trigger {
  width: 100%;
  height: 100%;
  min-height: 46px;
  color: inherit;
  font: inherit;
  padding: 0 16px;
  border: 1px solid #d8cfcd;
  border-radius: 12px;
  background: #fff;
  transition: border-color .15s, box-shadow .15s;
  span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .spa-icon:first-child { color: #cc2e2d; }
  &:hover, &[aria-expanded=true] { border-color: #cc2e2d; }
  &[aria-expanded=true] {
    box-shadow: 0 0 0 3px #cc2e2d12;
    .select-arrow { transform: rotate(180deg); }
  }
}
.select-arrow { margin-left: auto; color: #655756; transition: transform .18s; }
.select-menu {
  position: absolute;
  z-index: 8;
  top: calc(100% + 7px);
  right: 0;
  width: max-content;
  min-width: max(100%, 154px);
  max-width: min(86vw, 360px);
  max-height: min(40dvh, 248px);
  overflow-y: auto;
  overscroll-behavior: contain;
  list-style: none;
  margin: 0;
  padding: 5px;
  background: #fff;
  border: 1px solid #ecdfdd;
  border-radius: 16px;
  box-shadow: 0 12px 32px #47232020;
  &.above { top: auto; bottom: calc(100% + 7px); }
  li {
    justify-content: space-between;
    padding: 10px 12px;
    min-height: 43px;
    font-size: 15px;
    border-radius: 10px;
    &.active { background: #fff1ef; }
    &[aria-selected=true] { color: #bc2726; font-weight: 650; }
  }
}
.promo-select {
  flex: 1;
  .select-trigger { border-radius: 100px; }
  .select-menu { right: auto; left: 0; }
}
.language-select .select-trigger {
  min-height: 40px;
  gap: 5px;
  padding: 0;
  background: transparent;
  border: none;
  box-shadow: none;
  font-size: 14px;
  font-weight: 650;
  color: inherit;
  &:hover, &[aria-expanded=true] { color: #cc2e2d; }
}
.language-select { color: inherit; flex: none; }
.language-select .select-menu { color: #332524; left: 0; right: auto; }
.promo-topbar .language-select .select-menu { left: auto; right: 0; }
@media (max-width: 780px) {
  .select-trigger { padding: 0 13px; gap: 6px; font-size: 14px; }
  .promo-select .select-trigger { padding-left: 10px; }
}
@media (max-width: 349px) {
  .promo-select .select-trigger { padding-left: 14px; }
  .promo-select .spa-icon:first-child { display: none; }
}
@media (max-width: 520px) {
  .language-select .select-trigger { gap: 1px; }
  .language-select .spa-icon:first-child { display: none; }
}
</style>
