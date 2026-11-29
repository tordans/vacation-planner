import { z } from 'zod'
import { isIsoDay, type IsoDay } from '@/lib/dates'

export const PARENT_ROLES = ['mother', 'father'] as const
export type ParentRole = (typeof PARENT_ROLES)[number]

/** Order is the bit order of the wire mask: append new carers at the end. */
export const CARERS = ['mother', 'father', 'grandparents', 'external'] as const
export type Carer = (typeof CARERS)[number]

export type StayKind = 'away' | 'home'

const DEFAULT_LEAVE_DAYS = 30
const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5]
const DEFAULT_FEDERAL_STATE = 'BE'

export type Parent = {
  role: ParentRole
  name: string
  /** ISO weekdays 1 (Monday) … 7 (Sunday) */
  workingDays: number[]
  leaveDaysByYear: Record<number, number>
}

/** A period for the whole family: where we are and who takes care. */
export type FamilyEntry = {
  id: string
  start: IsoDay
  end: IsoDay
  kind: StayKind
  place: string
  note: string
  /** Empty means: care is still open. */
  carers: Carer[]
  /**
   * An idea, not decided yet. Ideas may overlap each other and fixed entries; they cost no leave,
   * cover no care and are not shown in the carers' rows until they are made fixed.
   */
  isIdea: boolean
  /** A dropped idea: kept greyed out for the record, counts nowhere. Only set on ideas. */
  isDiscarded: boolean
}

/** Leave one parent takes on their own, unrelated to child care. */
export type PersonalLeave = {
  id: string
  parent: ParentRole
  start: IsoDay
  end: IsoDay
  kind: StayKind
  place: string
  note: string
}

/** A school-free period the family adds on its own, e.g. "Studientag" or "Hort geschlossen". */
export type CustomDay = {
  name: string
  start: IsoDay
  end: IsoDay
}

/**
 * A correction of one imported school or public holiday, identified by its original dates.
 * `replacement: null` removes the holiday.
 */
export type CalendarAdjustment = {
  kind: 'school' | 'public'
  start: IsoDay
  end: IsoDay
  replacement: CustomDay | null
}

/** A period another household is away from home, e.g. the cousins on holiday. */
export type Absence = {
  /** `h0a2`: absence 2 of household 0 */
  id: string
  start: IsoDay
  end: IsoDay
  place: string
  note: string
}

/**
 * Another household we want to see next to our plan, for information only: the grandparents,
 * the cousins. Its school holidays (when a federal state is set) and absences never need care
 * and never cost leave.
 */
export type Household = {
  /** `h0`, positional like all ids */
  id: HouseholdId
  name: string
  /** Federal state code whose school holidays are shown, or null for none. */
  federalState: string | null
  absences: Absence[]
}

export type HouseholdId = `h${number}`

/** A small to-do or reminder next to the plan, e.g. "Ferienbetreuung anmelden bis 1. März". */
export type Note = {
  /** `n0`, positional like all ids */
  id: string
  title: string
  /** Markdown links and bare URLs become links; everything else stays plain text. */
  text: string
  done: boolean
}

export type Plan = {
  federalState: string
  parents: Record<ParentRole, Parent>
  entries: FamilyEntry[]
  personalLeave: PersonalLeave[]
  customDays: CustomDay[]
  adjustments: CalendarAdjustment[]
  households: Household[]
  notes: Note[]
}

export const PARENT_LABELS: Record<ParentRole, string> = {
  mother: 'Mutter',
  father: 'Vater',
}

const CARER_LABELS: Record<Carer, string> = {
  mother: 'Mutter',
  father: 'Vater',
  grandparents: 'Großeltern',
  external: 'Ferienbetreuung',
}

export function parentLabel(plan: Plan, role: ParentRole) {
  return plan.parents[role].name.trim() || PARENT_LABELS[role]
}

/** Parents take leave for care; grandparents and the holiday care do not. */
export function isParentRole(carer: Carer): carer is ParentRole {
  return carer === 'mother' || carer === 'father'
}

export function carerLabel(plan: Plan, carer: Carer) {
  return isParentRole(carer) ? parentLabel(plan, carer) : CARER_LABELS[carer]
}

export function leaveBudget(parent: Parent, year: number) {
  return parent.leaveDaysByYear[year] ?? DEFAULT_LEAVE_DAYS
}

function emptyParent(role: ParentRole): Parent {
  return { role, name: '', workingDays: DEFAULT_WORKING_DAYS, leaveDaysByYear: {} }
}

export function emptyPlan(): Plan {
  return {
    federalState: DEFAULT_FEDERAL_STATE,
    parents: { mother: emptyParent('mother'), father: emptyParent('father') },
    entries: [],
    personalLeave: [],
    customDays: [],
    adjustments: [],
    households: [],
    notes: [],
  }
}

/**
 * Compact wire format the server stores as is. Short keys and tuples keep the stored plan small.
 * Bump `v` and add a migration in `plan-wire.ts` when this shape changes.
 */
const isoDaySchema = z.string().refine(isIsoDay)
const kindSchema = z.union([z.literal(0), z.literal(1)])

const wireParentSchema = z.object({
  n: z.string().optional(),
  w: z.array(z.number().int().min(1).max(7)),
  l: z.record(z.string(), z.number().min(0).max(366)).optional(),
})

export const wirePlanSchema = z.object({
  v: z.literal(1),
  s: z.string(),
  p: z.tuple([wireParentSchema, wireParentSchema]),
  /**
   * [start, end, kind (0 home, 1 away), carer bitmask, place, note, idea?]
   * Carer bits follow `CARERS`: 1 mother, 2 father, 4 grandparents, 8 holiday care (Ferienbetreuung).
   */
  e: z.array(
    z.tuple([
      isoDaySchema,
      isoDaySchema,
      kindSchema,
      z.number().int().min(0).max(15),
      z.string(),
      z.string(),
      /** 1 = idea, 2 = discarded idea; left out for fixed entries, so older links stay valid */
      z.union([z.literal(1), z.literal(2)]).optional(),
    ]),
  ),
  /** [parent (0 mother, 1 father), start, end, kind, place, note] */
  x: z.array(
    z.tuple([
      z.union([z.literal(0), z.literal(1)]),
      isoDaySchema,
      isoDaySchema,
      kindSchema,
      z.string(),
      z.string(),
    ]),
  ),
  /** Own school-free days: [start, end, name]. Left out when empty. */
  d: z.array(z.tuple([isoDaySchema, isoDaySchema, z.string()])).optional(),
  /**
   * Corrected imported holidays:
   * [kind (0 school, 1 public), original start, original end, removed (0/1), start, end, name]
   */
  a: z
    .array(
      z.tuple([
        kindSchema,
        isoDaySchema,
        isoDaySchema,
        kindSchema,
        isoDaySchema,
        isoDaySchema,
        z.string(),
      ]),
    )
    .optional(),
  /** Other households: [name, federal state code or '', [[start, end, place, note], …]] */
  o: z
    .array(
      z.tuple([
        z.string(),
        z.string(),
        z.array(z.tuple([isoDaySchema, isoDaySchema, z.string(), z.string()])),
      ]),
    )
    .optional(),
  /** Notes: [title, text, done (0/1)]. Left out when empty. */
  t: z.array(z.tuple([z.string(), z.string(), kindSchema])).optional(),
})

export type WirePlan = z.infer<typeof wirePlanSchema>

/** Ideas still in play: not fixed, not discarded. */
export function openIdeas(plan: Plan) {
  return plan.entries.filter((entry) => entry.isIdea && !entry.isDiscarded)
}

/** Entries that are decided. Only these cost leave, cover care and block each other. */
export function fixedEntries(plan: Plan) {
  return plan.entries.filter((entry) => !entry.isIdea)
}
