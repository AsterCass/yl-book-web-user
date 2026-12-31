import test from 'node:test'
import assert from 'node:assert/strict'
import {filterServices, sortByPrice, groupTimes, dayLabels} from '../src/ui/views/booking/presentation.js'

const services = [
    {id: 'a', name: 'Classic Foot Massage', consumeMinutes: 60},
    {id: 'b', name: 'Body Massage', consumeMinutes: 60},
    {id: 'c', name: 'Foot Massage', consumeMinutes: 30},
]

test('search and duration narrow only visible services and preserve the original service objects', () => {
    const filtered = filterServices(services, '  MaSSage   foot ', 60)
    assert.equal(filtered.length, 1)
    assert.equal(filtered[0], services[0])
    assert.deepEqual(filterServices(services, 'body', 30), [])
    assert.deepEqual(filterServices(services, '', ''), services)
    assert.equal(services.length, 3)
})

test('services use the original name for all languages', () => {
    const service = {name: '足疗 Masaje', consumeMinutes: 30}
    assert.deepEqual(filterServices([...services, service], '足疗', ''), [service])
    assert.deepEqual(filterServices([...services, service], 'masaje', 30), [service])
})

test('day periods keep server slot strings intact, including noon and evening boundaries', () => {
    const slots = ['11:45', '12:00', '16:45', '17:00'].map(t => '2027-01-01 ' + t)
    const groups = groupTimes(slots)
    assert.deepEqual(groups.map(g => [g.name, g.slots.length]), [['morning', 1], ['afternoon', 2], ['evening', 1]])
    assert.deepEqual(groups.flatMap(g => g.slots), slots)
    assert.deepEqual(groupTimes([]), [])
})

test('the date grid preserves store days across the new year in all three languages', () => {
    const days = ['2026-12-31', '2027-01-01']
    const en = dayLabels(days, 'en')
    const es = dayLabels(days, 'es')
    assert.deepEqual(es[days[0]], {weekday: 'jue', date: '31/12'})
    const zh = dayLabels(days, 'zh')
    assert.deepEqual(en[days[0]], {weekday: 'Thu', date: '12/31'})
    assert.deepEqual(en[days[1]], {weekday: 'Fri', date: '1/1'})
    assert.equal(zh[days[1]].weekday, '周五')
})

test('price ordering works on filtered services and leaves ties and unknown prices in store order', () => {
    const items = Object.freeze([null, '95.50', '100', 0, '95.5', undefined, '', 'n/a'].map((serviceAmount, id) =>
        Object.freeze({id, name: 'Massage', consumeMinutes: 60, serviceAmount})))
    const filtered = filterServices(items, 'massage', 60)
    const ids = order => sortByPrice(filtered, order).map(s => s.id)
    assert.deepEqual(ids('asc'), [3, 1, 4, 2, 0, 5, 6, 7])
    assert.deepEqual(ids('desc'), [2, 1, 4, 3, 0, 5, 6, 7])
    assert.deepEqual(ids(''), [0, 1, 2, 3, 4, 5, 6, 7])
    assert.equal(sortByPrice(items, 'desc')[0], items[2])
})
