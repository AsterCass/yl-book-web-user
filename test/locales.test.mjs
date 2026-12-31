import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BRAND_PAGE, HOME_STORES, TENANT} from '../src/constants/home-content.js'

function messages(locale) {
    return JSON.parse(readFileSync(new URL('../src/i18n/' + locale + '.json', import.meta.url), 'utf8'))
}

function validate(base, target, prefix) {
    assert.deepEqual(Object.keys(target).sort(), Object.keys(base).sort(), prefix)
    for (const [key, value] of Object.entries(base)) {
        const path = prefix + '.' + key
        if (typeof value === 'object') {
            validate(value, target[key], path)
        } else {
            assert.ok(typeof target[key] === 'string' && target[key].length, path)
            const params = text => (text.match(/\{\w+\}/g) || []).sort()
            assert.deepEqual(params(target[key]), params(value), path)
        }
    }
}

for (const locale of ['zh', 'es']) {
    test(locale + ' has all static messages and interpolation variables', () => {
        validate(messages('en'), messages(locale), locale)
        validate(TENANT.sms.en, TENANT.sms[locale], locale + '.sms')
        validate(TENANT.notices.en, TENANT.notices[locale], locale + '.notices')
        for (const {code, content} of TENANT.offers) {
            validate(content.en, content[locale], locale + '.offers.' + code)
        }
    })
}

test('Spanish covers the static location, category and review copy', () => {
    function translated(item) {
        if (item) assert.ok(item.es?.trim(), item.en)
    }
    for (const store of [BRAND_PAGE, ...HOME_STORES]) {
        for (const field of [store.name, store.shortName, store.hours, store.notes, store.about?.title,
            store.about?.subtitle, store.heroTitle, store.footerBrand, store.headline, store.highlight,
            store.intro, store.membershipNote]) translated(field)
        store.testimonials.forEach(review => translated(review.text))
        store.about?.paragraphs.forEach(translated)
        for (const group of store.serviceGroups || []) {
            translated(group.title)
            translated(group.shortTitle)
            group.items.forEach(item => translated(item.desc))
        }
    }
})
