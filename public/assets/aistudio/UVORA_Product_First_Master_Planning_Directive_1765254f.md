# UVORA --- Product-First Rebuild Directive

## Master planning assignment for Google AI Studio

**Project:** UVORA\
**Brand tagline:** One place. Endless possibilities.\
**Current strategic direction:** Hybrid ecosystem --- Knowledge +
Tools + Learning + Workspace\
**Primary audience:** General digital users\
**Assignment type:** Research, product discovery, architecture and
planning only\
**Implementation status:** DO NOT MODIFY THE APPLICATION during this
assignment.

------------------------------------------------------------------------

# 1. The strategic reset

UVORA has been moving in the wrong order. We have spent too much effort
redesigning Home, navigation, cards, animations and visual presentation
before defining the complete product ecosystem and the capabilities each
product must deliver.

We are changing the development sequence.

**New rule: define the products first, build them in complete category
batches, integrate them, and design the final website experience last.**

UVORA must become a genuinely useful digital ecosystem, not a visually
impressive catalogue of unfinished tools.

The four ecosystem pillars are:

1.  **Knowledge** --- original, useful articles, explainers, guides,
    comparisons and reference material.
2.  **Tools** --- functional utilities that solve real digital tasks.
3.  **Learning** --- structured tutorials, learning paths and
    interactive explanations.
4.  **Workspace** --- saved content, collections, files, history and
    personal organisation.

These pillars should eventually connect. For example, a user discovers
an article about PDF compression, reads a practical guide, uses a UVORA
PDF tool and saves the tool or guide to their Library.

The audience is general. Do not design the platform exclusively for
students, developers, creators or professionals. Support common needs
across everyday digital users while keeping each product's intended
audience clear.

## Non-negotiable strategic principles

-   Product usefulness comes before visual polish.
-   Do not create features merely to increase the number of cards or
    menu items.
-   Do not claim a feature works unless its actual implementation and
    behaviour have been verified.
-   Do not use placeholder screens, fake buttons, fake progress,
    decorative controls or misleading labels.
-   Do not assume that a tool is complete because its page renders.
-   Do not mass-produce generic AI articles to fill categories.
-   Prefer local/browser processing when technically suitable,
    especially for private files. Explain limitations honestly.
-   Do not introduce paid APIs, subscriptions, cloud services or
    infrastructure without explicit owner approval.
-   Preserve useful existing functionality and data. Do not rewrite
    working systems merely for architectural fashion.
-   Do not redesign the final Home screen or navigation during this
    assignment.

------------------------------------------------------------------------

# 2. Critical operating rules

This assignment is **planning and research only**.

You must not:

-   Edit, create, rename, move or delete application source files.
-   Install, remove or update dependencies.
-   Change package manifests, lockfiles, build configuration or
    deployment configuration.
-   Change routing, navigation, CSS, themes or components.
-   Run automated code modifications.
-   Commit, push, sync or publish to GitHub.
-   Deploy to Cloudflare or any other hosting provider.
-   Add credentials, secrets, analytics, advertising or third-party
    services.
-   Start implementation of PDF tools or any other category.

You may inspect the existing repository and run safe, read-only
inspection commands. Build or test commands may be run only if they do
not modify tracked project files or install dependencies. Do not run
destructive commands.

If the environment cannot guarantee a read-only action, do not perform
it.

The user works mainly from a phone. Keep the final report clear,
navigable and consolidated. Do not ask the user to manually create
folders or files.

**Do not interpret the phrase "before sleeping" as permission to code,
deploy, or make uncontrolled changes.** Work only within the planning
scope below. Do not claim to continue working after the session has
ended.

------------------------------------------------------------------------

# 3. First inspect the current project

Before proposing replacements, inspect the actual current AI Studio
workspace.

Establish and report:

-   Current source structure and major modules.
-   Existing routes and pages.
-   Existing tool catalogue and each tool's actual implementation
    status.
-   Current PDF/File Workspace capabilities, distinguishing visible
    controls from verified working operations.
-   Existing Knowledge, Education, Technology, Explore and Resources
    content.
-   Current Library and Settings functionality.
-   Search implementation and what data it indexes.
-   Existing shared components, file-processing utilities and
    persistence.
-   Current dependencies relevant to document, image, audio, video, data
    and text processing.
-   Build and test scripts already present.
-   Existing deployment/runtime architecture, without changing it.
-   Known technical constraints and risks.

For every finding, label it as one of:

-   **Verified in code**
-   **Observed in the current UI**
-   **Reported by an earlier audit, not reverified**
-   **Not verified**
-   **Missing**

Do not infer that a feature works from a button label or a screenshot.
If you cannot execute a workflow safely, state that it remains
unverified.

Do not spend the entire assignment repeating a generic code audit. The
purpose is to establish what can be reused and avoid designing duplicate
products.

------------------------------------------------------------------------

# 4. Build the master category architecture

Create a proposed master catalogue for UVORA. Treat the following as an
initial discovery map, not a fixed or exhaustive list.

## A. File & Document Studio

Potential groups: - PDF - Word-processing documents - Plain text and
rich text - Spreadsheets and tabular files - Presentations - File
conversion - File compression - File organisation and packaging -
Metadata and document inspection - OCR and text extraction, where
feasible - Document accessibility and validation, where feasible

## B. Image Studio

Potential groups: - Image conversion - Compression and optimisation -
Resize, crop and rotate - Editing and adjustments - Background
operations - Format and metadata inspection - Image comparison - Image
extraction and export

## C. Audio Studio

Potential groups: - Conversion - Trimming and merging - Compression -
Metadata - Recording and playback utilities - Audio inspection and
processing

## D. Video Studio

Potential groups: - Conversion - Compression - Trimming and merging -
Thumbnail and frame extraction - Metadata - Subtitle utilities - Video
inspection and processing

## E. Developer & Data Studio

Potential groups: - JSON, XML, YAML and related formats - CSV and
tabular data - Formatters and validators - Regex - Encoders and
decoders - Hashing and checksums - Code utilities - API and
web-development helpers

## F. Text & Writing Studio

Potential groups: - Text formatting and transformation - Word, character
and reading analysis - Text comparison - Writing and editing
assistance - Notes and templates - Text extraction and cleanup

## G. Productivity Studio

Potential groups: - Calculators - Unit and format converters - Timers
and clocks - Planning and organisation - Everyday personal utilities -
Lightweight productivity workflows

## H. Knowledge & Learning

Potential groups: - Technology and digital literacy - Science and
general knowledge - Practical how-to guides - Tutorials and explainers -
Learning paths - Reference material - Comparisons and decision guides

## Discovery requirement

Do not simply copy this list and call it complete. Examine the existing
catalogue and identify additional meaningful categories or subcategories
that belong in a general-purpose digital ecosystem.

For every proposed category: - Explain its purpose and target user
needs. - Identify its subcategories. - Identify overlap with other
categories. - Recommend where each overlapping product should live. -
Identify dependencies on shared services. - Separate realistic near-term
products from speculative or expensive ideas. - Identify ideas that
should be excluded and explain why.

Avoid creating several categories that are merely different names for
the same group of tools.

Deliver a **Master Category Taxonomy** with stable IDs, names,
descriptions, parent-child relationships and status.

Suggested statuses: - Existing - Proposed - Needs research - Approved
for specification - Deferred - Rejected

Do not mark a category approved simply because it appears in this
directive.

------------------------------------------------------------------------

# 5. First deep-dive: File & Document Studio

The first category to investigate in depth is **File & Document
Studio**.

This is a research and specification exercise only. Do not implement it.

The aim is to define a coherent family of file and document products
rather than a loose collection of converters.

Investigate these product groups:

## 5.1 PDF Studio

Research and assess the scope of: - PDF viewing and page rendering -
Navigation, thumbnails, zoom and page rotation - Merge and split -
Reordering, extracting and deleting pages - Page insertion and
replacement - Compression - Conversion to and from supported formats -
Text extraction - OCR feasibility and limitations - Annotations,
highlighting, drawing and comments - Watermarks and page numbers -
Headers and footers - Forms and form filling - Document properties and
metadata - Password-protected PDF handling, with security limitations
clearly explained - Redaction, distinguishing genuine irreversible
redaction from merely drawing over content - Signing workflows,
distinguishing a visual signature from a legally meaningful digital
signature - Compare documents - Repair or recovery claims, only where
technically defensible - Print and export workflows - Accessibility
inspection, if feasible

Do not assume all these features belong in the first release. Prioritise
them based on user value, technical feasibility, security, performance
and cost.

**Important:** PDF.js is primarily a PDF rendering/viewing technology,
not a complete PDF editor. A PDF manipulation library may support
selected operations but does not automatically create a full-featured
editor. Research each capability independently.

## 5.2 Other document formats

Investigate sensible capabilities for: - DOCX - ODT - RTF - TXT -
Markdown - HTML - CSV - XLSX and ODS - PPTX and ODP

Do not promise faithful editing or conversion unless the proposed
technology can preserve the relevant formatting and content. Distinguish
extraction, preview, conversion and full editing.

## 5.3 Archive and file utilities

Investigate: - ZIP creation and extraction - Archive inspection - File
packaging - File type identification - File size and metadata
inspection - Batch rename or organisation, only if browser permissions
and user experience make it practical - Hash/checksum generation - Safe
handling of malformed or oversized files

Do not recommend execution of uploaded files or unsafe handling of
archives.

## 5.4 Compare existing products

Research mature, relevant products and their publicly documented
capabilities. Consider appropriate examples such as Adobe Acrobat,
PDFgear, iLovePDF, Smallpdf, LibreOffice and other relevant tools.

The purpose is not to copy their branding or reproduce every feature. It
is to understand user expectations and identify which capabilities UVORA
can realistically deliver.

For every important competitor comparison: - Cite the original product
documentation or trustworthy primary source where possible. -
Distinguish free and paid capabilities when known. - Do not invent
feature availability. - Do not treat marketing claims as proof of
technical capability. - Identify capabilities that require a server,
native application, commercial SDK or paid API.

## 5.5 Technical feasibility assessment

For every proposed feature, evaluate: - Browser-native APIs and their
limitations. - Suitable open-source libraries and their licenses. -
Browser compatibility. - Mobile browser compatibility, especially
Android. - Memory and performance requirements. - File-size
constraints. - Whether processing can remain local. - Whether a server
would be required. - Security and privacy implications. - Accessibility
implications. - Maintenance and dependency risks.

Verify license terms from primary sources before recommending a
dependency. Do not assume that a package is free for every commercial
use.

Do not install anything. Do not add a dependency.

------------------------------------------------------------------------

# 6. Define a reusable product specification template

Create one standard specification template that every future tool must
follow.

Each product specification must include:

1.  Stable product ID and name.
2.  Parent category and subcategory.
3.  User problem and intended audience.
4.  Main use cases.
5.  Supported input formats and constraints.
6.  Supported operations.
7.  Expected output formats.
8.  Step-by-step user workflow.
9.  Error, cancellation and recovery states.
10. File-size and performance limits.
11. Browser and device compatibility.
12. Privacy and data-processing model.
13. Accessibility requirements.
14. Dependencies and license.
15. Technical architecture proposal.
16. Security risks and mitigations.
17. Test plan and acceptance criteria.
18. Known limitations.
19. MVP scope.
20. Later-release scope.
21. Explicitly unsupported behaviour.

A feature is not complete merely because its controls exist. Every
acceptance criterion must be testable.

------------------------------------------------------------------------

# 7. Define how category batches will be developed later

Propose a repeatable batch development process. Do not start a batch
now.

Each future category batch should follow:

**Stage 1 --- Discovery** - Finalise category and subcategory
boundaries. - Research user needs and competitor expectations. -
Identify realistic scope.

**Stage 2 --- Product specifications** - Specify every product. - Define
inputs, processing, outputs and limitations. - Set measurable acceptance
criteria.

**Stage 3 --- Technical architecture** - Select suitable libraries and
APIs. - Review licenses and browser support. - Define shared services
and security boundaries. - Identify any server or storage requirement. -
Obtain approval before introducing paid services.

**Stage 4 --- Implementation** - Develop related products as a coherent
batch. - Reuse common components and processing services. - Avoid
duplicating file handling, validation and export logic. - Keep the
implementation modular.

**Stage 5 --- Verification** - Test every supported operation. - Test
valid, invalid, empty, large and unusual inputs. - Test Android/mobile
behaviour. - Test accessibility and keyboard operation where
applicable. - Test cancellation and error recovery. - Verify privacy
claims. - Record known limitations.

**Stage 6 --- Acceptance and freeze** - Produce an evidence-based
completion report. - List completed, partial, failed and deferred
features. - Do not call the batch complete if critical acceptance
criteria fail. - Freeze the batch before integration, except for
verified defects.

**Stage 7 --- Integration** - Connect the category to shared search,
Library, history, export, settings and the future website navigation. -
Avoid building separate, inconsistent versions of common services.

------------------------------------------------------------------------

# 8. Plan the shared platform services

Identify services that multiple categories will need. Do not implement
them now.

At minimum, assess:

-   Unified file input and validation.
-   File preview and rendering.
-   Processing task lifecycle.
-   Progress reporting that reflects real work.
-   Cancellation and cleanup.
-   Export and download management.
-   Error reporting.
-   Local persistence and storage quotas.
-   Privacy and data deletion.
-   Shared search indexing.
-   Favourites and Library integration.
-   Recent activity.
-   Notifications or status messages.
-   Internationalisation.
-   Accessibility.
-   Feature capability registry.
-   Dependency and license inventory.

Explain which services should be built once and reused across batches.

Avoid premature backend infrastructure. A local-first design may be
sufficient for many tools. Any proposed server, database, account
system, object storage or AI API must have a clear use case, cost
estimate and explicit approval gate.

------------------------------------------------------------------------

# 9. Knowledge, Learning and Workspace planning

Do not deep-implement these pillars in this assignment, but define how
they fit the product architecture.

## Knowledge

-   Original articles and explainers.
-   Practical guides.
-   Comparisons.
-   Reliable citations and source management.
-   Publication and review dates.
-   Related tools and further reading.
-   Editorial quality control.

Avoid generic AI-generated content at scale.

## Learning

-   Structured paths.
-   Lessons and tutorials.
-   Practical examples.
-   Progress tracking.
-   Clear distinction between educational content and formal
    certification.

## Workspace

-   Saved articles and tools.
-   Collections.
-   Recently viewed.
-   Reading history.
-   Learning progress.
-   Personal files, subject to storage and privacy constraints.

Specify how these pillars can connect to the category catalogue without
designing the final interface.

------------------------------------------------------------------------

# 10. Website interface is deliberately postponed

Do not redesign: - Home - Discover - Spaces - Search UI - Library UI -
More - Settings UI - Mobile navigation or dock - Desktop sidebar -
Visual theme or animations

Do not attempt to fix the current five-icon dock or PDF editor in this
assignment. Record their issues in a backlog.

The final interface must be designed only after: 1. Category taxonomy is
approved. 2. Product specifications are complete. 3. Category batches
have been implemented and accepted. 4. Shared services are understood.
5. The actual user journeys are known.

At that point, design the interface around real products and workflows.

------------------------------------------------------------------------

# 11. Required deliverables

Create one consolidated planning report, preferably Markdown, in the AI
Studio workspace if creating a report file does not modify application
source code.

The report must contain:

1.  Executive summary of the product-first reset.
2.  Current project inventory with evidence labels.
3.  Master category taxonomy.
4.  Category and subcategory relationship map.
5.  Existing-feature reuse map.
6.  File & Document Studio complete product inventory.
7.  PDF Studio capability matrix.
8.  Other document-format capability matrix.
9.  Competitor comparison with sources.
10. Technical feasibility and dependency/license assessment.
11. Standard product specification template.
12. Future batch development and acceptance process.
13. Shared platform services architecture proposal.
14. Knowledge, Learning and Workspace integration plan.
15. Current UI and navigation issues backlog.
16. Risks, unresolved questions and decisions requiring owner approval.
17. Recommended next steps, in strict order.

For every product in the File & Document Studio inventory, include: -
Priority: P0 / P1 / P2 / Deferred. - Feasibility: High / Medium / Low /
Unknown. - Processing: Browser-local / Server-required / External
service / Undetermined. - Existing status: Verified / Partial / UI-only
/ Missing / Unknown. - Key dependency or technical approach, if
researched. - Important limitations. - Testable acceptance criteria.

Use tables where they improve comparison. Keep the report detailed
enough to guide future development, but avoid repetitive filler.

Include source links and citations for external research. Prefer
official documentation, library repositories, license files and primary
product documentation. Clearly label recommendations and estimates as
analysis rather than verified facts.

------------------------------------------------------------------------

# 12. Final response and stopping conditions

At the end, provide a concise handover that answers:

-   What did you inspect?
-   What did you verify?
-   What did you discover about the current project?
-   What is the proposed category architecture?
-   What is the recommended scope for File & Document Studio?
-   Which features are realistic for a browser-based first release?
-   Which features are risky, expensive or unsuitable?
-   What decisions require the owner's approval?
-   What should the next planning assignment be?

**Stop after completing the planning report.**

Do not begin implementation, even if you believe the architecture is
obvious. Do not redesign the website. Do not sync, commit, push or
deploy.

If the work cannot be completed in one session, prioritise: 1. Current
project inventory. 2. Master category taxonomy. 3. File & Document
Studio and PDF capability research. 4. Product specification template.
5. Batch development process. 6. Remaining integration planning.

Report what is incomplete rather than pretending everything was
finished.

------------------------------------------------------------------------

# 13. The definition of success

This assignment succeeds only if it gives UVORA a clear, evidence-based
product blueprint.

It does **not** succeed because: - The Home screen looks better. - More
cards are added. - More tools are listed. - A new navigation animation
is created. - A large amount of code is generated. - The report claims
that every possible feature can be built.

It succeeds when we know exactly what UVORA intends to offer, how its
products are grouped, what each product must do, what is technically
realistic, how quality will be verified, and in what order the ecosystem
should be built.

**The operating principle is simple: define first, build complete
category batches, verify, integrate, and design the website last.**

End of assignment.
