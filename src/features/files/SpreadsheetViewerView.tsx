import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
  TaskProgressBanner,
} from '../../components/files/shared';
import {
  type StructuredFileError,
  createStructuredFileError,
  exportTextFile,
  getDeviceFileLimits,
  getFileProductCapability,
  ingestBrowserFiles,
  throwIfAborted,
  useFileTask,
} from '../../lib/files/core';
import {
  type WorkbookReadResult,
  readOdsWorkbookSafely,
  readXlsxWorkbookSafely,
  serializeSpreadsheetTable,
} from '../../lib/files/engines/spreadsheetEngine';

export function SpreadsheetViewerView() {
  const capability = useMemo(() => getFileProductCapability('file-table-studio'), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);
  const pageSize = useMemo(() => getDeviceFileLimits().tableRowsPerPage, []);
  const task = useFileTask<WorkbookReadResult>();

  const [sourceName, setSourceName] = useState('');
  const [sourceBytes, setSourceBytes] = useState<number | null>(null);
  const [workbook, setWorkbook] = useState<WorkbookReadResult | null>(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [page, setPage] = useState(1);
  const [protectFormulas, setProtectFormulas] = useState(true);
  const [error, setError] = useState<StructuredFileError | null>(null);

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    setWorkbook(null);

    const batch = await ingestBrowserFiles(files, policy);
    if (batch.rejected.length > 0) {
      setError(batch.rejected[0].error);
      return;
    }

    const record = batch.accepted[0];
    if (!record) return;

    setSourceName(record.originalName);
    setSourceBytes(record.sizeBytes);
    setActiveSheetIdx(0);
    setPage(1);

    const isOds =
      record.inspection.detectedFormat === 'ods' ||
      record.originalName.toLowerCase().endsWith('.ods');

    const outcome = await task.run(async (ctx) => {
      ctx.reportProgress(1, 3, 'Reading workbook bytes…');
      const buffer = await record.file.arrayBuffer();
      throwIfAborted(ctx.signal, 'Reading workbook bytes');
      ctx.reportProgress(2, 3, `Parsing ${isOds ? 'ODS' : 'XLSX'} worksheets safely…`);
      const parsed = isOds
        ? await readOdsWorkbookSafely(buffer)
        : await readXlsxWorkbookSafely(buffer);
      throwIfAborted(ctx.signal, 'Parsing worksheets');
      ctx.reportProgress(3, 3, 'Workbook ready');
      return parsed;
    });

    if (outcome.phase === 'succeeded' && outcome.result) {
      setWorkbook(outcome.result);
    } else if (outcome.error && outcome.error.code !== 'CANCELLED') {
      setError(
        createStructuredFileError('CORRUPT_INPUT', outcome.error.detail, {
          recoveryHint:
            'Verify the file is an unencrypted .xlsx or .ods spreadsheet (legacy binary .xls files are not supported).',
        })
      );
    }
  };

  const activeSheet = workbook?.sheets[activeSheetIdx] ?? null;
  const totalPages = activeSheet
    ? Math.max(1, Math.ceil(activeSheet.table.rows.length / pageSize))
    : 1;
  const safePage = Math.min(page, totalPages);
  const visibleRows = activeSheet
    ? activeSheet.table.rows.slice((safePage - 1) * pageSize, safePage * pageSize)
    : [];

  const csvExport = useMemo(() => {
    if (!activeSheet) return { content: '', neutralizedCells: 0 };
    return serializeSpreadsheetTable(activeSheet.table, {
      format: 'csv',
      includeHeaders: activeSheet.table.hasExplicitHeader,
      protectFormulas,
    });
  }, [activeSheet, protectFormulas]);

  const exportFileName = useMemo(() => {
    const base = sourceName.replace(/\.(xlsx|ods)$/i, '') || 'workbook';
    const sheetSlug = (activeSheet?.name || 'sheet').replace(/[^a-zA-Z0-9_-]+/g, '_');
    return `${base}_${sheetSlug}.csv`;
  }, [sourceName, activeSheet]);

  const handleClear = () => {
    task.cancel();
    setWorkbook(null);
    setSourceName('');
    setSourceBytes(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <FileDropzoneIntake
        policy={policy}
        compact={workbook !== null}
        title="Open an Excel (.xlsx) or OpenDocument (.ods) spreadsheet"
        description="Read-only multi-sheet viewer with strict cell ceilings, zero macro execution, cached stored values, and formula-safe CSV export."
        acceptedFormatsLabel="XLSX, ODS"
        buttonLabel="Choose XLSX / ODS"
        onFilesSelected={handleFilesSelected}
      />

      <TaskProgressBanner
        phase={task.snapshot.phase}
        progress={task.snapshot.progress}
        onCancel={task.cancel}
      />

      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      {workbook && activeSheet && (
        <>
          <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-semibold text-[#081022] dark:text-slate-100 truncate">
                  {sourceName}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {workbook.format.toUpperCase()} · {workbook.sheets.length}{' '}
                  {workbook.sheets.length === 1 ? 'sheet' : 'sheets'} ·{' '}
                  {activeSheet.rowCount.toLocaleString()} rows × {activeSheet.columnCount} columns
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={handleClear}>
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                Clear
              </Button>
            </div>

            {(workbook.hasMacros || workbook.hasFormulas) && (
              <div className="space-y-2">
                {workbook.hasMacros && (
                  <div className="flex items-start gap-2 rounded-[12px] border border-amber-400/50 bg-amber-50/90 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <p>
                      Macro/script content was detected in this workbook. Macros are never executed
                      in UVORA.
                    </p>
                  </div>
                )}
                {workbook.hasFormulas && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Formulas are not recalculated in read-only mode. Displayed cells reflect cached
                    stored values saved by the spreadsheet app.
                  </p>
                )}
              </div>
            )}

            {(activeSheet.truncatedRows || activeSheet.truncatedCols) && (
              <div className="rounded-[12px] border border-amber-400/45 bg-amber-50/85 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100">
                Large sheet truncated to browser safety ceilings (20,000 rows / 200 columns /
                250,000 cells per sheet).
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Worksheets">
              {workbook.sheets.map((sheet, idx) => (
                <Button
                  key={`${sheet.name}-${idx}`}
                  role="tab"
                  aria-selected={idx === activeSheetIdx}
                  variant={idx === activeSheetIdx ? 'tinted' : 'ghost'}
                  size="sm"
                  onClick={() => {
                    setActiveSheetIdx(idx);
                    setPage(1);
                  }}
                >
                  {sheet.name}
                </Button>
              ))}
            </div>

            <div className="overflow-x-auto rounded-[12px] border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-xs sm:text-sm min-w-[480px]">
                <thead className="bg-slate-100/90 dark:bg-slate-900/90">
                  <tr>
                    <th className="w-12 border-b border-slate-200 dark:border-slate-800 px-2 py-2.5 text-left text-[11px] text-slate-500">
                      #
                    </th>
                    {activeSheet.table.headers.map((h, ci) => (
                      <th
                        key={ci}
                        className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 text-left font-semibold text-[#081022] dark:text-slate-100 whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/75 dark:divide-slate-800/75 bg-white/95 dark:bg-slate-950/60">
                  {visibleRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={activeSheet.table.headers.length + 1}
                        className="px-4 py-6 text-center text-slate-500"
                      >
                        This sheet contains no data rows.
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map((row, ri) => (
                      <tr key={ri}>
                        <td className="px-2 py-2 font-mono text-[11px] text-slate-500">
                          {(safePage - 1) * pageSize + ri + 1}
                        </td>
                        {activeSheet.table.headers.map((_, ci) => (
                          <td
                            key={ci}
                            className="px-3 py-2 font-mono text-xs sm:text-sm text-[#081022] dark:text-slate-100 whitespace-nowrap"
                          >
                            {row[ci] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                <span>
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}

            <label className="inline-flex min-h-[38px] items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={protectFormulas}
                onChange={(e) => setProtectFormulas(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
              Neutralize formula cells (= + - @) when exporting sheet to CSV
            </label>
          </SurfaceCard>

          <ExportActionBar
            fileName={exportFileName}
            outputBytes={new TextEncoder().encode(csvExport.content).byteLength}
            sourceBytes={sourceBytes}
            primaryLabel="Export sheet as CSV"
            lossyNotice={
              protectFormulas && csvExport.neutralizedCells > 0
                ? `Formula protection neutralized ${csvExport.neutralizedCells} cell(s) on CSV export. Formatting, charts, and formulas are not preserved in CSV.`
                : 'Exports the currently selected sheet values as UTF-8 CSV. Workbook styling and formulas are not preserved.'
            }
            onExport={(name) =>
              exportTextFile(csvExport.content, name, 'text/csv;charset=utf-8', { sourceBytes })
            }
          />
        </>
      )}
    </div>
  );
}
