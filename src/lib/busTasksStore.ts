'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface BusTaskRecord {
  id: string;
  title: string;
  notes?: string | null;
  subtasks?: SubtaskItem[];
  dueAt?: string | null;
  starred: boolean;
  completed: boolean;
  completedAt?: string | null;
  repeat: string;
  reminderEnabled?: boolean;
  remindedAt?: string | null;
  position: number;
  listId?: string | null;
  branchId?: string | null; // null = account-level (all branches)
  source: 'manual' | 'auto';
  autoKey?: string | null;
  linkHref?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BusTaskListRecord {
  id: string;
  name: string;
  position: number;
  isDefault?: boolean;
}

export const DEFAULT_BUS_TASK_LISTS: BusTaskListRecord[] = [
  { id: 'my-tasks', name: 'My Tasks', position: 0, isDefault: true },
  { id: 'bookings', name: 'Bookings', position: 1, isDefault: true },
  { id: 'listings', name: 'Listings', position: 2, isDefault: true },
];

interface BusTasksStoreState {
  tasksByOwner: Record<string, BusTaskRecord[]>;
  listsByOwner: Record<string, BusTaskListRecord[]>;
  activeListByOwner: Record<string, string>;
  deletedAutoKeysByOwner: Record<string, string[]>;
  getLists: (ownerKey: string) => BusTaskListRecord[];
  getActiveListId: (ownerKey: string) => string;
  setActiveListId: (ownerKey: string, listId: string) => void;
  createList: (ownerKey: string, name: string) => BusTaskListRecord;
  renameList: (ownerKey: string, listId: string, name: string) => void;
  deleteList: (ownerKey: string, listId: string) => void;
  getTasks: (ownerKey: string, branchId?: string | null) => BusTaskRecord[];
  getAllRawTasks: (ownerKey: string) => BusTaskRecord[];
  addTask: (ownerKey: string, task: BusTaskRecord) => void;
  updateTask: (ownerKey: string, id: string, patch: Partial<BusTaskRecord>) => void;
  deleteTask: (ownerKey: string, id: string) => void;
  reorderTasks: (ownerKey: string, orderedIds: string[]) => void;
  clearCompleted: (ownerKey: string, listId?: string) => void;
  isAutoKeyDeleted: (ownerKey: string, autoKey: string) => boolean;
}

export const useBusTasksStore = create<BusTasksStoreState>()(
  persist(
    (set, get) => ({
      tasksByOwner: {},
      listsByOwner: {},
      activeListByOwner: {},
      deletedAutoKeysByOwner: {},

      getLists: (ownerKey) => get().listsByOwner[ownerKey] || DEFAULT_BUS_TASK_LISTS,

      getActiveListId: (ownerKey) => get().activeListByOwner[ownerKey] || 'my-tasks',

      setActiveListId: (ownerKey, listId) =>
        set((state) => ({
          activeListByOwner: { ...state.activeListByOwner, [ownerKey]: listId },
        })),

      createList: (ownerKey, name) => {
        const cur = get().getLists(ownerKey);
        const newList: BusTaskListRecord = {
          id: `list-${Date.now()}`,
          name: name.trim(),
          position: cur.length,
        };
        set((state) => ({
          listsByOwner: { ...state.listsByOwner, [ownerKey]: [...cur, newList] },
          activeListByOwner: { ...state.activeListByOwner, [ownerKey]: newList.id },
        }));
        return newList;
      },

      renameList: (ownerKey, listId, name) =>
        set((state) => {
          const cur = get().getLists(ownerKey);
          return {
            listsByOwner: {
              ...state.listsByOwner,
              [ownerKey]: cur.map((l) => (l.id === listId ? { ...l, name: name.trim() } : l)),
            },
          };
        }),

      deleteList: (ownerKey, listId) =>
        set((state) => {
          const cur = get().getLists(ownerKey);
          const nextLists = cur.filter((l) => l.id !== listId || l.isDefault);
          const prevTasks = state.tasksByOwner[ownerKey] || [];
          return {
            listsByOwner: { ...state.listsByOwner, [ownerKey]: nextLists },
            activeListByOwner: { ...state.activeListByOwner, [ownerKey]: 'my-tasks' },
            tasksByOwner: {
              ...state.tasksByOwner,
              [ownerKey]: prevTasks.filter((t) => t.listId !== listId),
            },
          };
        }),

      getAllRawTasks: (ownerKey) => get().tasksByOwner[ownerKey] || [],

      getTasks: (ownerKey, branchId) => {
        const all = get().tasksByOwner[ownerKey] || [];
        if (!branchId) return all;
        return all.filter((t) => !t.branchId || t.branchId === branchId);
      },

      addTask: (ownerKey, task) =>
        set((state) => {
          const prev = state.tasksByOwner[ownerKey] || [];
          if (task.autoKey && prev.some((t) => t.autoKey === task.autoKey)) {
            return state;
          }
          return {
            tasksByOwner: { ...state.tasksByOwner, [ownerKey]: [task, ...prev] },
          };
        }),

      updateTask: (ownerKey, id, patch) =>
        set((state) => {
          const prev = state.tasksByOwner[ownerKey] || [];
          return {
            tasksByOwner: {
              ...state.tasksByOwner,
              [ownerKey]: prev.map((t) =>
                t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
              ),
            },
          };
        }),

      deleteTask: (ownerKey, id) =>
        set((state) => {
          const prev = state.tasksByOwner[ownerKey] || [];
          const target = prev.find((t) => t.id === id);
          const prevDeleted = state.deletedAutoKeysByOwner[ownerKey] || [];
          const nextDeleted =
            target?.source === 'auto' && target.autoKey && !prevDeleted.includes(target.autoKey)
              ? [...prevDeleted, target.autoKey]
              : prevDeleted;
          return {
            tasksByOwner: {
              ...state.tasksByOwner,
              [ownerKey]: prev.filter((t) => t.id !== id),
            },
            deletedAutoKeysByOwner: {
              ...state.deletedAutoKeysByOwner,
              [ownerKey]: nextDeleted,
            },
          };
        }),

      reorderTasks: (ownerKey, orderedIds) =>
        set((state) => {
          const prev = state.tasksByOwner[ownerKey] || [];
          const posMap = new Map(orderedIds.map((id, idx) => [id, idx]));
          return {
            tasksByOwner: {
              ...state.tasksByOwner,
              [ownerKey]: prev.map((t) =>
                posMap.has(t.id) ? { ...t, position: posMap.get(t.id)! } : t
              ),
            },
          };
        }),

      clearCompleted: (ownerKey, listId) =>
        set((state) => {
          const prev = state.tasksByOwner[ownerKey] || [];
          return {
            tasksByOwner: {
              ...state.tasksByOwner,
              [ownerKey]: prev.filter((t) => {
                if (!t.completed) return true;
                if (listId && (t.listId || 'my-tasks') !== listId) return true;
                return false;
              }),
            },
          };
        }),

      isAutoKeyDeleted: (ownerKey, autoKey) => {
        return (get().deletedAutoKeysByOwner[ownerKey] || []).includes(autoKey);
      },
    }),
    {
      name: 'bokspot-bus-tasks-v1',
    }
  )
);

