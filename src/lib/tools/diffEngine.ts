/**
 * Pure deterministic line-by-line diff engine (Longest Common Subsequence)
 * for UVORA's Text & Draft Compare tool.
 */

export type DiffLineType = 'unchanged' | 'added' | 'removed';

export interface DiffLine {
  type: DiffLineType;
  text: string;
  leftLineNumber: number | null;
  rightLineNumber: number | null;
}

export interface WordDiffSegment {
  type: DiffLineType;
  text: string;
}

export interface SideBySideDiffRow {
  leftNumber: number | null;
  rightNumber: number | null;
  leftType: DiffLineType | 'empty';
  rightType: DiffLineType | 'empty';
  leftText: string;
  rightText: string;
  leftSegments?: WordDiffSegment[];
  rightSegments?: WordDiffSegment[];
}

export interface DiffResult {
  lines: DiffLine[];
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
  similarityPercent: number;
  truncated: boolean;
}

export interface DiffOptions {
  ignoreCase?: boolean;
  ignoreWhitespace?: boolean;
}

const MAX_LCS_LINES = 800;

function normalizeForCompare(line: string, options: DiffOptions): string {
  let out = line;
  if (options.ignoreWhitespace) {
    out = out.trim().replace(/\s+/g, ' ');
  }
  if (options.ignoreCase) {
    out = out.toLowerCase();
  }
  return out;
}

export function computeLineDiff(
  originalText: string,
  revisedText: string,
  options: DiffOptions = {}
): DiffResult {
  const leftRaw = originalText === '' ? [] : originalText.replace(/\r\n?/g, '\n').split('\n');
  const rightRaw = revisedText === '' ? [] : revisedText.replace(/\r\n?/g, '\n').split('\n');

  const truncated = leftRaw.length > MAX_LCS_LINES || rightRaw.length > MAX_LCS_LINES;
  const left = leftRaw.slice(0, MAX_LCS_LINES);
  const right = rightRaw.slice(0, MAX_LCS_LINES);

  const leftNorm = left.map((l) => normalizeForCompare(l, options));
  const rightNorm = right.map((l) => normalizeForCompare(l, options));

  const m = left.length;
  const n = right.length;

  // Build DP table (flat Int32Array for speed & low mobile memory footprint)
  const cols = n + 1;
  const dp = new Int32Array((m + 1) * cols);

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (leftNorm[i] === rightNorm[j]) {
        dp[i * cols + j] = dp[(i + 1) * cols + (j + 1)] + 1;
      } else {
        const down = dp[(i + 1) * cols + j];
        const across = dp[i * cols + (j + 1)];
        dp[i * cols + j] = down >= across ? down : across;
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let addedCount = 0;
  let removedCount = 0;
  let unchangedCount = 0;

  while (i < m && j < n) {
    if (leftNorm[i] === rightNorm[j]) {
      lines.push({
        type: 'unchanged',
        text: right[j],
        leftLineNumber: i + 1,
        rightLineNumber: j + 1,
      });
      unchangedCount += 1;
      i += 1;
      j += 1;
    } else if (dp[(i + 1) * cols + j] >= dp[i * cols + (j + 1)]) {
      lines.push({
        type: 'removed',
        text: left[i],
        leftLineNumber: i + 1,
        rightLineNumber: null,
      });
      removedCount += 1;
      i += 1;
    } else {
      lines.push({
        type: 'added',
        text: right[j],
        leftLineNumber: null,
        rightLineNumber: j + 1,
      });
      addedCount += 1;
      j += 1;
    }
  }

  while (i < m) {
    lines.push({
      type: 'removed',
      text: left[i],
      leftLineNumber: i + 1,
      rightLineNumber: null,
    });
    removedCount += 1;
    i += 1;
  }

  while (j < n) {
    lines.push({
      type: 'added',
      text: right[j],
      leftLineNumber: null,
      rightLineNumber: j + 1,
    });
    addedCount += 1;
    j += 1;
  }

  const totalEndpoints = 2 * unchangedCount + addedCount + removedCount;
  const similarityPercent =
    totalEndpoints === 0 ? 100 : Math.round(((2 * unchangedCount) / totalEndpoints) * 100);

  return { lines, addedCount, removedCount, unchangedCount, similarityPercent, truncated };
}

function mergeSegments(segments: WordDiffSegment[]): WordDiffSegment[] {
  const out: WordDiffSegment[] = [];
  for (const seg of segments) {
    if (!seg.text) continue;
    const prev = out[out.length - 1];
    if (prev && prev.type === seg.type) {
      prev.text += seg.text;
    } else {
      out.push({ ...seg });
    }
  }
  return out;
}

/**
 * Computes word-level inline highlights between a removed line and its paired added line.
 */
export function computeWordDiff(
  leftLine: string,
  rightLine: string
): { left: WordDiffSegment[]; right: WordDiffSegment[] } {
  const leftTokens = leftLine.match(/(\s+|[^\s\w]+|\w+)/g) ?? [];
  const rightTokens = rightLine.match(/(\s+|[^\s\w]+|\w+)/g) ?? [];

  // Fallback for extremely long lines to keep UI instantaneous
  if (leftTokens.length > 260 || rightTokens.length > 260) {
    return {
      left: [{ type: 'removed', text: leftLine }],
      right: [{ type: 'added', text: rightLine }],
    };
  }

  const m = leftTokens.length;
  const n = rightTokens.length;
  const cols = n + 1;
  const dp = new Int32Array((m + 1) * cols);

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (leftTokens[i] === rightTokens[j]) {
        dp[i * cols + j] = dp[(i + 1) * cols + (j + 1)] + 1;
      } else {
        const down = dp[(i + 1) * cols + j];
        const across = dp[i * cols + (j + 1)];
        dp[i * cols + j] = down >= across ? down : across;
      }
    }
  }

  const leftSegs: WordDiffSegment[] = [];
  const rightSegs: WordDiffSegment[] = [];
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    if (leftTokens[i] === rightTokens[j]) {
      leftSegs.push({ type: 'unchanged', text: leftTokens[i] });
      rightSegs.push({ type: 'unchanged', text: rightTokens[j] });
      i += 1;
      j += 1;
    } else if (dp[(i + 1) * cols + j] >= dp[i * cols + (j + 1)]) {
      leftSegs.push({ type: 'removed', text: leftTokens[i] });
      i += 1;
    } else {
      rightSegs.push({ type: 'added', text: rightTokens[j] });
      j += 1;
    }
  }
  while (i < m) {
    leftSegs.push({ type: 'removed', text: leftTokens[i] });
    i += 1;
  }
  while (j < n) {
    rightSegs.push({ type: 'added', text: rightTokens[j] });
    j += 1;
  }

  return {
    left: mergeSegments(leftSegs),
    right: mergeSegments(rightSegs),
  };
}

/**
 * Pairs removed/added change blocks into aligned side-by-side rows with word-level diffs.
 */
export function buildSideBySideRows(result: DiffResult): SideBySideDiffRow[] {
  const rows: SideBySideDiffRow[] = [];
  let idx = 0;
  const lines = result.lines;

  while (idx < lines.length) {
    const line = lines[idx];
    if (line.type === 'unchanged') {
      rows.push({
        leftNumber: line.leftLineNumber,
        rightNumber: line.rightLineNumber,
        leftType: 'unchanged',
        rightType: 'unchanged',
        leftText: line.text,
        rightText: line.text,
      });
      idx += 1;
      continue;
    }

    const removedRun: DiffLine[] = [];
    const addedRun: DiffLine[] = [];
    while (idx < lines.length && lines[idx].type !== 'unchanged') {
      if (lines[idx].type === 'removed') removedRun.push(lines[idx]);
      else addedRun.push(lines[idx]);
      idx += 1;
    }

    const count = Math.max(removedRun.length, addedRun.length);
    for (let k = 0; k < count; k += 1) {
      const rem = removedRun[k];
      const add = addedRun[k];
      if (rem && add) {
        const wordDiff = computeWordDiff(rem.text, add.text);
        rows.push({
          leftNumber: rem.leftLineNumber,
          rightNumber: add.rightLineNumber,
          leftType: 'removed',
          rightType: 'added',
          leftText: rem.text,
          rightText: add.text,
          leftSegments: wordDiff.left,
          rightSegments: wordDiff.right,
        });
      } else if (rem) {
        rows.push({
          leftNumber: rem.leftLineNumber,
          rightNumber: null,
          leftType: 'removed',
          rightType: 'empty',
          leftText: rem.text,
          rightText: '',
        });
      } else if (add) {
        rows.push({
          leftNumber: null,
          rightNumber: add.rightLineNumber,
          leftType: 'empty',
          rightType: 'added',
          leftText: '',
          rightText: add.text,
        });
      }
    }
  }

  return rows;
}

export function formatUnifiedDiffText(result: DiffResult): string {
  return result.lines
    .map((line) => {
      const prefix = line.type === 'added' ? '+ ' : line.type === 'removed' ? '- ' : '  ';
      return `${prefix}${line.text}`;
    })
    .join('\n');
}
