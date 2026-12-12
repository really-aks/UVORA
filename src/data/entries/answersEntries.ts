import type { AnswerEntry } from '../../types/content';

export const ANSWERS_ENTRIES: AnswerEntry[] = [
  {
    id: 'answer-what-is-uvora',
    slug: 'what-is-included-in-uvora-milestone-1',
    spaceId: 'answers',
    sectionId: 'answers',
    contentType: 'answer',
    directAnswer:
      'No—UVORA processes your text, images, CSVs, JSON, PDFs, and Office file extracts locally inside your browser memory. Nothing you paste or upload is sent to an external server or stored in the cloud.',
    title: 'Does UVORA upload my files or text to an external server?',
    summary:
      'A transparent breakdown of how local browser memory, localStorage, and downloads work across UVORA tools and the File Workspace.',
    category: 'Privacy & Files',
    tags: ['privacy', 'local-first', 'files', 'security', 'storage'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '2 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Every interactive utility in UVORA—including the Universal File Workspace, Clean Text & Case Formatter, JSON Formatter, Encoding & UUID Utility, Color Contrast Checker, Unit Converter, Calculators, Text Compare, and Markdown Previewer—executes entirely on your own device using standard browser APIs.',
      'What stays temporary vs. what persists: Uploaded binary files (such as PDFs, images, or Office documents) stay strictly in temporary tab memory and are cleared when you close or refresh the tab unless you explicitly download an exported copy. Your preferences, Library bookmarks, collections, reading history, lesson progress, and optional recent file records are saved locally in your browser’s localStorage on this device only.',
      'Important limitation: Because UVORA has no remote account server or cloud database, your bookmarks and settings do not automatically sync across different phones or browsers. You can inspect measured byte usage and clear any category anytime in Settings → Privacy & Storage.',
    ],
    keyPoints: [
      'Zero server uploads: file parsing, PDF operations, and image resizing run in local browser memory.',
      'Original uploaded files are never silently overwritten—exports always create a separate download.',
      'Uploaded scripts, HTML, SVG, or macros are never executed as code.',
    ],
    relatedIds: ['tool-file-workspace', 'tech-uvora-architecture', 'answer-next-milestones'],
  },
  {
    id: 'answer-universal-search',
    slug: 'how-does-universal-search-work-across-uvora',
    spaceId: 'answers',
    sectionId: 'answers',
    contentType: 'answer',
    directAnswer:
      'Press Cmd+K / Ctrl+K, tap Search in the top bar, or tap the Search pill in the compressed mobile dock to search every tool, lesson, explainer, answer, and template instantly—and your query stays preserved when returning from a result.',
    title: 'How do I search across all Spaces and filter results fast?',
    summary:
      'Using Universal Search, keyboard navigation, Space scope filters, and shareable URL search links on mobile and desktop.',
    category: 'Workspace',
    tags: ['search', 'shortcuts', 'keyboard', 'navigation'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '2 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Universal Search indexes every Space, tool title, summary, category, tag, and body section locally in your browser so results appear immediately as you type without network lag.',
      'You can filter results to a single Space (Tools, Education, Technology, Explore, Answers, or Resources), navigate matches with the Up/Down arrow keys and Enter, or open the dedicated Full Search page (/search) to combine Space, category, and entry-type filters into a shareable URL.',
      'Your recent search queries are saved privately in local browser storage by default, and you can disable search history or change your default search scope in Settings → Search.',
    ],
    keyPoints: [
      'Open from anywhere with Cmd+K (Mac), Ctrl+K (Windows/Linux), the top Search button, or the compressed dock pill.',
      'Reopening Search remembers your previous query and scope until you edit or clear it.',
      'Turn off local search history anytime in Settings → Search.',
    ],
    relatedIds: ['explore-platform-map', 'answer-what-is-uvora'],
  },
  {
    id: 'answer-why-modular-tokens',
    slug: 'how-are-design-tokens-maintained-as-uvora-grows',
    spaceId: 'answers',
    sectionId: 'answers',
    contentType: 'answer',
    directAnswer:
      'Lowercase and uppercase transforms permanently erase original letter capitalization mathematically. UVORA solves this by preserving an exact snapshot of your original input separately from your working text so Restore Original always returns the true original.',
    title: 'Why can’t a case converter guess my original capitalization—and how does UVORA protect it?',
    summary:
      'Why naive case converters break brand names and acronyms like "iPhone" or "NASA", and how dual-buffer history + Restore Original prevent data loss.',
    category: 'Formats & Web',
    tags: ['text', 'formatting', 'uppercase', 'lowercase', 'undo'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '2 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Once a string like "OpenAI built ChatGPT for iOS" is converted to lowercase ("openai built chatgpt for ios"), the uppercase distinctions are gone—no algorithm can reliably reconstruct mixed-case brand names, personal names, or acronyms purely from the lowercase string.',
      'UVORA’s Clean Text & Case Formatter avoids guessing altogether. The first text you paste or type is locked into a separate Preserved Original Snapshot while all edits and case transforms operate on a distinct Working Text buffer backed by a 100-step Undo/Redo history.',
      'That means you can chain UPPERCASE → lowercase → Title Case → Sentence case → Find & Replace as many times as you like, then click Undo step-by-step or tap Restore Original at any moment to recover your exact original text.',
    ],
    keyPoints: [
      'Original input and working edits are stored in separate state buffers.',
      'Every transform is reversible via Undo/Redo (up to 100 steps) or one-tap Restore Original.',
      'Use "Promote Working to Original" or "New Source Session" only when you intentionally start a fresh draft.',
    ],
    relatedIds: ['tool-text-formatter-spec', 'tool-text-diff'],
  },
  {
    id: 'answer-next-milestones',
    slug: 'how-will-new-tools-and-content-be-added-next',
    spaceId: 'answers',
    sectionId: 'answers',
    contentType: 'answer',
    directAnswer:
      'UVORA edits TXT, Markdown, CSV, JSON, code files, and raster images directly, performs real local PDF page operations (merge, split, rotate, watermark, page numbers), and extracts editable text/tables from DOCX, XLSX, PPTX, and RTF—while clearly flagging format boundaries.',
    title: 'Which file formats can I edit locally in UVORA—and what are the real limits?',
    summary:
      'An honest matrix of full editing, page operations, and preview-plus-extract support across documents, spreadsheets, images, and PDFs.',
    category: 'Privacy & Files',
    tags: ['pdf', 'docx', 'xlsx', 'images', 'csv', 'files', 'export'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '3 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Full direct editing & export: Plain text (.txt), Markdown (.md), structured JSON (.json), tabular CSV (.csv), and source code files (.js, .ts, .jsx, .tsx, .html, .css, .xml) open in specialized editors with validation, Find & Replace, and separate file downloads. Raster images (.png, .jpg, .jpeg, .webp) support local resizing, rotation, flipping, aspect cropping, quality control, and cross-format conversion.',
      'PDF page operations: PDFs support local preview, metadata/page inspection, merging multiple PDFs, extracting specific page ranges, rotating pages, and stamping page numbers or text watermarks via client-side PDF processing. Arbitrary in-place editing of embedded PDF paragraph layouts is intentionally not faked because PDFs store positioned glyphs rather than reflowable word-processor paragraphs.',
      'Office formats (DOCX, XLSX, PPTX, RTF): UVORA locally unpacks and extracts clean document text from DOCX/RTF, slide outlines from PPTX, and editable spreadsheet tables from XLSX (exportable to CSV or JSON). Complex Word themes, Excel macro formulas, and PowerPoint animations are preserved safely in your untouched original file rather than silently stripped.',
    ],
    keyPoints: [
      'Direct edit + export: TXT, MD, CSV, JSON, XML, HTML, CSS, JS/TS/JSX/TSX, PNG, JPG, WEBP.',
      'Local PDF operations: Preview, inspect, merge, split/extract pages, rotate, watermark & page numbers.',
      'Safe extract + preview: DOCX, XLSX (editable table → CSV/JSON), PPTX, RTF, and sanitized SVG preview.',
    ],
    relatedIds: ['tool-file-workspace', 'answer-what-is-uvora', 'tech-resilient-ui-states'],
  },
];
