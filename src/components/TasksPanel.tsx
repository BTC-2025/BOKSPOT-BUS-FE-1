'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  Plus,
  Star,
  Pencil,
  Trash2,
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronRight,
  X,
  CheckCircle2,
  Sparkles,
  RotateCcw,
  FileText,
  ListChecks,
  Search,
  GripVertical,
  Repeat,
  Bell,
  ExternalLink,
} from 'lucide-react';
import {
  BusTaskRecord,
  BusTaskListRecord,
  SubtaskItem,
  DEFAULT_BUS_TASK_LISTS,
} from '@/lib/busTasksStore';

interface TasksPanelProps {
  tasks: BusTaskRecord[];
  lists?: BusTaskListRecord[];
  activeListId?: string;
  currentBranchId?: string | null;
  onSelectList?: (listId: string) => void;
  onCreateList?: (name: string) => void;
  onRenameList?: (listId: string, name: string) => void;
  onDeleteList?: (listId: string) => void;
  onClose: () => void;
  onAddTask: (task: BusTaskRecord) => void;
  onUpdateTask: (id: string, patch: Partial<BusTaskRecord>) => void;
  onDeleteTask: (id: string) => void;
  onReorderTasks?: (orderedIds: string[]) => void;
  onClearCompleted: (listId?: string) => void;
}

const SUGGESTION_CHIPS = [
  'Review pending bookings',
  'Verify temple proof',
  'Update weekend slots',
];

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getOffsetDateStr(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseDueAt(dueAt?: string | null): { dueDate?: string; dueTime?: string } {
  if (!dueAt) return {};
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return {};
  const dueDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dueTime = hh !== '00' || mm !== '00' ? `${hh}:${mm}` : undefined;
  return { dueDate, dueTime };
}

function toDueAtIso(dueDate?: string, dueTime?: string): string | null {
  if (!dueDate) return null;
  const timePart = dueTime ? `${dueTime}:00` : '00:00:00';
  const d = new Date(`${dueDate}T${timePart}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function getNextRepeatDueAt(currentDueAt: string | null | undefined, repeat: string): string {
  const base = currentDueAt ? new Date(currentDueAt) : new Date();
  const d = Number.isNaN(base.getTime()) ? new Date() : new Date(base.getTime());
  if (repeat === 'daily') d.setDate(d.getDate() + 1);
  else if (repeat === 'weekly') d.setDate(d.getDate() + 7);
  else if (repeat === 'monthly') {
    const origDay = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + 1);
    const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(origDay, maxDay));
  }
  return d.toISOString();
}

function formatDueChip(dueAt?: string | null): { label: string; isOverdue: boolean } | null {
  const { dueDate, dueTime } = parseDueAt(dueAt);
  if (!dueDate) return null;
  const today = getTodayStr();
  const tomorrow = getOffsetDateStr(1);

  let isOverdue = false;
  if (dueDate < today) isOverdue = true;
  else if (dueDate === today && dueTime) {
    const now = new Date();
    const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (dueTime < nowTime) isOverdue = true;
  }

  let dateLabel = '';
  if (isOverdue) dateLabel = 'Overdue';
  else if (dueDate === today) dateLabel = 'Today';
  else if (dueDate === tomorrow) dateLabel = 'Tomorrow';
  else {
    const [y, m, d] = dueDate.split('-').map(Number);
    dateLabel = new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  }

  return { label: dueTime ? `${dateLabel}, ${dueTime}` : dateLabel, isOverdue };
}

export default function TasksPanel({
  tasks,
  lists = DEFAULT_BUS_TASK_LISTS,
  activeListId = 'my-tasks',
  currentBranchId = null,
  onSelectList,
  onCreateList,
  onRenameList,
  onDeleteList,
  onClose,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onReorderTasks,
  onClearCompleted,
}: TasksPanelProps) {
  const router = useRouter();
  const [newTitle, setNewTitle] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newDueTime, setNewDueTime] = useState('');
  const [showAddDatePicker, setShowAddDatePicker] = useState(false);
  const [showListDropdown, setShowListDropdown] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [renamingListId, setRenamingListId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingDateId, setEditingDateId] = useState<string | null>(null);
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});

  const [completingIds, setCompletingIds] = useState<Record<string, boolean>>({});
  const [showCompleted, setShowCompleted] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'starred' | 'date' | 'manual'>('starred');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const [deletedToast, setDeletedToast] = useState<{ task: BusTaskRecord; timerId: number } | null>(null);
  const addInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (deletedToast?.timerId) window.clearTimeout(deletedToast.timerId);
    };
  }, [deletedToast]);

  const currentList = useMemo(
    () => lists.find((l) => l.id === activeListId) || lists[0] || DEFAULT_BUS_TASK_LISTS[0],
    [lists, activeListId]
  );

  const listTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if ((t.listId || 'my-tasks') !== activeListId) return false;
      if (!q) return true;
      return t.title.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q);
    });
  }, [tasks, activeListId, searchQuery]);

  const activeTasks = useMemo(() => {
    return [...listTasks]
      .filter((t) => !t.completed)
      .sort((a, b) => {
        if (sortBy === 'manual') return (a.position ?? 0) - (b.position ?? 0);
        if (sortBy === 'date') {
          if (a.dueAt && b.dueAt) return a.dueAt.localeCompare(b.dueAt);
          if (a.dueAt) return -1;
          if (b.dueAt) return 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (a.starred !== b.starred) return a.starred ? -1 : 1;
        if (a.dueAt && b.dueAt) return a.dueAt.localeCompare(b.dueAt);
        if (a.dueAt) return -1;
        if (b.dueAt) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [listTasks, sortBy]);

  const completedTasks = useMemo(
    () => listTasks.filter((t) => t.completed).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [listTasks]
  );

  const handleAddTask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const nowIso = new Date().toISOString();
    onAddTask({
      id: `bt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      notes: '',
      subtasks: [],
      dueAt: toDueAtIso(newDueDate || undefined, newDueTime || undefined),
      starred: false,
      completed: false,
      completedAt: null,
      repeat: 'none',
      position: 0,
      listId: activeListId,
      branchId: currentBranchId,
      source: 'manual',
      autoKey: null,
      linkHref: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setNewTitle('');
    setNewDueDate('');
    setNewDueTime('');
    setShowAddDatePicker(false);
    requestAnimationFrame(() => addInputRef.current?.focus());
  };

  const handleToggleDone = (task: BusTaskRecord) => {
    if (!task.completed) {
      setCompletingIds((prev) => ({ ...prev, [task.id]: true }));
      window.setTimeout(() => {
        onUpdateTask(task.id, { completed: true, completedAt: new Date().toISOString() });
        if (task.repeat && task.repeat !== 'none') {
          const nowIso = new Date().toISOString();
          onAddTask({
            ...task,
            id: `bt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            completed: false,
            completedAt: null,
            remindedAt: null,
            dueAt: getNextRepeatDueAt(task.dueAt, task.repeat),
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
        setCompletingIds((prev) => {
          const next = { ...prev };
          delete next[task.id];
          return next;
        });
      }, 260);
    } else {
      onUpdateTask(task.id, { completed: false, completedAt: null });
    }
  };

  const handleToggleReminder = async (task: BusTaskRecord) => {
    const nextEnabled = !task.reminderEnabled;
    if (nextEnabled && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
    }
    onUpdateTask(task.id, {
      reminderEnabled: nextEnabled,
      remindedAt: nextEnabled ? null : task.remindedAt,
    });
  };

  const handleDeleteTask = (task: BusTaskRecord) => {
    if (deletedToast?.timerId) window.clearTimeout(deletedToast.timerId);
    onDeleteTask(task.id);
    const timerId = window.setTimeout(() => setDeletedToast(null), 5000);
    setDeletedToast({ task, timerId });
  };

  const handleDropOnTask = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const ids = activeTasks.map((t) => t.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const reordered = [...ids];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    setSortBy('manual');
    onReorderTasks?.(reordered);
    setDraggedId(null);
    setDragOverId(null);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-[#0c121e] relative">
      {/* Header with List Dropdown (Create / Rename / Delete) */}
      <div className="flex items-center justify-between h-10 px-4 border-b border-[#dbe3eb] dark:border-white/10 shrink-0 relative">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowListDropdown((v) => !v)}
            aria-label="Select task list"
            className="flex items-center gap-2 py-1 px-1.5 -ml-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <div className="h-6 w-6 rounded-lg bg-[#0A3161]/10 dark:bg-[#0A3161]/40 text-[#0A3161] dark:text-blue-300 flex items-center justify-center">
              <CheckCircle2 size={14} />
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0A3161] dark:text-white">
              TASKS • {currentList.name}
            </span>
            <ChevronDown size={13} className="text-slate-400" />
          </button>

          {showListDropdown && (
            <div className="absolute left-0 top-9 z-30 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-lg py-1.5 space-y-1">
              {lists.map((list) => {
                const count = tasks.filter((t) => !t.completed && (t.listId || 'my-tasks') === list.id).length;
                const isSelected = list.id === activeListId;
                return (
                  <div key={list.id} className="px-2 flex items-center gap-1">
                    {renamingListId === list.id ? (
                      <input
                        type="text"
                        autoFocus
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && renameDraft.trim()) {
                            onRenameList?.(list.id, renameDraft.trim());
                            setRenamingListId(null);
                          } else if (e.key === 'Escape') {
                            setRenamingListId(null);
                          }
                        }}
                        onBlur={() => setRenamingListId(null)}
                        className="flex-1 h-7 px-2 rounded border border-[#FF5201] text-xs bg-slate-50 dark:bg-slate-800"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectList?.(list.id);
                          setShowListDropdown(false);
                        }}
                        className={`flex-1 px-2 py-1 rounded-lg text-left text-xs flex items-center justify-between ${
                          isSelected
                            ? 'bg-[#FF5201]/10 text-[#FF5201] font-semibold'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{list.name}</span>
                        {count > 0 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                            {count}
                          </span>
                        )}
                      </button>
                    )}
                    {!list.isDefault && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingListId(list.id);
                            setRenameDraft(list.name);
                          }}
                          aria-label={`Rename ${list.name}`}
                          className="p-1 text-slate-400 hover:text-[#0A3161]"
                        >
                          <Pencil size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteList?.(list.id)}
                          aria-label={`Delete ${list.name}`}
                          className="p-1 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 size={11} />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}

              {onCreateList && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newListName.trim()) return;
                    onCreateList(newListName.trim());
                    setNewListName('');
                    setShowListDropdown(false);
                  }}
                  className="px-2 pt-1.5 border-t border-slate-100 dark:border-white/10 flex items-center gap-1"
                >
                  <input
                    type="text"
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    placeholder="New list..."
                    className="flex-1 h-7 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-[11px]"
                  />
                  <button
                    type="submit"
                    className="h-7 px-2 rounded-lg bg-[#0A3161] text-white text-[11px] font-semibold"
                  >
                    +
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close tasks panel"
          className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
        >
          <X size={13} />
        </button>
      </div>

      {/* Add Task Box */}
      <div className="p-3 border-b border-slate-100 dark:border-white/5 shrink-0 space-y-2">
        <form onSubmit={handleAddTask} className="flex items-center gap-1.5">
          <div className="flex-1 relative flex items-center">
            <input
              ref={addInputRef}
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={`Add a task to ${currentList.name}...`}
              aria-label="New task title"
              className="w-full h-9 pl-3 pr-8 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FF5201]"
            />
            <button
              type="button"
              onClick={() => setShowAddDatePicker((v) => !v)}
              aria-label="Set due date"
              className={`absolute right-2 p-1 rounded-md ${newDueDate ? 'text-[#FF5201]' : 'text-slate-400'}`}
            >
              <CalendarIcon size={13} />
            </button>
          </div>
          <button
            type="submit"
            aria-label="Add task"
            className="h-9 px-3 rounded-xl bg-[#FF5201] hover:bg-[#e04800] text-white text-xs font-semibold flex items-center gap-1 shrink-0"
          >
            <Plus size={14} />
            <span>Add</span>
          </button>
        </form>

        {showAddDatePicker && (
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-2 text-[11px]">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setNewDueDate(getTodayStr())}
                className={`px-2 py-1 rounded-lg font-medium ${newDueDate === getTodayStr() ? 'bg-[#0A3161] text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10'}`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setNewDueDate(getOffsetDateStr(1))}
                className={`px-2 py-1 rounded-lg font-medium ${newDueDate === getOffsetDateStr(1) ? 'bg-[#0A3161] text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10'}`}
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => setNewDueDate(getOffsetDateStr(3))}
                className={`px-2 py-1 rounded-lg font-medium ${newDueDate === getOffsetDateStr(3) ? 'bg-[#0A3161] text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10'}`}
              >
                +3 Days
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Time:</span>
              {['09:00', '14:00', '18:00'].map((tm) => (
                <button
                  key={tm}
                  type="button"
                  onClick={() => {
                    if (!newDueDate) setNewDueDate(getTodayStr());
                    setNewDueTime(newDueTime === tm ? '' : tm);
                  }}
                  className={`px-2 py-0.5 rounded-md font-medium ${newDueTime === tm ? 'bg-[#FF5201] text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10'}`}
                >
                  {tm}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Search & Sort Bar */}
      <div className="px-3 py-2 border-b border-slate-100 dark:border-white/5 flex items-center gap-2 shrink-0">
        <div className="relative flex-1">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks..."
            aria-label="Search tasks"
            className="w-full h-7 pl-7 pr-6 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <X size={11} />
            </button>
          )}
        </div>
        <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg text-[10px] shrink-0">
          {(['starred', 'date', 'manual'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSortBy(mode)}
              className={`px-1.5 py-0.5 rounded-md font-medium capitalize ${
                sortBy === mode ? 'bg-white dark:bg-slate-800 text-[#0A3161] dark:text-white shadow-2xs' : 'text-slate-500'
              }`}
            >
              {mode === 'date' ? 'Date' : mode}
            </button>
          ))}
        </div>
      </div>

      {/* Main Scrollable List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar text-left">
        {listTasks.length === 0 ? (
          <div className="py-10 px-3 flex flex-col items-center text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FF5201]/10 text-[#FF5201] flex items-center justify-center">
              <Sparkles size={22} />
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 max-w-[220px]">
              No tasks yet. Add reminders for your business.
            </p>
            <div className="flex flex-wrap justify-center gap-1.5 pt-1">
              {SUGGESTION_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setNewTitle(chip);
                    addInputRef.current?.focus();
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-[#0A3161] dark:text-slate-200 hover:bg-[#FF5201]/10 hover:text-[#FF5201]"
                >
                  + {chip}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1">
              {activeTasks.map((task) => {
                const isCompleting = !!completingIds[task.id];
                const dueChip = formatDueChip(task.dueAt);
                const isExpanded = !!expandedTaskIds[task.id];
                const subtasks = task.subtasks || [];
                const doneSubtasks = subtasks.filter((s) => s.done).length;

                return (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => setDraggedId(task.id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverId !== task.id) setDragOverId(task.id);
                    }}
                    onDragLeave={() => dragOverId === task.id && setDragOverId(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropOnTask(task.id);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    className={`group rounded-xl px-2.5 py-2 transition-all ${
                      isCompleting
                        ? 'opacity-40 translate-y-1'
                        : dragOverId === task.id && draggedId !== task.id
                        ? 'bg-[#FF5201]/10 border border-dashed border-[#FF5201]'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="mt-1 text-slate-300 opacity-0 group-hover:opacity-100 cursor-grab shrink-0">
                        <GripVertical size={12} />
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleDone(task)}
                        aria-label={`Mark "${task.title}" as completed`}
                        className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                          isCompleting ? 'bg-[#FF5201] border-[#FF5201] text-white' : 'border-[#FF5201]/70 hover:border-[#FF5201]'
                        }`}
                      >
                        {isCompleting && <Check size={10} strokeWidth={3} />}
                      </button>

                      <div className="flex-1 min-w-0">
                        {editingId === task.id ? (
                          <input
                            type="text"
                            autoFocus
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && editingTitle.trim()) {
                                onUpdateTask(editingId, { title: editingTitle.trim() });
                                setEditingId(null);
                              } else if (e.key === 'Escape') {
                                setEditingId(null);
                              }
                            }}
                            onBlur={() => setEditingId(null)}
                            className="w-full px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#FF5201] text-xs font-medium"
                          />
                        ) : (
                          <div
                            onDoubleClick={() => {
                              setEditingId(task.id);
                              setEditingTitle(task.title);
                            }}
                            className={`text-xs font-medium text-slate-800 dark:text-slate-200 break-words ${isCompleting ? 'line-through' : ''}`}
                          >
                            {task.title}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          {task.source === 'auto' && (
                            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-[#0A3161]/10 text-[#0A3161] dark:text-blue-300">
                              Auto
                            </span>
                          )}
                          {task.linkHref && (
                            <button
                              type="button"
                              onClick={() => router.push(task.linkHref!)}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#FF5201]/10 text-[#FF5201] hover:bg-[#FF5201]/20"
                            >
                              <span>Open</span>
                              <ExternalLink size={9} />
                            </button>
                          )}
                          {dueChip && (
                            <button
                              type="button"
                              onClick={() => setEditingDateId(editingDateId === task.id ? null : task.id)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                dueChip.isOverdue
                                  ? 'bg-rose-50 text-rose-600 border border-rose-200'
                                  : 'bg-slate-100 dark:bg-slate-800 text-[#0A3161] dark:text-slate-300'
                              }`}
                            >
                              <CalendarIcon size={9} />
                              <span>{dueChip.label}</span>
                            </button>
                          )}
                          {subtasks.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setExpandedTaskIds((p) => ({ ...p, [task.id]: !p[task.id] }))}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600"
                            >
                              <ListChecks size={9} />
                              <span>{doneSubtasks}/{subtasks.length}</span>
                            </button>
                          )}
                          {Boolean(task.notes?.trim()) && (
                            <button
                              type="button"
                              onClick={() => setExpandedTaskIds((p) => ({ ...p, [task.id]: !p[task.id] }))}
                              className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500"
                            >
                              <FileText size={9} />
                            </button>
                          )}
                          {task.repeat && task.repeat !== 'none' && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] bg-[#0A3161]/10 text-[#0A3161] dark:text-blue-300">
                              <Repeat size={9} />
                              <span className="capitalize">{task.repeat}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Row Actions */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleReminder(task)}
                          aria-label="Toggle reminder"
                          className={`p-1 rounded-md ${task.reminderEnabled ? 'text-[#FF5201] opacity-100' : 'text-slate-400 opacity-0 group-hover:opacity-100'}`}
                        >
                          <Bell size={12} fill={task.reminderEnabled ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedTaskIds((p) => ({ ...p, [task.id]: !p[task.id] }))}
                          aria-label="Toggle notes and subtasks"
                          className={`p-1 rounded-md ${isExpanded ? 'text-[#0A3161] opacity-100' : 'text-slate-400 opacity-0 group-hover:opacity-100'}`}
                        >
                          <ListChecks size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateTask(task.id, { starred: !task.starred })}
                          aria-label="Star task"
                          className={`p-1 rounded-md ${task.starred ? 'text-[#FF5201] opacity-100' : 'text-slate-300 opacity-0 group-hover:opacity-100'}`}
                        >
                          <Star size={12} fill={task.starred ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingDateId(editingDateId === task.id ? null : task.id)}
                          aria-label="Set due date"
                          className="p-1 rounded-md text-slate-400 opacity-0 group-hover:opacity-100"
                        >
                          <CalendarIcon size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task)}
                          aria-label="Delete task"
                          className="p-1 rounded-md text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>

                    {editingDateId === task.id && (
                      <div className="mt-2 ml-6 p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex flex-wrap gap-1 text-[10px]">
                        <button type="button" onClick={() => { onUpdateTask(task.id, { dueAt: toDueAtIso(getTodayStr()) }); setEditingDateId(null); }} className="px-2 py-0.5 rounded bg-white dark:bg-slate-800">Today</button>
                        <button type="button" onClick={() => { onUpdateTask(task.id, { dueAt: toDueAtIso(getOffsetDateStr(1)) }); setEditingDateId(null); }} className="px-2 py-0.5 rounded bg-white dark:bg-slate-800">Tomorrow</button>
                        <button type="button" onClick={() => { onUpdateTask(task.id, { dueAt: toDueAtIso(getOffsetDateStr(3)) }); setEditingDateId(null); }} className="px-2 py-0.5 rounded bg-white dark:bg-slate-800">+3 Days</button>
                        <div className="w-full pt-1 mt-1 border-t border-slate-200 dark:border-white/10 flex items-center gap-1">
                          <span className="text-slate-400">Repeat:</span>
                          {(['none', 'daily', 'weekly', 'monthly'] as const).map((rep) => (
                            <button
                              key={rep}
                              type="button"
                              onClick={() => { onUpdateTask(task.id, { repeat: rep }); setEditingDateId(null); }}
                              className={`px-1.5 py-0.5 rounded capitalize ${(task.repeat || 'none') === rep ? 'bg-[#FF5201] text-white' : 'bg-white dark:bg-slate-800'}`}
                            >
                              {rep}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {isExpanded && (
                      <div className="mt-2 ml-6 pl-2.5 border-l-2 border-slate-200 dark:border-slate-700 space-y-2">
                        <textarea
                          value={task.notes || ''}
                          onChange={(e) => onUpdateTask(task.id, { notes: e.target.value })}
                          placeholder="Add notes..."
                          rows={2}
                          className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] resize-none"
                        />
                        <div className="space-y-1">
                          {subtasks.map((sub) => (
                            <div key={sub.id} className="flex items-center gap-2 group/sub">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateTask(task.id, {
                                    subtasks: subtasks.map((s) => (s.id === sub.id ? { ...s, done: !s.done } : s)),
                                  })
                                }
                                className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${sub.done ? 'bg-[#FF5201] border-[#FF5201] text-white' : 'border-slate-300'}`}
                              >
                                {sub.done && <Check size={9} strokeWidth={3} />}
                              </button>
                              <span className={`flex-1 text-[11px] truncate ${sub.done ? 'line-through text-slate-400' : ''}`}>
                                {sub.title}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateTask(task.id, { subtasks: subtasks.filter((s) => s.id !== sub.id) })
                                }
                                className="text-slate-400 hover:text-rose-500 opacity-0 group-hover/sub:opacity-100"
                              >
                                <X size={11} />
                              </button>
                            </div>
                          ))}
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={subtaskDrafts[task.id] || ''}
                              onChange={(e) => setSubtaskDrafts((p) => ({ ...p, [task.id]: e.target.value }))}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  const d = (subtaskDrafts[task.id] || '').trim();
                                  if (!d) return;
                                  onUpdateTask(task.id, {
                                    subtasks: [...subtasks, { id: `sub-${Date.now()}`, title: d, done: false }],
                                  });
                                  setSubtaskDrafts((p) => ({ ...p, [task.id]: '' }));
                                }
                              }}
                              placeholder="Add subtask..."
                              className="flex-1 h-7 px-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {completedTasks.length > 0 && (
              <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 space-y-1">
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => setShowCompleted((v) => !v)}
                    className="flex items-center gap-1 text-[11px] font-semibold text-slate-500"
                  >
                    {showCompleted ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    <span>Completed ({completedTasks.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onClearCompleted(activeListId)}
                    className="text-[11px] font-medium text-slate-400 hover:text-rose-500"
                  >
                    Clear completed
                  </button>
                </div>
                {showCompleted &&
                  completedTasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 group">
                      <button
                        type="button"
                        onClick={() => handleToggleDone(task)}
                        className="w-4 h-4 rounded-full bg-[#FF5201] text-white flex items-center justify-center shrink-0"
                      >
                        <Check size={10} strokeWidth={3} />
                      </button>
                      <span className="flex-1 text-xs text-slate-400 line-through truncate">{task.title}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task)}
                        className="p-1 text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </>
        )}
      </div>

      {deletedToast && (
        <div className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-xl bg-[#0A3161] text-white text-xs font-medium flex items-center justify-between shadow-lg">
          <span>Task deleted</span>
          <button
            type="button"
            onClick={() => {
              window.clearTimeout(deletedToast.timerId);
              onAddTask(deletedToast.task);
              setDeletedToast(null);
            }}
            className="inline-flex items-center gap-1 text-[#FF5201] font-semibold hover:underline"
          >
            <RotateCcw size={12} />
            <span>Undo</span>
          </button>
        </div>
      )}
    </div>
  );
}

