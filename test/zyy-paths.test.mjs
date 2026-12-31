import test from 'node:test'
import assert from 'node:assert/strict'
import {createMemoryHistory, createRouter} from 'vue-router'
import {bookingRoutes, normalizeBookingRoute, unknownPage} from '../src/utils/zyy-paths.js'
import {HOME_STORES, homeServiceGroups, homeStoreFromQuery} from '../src/constants/home-content.js'

function makeRouter() {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [...bookingRoutes({}, {}), unknownPage],
    })
    router.beforeEach(normalizeBookingRoute)
    return router
}

test('old landing paths resolve to the brand and preserve payment callbacks', async () => {
    const router = makeRouter()
    for (const path of ['/', '/index', '/promo', '/login', '/dashboard', '/my', '/doc']) {
        await router.push(path + '?ref=A%2BB')
        assert.equal(router.currentRoute.value.fullPath, '/zyy?ref=A%2BB')
        assert.ok(!router.currentRoute.value.params.branch)
    }
    await router.push('/?payment=R&abandon=1')
    assert.equal(router.currentRoute.value.fullPath, '/zyy?payment=R&abandon=1')
    await router.push('/google?platform=ins&ref=X&offer=first50&gclid=Y')
    assert.deepEqual(router.currentRoute.value.query, {platform:'google', gclid:'Y'})
})

test('branch paths take precedence, legacy store links convert once, unknown stores unselect', async () => {
    const router = makeRouter()
    for (const id of ['manhattan', 'brooklyn', 'zen']) {
        const store = homeStoreFromQuery(id)
        assert.equal(homeServiceGroups(store), store.serviceGroups)
        await router.push('/ZYY/' + id.toUpperCase() + '/?store=other&ads=no&offer=first50')
        assert.equal(router.currentRoute.value.fullPath, '/zyy/' + id + '?offer=first50')
        assert.equal(router.currentRoute.value.params.branch, id)
    }
    await router.push('/promo?store=zen&platform=fb&ref=A&ads=no#booking')
    assert.equal(router.currentRoute.value.fullPath, '/zyy/zen?platform=fb&ref=A#booking')
    await router.push('/zyy/bad?store=zen&ref=A')
    assert.equal(router.currentRoute.value.fullPath, '/zyy?ref=A')
    await router.push('/zyy?store=missing')
    assert.equal(router.currentRoute.value.fullPath, '/zyy')
})

test('tenant SMS takes precedence over branches, platform paths stay independent', async () => {
    const router = makeRouter()
    for (const path of ['/sms', '/zyy/sms']) {
        assert.equal(router.resolve(path).name, 'smsProgram')
        assert.equal(router.resolve(path).path, path)
    }
    for (const path of ['/survey/X', '/c/X', '/booking/cancel/X', '/terms', '/privacy', '/auth/github/callback']) {
        assert.equal(router.resolve(path).name, undefined)
    }
    for (const path of ['/unknown', '/other/zen', '/zyy/zen/extra', '/404']) {
        await router.push(path + '?store=zen&ref=unknown&offer=first50#other')
        assert.equal(router.currentRoute.value.fullPath, '/zyy')
    }
})

test('default showcase keeps the combined NYC offering and separate stores', () => {
    const keys = groups => groups.flatMap(group => group.items.map(item => group.id + '/' + item.key))
    const expected = HOME_STORES.filter(s => ['manhattan', 'brooklyn'].includes(s.id))
    assert.equal(expected.length, 2)
    const merged = keys(homeServiceGroups(null))
    assert.deepEqual(new Set(merged), new Set(expected.flatMap(s => keys(s.serviceGroups))))
    assert.equal(merged.length, new Set(merged).size)
})
