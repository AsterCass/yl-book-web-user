import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {BRAND_PAGE, HOME_STORES, homeStoreFromQuery, localized, pageSections, showcasePage} from '../src/constants/home-content.js'

test('only an unscoped link opens the brand showcase', () => {
    for (const value of [undefined, null, '', '  ']) assert.equal(showcasePage(value), BRAND_PAGE)
    assert.equal(showcasePage([' ZEN ', 'brooklyn']).id, 'zen')
    const unknown = showcasePage('unknown')
    assert.equal(unknown.id, undefined)
    assert.deepEqual(pageSections(unknown, 'zh').sections, ['locations'])
})

test('Zen has its own hero image and localized headline for head spa and massage', () => {
    const zen = showcasePage('zen')
    assert.ok(zen.heroImage)
    assert.notEqual(zen.heroImage, BRAND_PAGE.heroImage)
    for (const locale of ['en', 'zh', 'es']) {
        for (const field of ['headline', 'highlight']) {
            const text = localized(zen[field], locale)
            assert.ok(text?.trim())
            assert.notEqual(text, localized(BRAND_PAGE[field], locale))
        }
    }
})

test('a missing store field never inherits content from the brand or another language', () => {
    const page = {id: 'example', about: {title: {zh: '介绍'}}, testimonials: [{text: {zh: '评价'}}]}
    const content = pageSections(page, 'es')
    assert.equal(localized({en: 'English only'}, 'es'), undefined)
    assert.equal(localized('Raw name', 'es'), 'Raw name')
    assert.deepEqual(content.sections, ['locations'])
    assert.equal(content.serviceGroups.length, 0)
    assert.equal(content.hasPhotos, false)
    assert.equal(content.hasStory, false)
    assert.equal(content.testimonials.length, 0)
    assert.deepEqual(pageSections(page, 'zh').sections, ['about', 'locations', 'reviews'])
    page.serviceGroups = [{title: 'Group', shortTitle: 'Group', items: [{name: {zh: '项目'}}]}]
    assert.deepEqual(pageSections(page, 'es').sections, ['locations'])
    assert.deepEqual(pageSections(page, 'zh').sections, ['services', 'about', 'locations', 'reviews'])
})

test('branch galleries, testimonials and catalogs are independent', () => {
    const ny = ['manhattan', 'brooklyn'].map(homeStoreFromQuery)
    const zen = homeStoreFromQuery('zen')
    for (const store of ny) {
        const content = pageSections(store, 'en')
        assert.equal(content.hasPhotos, false)
        assert.deepEqual(content.testimonials, [])
        assert.deepEqual(content.sections, ['services', 'locations'])
        assert.ok(store.serviceGroups.length)
    }
    assert.notEqual(ny[0].serviceGroups[0].items[0], ny[1].serviceGroups[0].items[0])
    assert.equal(zen.gallery.length, 7)
    assert.deepEqual(zen.testimonials.map(review => review.id), ['t5', 't6'])
    assert.equal(BRAND_PAGE.testimonials.length, 6)
    assert.deepEqual(BRAND_PAGE.gallery, [])
    for (const page of [BRAND_PAGE, ...HOME_STORES]) {
        const files = [page.logo, page.heroImage, page.about?.image, ...page.gallery].filter(Boolean)
        for (const file of files) assert.ok(existsSync(new URL('../public' + file, import.meta.url)), file)
    }
})
