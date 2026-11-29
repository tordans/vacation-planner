import { describe, expect, it } from 'vitest'
import {
  addEntry,
  addNote,
  setEntryStatus,
  toggleCarer,
  updateNote,
} from '@/features/plan/plan-actions'
import { decodeWirePlan, toWire } from '@/features/plan/plan-wire'
import { familyPlan } from './fixtures'

describe('wire format for the server', () => {
  it('survives the JSON the server stores', () => {
    const plan = familyPlan()
    plan.parents.mother.name = 'Anna'
    const wire = JSON.parse(JSON.stringify(toWire(plan)))
    expect(decodeWirePlan(wire)).toEqual(plan)
  })

  it('keeps holiday care, discarded ideas and notes', () => {
    let plan = familyPlan()
    const fixed = addEntry(plan, { start: '2027-07-05', end: '2027-07-16' })
    plan = toggleCarer(fixed.plan, fixed.id, 'external')
    const idea = addEntry(plan, { start: '2027-08-02', end: '2027-08-06' }, true)
    plan = setEntryStatus(idea.plan, idea.id, 'discarded')
    plan = addNote(plan, { title: 'Hort anmelden', text: '[Formular](https://example.org)' })
    plan = updateNote(plan, 'n0', { done: true })

    const wire = toWire(plan)
    expect(wire.e[0]![3]).toBe(8)
    expect(wire.e[1]![6]).toBe(2)
    expect(wire.t).toEqual([['Hort anmelden', '[Formular](https://example.org)', 1]])
    expect(decodeWirePlan(JSON.parse(JSON.stringify(wire)))).toEqual(plan)
  })

  it('reads plans saved before discarded ideas and notes existed', () => {
    const wire = toWire(familyPlan())
    wire.e = [['2027-08-02', '2027-08-06', 1, 3, 'Ostsee', '', 1]]
    const plan = decodeWirePlan(JSON.parse(JSON.stringify(wire)))
    expect(plan?.entries[0]).toMatchObject({
      isIdea: true,
      isDiscarded: false,
      carers: ['mother', 'father'],
    })
    expect(plan?.notes).toEqual([])
  })

  it('returns null for data that is no plan', () => {
    expect(decodeWirePlan({ v: 2 })).toBeNull()
    expect(decodeWirePlan({})).toBeNull()
    expect(decodeWirePlan(null)).toBeNull()
  })
})
