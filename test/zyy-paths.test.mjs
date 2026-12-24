import test from 'node:test'
import assert from 'node:assert/strict'
import {createMemoryHistory, createRouter} from 'vue-router'
import {displayStore, zyyAliases} from '../src/utils/zyy-paths.js'
import {HOME_STORES, homeServiceGroups, homeStoreFromQuery} from '../src/constants/home-content.js'

test('ZYY aliases cannot absorb payment, token or unknown paths', () => {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            {path: '/', name: 'home', alias: zyyAliases, component: {}},
            {path: '/:rest(.*)', name: 'other', component: {}},
        ],
    })
    for (const path of ['/zyy', '/zyy/zen/', '/zyy/brooklyn', '/zyy/manhattan']) {
        assert.equal(router.resolve(path).name, 'home')
    }
    for (const path of ['/zyy/unknown', '/survey/X', '/c/X', '/booking/cancel/X', '/google', '/auth/google/callback']) {
        assert.equal(router.resolve(path).name, 'other')
    }
    assert.equal(router.resolve('/?payment=X').query.payment, 'X')
})

test('path takes precedence over the query and legacy links keep their selection', () => {
    for (const id of ['manhattan', 'brooklyn', 'zen']) {
        const store = homeStoreFromQuery(displayStore('/zyy/' + id, 'other'))
        assert.equal(store.id, id)
        assert.equal(homeServiceGroups(store), store.serviceGroups)
    }
    assert.equal(displayStore('/ZYY/Zen/', 'brooklyn'), 'zen')
    assert.equal(displayStore('/google', 'zen'), 'zen')
    assert.equal(displayStore('/zyy', 'manhattan'), 'manhattan')
})

test('default showcase keeps the combined NYC offering and separate stores', () => {
    assert.equal(displayStore('/zyy'), undefined)
    const keys = groups => groups.flatMap(group => group.items.map(item => group.id + '/' + item.key))
    const expected = HOME_STORES.filter(s => ['manhattan', 'brooklyn'].includes(s.id))
    assert.equal(expected.length, 2)
    const merged = keys(homeServiceGroups(null))
    assert.deepEqual(new Set(merged), new Set(expected.flatMap(s => keys(s.serviceGroups))))
    assert.equal(merged.length, new Set(merged).size)
})
