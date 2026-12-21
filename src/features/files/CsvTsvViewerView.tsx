import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
} from '../../components/files/shared';
import {
  type StructuredFileError,
  exportTextFile,
  getDeviceFileLimits,
  getFileProductCapability,
  ingestBrowserFiles,
} from '../../lib/files/core';
import {
  type DelimitedFormat,
  type SpreadsheetTable,
  detectDelimitedFormat,
  parseDelimitedRecords,
  recordsToSpreadsheetTable,
  serializeSpreadsheetTable,
  spreadsheetTableToJson,
} from '../../lib/files/engines/spreadsheetEngine';

export function CsvTsvViewerView() {
  const capability = useMemo(() => getFileProductCapability('file-csv-tsv-viewer'), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);
  const pageSize = useMemo(() => getDeviceFileLimits().tableRowsPerPage, []);

  const [rawRecords, setRawRecords] = useState<string[][]>([]);
  const [delimiter, setDelimiter] = useState<',' | '\t'>(',');
  const [firstRowIsHeader, setFirstRowIsHeader] = useState(true);
  const [table, setTable] = useState<SpreadsheetTable>({
    headers: [],
    rows: [],
    hasExplicitHeader: true,
  });
  const [pasteText, setPasteText] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);

  const [sourceName, setSourceName] = useState('');
  const [sourceBytes, setSourceBytes] = useState<number | null>(null);
  const [exportFormat, setExportFormat] = useState<'csv' | 'tsv' | 'json'>('csv');
  const [exportName, setExportName] = useState('data.csv');
  const [protectFormulas, setProtectFormulas] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [error, setError] = useState<StructuredFileError | null>(null);

  const rebuildTable = (records: string[][], headerFlag: boolean) => {
    setTable(recordsToSpreadsheetTable(records, headerFlag));
    setPage(1);
    setSortCol(null);
  };

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    const batch = await ingestBrowserFiles(files, policy);
    if (batch.rejected.length > 0 && batch.accepted.length === 0) {
      setError(batch.rejected[0].error);
      return;
    }
    const record = batch.accepted[0];
    if (!record) return;

    const text = new TextDecoder('utf-8', { fatal: false }).decode(await record.file.arrayBuffer());
    const detected: DelimitedFormat = detectDelimitedFormat(record.originalName, text);
    const delim: ',' | '\t' = detected === 'tsv' ? '\t' : ',';
    const parsed = parseDelimitedRecords(text, delim);

    setSourceName(record.originalName);
    setSourceBytes(record.sizeBytes);
    setDelimiter(delim);
    setRawRecords(parsed);
    rebuildTable(parsed, firstRowIsHeader);
    setExportFormat(detected);
    setExportName(`${record.sanitizedName.replace(/\.(csv|tsv|tab)$/i, '') || 'data'}.${detected}`);
    setShowPasteBox(false);
  };

  const handleLoadPasted = () => {
    const parsed = parseDelimitedRecords(pasteText, delimiter);
    setSourceName('Pasted table');
    setSourceBytes(new TextEncoder().encode(pasteText).byteLength);
    setRawRecords(parsed);
    rebuildTable(parsed, firstRowIsHeader);
    setShowPasteBox(false);
  };

  const handleToggleHeader = (nextFlag: boolean) => {
    setFirstRowIsHeader(nextFlag);
    if (rawRecords.length > 0) {
      rebuildTable(rawRecords, nextFlag);
    }
  };

  const handleDelimiterChange = (nextDelim: ',' | '\t') => {
    setDelimiter(nextDelim);
    if (pasteText && showPasteBox) return;
    if (rawRecords.length > 0) {
      const rejoined = rawRecords
        .map((r) => r.join(delimiter))
        .join('\n');
      const reparsed = parseDelimitedRecords(rejoined, nextDelim);
      setRawRecords(reparsed);
      rebuildTable(reparsed, firstRowIsHeader);
    }
  };

  const handleCellEdit = (rowIndex: number, colIndex: number, value: string) => {
    setTable((prev) => {
      const nextRows = prev.rows.map((r, ri) =>
        ri === rowIndex ? r.map((c, ci) => (ci === colIndex ? value : c)) : r
      );
      return { ...prev, rows: nextRows };
    });
  };

  const handleAddRow = () => {
    setTable((prev) => {
      const colCount = Math.max(1, prev.headers.length);
      const headers =
        prev.headers.length > 0
          ? prev.headers
          : Array.from({ length: colCount }, (_, i) => `Column ${i + 1}`);
      return {
        ...prev,
        headers,
        rows: [...prev.rows, Array.from({ length: colCount }, () => '')],
      };
    });
  };

  const handleRemoveRow = (rowIndex: number) => {
    setTable((prev) => ({
      ...prev,
      rows: prev.rows.filter((_, idx) => idx !== rowIndex),
    }));
  };

  const handleSort = (colIndex: number) => {
    if (sortCol === colIndex) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colIndex);
      setSortDir('asc');
    }
  };

  const indexedRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    let list = table.rows.map((cells, originalIndex) => ({ cells, originalIndex }));
    if (query) {
      list = list.filter((entry) =>
        entry.cells.some((cell) => cell.toLowerCase().includes(query))
      );
    }
    if (sortCol !== null) {
      list = [...list].sort((a, b) => {
        const av = a.cells[sortCol] ?? '';
        const bv = b.cells[sortCol] ?? '';
        const cmp = av.localeCompare(bv, undefined, { numeric: true, sensitivity: 'base' });
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [table.rows, searchQuery, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(indexedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = indexedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportPayload = useMemo(() => {
    if (table.headers.length === 0) return { content: '', neutralizedCells: 0 };
    if (exportFormat === 'json') {
      return { content: spreadsheetTableToJson(table), neutralizedCells: 0 };
    }
    return serializeSpreadsheetTable(table, {
      format: exportFormat,
      includeHeaders: table.hasExplicitHeader,
      protectFormulas,
    });
  }, [table, exportFormat, protectFormulas]);

  const outputBytes = useMemo(
    () => new TextEncoder().encode(exportPayload.content).byteLength,
    [exportPayload.content]
  );

  const handleExportFormat = (fmt: 'csv' | 'tsv' | 'json') => {
    setExportFormat(fmt);
    setExportName((prev) => `${prev.replace(/\.(csv|tsv|json)$/i, '') || 'data'}.${fmt}`);
  };

  const handleClear = () => {
    setRawRecords([]);
    setTable({ headers: [], rows: [], hasExplicitHeader: firstRowIsHeader });
    setSourceName('');
    setSourceBytes(null);
    setSearchQuery('');
    setError(null);
  };

  return (
    <div className="space-y-5">
      <FileDropzoneIntake
        policy={policy}
        compact={table.headers.length > 0}
        title="Open a CSV or TSV file"
        description="Handles quoted fields, embedded commas/newlines, and UTF-8. Values remain raw strings so leading zeros and IDs never get altered."
        acceptedFormatsLabel="CSV, TSV"
        buttonLabel="Choose CSV / TSV"
        onFilesSelected={handleFilesSelected}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowPasteBox((v) => !v)}
        >
          {showPasteBox ? 'Hide paste box' : 'Paste CSV / TSV text'}
        </Button>
      </div>

      {showPasteBox && (
        <SurfaceCard variant="solid" className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-[40px] items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <span>Delimiter:</span>
              <select
                value={delimiter}
                onChange={(e) => setDelimiter(e.target.value === '\t' ? '\t' : ',')}
                className="min-h-[38px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
              >
                <option value=",">Comma (,)</option>
                <option value={'\t'}>Tab (\t)</option>
              </select>
            </label>
          </div>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="Paste CSV or TSV rows here…"
            className="w-full min-h-[140px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-950/75 p-3 text-xs font-mono"
          />
          <Button variant="primary" size="sm" onClick={handleLoadPasted} disabled={!pasteText.trim()}>
            Load table
          </Button>
        </SurfaceCard>
      )}

      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      {table.headers.length > 0 && (
        <>
          <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-semibold text-[#081022] dark:text-slate-100 truncate">
                  {sourceName || 'Table'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {indexedRows.length.toLocaleString()} shown of {table.rows.length.toLocaleString()}{' '}
                  rows · {table.headers.length} columns · Raw strings preserved
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={handleAddRow}>
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add row
                </Button>
                <Button variant="ghost" size="sm" onClick={handleClear}>
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Clear
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter rows…"
                  aria-label="Filter table rows"
                  className="w-full min-h-[44px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/85 dark:bg-slate-900/75 pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                />
              </div>

              <label className="inline-flex min-h-[44px] items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={firstRowIsHeader}
                  onChange={(e) => handleToggleHeader(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2563EB]"
                />
                First row is header
              </label>

              <label className="inline-flex min-h-[44px] items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <span>Delimiter:</span>
                <select
                  value={delimiter}
                  onChange={(e) => handleDelimiterChange(e.target.value === '\t' ? '\t' : ',')}
                  className="min-h-[38px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  <option value=",">Comma</option>
                  <option value={'\t'}>Tab</option>
                </select>
              </label>
            </div>

            <div className="overflow-x-auto rounded-[12px] border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-xs sm:text-sm min-w-[520px]">
                <thead className="bg-slate-100/90 dark:bg-slate-900/90">
                  <tr>
                    <th className="w-12 border-b border-slate-200 dark:border-slate-800 px-2 py-2.5 text-left text-[11px] text-slate-500">
                      #
                    </th>
                    {table.headers.map((header, ci) => (
                      <th
                        key={ci}
                        className="border-b border-slate-200 dark:border-slate-800 px-2 py-2 text-left"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort(ci)}
                          className="inline-flex items-center gap-1.5 font-semibold text-[#081022] dark:text-slate-100 hover:text-[#1D4ED8] dark:hover:text-cyan-300 min-h-[32px] cursor-pointer"
                        >
                          <span className="truncate max-w-[180px]">{header}</span>
                          {sortCol === ci ? (
                            sortDir === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 opacity-40 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      </th>
                    ))}
                    <th className="w-12 border-b border-slate-200 dark:border-slate-800 px-2 py-2 text-center">
                      <span className="sr-only">Remove row</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/75 dark:divide-slate-800/75 bg-white/95 dark:bg-slate-950/60">
                  {pageRows.map((entry) => (
                    <tr key={entry.originalIndex}>
                      <td className="px-2 py-1.5 font-mono text-[11px] text-slate-500">
                        {entry.originalIndex + 1}
                      </td>
                      {table.headers.map((_, ci) => (
                        <td key={ci} className="px-1.5 py-1">
                          <input
                            type="text"
                            value={entry.cells[ci] ?? ''}
                            onChange={(e) =>
                              handleCellEdit(entry.originalIndex, ci, e.target.value)
                            }
                            aria-label={`Row ${entry.originalIndex + 1}, ${table.headers[ci]}`}
                            className="w-full min-w-[100px] min-h-[44px] sm:min-h-[36px] rounded-[8px] border border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-[#3B82F6] bg-transparent px-2 py-1 text-base sm:text-sm font-mono text-[#081022] dark:text-slate-100 focus:outline-none"
                          />
                        </td>
                      ))}
                      <td className="px-1.5 py-1 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(entry.originalIndex)}
                          aria-label={`Delete row ${entry.originalIndex + 1}`}
                          className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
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

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/75 dark:border-slate-800/75 pt-3">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Export format">
                {(['csv', 'tsv', 'json'] as const).map((fmt) => (
                  <Button
                    key={fmt}
                    variant={exportFormat === fmt ? 'tinted' : 'ghost'}
                    size="sm"
                    onClick={() => handleExportFormat(fmt)}
                    aria-pressed={exportFormat === fmt}
                  >
                    Export {fmt.toUpperCase()}
                  </Button>
                ))}
              </div>

              {exportFormat !== 'json' && (
                <label className="inline-flex min-h-[38px] items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={protectFormulas}
                    onChange={(e) => setProtectFormulas(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#2563EB]"
                  />
                  Neutralize formula cells (= + - @) on export
                </label>
              )}
            </div>
          </SurfaceCard>

          <ExportActionBar
            fileName={exportName}
            onFileNameChange={setExportName}
            outputBytes={outputBytes}
            sourceBytes={sourceBytes}
            primaryLabel={`Download .${exportFormat}`}
            lossyNotice={
              exportFormat !== 'json' && protectFormulas && exportPayload.neutralizedCells > 0
                ? `Formula protection prefixed ${exportPayload.neutralizedCells} cell(s) starting with =, +, -, @, tab, or CR with an apostrophe to reduce spreadsheet formula-injection risk.`
                : null
            }
            onExport={(name) =>
              exportTextFile(
                exportPayload.content,
                name,
                exportFormat === 'json'
                  ? 'application/json;charset=utf-8'
                  : exportFormat === 'tsv'
                    ? 'text/tab-separated-values;charset=utf-8'
                    : 'text/csv;charset=utf-8',
                { sourceBytes }
              )
            }
          />
        </>
      )}
    </div>
  );
}
