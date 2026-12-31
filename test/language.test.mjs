import test from 'node:test'
import assert from 'node:assert/strict'
import {preferredLanguage} from '../src/i18n/language.js'

test('English is the default for first visits and invalid preferences', () => {
    for (const saved of ['', undefined, null, 'unknown']) {
        assert.equal(preferredLanguage(saved), 'en')
    }
})

test('a manual selection is kept for each supported language', () => {
    for (const saved of ['en', 'es', 'zh']) {
        assert.equal(preferredLanguage(saved), saved)
    }
})
