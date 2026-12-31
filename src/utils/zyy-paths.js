import {TENANT, homeStoreFromQuery} from '../constants/home-content.js'

export const brandPath = '/' + TENANT.id
export const smsPath = brandPath + '/sms'

export function storePath(id) {
    return id ? brandPath + '/' + id : brandPath
}

// 旧二维码只在入口处转换一次。明确指定的路径（含失效门店）优先。
export function bookingDestination(to) {
    const {store, ads, ...query} = to.query
    const path = to.path.toLowerCase().replace(/\/+$/, '') || '/'
    const branch = to.params.branch || store
    if (path === '/google') {
        query.platform = 'google'
        delete query.ref
        delete query.offer
    }
    return {path: storePath(homeStoreFromQuery(branch)?.id), query, hash: to.hash, replace: true}
}

export function normalizeBookingRoute(to) {
    if (to.name === 'smsProgram' && ('store' in to.query || 'ads' in to.query)) {
        const {store, ads, ...query} = to.query
        return {path: to.path, query, hash: to.hash, replace: true}
    }
    if (to.name !== 'index') return
    const dest = bookingDestination(to)
    if (to.path !== dest.path || 'store' in to.query || 'ads' in to.query) return dest
}

export function bookingRoutes(component, smsComponent) {
    return [
        {
            path: '/',
            alias: ['/index', '/promo', '/google', '/login', '/dashboard', '/my', '/doc'],
            redirect: bookingDestination,
        },
        {
            path: smsPath,
            alias: '/sms',
            name: 'smsProgram',
            component: smsComponent,
            meta: {title: 'smsProgram.title'},
        },
        {path: brandPath + '/:branch?', name: 'index', component},
    ]
}

// 未知租户的来源、活动或凭证不能落到默认租户上。
export const unknownPage = {path: '/:catchAll(.*)*', redirect: () => ({path: brandPath, query: {}, hash: ''})}
