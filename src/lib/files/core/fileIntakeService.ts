/**
 * Standardized File Intake Service and in-memory FileSessionStore for UVORA File & Document Studio.
 * Enforces empty-file, single-file size, cumulative batch memory, magic-byte signature,
 * executable-blocking, and extension-spoofing policies BEFORE full file parsing.
 */

import { formatFileBytes, sanitizeFilename } from '../downloadHelper';
import { type DeviceFileLimits, getDeviceFileLimits } from './deviceLimits';
import {
  ObjectUrlRegistry,
  sanitizeDownloadFilename,
} from './exportService';
import {
  type CanonicalFileFormat,
  type MagicByteInspectionResult,
  inspectBlobMagicBytes,
} from './magicBytes';
import {
  type StructuredFileError,
  createStructuredFileError,
  throwIfAborted,
  yieldToMainThread,
} from './taskLifecycle';

export interface FileIntakePolicy {
  toolId: string;
  acceptAttribute: string;
  allowedFormats: readonly CanonicalFileFormat[];
  maxFiles: number;
  maxSingleFileBytes: number;
  maxTotalBatchBytes: number;
  softWarningBytes: number;
  requireMagicByteMatch: boolean;
  /** True only for tools that safely accept arbitrary files (Inspector/Hash, ZIP builder input) */
  allowUnknownBinary?: boolean;
  /** True only for tools that intentionally inspect/hash 0-byte files */
  allowEmptyFiles?: boolean;
}

export type FileIntakeWarningCode =
  | 'LARGE_FILE_SOFT_WARNING'
  | 'EXTENSION_MISMATCH_ADVISORY';

export interface FileIntakeWarning {
  code: FileIntakeWarningCode;
  fileName: string;
  message: string;
}

export interface IngestedFileRecord {
  id: string;
  file: Blob;
  originalName: string;
  sanitizedName: string;
  sizeBytes: number;
  sizeFormatted: string;
  declaredMime: string;
  lastModified: number;
  inspection: MagicByteInspectionResult;
  warnings: FileIntakeWarning[];
  ingestedAt: number;
}

export interface FileIntakeRejection {
  fileName: string;
  sizeBytes: number;
  error: StructuredFileError;
  inspection?: MagicByteInspectionResult;
}

export interface FileIntakeBatchResult {
  accepted: IngestedFileRecord[];
  rejected: FileIntakeRejection[];
  warnings: FileIntakeWarning[];
  totalAcceptedBytes: number;
}

/**
 * Minimal file shape accepted by `ingestBrowserFiles` so both real browser `File` objects
 * and Node/tsx test fixtures work identically.
 */
export interface IntakeFileLike extends Blob {
  readonly name: string;
  readonly lastModified?: number;
}

export interface IngestBrowserFilesOptions {
  existingCount?: number;
  existingBatchBytes?: number;
  limits?: Readonly<DeviceFileLimits>;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number, stageLabel: string) => void;
}

let intakeIdCounter = 0;

function nextIngestedRecordId(toolId: string): string {
  intakeIdCounter += 1;
  const safePrefix = sanitizeFilename(toolId, 'file');
  return `${safePrefix}-${Date.now().toString(36)}-${intakeIdCounter.toString(36)}`;
}

function toFileArray(
  input: FileList | readonly IntakeFileLike[]
): IntakeFileLike[] {
  return Array.from(input as ArrayLike<IntakeFileLike>);
}

/**
 * Validates and ingests a list of browser-selected/dropped/pasted files strictly against a
 * tool's `FileIntakePolicy`. Enforces size & batch caps BEFORE reading full file buffers.
 */
export async function ingestBrowserFiles(
  filesInput: FileList | readonly IntakeFileLike[],
  policy: FileIntakePolicy,
  options: IngestBrowserFilesOptions = {}
): Promise<FileIntakeBatchResult> {
  const files = toFileArray(filesInput);
  const limits = options.limits ?? getDeviceFileLimits();
  const accepted: IngestedFileRecord[] = [];
  const rejected: FileIntakeRejection[] = [];
  const warnings: FileIntakeWarning[] = [];

  let currentCount = Math.max(0, options.existingCount ?? 0);
  let currentBatchBytes = Math.max(0, options.existingBatchBytes ?? 0);
  let totalAcceptedBytes = 0;

  const allowedSet = new Set<CanonicalFileFormat>(policy.allowedFormats);

  for (let i = 0; i < files.length; i += 1) {
    throwIfAborted(options.signal, `Inspecting file ${i + 1} of ${files.length}`);

    const file = files[i];
    const originalName = file.name || `untitled-${i + 1}`;
    const sizeBytes = Number.isFinite(file.size) && file.size >= 0 ? file.size : 0;

    options.onProgress?.(i, files.length, `Checking ${originalName}…`);

    // 1. Batch count ceiling check (before reading bytes)
    if (currentCount + 1 > policy.maxFiles) {
      rejected.push({
        fileName: originalName,
        sizeBytes,
        error: createStructuredFileError(
          'BATCH_LIMIT_EXCEEDED',
          `"${originalName}" was skipped because this tool accepts at most ${policy.maxFiles} ${policy.maxFiles === 1 ? 'file' : 'files'} at once.`
        ),
      });
      continue;
    }

    // 2. Empty file check (before reading bytes)
    if (sizeBytes === 0 && !policy.allowEmptyFiles) {
      rejected.push({
        fileName: originalName,
        sizeBytes,
        error: createStructuredFileError(
          'EMPTY_FILE',
          `"${originalName}" is 0 bytes and contains no data to process.`
        ),
      });
      continue;
    }

    // 3. Single-file hard size check (before reading bytes)
    if (sizeBytes > policy.maxSingleFileBytes) {
      rejected.push({
        fileName: originalName,
        sizeBytes,
        error: createStructuredFileError(
          'SIZE_EXCEEDED',
          `"${originalName}" (${formatFileBytes(sizeBytes)}) exceeds the ${formatFileBytes(policy.maxSingleFileBytes)} ${limits.tier} browser safety limit.`
        ),
      });
      continue;
    }

    // 4. Cumulative batch RAM ceiling check (before reading bytes)
    if (currentBatchBytes + sizeBytes > policy.maxTotalBatchBytes) {
      rejected.push({
        fileName: originalName,
        sizeBytes,
        error: createStructuredFileError(
          'BATCH_LIMIT_EXCEEDED',
          `Adding "${originalName}" (${formatFileBytes(sizeBytes)}) would exceed the ${formatFileBytes(policy.maxTotalBatchBytes)} combined batch limit on this ${limits.tier} device.`
        ),
      });
      continue;
    }

    // 5. Layer 1 + Layer 2 magic-byte inspection (8 KB peek + safe ZIP directory peek)
    const inspection = await inspectBlobMagicBytes(
      file,
      originalName,
      policy.maxSingleFileBytes
    );
    throwIfAborted(options.signal, `Validating ${originalName}`);

    // 6. Executable signature guard (always enforced unless allowUnknownBinary is explicitly true)
    if (inspection.isExecutable && !policy.allowUnknownBinary) {
      rejected.push({
        fileName: originalName,
        sizeBytes,
        inspection,
        error: createStructuredFileError(
          'BLOCKED_EXECUTABLE_SIGNATURE',
          inspection.mismatchExplanation ??
            `"${originalName}" has an executable binary signature (${inspection.detectedLabel}) and was blocked.`
        ),
      });
      continue;
    }

    // 7. Legacy binary OLE2 (.doc/.xls/.ppt) helpful rejection when unsupported
    if (
      inspection.detectedFormat === 'legacy-ole2' &&
      !policy.allowUnknownBinary &&
      !allowedSet.has('legacy-ole2')
    ) {
      rejected.push({
        fileName: originalName,
        sizeBytes,
        inspection,
        error: createStructuredFileError(
          'UNSUPPORTED_FORMAT',
          `"${originalName}" is a legacy binary Office file (.doc/.xls/.ppt), which cannot be parsed directly in the browser.`,
          {
            recoveryHint:
              'Save or convert the file to modern .docx, .xlsx, .pptx, .odt, or .pdf first, then reopen it here.',
          }
        ),
      });
      continue;
    }

    // 8. Format acceptance & extension-spoofing verification
    if (!policy.allowUnknownBinary) {
      const formatAllowed =
        allowedSet.size === 0 || allowedSet.has(inspection.detectedFormat);

      if (policy.requireMagicByteMatch && inspection.extensionMismatch && !formatAllowed) {
        rejected.push({
          fileName: originalName,
          sizeBytes,
          inspection,
          error: createStructuredFileError(
            'FORMAT_MISMATCH',
            inspection.mismatchExplanation ??
              `"${originalName}" does not match its declared .${inspection.declaredExtension} extension (detected ${inspection.detectedLabel}).`
          ),
        });
        continue;
      }

      if (!formatAllowed) {
        rejected.push({
          fileName: originalName,
          sizeBytes,
          inspection,
          error: createStructuredFileError(
            inspection.extensionMismatch ? 'FORMAT_MISMATCH' : 'UNSUPPORTED_FORMAT',
            inspection.extensionMismatch && inspection.mismatchExplanation
              ? inspection.mismatchExplanation
              : `"${originalName}" was detected as ${inspection.detectedLabel}, which is not accepted by this tool.`
          ),
        });
        continue;
      }
    }

    // 9. Collect non-blocking advisories & soft memory warnings
    const recordWarnings: FileIntakeWarning[] = [];

    if (sizeBytes > policy.softWarningBytes) {
      const warning: FileIntakeWarning = {
        code: 'LARGE_FILE_SOFT_WARNING',
        fileName: originalName,
        message: `"${originalName}" is ${formatFileBytes(sizeBytes)} (above the ${formatFileBytes(policy.softWarningBytes)} ${limits.tier} comfort threshold). Processing may take a few extra seconds on this device.`,
      };
      recordWarnings.push(warning);
      warnings.push(warning);
    }

    if (inspection.extensionMismatch && inspection.mismatchExplanation) {
      const warning: FileIntakeWarning = {
        code: 'EXTENSION_MISMATCH_ADVISORY',
        fileName: originalName,
        message: inspection.mismatchExplanation,
      };
      recordWarnings.push(warning);
      warnings.push(warning);
    }

    const record: IngestedFileRecord = {
      id: nextIngestedRecordId(policy.toolId),
      file,
      originalName,
      sanitizedName: sanitizeDownloadFilename(originalName, 'uvora-file'),
      sizeBytes,
      sizeFormatted: formatFileBytes(sizeBytes),
      declaredMime: file.type || inspection.detectedMime,
      lastModified:
        typeof file.lastModified === 'number' && Number.isFinite(file.lastModified)
          ? file.lastModified
          : Date.now(),
      inspection,
      warnings: recordWarnings,
      ingestedAt: Date.now(),
    };

    accepted.push(record);
    currentCount += 1;
    currentBatchBytes += sizeBytes;
    totalAcceptedBytes += sizeBytes;

    options.onProgress?.(i + 1, files.length, `Validated ${i + 1} of ${files.length} files`);
    if (files.length > 1 && i < files.length - 1) {
      await yieldToMainThread();
    }
  }

  return {
    accepted,
    rejected,
    warnings,
    totalAcceptedBytes,
  };
}

/**
 * In-memory session store for ingested files + bound `blob:` preview URLs.
 * Supports deterministic cleanup (`release(id)` / `releaseAll()`) and future
 * cross-tool in-memory PDF handoff across File & Document Studio routes.
 */
export class FileSessionStore {
  private readonly records = new Map<string, IngestedFileRecord>();
  private readonly recordUrls = new Map<string, string>();
  private readonly urlRegistry: ObjectUrlRegistry;

  constructor(urlRegistry: ObjectUrlRegistry = new ObjectUrlRegistry()) {
    this.urlRegistry = urlRegistry;
  }

  public add(record: IngestedFileRecord): IngestedFileRecord {
    this.records.set(record.id, record);
    return record;
  }

  public addMany(records: readonly IngestedFileRecord[]): void {
    for (const record of records) {
      this.records.set(record.id, record);
    }
  }

  public get(id: string): IngestedFileRecord | undefined {
    return this.records.get(id);
  }

  public list(): IngestedFileRecord[] {
    return Array.from(this.records.values());
  }

  public count(): number {
    return this.records.size;
  }

  public totalBytes(): number {
    let total = 0;
    for (const record of this.records.values()) {
      total += record.sizeBytes;
    }
    return total;
  }

  public getOrCreateObjectUrl(id: string): string | null {
    const existing = this.recordUrls.get(id);
    if (existing) return existing;

    const record = this.records.get(id);
    if (!record) return null;

    const url = this.urlRegistry.create(record.file);
    this.recordUrls.set(id, url);
    return url;
  }

  public release(id: string): boolean {
    const url = this.recordUrls.get(id);
    if (url) {
      this.urlRegistry.revoke(url);
      this.recordUrls.delete(id);
    }
    return this.records.delete(id);
  }

  public releaseAll(): number {
    const releasedCount = this.records.size;
    this.urlRegistry.revokeAll();
    this.recordUrls.clear();
    this.records.clear();
    return releasedCount;
  }

  public get activeObjectUrlCount(): number {
    return this.urlRegistry.size;
  }
}
