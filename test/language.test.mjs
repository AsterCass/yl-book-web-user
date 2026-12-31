import test from 'node:test'
import assert from 'node:assert/strict'
import {preferredLanguage} from '../src/i18n/language.js'

test('first visit follows the primary browser language, using English as fallback', () => {
    for (const tag of ['zh', 'zh-CN', 'zh-Hant-TW', 'zh_HK']) {
        assert.equal(preferredLanguage('', tag), 'zh')
    }
    for (const tag of ['es', 'es-ES', 'es-419', 'ES-MX']) {
        assert.equal(preferredLanguage(undefined, tag), 'es')
    }
    for (const tag of ['en-US', 'ja', 'fr-CA', 'de-ES', '', undefined]) {
        assert.equal(preferredLanguage('', tag), 'en')
    }
})

test('saved choices override the browser, while invalid values fall back to detection', () => {
    assert.equal(preferredLanguage('en', 'es-MX'), 'en')
    assert.equal(preferredLanguage('es', 'zh-CN'), 'es')
    assert.equal(preferredLanguage('zh', 'en-US'), 'zh')
    assert.equal(preferredLanguage('unknown', 'es-AR'), 'es')
})
