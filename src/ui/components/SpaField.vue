<template>
  <label class="spa-field" :class="$props.class">
    <span>{{ label }}</span>
    <span class="field-control">
      <span v-if="prefix">{{ prefix }}</span>
      <textarea v-if="type === 'textarea'" v-model="value" v-bind="$attrs" rows="2"/>
      <input v-else v-model="value" v-bind="$attrs" :type="type"/>
    </span>
  </label>
</template>
<script setup>
defineOptions({inheritAttrs: false})
defineProps({class: String, label: String, prefix: String, type: {type: String, default: 'text'}})
const value = defineModel()
</script>
<style scoped lang="scss">
.spa-field {
  display: grid;
  gap: 5px;
  color: #3a302f;
  font-size: 14px;
  font-weight: 600;
}
.field-control {
  display: flex;
  align-items: center;
  padding: 0 13px;
  gap: 10px;
  min-height: 46px;
  border: 1px solid #d9cfcd;
  border-radius: 12px;
  background: white;
  font-size: 16px;
  font-weight: 400;
  &:hover { border-color: #df9692; }
  &:focus-within { border-color: #cc2e2d; box-shadow: 0 0 0 3px #cc2e2d12; }
  > span { color: #796a68; border-right: 1px solid #eadedd; padding-right: 10px; }
  input, textarea {
    flex: 1;
    width: 100%;
    min-width: 0;
    border: none;
    outline: none;
    color: inherit;
    font: inherit;
    background: transparent;
    margin: 0;
    padding: 10px 0;
  }
  textarea { resize: vertical; field-sizing: content; min-height: 74px; }
}
</style>
