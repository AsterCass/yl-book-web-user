<template>
  <SpaSelect class="language-select" icon="language" :label="$t('language')" :options="languages"
             :model-value="$i18n.locale" @update:model-value="updateLanguage"/>
</template>
<script setup>
import {languages} from '@/i18n/language'
import {updateLanguage} from '@/utils/global-tools'
import SpaSelect from './SpaSelect.vue'
</script>
