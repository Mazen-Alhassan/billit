import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';

import {
  currencyInfo,
  formatMinorUnits,
  minorUnitsToText,
  parseMinorUnits,
  type CurrencyInfo,
} from '../utils/currency';
import { deviceCurrencyCode } from '../utils/deviceLocale';
import {
  calculateSplit,
  parseRateMilli,
  taxFromExclusiveRate,
  taxFromInclusiveRate,
  type RoundingMode,
  type TipBase,
  type TipInput,
} from '../utils/engine';
import type { Cents } from '../utils/money';
import {
  calculateUnevenSplit,
  itemSubtotals,
  itemsTotal,
  pinnedSubtotals,
  type LineItem,
  type TipDistribution,
} from '../utils/unevenSplit';
import { defaultSnapshot, type CalculatorSnapshot, type Person, type SplitMode } from './types';

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

type Action =
  | { type: 'keypadKey'; field: 'bill' | 'tax' | 'taxRate'; key: string } // digit, '.', 'del'
  | { type: 'setCurrency'; code: string }
  | { type: 'setTaxMode'; value: 'amount' | 'rate' }
  | { type: 'setTaxRateText'; value: string }
  | { type: 'setTipPercent'; value: number }
  | { type: 'setCustomTip'; tipType: 'percent' | 'flat'; percent: number; flatText: string }
  | { type: 'setTipBase'; value: TipBase }
  | { type: 'setRounding'; value: RoundingMode }
  | { type: 'setRoundUpSuggestion'; value: boolean }
  | { type: 'setTipDistribution'; value: TipDistribution }
  | { type: 'setSplitMode'; value: SplitMode }
  | { type: 'setTaxText'; value: string }
  | { type: 'addPerson'; name?: string }
  | { type: 'renamePerson'; id: string; name: string }
  | { type: 'removePerson'; id: string }
  | { type: 'setPeopleCount'; count: number }
  | { type: 'upsertItem'; item: LineItem }
  | { type: 'importReceipt'; items: { label: string; cents: Cents }[]; taxCents: Cents | null }
  | { type: 'removeItem'; id: string }
  | { type: 'bumpPin'; personId: string; deltaCents: Cents }
  | { type: 'clearPin'; personId: string }
  | { type: 'setPlaceName'; value: string }
  | { type: 'loadSnapshot'; snapshot: CalculatorSnapshot }
  | { type: 'reset' };

let idCounter = 1;
export function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}${Date.now().toString(36)}${idCounter}`;
}

function editAmountText(current: string, key: string, maxDecimals: number): string {
  if (key === 'del') return current.slice(0, -1);
  if (key === '.') {
    if (maxDecimals === 0) return current;
    return current.includes('.') || current.length === 0 ? current : `${current}.`;
  }
  if (!/^\d$/.test(key)) return current;
  if (current.includes('.') && current.split('.')[1].length >= maxDecimals) return current;
  if (current.replace('.', '').length >= 7) return current;
  return current === '0' ? key : current + key;
}

function reducer(state: CalculatorSnapshot, action: Action): CalculatorSnapshot {
  switch (action.type) {
    case 'keypadKey': {
      const digits = currencyInfo(state.currencyCode).digits;
      if (action.field === 'bill') {
        return { ...state, billText: editAmountText(state.billText, action.key, digits) };
      }
      if (action.field === 'taxRate') {
        return { ...state, taxRateText: editAmountText(state.taxRateText, action.key, 3) };
      }
      return { ...state, taxText: editAmountText(state.taxText, action.key, digits) };
    }
    case 'setCurrency':
      // Typed decimals may be invalid in the new currency (e.g. JPY) — clear them
      return state.currencyCode === action.code
        ? state
        : { ...state, currencyCode: action.code, billText: '', taxText: '', tipFlatText: '' };
    case 'setTaxMode':
      return { ...state, taxMode: action.value };
    case 'setTaxRateText':
      return { ...state, taxRateText: action.value };
    case 'setTipPercent':
      return { ...state, tipType: 'percent', tipPercent: action.value };
    case 'setCustomTip':
      return {
        ...state,
        tipType: action.tipType,
        tipPercent: action.percent,
        tipFlatText: action.flatText,
      };
    case 'setTipBase':
      return { ...state, tipBase: action.value };
    case 'setRounding':
      return { ...state, rounding: action.value };
    case 'setRoundUpSuggestion':
      return { ...state, roundUpSuggestion: action.value };
    case 'setTipDistribution':
      return { ...state, tipDistribution: action.value };
    case 'setSplitMode':
      return { ...state, splitMode: action.value };
    case 'setTaxText':
      return { ...state, taxText: action.value };
    case 'addPerson':
      return {
        ...state,
        people: [...state.people, { id: nextId('p'), name: action.name?.trim() ?? '' }],
      };
    case 'renamePerson':
      return {
        ...state,
        people: state.people.map((p) => (p.id === action.id ? { ...p, name: action.name } : p)),
      };
    case 'removePerson': {
      if (state.people.length <= 1) return state;
      const pins = { ...state.pins };
      delete pins[action.id];
      return {
        ...state,
        people: state.people.filter((p) => p.id !== action.id),
        items: state.items.map((item) => ({
          ...item,
          assignedTo: item.assignedTo.filter((id) => id !== action.id),
        })),
        pins,
      };
    }
    case 'setPeopleCount': {
      const count = Math.max(1, Math.min(50, Math.round(action.count)));
      if (count === state.people.length) return state;
      if (count > state.people.length) {
        const added = Array.from({ length: count - state.people.length }, () => ({
          id: nextId('p'),
          name: '',
        }));
        return { ...state, people: [...state.people, ...added] };
      }
      const kept = state.people.slice(0, count);
      const keptIds = new Set(kept.map((p) => p.id));
      const pins: Record<string, number> = {};
      for (const [id, value] of Object.entries(state.pins)) {
        if (keptIds.has(id)) pins[id] = value;
      }
      return {
        ...state,
        people: kept,
        items: state.items.map((item) => ({
          ...item,
          assignedTo: item.assignedTo.filter((id) => keptIds.has(id)),
        })),
        pins,
      };
    }
    case 'upsertItem': {
      const exists = state.items.some((i) => i.id === action.item.id);
      return {
        ...state,
        items: exists
          ? state.items.map((i) => (i.id === action.item.id ? action.item : i))
          : [...state.items, action.item],
      };
    }
    case 'importReceipt': {
      // Scanned lines become unassigned items (untagged = split between all).
      // Append rather than replace so an in-progress receipt isn't clobbered.
      const digits = currencyInfo(state.currencyCode).digits;
      const imported: LineItem[] = action.items.map((it) => ({
        id: nextId('i'),
        label: it.label,
        cents: it.cents,
        assignedTo: [],
      }));
      return {
        ...state,
        splitMode: 'items',
        items: [...state.items, ...imported],
        ...(action.taxCents !== null
          ? { taxMode: 'amount', taxText: minorUnitsToText(action.taxCents, digits) }
          : {}),
      };
    }
    case 'removeItem':
      return { ...state, items: state.items.filter((i) => i.id !== action.id) };
    case 'bumpPin': {
      const results = computeResults(state);
      const current =
        state.pins[action.personId] ??
        results.perPerson.find((p) => p.person.id === action.personId)?.subtotalCents ??
        0;
      const next = Math.max(0, current + action.deltaCents);
      return { ...state, pins: { ...state.pins, [action.personId]: next } };
    }
    case 'clearPin': {
      const pins = { ...state.pins };
      delete pins[action.personId];
      return { ...state, pins };
    }
    case 'setPlaceName':
      return { ...state, placeName: action.value };
    case 'loadSnapshot':
      return action.snapshot;
    case 'reset':
      return defaultSnapshot();
    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Derived results — recomputed on every keystroke; everything in cents
// ---------------------------------------------------------------------------

export interface PersonResult {
  person: Person;
  /** Display name resolving unnamed people to "Person N" */
  displayName: string;
  subtotalCents: Cents;
  owesCents: Cents;
  pinned: boolean;
}

export interface CalculatorResults {
  billCents: Cents;
  subtotalCents: Cents;
  taxCents: Cents;
  tipCents: Cents;
  totalCents: Cents;
  perPerson: PersonResult[];
  effectiveTipPercent: number;
  /** True when shares-mode pins were unsatisfiable and were ignored */
  pinsOverflowed: boolean;
}

export function displayNameFor(person: Person, index: number): string {
  return person.name.trim().length > 0 ? person.name.trim() : `Person ${index + 1}`;
}

export function computeResults(state: CalculatorSnapshot): CalculatorResults {
  const digits = currencyInfo(state.currencyCode).digits;
  const enteredBill = parseMinorUnits(state.billText, digits) ?? 0;
  const rateMilli = state.taxMode === 'rate' ? (parseRateMilli(state.taxRateText) ?? 0) : 0;

  // Tax: typed directly, or derived from a rate. With a rate, the entered
  // bill is treated as tax-INCLUSIVE (it's the receipt total); in items mode
  // the items are the pre-tax subtotal, so the rate applies on top.
  const taxFor = (inclusiveBill: Cents | null, exclusiveSubtotal: Cents | null): Cents => {
    if (state.taxMode === 'rate') {
      if (exclusiveSubtotal !== null) return taxFromExclusiveRate(exclusiveSubtotal, rateMilli);
      return taxFromInclusiveRate(inclusiveBill ?? 0, rateMilli);
    }
    return parseMinorUnits(state.taxText, digits) ?? 0;
  };

  const tip: TipInput =
    state.tipType === 'percent'
      ? { type: 'percent', value: state.tipPercent }
      : { type: 'flat', cents: parseMinorUnits(state.tipFlatText, digits) ?? 0 };

  const names = state.people.map((p, i) => displayNameFor(p, i));
  let pinsOverflowed = false;

  if (state.splitMode === 'items') {
    const itemsSubtotal = itemsTotal(state.items);
    const taxCents = taxFor(null, itemsSubtotal);
    const subtotalsByPerson = itemSubtotals(
      state.items,
      state.people.map((p) => p.id),
    );
    const personSubtotals = state.people.map((p) => subtotalsByPerson.get(p.id) ?? 0);
    const result = calculateUnevenSplit({
      personSubtotals,
      taxCents,
      tip,
      tipBase: state.tipBase,
      tipDistribution: state.tipDistribution,
    });
    return {
      billCents: itemsSubtotal + taxCents,
      subtotalCents: result.subtotalCents,
      taxCents,
      tipCents: result.tipCents,
      totalCents: result.totalCents,
      perPerson: state.people.map((person, i) => ({
        person,
        displayName: names[i],
        subtotalCents: result.persons[i].subtotalCents,
        owesCents: result.persons[i].owesCents,
        pinned: false,
      })),
      effectiveTipPercent: subtotalPercent(result.tipCents, result.subtotalCents),
      pinsOverflowed,
    };
  }

  // even + shares modes work from the entered (tax-inclusive) bill
  const taxCents = Math.min(taxFor(enteredBill, null), enteredBill);
  const billCents = Math.max(enteredBill, taxCents);
  const subtotalCents = billCents - taxCents;

  if (state.splitMode === 'shares') {
    let pins: (number | null)[] = state.people.map((p) => state.pins[p.id] ?? null);
    const pinnedSum = pins.reduce<number>((a, b) => a + (b ?? 0), 0);
    const allPinned = pins.every((p) => p !== null);
    if (pinnedSum > subtotalCents || (allPinned && pinnedSum !== subtotalCents)) {
      pinsOverflowed = true;
      pins = state.people.map(() => null);
    }
    const personSubtotals = pinnedSubtotals(subtotalCents, pins);
    const result = calculateUnevenSplit({
      personSubtotals,
      taxCents,
      tip,
      tipBase: state.tipBase,
      tipDistribution: state.tipDistribution,
    });
    return {
      billCents,
      subtotalCents,
      taxCents,
      tipCents: result.tipCents,
      totalCents: result.totalCents,
      perPerson: state.people.map((person, i) => ({
        person,
        displayName: names[i],
        subtotalCents: personSubtotals[i],
        owesCents: result.persons[i].owesCents,
        pinned: !pinsOverflowed && state.pins[person.id] !== undefined,
      })),
      effectiveTipPercent: subtotalPercent(result.tipCents, subtotalCents),
      pinsOverflowed,
    };
  }

  // even
  const result = calculateSplit({
    billCents,
    taxCents,
    tip,
    tipBase: state.tipBase,
    rounding: state.rounding,
    people: state.people.length,
  });
  return {
    billCents,
    subtotalCents,
    taxCents,
    tipCents: result.tipCents,
    totalCents: result.totalCents,
    perPerson: state.people.map((person, i) => ({
      person,
      displayName: names[i],
      subtotalCents: 0,
      owesCents: result.perPersonCents[i],
      pinned: false,
    })),
    effectiveTipPercent: result.effectiveTipPercent,
    pinsOverflowed,
  };
}

function subtotalPercent(tipCents: Cents, subtotalCents: Cents): number {
  return subtotalCents > 0 ? (tipCents / subtotalCents) * 100 : 0;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface CalculatorContextValue {
  state: CalculatorSnapshot;
  results: CalculatorResults;
  dispatch: React.Dispatch<Action>;
  /** Active currency presentation (symbol, digits, separators) */
  currency: CurrencyInfo;
  /** Formats integer minor units in the active currency + device locale */
  format: (cents: Cents) => string;
}

const CalculatorContext = createContext<CalculatorContextValue | null>(null);

export function CalculatorProvider({
  children,
  initialSnapshot,
}: {
  children: ReactNode;
  initialSnapshot?: CalculatorSnapshot;
}) {
  const [state, dispatch] = useReducer(
    reducer,
    initialSnapshot ?? { ...defaultSnapshot(), currencyCode: deviceCurrencyCode() },
  );
  const results = useMemo(() => computeResults(state), [state]);
  const value = useMemo(() => {
    const currency = currencyInfo(state.currencyCode);
    return {
      state,
      results,
      dispatch,
      currency,
      format: (cents: Cents) => formatMinorUnits(cents, state.currencyCode),
    };
  }, [state, results]);
  return <CalculatorContext.Provider value={value}>{children}</CalculatorContext.Provider>;
}

export function useCalculator(): CalculatorContextValue {
  const value = useContext(CalculatorContext);
  if (!value) throw new Error('useCalculator must be used inside CalculatorProvider');
  return value;
}
