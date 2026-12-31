import tenant from './tenants/zyy.json' with {type: 'json'}
import sms from './tenants/zyy-sms.json' with {type: 'json'}
import brand from './stores/brand.json' with {type: 'json'}
import manhattan from './stores/manhattan.json' with {type: 'json'}
import brooklyn from './stores/brooklyn.json' with {type: 'json'}
import zen from './stores/zen.json' with {type: 'json'}

// 每个对象都是一份独立的展示配置。品牌页只用于未指定门店的入口，不与门店字段合并。
// 实际可约项目、价格与时段仍以预约接口为准。
export const HOME_STORES = [manhattan, brooklyn, zen]
export const BRAND_PAGE = brand
// 当前接口只服务一个预约租户。将品牌、门店、短信与活动组合在这一处。
export const TENANT = {...tenant, brand, stores: HOME_STORES, sms}

function storeKey(value) {
    const raw = Array.isArray(value) ? value[0] : value
    return String(raw || '').trim().toLowerCase()
}

export function homeStoreFromQuery(value) {
    const id = storeKey(value)
    return HOME_STORES.find(store => store.id === id) || null
}

// 无门店参数才是品牌首页。未知门店不展示品牌或其他门店的内容。
export function showcasePage(value) {
    if (!storeKey(value)) return BRAND_PAGE
    return homeStoreFromQuery(value) || {}
}

export function localized(field, language) {
    return typeof field === 'string' ? field : field?.[language]
}

// 只有品牌页按自己的 catalogStoreIds 合并各店的展示项目，保留顺序并去重。
export function homeServiceGroups(store) {
    if (store && store.id !== BRAND_PAGE.id) return store.serviceGroups || []
    const groups = new Map()
    for (const id of BRAND_PAGE.catalogStoreIds || []) {
        const location = homeStoreFromQuery(id)
        for (const group of location?.serviceGroups || []) {
            if (!groups.has(group.id)) groups.set(group.id, {...group, items: []})
            const items = groups.get(group.id).items
            for (const item of group.items || []) {
                if (!items.some(existing => existing.key === item.key)) items.push(item)
            }
        }
    }
    return [...groups.values()]
}

// 未设置或当前语言缺失的区块不展示，导航与正文使用同一份结果。
export function pageSections(page, language) {
    const about = page.about
    const title = localized(about?.title, language)
    const subtitle = localized(about?.subtitle, language)
    const paragraphs = (about?.paragraphs || []).map(p => localized(p, language)).filter(Boolean)
    const gallery = page.gallery?.filter(Boolean) || []
    const image = about?.image
    const hasStory = Boolean(title || subtitle || paragraphs.length)
    const hasPhotos = Boolean(image || gallery.length)
    const testimonials = (page.testimonials || []).filter(review => localized(review.text, language))
    const serviceGroups = homeServiceGroups(page)
        .filter(group => localized(group.title, language) && localized(group.shortTitle, language))
        .map(group => ({...group, items: (group.items || []).filter(item => localized(item.name, language))}))
        .filter(group => group.items.length)
    const sections = []
    if (serviceGroups.length) sections.push('services')
    if (hasStory || hasPhotos) sections.push('about')
    sections.push('locations')
    if (testimonials.length) sections.push('reviews')
    return {sections, serviceGroups, title, subtitle, paragraphs, gallery, image, hasStory, hasPhotos, testimonials}
}
