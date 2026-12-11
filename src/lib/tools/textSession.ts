/**
 * Pure, deterministic session & history state machine for UVORA's
 * Clean Text & Case Formatter.
 *
 * Separates `originalText` (preserved exact source snapshot) from
 * `workingText` (current editable result) and maintains multi-step
 * Undo / Redo history across both transformations and manual edits.
 */

export const MAX_TEXT_HISTORY = 100;

export interface TextSessionState {
  /** Exact source text captured for the current editing session. */
  originalText: string;
  /** Current editable working result that transformations act upon. */
  workingText: string;
  /**
   * Once true (after a transformation, explicit source lock, or new session seed),
   * manual edits to `workingText` never overwrite `originalText`.
   */
  isOriginalLocked: boolean;
  /** Previous working states for repeated Undo. */
  past: string[];
  /** Undone working states for repeated Redo. */
  future: string[];
  /** Human-readable status of the most recent action. */
  lastActionLabel: string | null;
}

export function createEmptyTextSession(): TextSessionState {
  return {
    originalText: '',
    workingText: '',
    isOriginalLocked: false,
    past: [],
    future: [],
    lastActionLabel: null,
  };
}

/**
 * Starts a brand-new source session with the given text.
 * Both `originalText` and `workingText` are set to `sourceText`,
 * locking `originalText` immediately if non-empty.
 */
export function startNewSourceSession(
  sourceText: string,
  label = 'Started new source session'
): TextSessionState {
  return {
    originalText: sourceText,
    workingText: sourceText,
    isOriginalLocked: sourceText.length > 0,
    past: [],
    future: [],
    lastActionLabel: label,
  };
}

function pushPast(past: string[], value: string): string[] {
  const next = [...past, value];
  if (next.length > MAX_TEXT_HISTORY) {
    return next.slice(next.length - MAX_TEXT_HISTORY);
  }
  return next;
}

/**
 * Handles manual typing or pasting in the working editor.
 * - Before any transformation is applied (`!isOriginalLocked`), entering text
 *   establishes/updates the session's original snapshot predictably.
 * - After a transformation (or explicit lock), edits update `workingText` ONLY,
 *   preserving `originalText` intact so Restore Original always returns the exact original.
 */
export function editWorkingText(
  state: TextSessionState,
  nextText: string
): TextSessionState {
  if (nextText === state.workingText) {
    return state;
  }

  const nextPast = pushPast(state.past, state.workingText);

  if (!state.isOriginalLocked) {
    return {
      ...state,
      originalText: nextText,
      workingText: nextText,
      past: nextPast,
      future: [],
      lastActionLabel: null,
    };
  }

  return {
    ...state,
    workingText: nextText,
    past: nextPast,
    future: [],
    lastActionLabel: 'Edited working text',
  };
}

/**
 * Applies any text transformation function to the current `workingText` (allowing chaining),
 * locks the original snapshot if not already locked, and records an undoable history step.
 */
export function applySessionTransform(
  state: TextSessionState,
  transform: (current: string) => string,
  actionLabel: string
): TextSessionState {
  const nextText = transform(state.workingText);

  if (nextText === state.workingText) {
    return {
      ...state,
      isOriginalLocked: state.originalText.length > 0 || state.isOriginalLocked,
      lastActionLabel: `${actionLabel} (no changes)`,
    };
  }

  return {
    ...state,
    isOriginalLocked: true,
    workingText: nextText,
    past: pushPast(state.past, state.workingText),
    future: [],
    lastActionLabel: actionLabel,
  };
}

/**
 * Restores the exact original text captured for the current session
 * without destroying the original snapshot or breaking Undo.
 */
export function restoreOriginalText(state: TextSessionState): TextSessionState {
  if (state.workingText === state.originalText) {
    return {
      ...state,
      lastActionLabel: 'Working text already matches original.',
    };
  }

  return {
    ...state,
    workingText: state.originalText,
    isOriginalLocked: state.originalText.length > 0,
    past: pushPast(state.past, state.workingText),
    future: [],
    lastActionLabel: 'Restored original text.',
  };
}

/**
 * Steps backward through working text history without losing `originalText`.
 */
export function undoTextSession(state: TextSessionState): TextSessionState {
  if (state.past.length === 0) {
    return state;
  }

  const previous = state.past[state.past.length - 1];
  return {
    ...state,
    workingText: previous,
    past: state.past.slice(0, -1),
    future: [state.workingText, ...state.future].slice(0, MAX_TEXT_HISTORY),
    lastActionLabel: 'Undid last change.',
  };
}

/**
 * Steps forward through undone working text states.
 */
export function redoTextSession(state: TextSessionState): TextSessionState {
  if (state.future.length === 0) {
    return state;
  }

  const next = state.future[0];
  return {
    ...state,
    workingText: next,
    past: pushPast(state.past, state.workingText),
    future: state.future.slice(1),
    lastActionLabel: 'Redid change.',
  };
}

/**
 * Explicitly promotes the current `workingText` to become the new `originalText`
 * for a new editing baseline.
 */
export function promoteWorkingToOriginal(state: TextSessionState): TextSessionState {
  return startNewSourceSession(
    state.workingText,
    'Saved current text as the new original baseline.'
  );
}
