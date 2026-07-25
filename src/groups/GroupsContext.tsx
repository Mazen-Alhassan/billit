/**
 * Exposes group ledgers to the UI and keeps them persisted. Loads once on
 * mount; every mutation goes through storage/store.ts and updates state from
 * the returned list, so the on-device store stays the single source of truth.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import {
  addExpense as addExpenseStore,
  createGroup as createGroupStore,
  deleteExpense as deleteExpenseStore,
  deleteGroup as deleteGroupStore,
  importGroup as importGroupStore,
  loadGroups,
  recordSettlement as recordSettlementStore,
  updateExpense as updateExpenseStore,
  updateGroupMeta as updateGroupMetaStore,
  type ExpenseSplit,
  type Group,
  type GroupExpense,
  type Member,
} from './store';
import { decodeGroup } from './share';

interface CreateGroupInput {
  name: string;
  currencyCode: string;
  members: { name: string; isMe?: boolean }[];
}
interface ExpenseInput {
  payerId: string;
  label: string;
  amountCents: number;
  splits: ExpenseSplit[];
  originalAmountCents?: number;
  originalCurrencyCode?: string;
}
type GroupMetaPatch = {
  name?: string;
  currencyCode?: string;
  members?: Member[];
  archivedAt?: number | null;
  rates?: Record<string, number>;
};
type ExpensePatch = Partial<
  Pick<
    GroupExpense,
    'payerId' | 'label' | 'amountCents' | 'splits' | 'originalAmountCents' | 'originalCurrencyCode'
  >
>;

interface GroupsValue {
  groups: Group[];
  ready: boolean;
  createGroup: (input: CreateGroupInput) => Promise<void>;
  updateGroupMeta: (groupId: string, patch: GroupMetaPatch) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  addExpense: (groupId: string, input: ExpenseInput) => Promise<void>;
  updateExpense: (groupId: string, expenseId: string, patch: ExpensePatch) => Promise<void>;
  deleteExpense: (groupId: string, expenseId: string) => Promise<void>;
  recordSettlement: (
    groupId: string,
    input: { fromId: string; toId: string; amountCents: number },
  ) => Promise<void>;
  /** Import a group from a shared code. Returns its name on success, else null. */
  importGroup: (code: string) => Promise<string | null>;
}

const GroupsContext = createContext<GroupsValue | null>(null);

export function GroupsProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadGroups()
      .then(setGroups)
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const createGroup = useCallback(async (input: CreateGroupInput) => {
    setGroups(await createGroupStore(input));
  }, []);
  const updateGroupMeta = useCallback(async (groupId: string, patch: GroupMetaPatch) => {
    setGroups(await updateGroupMetaStore(groupId, patch));
  }, []);
  const deleteGroup = useCallback(async (groupId: string) => {
    setGroups(await deleteGroupStore(groupId));
  }, []);
  const addExpense = useCallback(async (groupId: string, input: ExpenseInput) => {
    setGroups(await addExpenseStore(groupId, input));
  }, []);
  const updateExpense = useCallback(
    async (groupId: string, expenseId: string, patch: ExpensePatch) => {
      setGroups(await updateExpenseStore(groupId, expenseId, patch));
    },
    [],
  );
  const deleteExpense = useCallback(async (groupId: string, expenseId: string) => {
    setGroups(await deleteExpenseStore(groupId, expenseId));
  }, []);
  const recordSettlement = useCallback(
    async (groupId: string, input: { fromId: string; toId: string; amountCents: number }) => {
      setGroups(await recordSettlementStore(groupId, input));
    },
    [],
  );
  const importGroup = useCallback(async (code: string) => {
    const decoded = decodeGroup(code);
    if (!decoded) return null;
    setGroups(await importGroupStore(decoded));
    return decoded.name;
  }, []);

  return (
    <GroupsContext.Provider
      value={{
        groups,
        ready,
        createGroup,
        updateGroupMeta,
        deleteGroup,
        addExpense,
        updateExpense,
        deleteExpense,
        recordSettlement,
        importGroup,
      }}
    >
      {children}
    </GroupsContext.Provider>
  );
}

export function useGroups(): GroupsValue {
  const value = useContext(GroupsContext);
  if (!value) throw new Error('useGroups must be used inside GroupsProvider');
  return value;
}
