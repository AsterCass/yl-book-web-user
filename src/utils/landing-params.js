import {useGlobalStateStore} from '@/utils/global-state.js'
import {attribution, channelOf, landingParams} from './booking-links.js'

// 在路由规范化完成后更新。换店保留同一链接的归因，清空参数时不沿用旧值。
export function captureLandingParams(query) {
    const {platform, referralCode} = landingParams(query)
    useGlobalStateStore().updateLandingParams(platform, referralCode)
}

export function homeChannel() {
    return channelOf(useGlobalStateStore())
}

export function buildAttributionParams() {
    return attribution(useGlobalStateStore())
}

export function bookingAttributionParams() {
    const state = useGlobalStateStore()
    return attribution(state, channelOf(state))
}
