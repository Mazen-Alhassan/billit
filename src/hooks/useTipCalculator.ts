import { useMemo, useState } from 'react';

import { DEFAULT_TIP_PERCENT, MAX_SPLIT, MIN_SPLIT } from '../constants';
import { calculateBill, parseBillInput } from '../utils/calculations';

export function useTipCalculator() {
  const [billInput, setBillInput] = useState('');
  const [tipPercent, setTipPercent] = useState<number>(DEFAULT_TIP_PERCENT);
  const [splitCount, setSplitCount] = useState(MIN_SPLIT);

  const billAmount = useMemo(() => parseBillInput(billInput), [billInput]);

  const breakdown = useMemo(
    () => calculateBill(billAmount, tipPercent, splitCount),
    [billAmount, tipPercent, splitCount],
  );

  const incrementSplit = () => setSplitCount((count) => Math.min(count + 1, MAX_SPLIT));
  const decrementSplit = () => setSplitCount((count) => Math.max(count - 1, MIN_SPLIT));

  return {
    billInput,
    setBillInput,
    billAmount,
    tipPercent,
    setTipPercent,
    splitCount,
    incrementSplit,
    decrementSplit,
    breakdown,
  };
}
