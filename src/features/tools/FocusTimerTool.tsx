import {
  BellRing,
  CheckCircle2,
  Circle,
  Flag,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button';
import {
  type FocusTask,
  type FocusWorkspaceState,
  loadFocusFromStorage,
  saveFocusToStorage,
} from '../../lib/storage/workspaceAppsStorage';

type TimerPresetId = 'focus-25' | 'deep-50' | 'short-5' | 'long-15' | 'custom';

const TIMER_PRESETS: Array<{
  id: Exclude<TimerPresetId, 'custom'>;
  label: string;
  minutes: number;
  isFocus: boolean;
}> = [
  { id: 'focus-25', label: 'Focus 25m', minutes: 25, isFocus: true },
  { id: 'deep-50', label: 'Deep 50m', minutes: 50, isFocus: true },
  { id: 'short-5', label: 'Short Break 5m', minutes: 5, isFocus: false },
  { id: 'long-15', label: 'Long Break 15m', minutes: 15, isFocus: false },
];

function playSoftCompletionChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + idx * 0.12 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.12 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.12);
      osc.stop(ctx.currentTime + idx * 0.12 + 0.48);
    });
  } catch {
    // Ignore autoplay/audio restriction cleanly
  }
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function FocusTimerTool() {
  const [workspace, setWorkspace] = useState<FocusWorkspaceState>(() => loadFocusFromStorage());
  const [presetId, setPresetId] = useState<TimerPresetId>('focus-25');
  const [customMinutes, setCustomMinutes] = useState(35);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoCycle, setAutoCycle] = useState(false);
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskHighPriority, setNewTaskHighPriority] = useState(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'active' | 'done'>('all');
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const activePreset = useMemo(() => {
    if (presetId === 'custom') {
      const safeMins = Math.min(120, Math.max(1, Math.floor(customMinutes) || 1));
      return { id: 'custom' as const, label: `Custom ${safeMins}m`, minutes: safeMins, isFocus: true };
    }
    return TIMER_PRESETS.find((p) => p.id === presetId) ?? TIMER_PRESETS[0];
  }, [presetId, customMinutes]);

  const completedGuardRef = useRef(false);
  const baseTitleRef = useRef<string | null>(null);

  useEffect(() => {
    saveFocusToStorage(workspace);
  }, [workspace]);

  // Live tab title countdown while running, safely restored on pause/unmount
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (baseTitleRef.current === null) {
      baseTitleRef.current = document.title;
    }
    if (isRunning) {
      const modeLabel = activePreset.isFocus ? 'Focus' : 'Break';
      document.title = `${formatClock(remainingSeconds)} · ${modeLabel} — UVORA`;
    } else if (baseTitleRef.current) {
      document.title = baseTitleRef.current;
    }
    return () => {
      if (baseTitleRef.current) {
        document.title = baseTitleRef.current;
      }
    };
  }, [isRunning, remainingSeconds, activePreset.isFocus]);

  const handleSelectPreset = useCallback(
    (nextId: TimerPresetId) => {
      const nextMinutes =
        nextId === 'custom'
          ? Math.min(120, Math.max(1, Math.floor(customMinutes) || 1))
          : (TIMER_PRESETS.find((p) => p.id === nextId)?.minutes ?? 25);
      setPresetId(nextId);
      setIsRunning(false);
      setRemainingSeconds(nextMinutes * 60);
      completedGuardRef.current = false;
      setSessionNotice(null);
    },
    [customMinutes]
  );

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!completedGuardRef.current) {
            completedGuardRef.current = true;
            if (soundEnabled) playSoftCompletionChime();
            if (activePreset.isFocus) {
              setWorkspace((w) => ({
                ...w,
                completedSessions: w.completedSessions + 1,
                totalFocusMinutes: w.totalFocusMinutes + activePreset.minutes,
              }));
              if (autoCycle) {
                setPresetId('short-5');
                setSessionNotice(
                  `Logged ${activePreset.minutes}m focus! Auto-switching to a 5m Short Break.`
                );
                completedGuardRef.current = false;
                return 5 * 60;
              }
              setSessionNotice(
                `Session complete! Logged ${activePreset.minutes} focus minutes locally.`
              );
            } else {
              if (autoCycle) {
                setPresetId('focus-25');
                setSessionNotice('Break complete! Auto-switching to a 25m Focus block.');
                completedGuardRef.current = false;
                return 25 * 60;
              }
              setSessionNotice('Break finished — ready for your next focus block.');
            }
          }
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, soundEnabled, activePreset, autoCycle]);

  const totalPresetSeconds = Math.max(60, activePreset.minutes * 60);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round(((totalPresetSeconds - remainingSeconds) / totalPresetSeconds) * 100))
  );

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTaskTitle.trim();
    if (!clean) return;
    const task: FocusTask = {
      id: `task-${Date.now().toString(36)}`,
      title: clean.slice(0, 160),
      completed: false,
      priority: newTaskHighPriority ? 'high' : 'normal',
      createdAt: Date.now(),
    };
    setWorkspace((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
    setNewTaskTitle('');
    setNewTaskHighPriority(false);
  };

  const toggleTask = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    }));
  };

  const deleteTask = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    if (focusedTaskId === id) setFocusedTaskId(null);
  };

  const clearCompletedTasks = () => {
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => !t.completed),
    }));
  };

  const visibleTasks = useMemo(() => {
    return workspace.tasks.filter((t) => {
      if (taskFilter === 'active') return !t.completed;
      if (taskFilter === 'done') return t.completed;
      return true;
    });
  }, [workspace.tasks, taskFilter]);

  const focusedTask = workspace.tasks.find((t) => t.id === focusedTaskId) ?? null;
  const remainingTasksCount = workspace.tasks.filter((t) => !t.completed).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Focus Countdown Studio */}
      <div className="lg:col-span-5 rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-5 space-y-5 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Timer presets">
            {TIMER_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={presetId === p.id}
                onClick={() => handleSelectPreset(p.id)}
                className={`min-h-[34px] px-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  presetId === p.id
                    ? 'uv-accent-bg'
                    : 'bg-white/70 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              role="tab"
              aria-selected={presetId === 'custom'}
              onClick={() => handleSelectPreset('custom')}
              className={`min-h-[34px] px-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                presetId === 'custom'
                  ? 'uv-accent-bg'
                  : 'bg-white/70 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200'
              }`}
            >
              Custom
            </button>
          </div>

          {presetId === 'custom' && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-white/75 dark:bg-[#0A1020] px-3.5 py-2.5 border border-slate-900/10 dark:border-white/10">
              <label htmlFor="focus-custom-min" className="text-xs font-semibold text-[#0A1124] dark:text-white">
                Custom Duration (1–120m):
              </label>
              <input
                id="focus-custom-min"
                type="number"
                min={1}
                max={120}
                value={customMinutes}
                onChange={(e) => {
                  const v = Math.min(120, Math.max(1, Math.floor(Number(e.target.value) || 1)));
                  setCustomMinutes(v);
                  if (!isRunning) setRemainingSeconds(v * 60);
                }}
                className="w-20 min-h-[34px] px-2.5 rounded-lg surface-subtle font-mono text-xs tabular-nums text-[#0A1124] dark:text-white"
              />
            </div>
          )}

          <div className="py-4 text-center space-y-2.5">
            <p className="font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums text-[#0A1124] dark:text-white">
              {formatClock(remainingSeconds)}
            </p>
            {focusedTask ? (
              <p className="text-xs font-medium uv-accent-text truncate px-2">
                Working on: {focusedTask.title}
              </p>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activePreset.isFocus ? 'Focus block ready' : 'Rest & recharge break'}
              </p>
            )}
            <div className="h-2 w-full rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--uvora-accent)] transition-[width] duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                completedGuardRef.current = false;
                setSessionNotice(null);
                if (remainingSeconds === 0) {
                  setRemainingSeconds(activePreset.minutes * 60);
                }
                setIsRunning((r) => !r);
              }}
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{remainingSeconds < totalPresetSeconds && remainingSeconds > 0 ? 'Resume' : 'Start Timer'}</span>
                </>
              )}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsRunning(false);
                setRemainingSeconds(activePreset.minutes * 60);
                completedGuardRef.current = false;
                setSessionNotice(null);
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </Button>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute completion chime' : 'Enable completion chime'}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white/70 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={playSoftCompletionChime}
              aria-label="Test completion chime sound"
              title="Test chime"
              className="min-h-[38px] px-2.5 rounded-xl bg-white/70 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/10 inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Test</span>
            </button>
          </div>

          <label className="flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoCycle}
              onChange={(e) => setAutoCycle(e.target.checked)}
              className="w-4 h-4 rounded accent-[#2563EB]"
            />
            <span>Auto-cycle Focus ↔ Short Break</span>
          </label>

          {sessionNotice && (
            <p
              role="status"
              aria-live="polite"
              className="rounded-xl p-3 bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-700 dark:text-emerald-300 text-center"
            >
              {sessionNotice}
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-slate-900/10 dark:border-white/10 grid grid-cols-2 gap-3 text-center">
          <div>
            <p className="font-mono text-xl font-bold tabular-nums text-[#0A1124] dark:text-white">
              {workspace.completedSessions}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Completed Sessions
            </p>
          </div>
          <div>
            <p className="font-mono text-xl font-bold tabular-nums text-[#0A1124] dark:text-white">
              {workspace.totalFocusMinutes}m
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Total Focus Time
            </p>
          </div>
        </div>
      </div>

      {/* Right: Persistent Daily Task Board */}
      <div className="lg:col-span-7 rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
              Session Task Queue
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {remainingTasksCount} remaining · Live countdown syncs to browser tab title
            </p>
          </div>

          <div className="flex items-center gap-1">
            {(['all', 'active', 'done'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setTaskFilter(f)}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  taskFilter === f
                    ? 'uv-accent-bg'
                    : 'bg-white/70 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddTask} className="flex flex-wrap sm:flex-nowrap gap-2">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            maxLength={160}
            placeholder="Add a concrete task for this focus session…"
            aria-label="New focus task"
            className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white/80 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
          <button
            type="button"
            onClick={() => setNewTaskHighPriority((h) => !h)}
            aria-pressed={newTaskHighPriority}
            aria-label="Toggle high priority"
            className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer border ${
              newTaskHighPriority
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                : 'bg-white/70 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 border-slate-900/10 dark:border-white/10'
            }`}
          >
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Priority</span>
          </button>
          <Button type="submit" variant="primary" size="sm" disabled={!newTaskTitle.trim()}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add</span>
          </Button>
        </form>

        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-0.5">
          {visibleTasks.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {workspace.tasks.length === 0
                ? 'Add 1–3 clear outcomes above and pair them with your focus timer.'
                : 'No tasks match this filter.'}
            </p>
          ) : (
            visibleTasks.map((task) => {
              const isTarget = focusedTaskId === task.id;
              return (
                <div
                  key={task.id}
                  className={`p-3 rounded-xl flex items-center justify-between gap-2.5 border transition-colors ${
                    isTarget
                      ? 'uv-accent-soft border-[var(--uvora-accent)]/40'
                      : 'bg-white/75 dark:bg-white/[0.03] border-slate-900/8 dark:border-white/8'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="min-w-0 flex-1 flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="w-4 h-4 text-slate-400 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`text-xs sm:text-sm truncate ${
                        task.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-[#0A1124] dark:text-white font-medium'
                      }`}
                    >
                      {task.title}
                    </span>
                    {task.priority === 'high' && !task.completed && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300 shrink-0">
                        High
                      </span>
                    )}
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => setFocusedTaskId(isTarget ? null : task.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          isTarget
                            ? 'uv-accent-bg'
                            : 'surface-subtle text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {isTarget ? 'Focusing' : 'Focus'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      aria-label={`Delete task ${task.title}`}
                      className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {workspace.tasks.some((t) => t.completed) && (
          <div className="pt-2 border-t border-slate-900/8 dark:border-white/8 flex justify-end">
            <Button variant="ghost" size="sm" onClick={clearCompletedTasks}>
              Clear Completed Tasks
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
