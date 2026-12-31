export function filterServices(services, query, duration) {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return services.filter(service => {
        if (duration !== '' && service.consumeMinutes !== duration) return false
        if (!words.length) return true
        const text = service.name.toLowerCase()
        return words.every(word => text.includes(word))
    })
}

function servicePrice({serviceAmount}) {
    if (serviceAmount == null || String(serviceAmount).trim() === '') return null
    const amount = Number(serviceAmount)
    return Number.isFinite(amount) ? amount : null
}

// 只排序展示副本。相同价格保留门店顺序，未标价的项目始终放在末尾。
export function sortByPrice(services, order) {
    if (order !== 'asc' && order !== 'desc') return services
    return [...services].sort((a, b) => {
        const left = servicePrice(a)
        const right = servicePrice(b)
        if (left === right) return 0
        if (left === null) return 1
        if (right === null) return -1
        return order === 'asc' ? left - right : right - left
    })
}

export function groupTimes(slots) {
    const groups = {morning: [], afternoon: [], evening: []}
    for (const slot of slots) {
        const hour = Number(slot.slice(11, 13))
        const period = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
        groups[period].push(slot)
    }
    return Object.entries(groups).filter(([, times]) => times.length).map(([name, slots]) => ({name, slots}))
}

export function dayLabels(days, locale) {
    // The dates are already local to the store. Use UTC for both parsing and display
    // so a visitor's timezone cannot shift the weekday or the date.
    const language = {zh: 'zh-CN', es: 'es-ES'}[locale] || 'en-US'
    const weekday = new Intl.DateTimeFormat(language, {weekday: 'short', timeZone: 'UTC'})
    const date = new Intl.DateTimeFormat(language, {month: 'numeric', day: 'numeric', timeZone: 'UTC'})
    return Object.fromEntries(days.map(day => {
        const value = new Date(day + 'T00:00:00Z')
        return [day, {weekday: weekday.format(value), date: date.format(value)}]
    }))
}

// 活动只在店内结算。时段接口即便有 Happy Time，展示和结算入口也要一起关闭。
export function paymentOptions({offer, slots, party, skillCount, selectedSlot, checkoutEnabled}) {
    if (offer || party || !slots.enabled) return {happyPrices: {}, canPrepay: false}
    return {
        happyPrices: slots.prices,
        canPrepay: skillCount === 1 && (slots.prices[selectedSlot] != null || checkoutEnabled),
    }
}
