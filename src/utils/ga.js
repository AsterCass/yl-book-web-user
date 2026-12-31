import {isAdOptedOut} from "@/utils/pixel.js";


// 首次进入门店时由 initAnalytics 加载。未配置 GA 或已通过 GPC / Do Not Sell 退出时不加载。
const GA_ID = import.meta.env.VITE_GA_ID

// Google Ads「网站预约」转化（2026-11-19）：send_to = 账号 ID/转化标签（.env.production 两项拼起来），任一项没配就是空串 = 不报
const ADS_BOOK_SEND_TO = import.meta.env.VITE_GADS_ID && import.meta.env.VITE_GADS_BOOK_LABEL
    ? `${import.meta.env.VITE_GADS_ID}/${import.meta.env.VITE_GADS_BOOK_LABEL}`
    : ''

/** gtag 能用：已加载（不是本地开发、没被广告拦截插件挡掉）且访客没有选择退出 */
function gtagReady() {
    return typeof window !== 'undefined' && typeof window.gtag === 'function' && !isAdOptedOut()
}

/**
 * 发一个 GA 事件。没加载 GA（本地开发 / 已退出 / 被广告拦截插件挡掉）时什么都不做，不报错。
 * 只发给 GA（send_to）：同一份 gtag 还配了 Google Ads，不指定的话预约步骤事件也会一并发给 Ads
 */
export function gaEvent(name, params) {
    if (!gtagReady()) {
        return
    }
    window.gtag('event', name, {...params, send_to: GA_ID})
}

/**
 * 报一次 Google Ads「网站预约」转化：只在预约提交成功那一刻调（不是成功页一打开就报），刷新页面不会重复计数，
 * transaction_id 取后端返回的预约单号，用于去重。value 为本次预约原价合计（美元）
 */
export function adsBookConversion(value, transactionId) {
    if (!transactionId || !ADS_BOOK_SEND_TO || !gtagReady()) {
        return
    }
    window.gtag('event', 'conversion', {send_to: ADS_BOOK_SEND_TO, value, currency: 'USD', transaction_id: transactionId})
}

// 仅在门店链接首次落地时初始化，保留原始门店归因。店内切换不会覆盖它。
let landingStore = ''
export function gaStore() {
    return landingStore
}

export function initAnalytics(store) {
    landingStore = store || ''
    if (!store || !/^G-[A-Z0-9]+$/.test(GA_ID) || isAdOptedOut()) return
    const tag = document.createElement('script')
    tag.async = true
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID
    document.head.appendChild(tag)
    window.dataLayer = window.dataLayer || []
    window.gtag = function () { window.dataLayer.push(arguments) }
    window.gtag('consent', 'default', {ad_personalization: 'denied'})
    window.gtag('js', new Date())
    window.gtag('set', {store})
    window.gtag('config', GA_ID, {cookie_expires: 60 * 60 * 24 * 365})
    const adsId = import.meta.env.VITE_GADS_ID
    if (/^AW-[0-9]+$/.test(adsId)) window.gtag('config', adsId)
}

/** 当场停用 GA（GA 官方开关 window['ga-disable-<ID>']）：「Do Not Sell」打开退出时调用，页面随后刷新就不再加载 */
export function disableGa() {
    if (GA_ID && typeof window !== 'undefined') {
        window['ga-disable-' + GA_ID] = true
    }
}
