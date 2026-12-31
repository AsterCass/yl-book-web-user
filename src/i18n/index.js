import {createI18n} from 'vue-i18n'
import en from './en.json'
import zh from './zh.json'
import es from './es.json'

import {TENANT} from '../constants/home-content.js'

// 短信说明页、预约确认页和短信提示框共用同一版同意文案。
for (const [lang, messages] of Object.entries({en, zh, es})) {
    messages.smsProgram = TENANT.sms[lang]
}

export const i18n = createI18n({
    legacy: false,
    locale: 'en',
    fallbackLocale: 'en',
    messages: {en, zh, es},
})

export function setLocale(lang) {
    i18n.global.locale.value = lang
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang
}
