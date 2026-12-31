import test from 'node:test'
import assert from 'node:assert/strict'
import {paymentOptions} from '../src/ui/views/booking/presentation.js'
import {TENANT} from '../src/constants/home-content.js'
import {attribution, channelOf, landingParams, offerForStore, resolveOffer} from '../src/utils/booking-links.js'

function orderParams(query) {
    const state = landingParams(query)
    return attribution(state, channelOf(state))
}

test('only recognized channels and bounded referral codes affect existing order fields', () => {
    for (const query of [{}, {platform: 'xx'}, {platform: '__proto__'}, {ref: 'x'.repeat(101)},
        {platform: 'googLE', ref: 'ignore'}, {google: 'Google', platform: 'fb', ref: 'ignore'}]) {
        assert.deepEqual(orderParams(query), {sourceCode: 5})
    }
    assert.deepEqual(orderParams({ref: '推广+A'}), {referralCode: '推广+A'})
    for (const [platform, sourceCode] of [['tk', 1], [' INS ', 2], ['yt', 3], ['fb', 4]]) {
        const query = {platform, ref: 'aBc'}
        assert.deepEqual(orderParams(query), {sourceCode, referralCode: 'aBc'})
        assert.deepEqual(orderParams({...query, offer: 'first50'}), orderParams(query))
    }
    assert.deepEqual(orderParams({offer: 'first50'}), {sourceCode: 5})
})

test('first50 is opt-in and configured for brand and all stores, with three localized offline notices', () => {
    for (const store of [null, ...TENANT.stores]) {
        for (const code of [undefined, '', 'fb', 'FIRST50', 'unknown', ['first50', 'other']]) {
            assert.equal(resolveOffer(code, store), null)
        }
        const offer = resolveOffer('first50', store)
        for (const language of ['zh', 'en', 'es']) {
            const text = offer.content[language]
            assert.ok(text.title && text.priceNote && text.description && text.terms.length)
            assert.ok(TENANT.notices[language].offlinePolicy)
            assert.ok(TENANT.sms[language].sms_notify_consent && TENANT.sms[language].marketing_consent)
        }
    }
})

test('store restrictions and overrides take precedence, switching out preserves attribution', () => {
    const local = {code: 'first50', enabled: true}
    const previous = {id: 'zen', offers: [local]}
    const next = {id: 'brooklyn', offers: [{...local, enabled: false}]}
    const query = {ref: 'A', platform: 'ins', offer: 'first50', utm_campaign: 'launch'}
    assert.equal(resolveOffer(query.offer, previous), local)
    assert.equal(resolveOffer(query.offer, next), null)
    assert.equal(offerForStore(query, null, previous), query)
    assert.deepEqual(offerForStore(query, previous, next), {ref: 'A', platform: 'ins', utm_campaign: 'launch'})
    const tenant = {offers: [{code: 'weekday', enabled: true, storeIds: ['zen']}]}
    assert.ok(resolveOffer('weekday', previous, tenant))
    assert.equal(resolveOffer('weekday', next, tenant), null)
})

test('offline campaigns hide time discounts and checkout even when the store allows both', () => {
    const booking = {
        slots: {enabled: true, prices: {'10:00': 42}},
        selectedSlot: '10:00', skillCount: 1, party: false, checkoutEnabled: true,
    }
    const offline = {happyPrices: {}, canPrepay: false}
    assert.deepEqual(paymentOptions({...booking, offer: resolveOffer('first50')}), offline)
    assert.deepEqual(paymentOptions({...booking, offer: {code: 'summer'}}), offline)
    assert.deepEqual(paymentOptions({...booking, party: true}), offline)
    assert.deepEqual(paymentOptions({...booking, checkoutEnabled: false}), {happyPrices: {'10:00': 42}, canPrepay: true})
    assert.equal(paymentOptions({...booking, selectedSlot: '11:00', checkoutEnabled: false}).canPrepay, false)
    assert.equal(paymentOptions({...booking, skillCount: 2}).canPrepay, false)
})
