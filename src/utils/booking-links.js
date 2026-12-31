import {TENANT} from '../constants/home-content.js'

function first(value) {
    return String((Array.isArray(value) ? value[0] : value) || '').trim()
}

// 与活动无关。来源缺省为 Google，只有推荐码的访问保留本站渠道。
export function landingParams(query, tenant = TENANT) {
    const key = first(query.platform).toLowerCase()
    const google = first(query.google).toLowerCase() === 'google'
    const platform = google ? 'google' : Object.hasOwn(tenant.platforms, key) ? key : ''
    const ref = first(query.ref)
    return {platform, referralCode: ref.length <= 100 ? ref : ''}
}

export function channelOf({platform, referralCode}) {
    return platform === 'google' || (!platform && !referralCode) ? 'google' : ''
}

export function attribution({platform, referralCode}, channel, tenant = TENANT) {
    if (channel === 'google') return {sourceCode: 5}
    const params = {}
    if (Object.hasOwn(tenant.platforms, platform)) params.sourceCode = tenant.platforms[platform]
    if (referralCode) params.referralCode = referralCode
    return params
}

// 文案和适用范围只取自配置。门店可用同码覆盖，enabled=false 表示明确退出。
export function resolveOffer(value, store, tenant = TENANT) {
    const codes = Array.isArray(value) ? value : [value]
    const code = first(value)
    if (!code || codes.some(x => first(x) !== code)) return null
    const match = item => item.code === code
    const local = store?.offers?.find(match)
    const offer = local ?? tenant.offers?.find(match)
    if (!offer?.enabled) return null
    if (store && offer.storeIds && !offer.storeIds.includes(store.id)) return null
    return offer
}

export function offerForStore(query, previous, next) {
    if (resolveOffer(query.offer, previous) && !resolveOffer(query.offer, next)) {
        const {offer, ...rest} = query
        return rest
    }
    return query
}
