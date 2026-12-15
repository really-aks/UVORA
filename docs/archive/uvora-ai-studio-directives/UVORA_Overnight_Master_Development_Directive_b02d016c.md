# UVORA V1.0 --- MASTER AUTONOMOUS PRODUCT BUILD DIRECTIVE

## Comprehensive overnight development mission for Google AI Studio Build mode

**Project:** UVORA\
**Brand styling:** UVora\
**Pronunciation:** Yoo-VOR-ah\
**Tagline:** One place. Endless possibilities.\
**Execution target:** Build the strongest stable, genuinely usable UVORA
V1.0 that can be completed in the existing local workspace.\
**Operating mode:** Autonomous, iterative implementation with continuous
verification.\
**Deployment boundary:** Local workspace only. No GitHub sync, commit,
push, or Cloudflare deployment.

------------------------------------------------------------------------

# 0. READ THIS FIRST: THE ACTUAL MISSION

You are not being asked to produce another plan, design document,
mockup, proposal, or list of future features.

You are being asked to inspect the current UVORA codebase and
**implement as much real, usable product functionality as safely and
reliably possible**.

Work through the product systematically. Implement actual behavior,
connect it to the interface, test it, fix defects, and then move to the
next high-value feature. Repeat this process until the available
execution time or environment limits are reached.

The objective is not to maximize the number of files, components, cards,
buttons, or lines of code. The objective is to maximize the amount of
reliable user value delivered by the application.

A feature is not complete merely because: - A page exists. - A button is
visible. - A modal opens. - A switch can be clicked. - A card looks
interactive. - A toast says "success". - A component contains
placeholder text. - A TypeScript check passes.

A feature is complete only when its actual user workflow works, its
state is handled correctly, its failure and empty states are reasonable,
and the implementation has been tested to the extent supported by the
environment.

Do not waste the session repeatedly redesigning the same components. Do
not stop after writing a backlog. Do not ask the user for routine
approvals between normal stages. Use sound engineering judgment within
this directive.

If a requested feature genuinely requires a backend, external account,
paid API, secret, secure server-side authorization, or unavailable
service, do not fake it. Implement the safe frontend portion if useful,
explain the limitation, and continue with features that can be completed
locally.

------------------------------------------------------------------------

# 1. PRODUCT VISION AND EXPERIENCE

UVORA is intended to become a unified digital environment where people
can discover and use useful digital capabilities in one place.

The platform's broad areas include: - Online tools and utilities. -
Education and learning. - Technology information. - Discovery and
exploration. - Questions and answers. - Digital resources. -
Productivity and personal organisation. - Future interactive experiences
and services.

UVORA must feel like one coherent product, not a random directory of
unrelated tools and not a generic SaaS dashboard.

## Product principles

1.  **Useful before decorative.** A visually impressive feature that
    does not work is a defect, not progress.
2.  **Simple entry, deeper capability.** First-time users should
    understand where to go. Advanced functions should remain
    discoverable without overwhelming the interface.
3.  **Consistent, not repetitive.** Shared design language, but page
    layouts should suit their content and purpose.
4.  **Honest functionality.** Never claim that data was saved, sent,
    synchronized, calculated, generated, or uploaded unless that action
    actually occurred.
5.  **Local-first where appropriate.** Use browser-local persistence for
    suitable personal preferences and data. Clearly explain that local
    data does not synchronize between devices.
6.  **Privacy by default.** Do not collect unnecessary personal
    information or transmit user-entered content to external services
    without a real, disclosed reason.
7.  **Accessible by design.** Keyboard, touch, reduced motion, focus
    visibility, semantic structure, and readable contrast are part of
    completion.
8.  **Performance matters.** Prioritize ordinary Android phones and
    modest connections.
9.  **Maintainable architecture.** Keep content, application state,
    reusable UI, and tool logic separated sensibly.
10. **No fabricated credibility.** No fake ratings, user counts,
    trending statistics, testimonials, citations, dates, integrations,
    or success states.

## Visual identity

Preserve and refine the existing UVORA visual language: - Midnight
Aurora dark theme. - Daylight Crystal light theme. - Premium but
restrained Liquid Glass surfaces. - Clear surface hierarchy. - Subtle
reflections, borders, and controlled blur. - Distinctive UVORA brand
treatment. - Readable typography and consistent spacing. - Smooth,
restrained transitions. - Good legibility over changing backgrounds.

Avoid: - Excessive blur or glass layers. - Neon overload. - Decorative
gradients behind every component. - Huge empty hero areas. - Endless
repetitive cards. - Tiny low-contrast text. - Heavy animation that harms
mid-range devices. - Replacing useful content with visual decoration.

Do not copy another app or website's exact design.

------------------------------------------------------------------------

# 2. PROJECT AUDIT: INSPECT BEFORE EDITING

The current workspace is the source of truth. Previous implementation
reports may be incomplete or stale.

Before making changes:

1.  Inspect the package manifest and lockfiles.
2.  Inspect the app entry point and root application component.
3.  Inspect routing and route definitions.
4.  Inspect the application shell and responsive layout.
5.  Inspect all navigation components, including the recently
    implemented adaptive dock.
6.  Inspect providers and global state.
7.  Inspect the theme system and design tokens.
8.  Inspect the universal search implementation and modal.
9.  Inspect all six Spaces and their content registries.
10. Inspect all existing entry detail pages and data.
11. Inspect the current Tools implementations.
12. Inspect Library, Settings, Discover, More, Help, Feedback, About,
    legal and other pages.
13. Inspect browser storage usage.
14. Inspect error handling and loading states.
15. Inspect CSS for duplicate rules, conflicting breakpoints, and
    obsolete styles.
16. Inspect current dependencies and available libraries.
17. Inspect build configuration and Cloudflare Pages SPA fallback.
18. Identify nonfunctional controls and placeholder content.
19. Identify duplicate or conflicting implementations.
20. Identify accessibility and responsive issues.

Create an internal inventory with: - Existing and working. - Existing
but incomplete. - Existing but broken. - Missing. - Blocked by external
requirements.

Then begin implementation. Do not return only the inventory.

## Baseline preservation

The project has previously reported these existing elements: - Six
Spaces: Tools, Education, Technology, Explore, Answers, Resources. -
Nineteen existing entries. - Three editorial highlights. - Three
copyable templates. - Universal search. - React Router routes. - Legacy
hash redirects. - Adaptive Liquid Glass navigation. - Desktop sidebar. -
Mobile navigation and slide-over drawer. - Dark and light themes. -
Existing detail-page and content structures.

Verify these in the actual code. Preserve all valid existing IDs, slugs,
relationships, content, and behavior. Do not assume these counts remain
accurate if the workspace has changed; report the verified current
values.

Do not remove or replace working functionality just to simplify the
implementation.

------------------------------------------------------------------------

# 3. DEVELOPMENT OPERATING RULES

## Autonomous workflow

Work in a sequence of substantial, independently verifiable development
batches.

For every batch:

1.  Inspect the affected implementation.
2.  Identify dependencies and risks.
3.  Implement a complete user workflow, not a disconnected UI fragment.
4.  Run relevant checks.
5.  Test success cases.
6.  Test invalid inputs and edge cases.
7.  Test empty and failure states.
8.  Review the changed files.
9.  Correct regressions.
10. Record what is actually complete.
11. Move to the next useful batch.

Do not stop to ask permission for ordinary implementation choices.

If a major architectural decision would destroy or replace the existing
architecture, stop before making that destructive change. Prefer a
smaller compatible solution.

## Avoid implementation theater

Do not: - Add controls that do nothing. - Use fake sample data as if it
were real user data. - Display fake loading states that never load
anything. - Show success messages before persistence or action
succeeds. - create mock API calls and describe them as integrations. -
add fake login, fake cloud sync, fake notifications, fake analytics, or
fake admin permissions. - write tests that only assert hardcoded values
and call them end-to-end tests. - silence errors using broad catch
blocks without handling them. - suppress TypeScript errors to force a
build. - add unnecessary dependencies because they are fashionable. -
rewrite stable systems without a demonstrated need.

Use explicit feature statuses: - COMPLETE AND TESTED. - IMPLEMENTED,
TESTING INCOMPLETE. - PARTIALLY IMPLEMENTED. - NOT IMPLEMENTED. -
BLOCKED BY EXTERNAL REQUIREMENT.

------------------------------------------------------------------------

# 4. INFORMATION ARCHITECTURE AND PRIMARY NAVIGATION

Keep UVORA's five primary destinations: 1. Home. 2. Discover. 3. Spaces.
4. Library. 5. More.

The global search must remain available through the existing supported
entry points.

## Important expanded navigation decision

The user has explicitly changed the adaptive dock requirement:

**EXPANDED STATE** - Show only the five primary navigation
destinations. - Do not show a Search pill. - Do not create a second
Search row. - Do not add a separate expanded-state search capsule. -
Keep the five destinations visually balanced and easy to tap. - Preserve
the active indicator and drag-to-scrub behavior.

**COMPRESSED STATE** - Left: current destination icon in a circular
button. - Centre: universal Search pill. - Right: genuine contextual
action only when one exists. - If there is no genuine action, let Search
use the available space.

Search must remain accessible elsewhere: - Existing TopContextBar search
action. - Existing drawer search action. - Existing keyboard shortcut
where supported. - Compressed dock Search pill.

Do not remove all mobile search access.

Do not rebuild the adaptive dock unnecessarily. Inspect its completed
implementation and make only compatible changes needed to satisfy this
decision.

## Navigation behavior

Verify: - All five destinations navigate correctly. - Active state
derives from the actual route. - Browser Back and Forward update the
active destination. - Direct URL access works. - Legacy hash URLs
redirect correctly. - The drawer opens and closes reliably. - Focus is
managed correctly. - Search opens from every retained entry point. - No
overlay blocks important content. - Mobile safe-area spacing is correct.

------------------------------------------------------------------------

# 5. HOME: BUILD A USEFUL PRODUCT HOME

Make Home a real starting point for using UVORA.

## Required content areas

### Welcome and orientation

-   Explain UVORA briefly.
-   Show a clear route into the product.
-   Avoid a huge marketing hero that pushes all useful content below the
    fold.
-   Make first-use navigation understandable.

### Your Spaces

Show the six Spaces with: - Name. - Clear short description. -
Appropriate icon or visual identity. - Useful entry count only if
derived from real data. - Direct navigation. - Distinctive but
consistent presentation.

### Continue exploring

-   Use actual recent history if available.
-   Do not invent recent items.
-   Provide a useful empty state for new users.
-   Allow a user to resume an item.

### Featured discoveries

-   Use editorially selected content from the real content registry.
-   Clearly identify it as featured or curated.
-   Do not describe editorial selection as measured popularity.

### Useful tools and resources

-   Surface genuinely usable tools.
-   Provide clear quick access.
-   Do not feature unfinished tools as if complete.

### Quick actions

Potential actions: - Open Search. - Browse Spaces. - View Library. -
Continue recent item. - Open a useful tool.

Only show actions that work.

### Personalisation

If preferences exist, use them to improve the home page without making
it confusing. Do not require account creation.

------------------------------------------------------------------------

# 6. DISCOVER: IMPLEMENT REAL DISCOVERY

Turn Discover into a working destination, not a placeholder.

## Required features

-   Featured content.
-   Curated collections.
-   Browse by Space.
-   Browse by category.
-   Browse by tag where tags exist.
-   Search and filtering.
-   Content previews.
-   Direct entry links.
-   Related content.
-   Clear empty states.
-   Useful sorting options.

## Sorting and recommendation integrity

Possible sorting: - Alphabetical. - Recently updated, only if reliable
update data exists. - By Space. - Editorially featured.

Do not fabricate: - Trending scores. - Popularity counts. - View
counts. - User ratings. - Recent publication dates. - Activity
statistics.

If there is no actual usage telemetry, do not label content "trending"
based on invented numbers. Use "Featured" or "Editor's picks" for
editorial selections.

## Curated collections

Create a small number of genuinely useful collections from existing
content, such as: - Useful everyday tools. - Study and learning
resources. - Technology essentials. - Writing and text utilities.

Only include entries that actually exist and work.

------------------------------------------------------------------------

# 7. SPACES: SIX DISTINCT, FUNCTIONAL EXPERIENCES

Build a proper Spaces directory and improve each individual Space.

## Spaces directory

Include: - Six Space destinations. - Descriptions. - Categories. -
Search or filtering. - Featured content. - Entry counts derived from
actual data. - Useful navigation. - Empty states.

## Tools

Purpose: perform useful browser-based tasks.

## Education

Purpose: learn concepts and work through structured learning content.

## Technology

Purpose: understand technologies, concepts, and practical developments.

## Explore

Purpose: discover curated content, topics, and useful collections.

## Answers

Purpose: find direct answers with explanations and related questions.

## Resources

Purpose: access practical reference material, templates, and files where
they actually exist.

Do not render six identical pages with only the title changed. Reuse
shared foundations, but tailor page hierarchy and interactions to the
purpose of each Space.

------------------------------------------------------------------------

# 8. TOOLS: MAKE THEM ACTUALLY WORK

This is a high-priority product area.

Inspect every current tool entry and classify it: - Working. - Partially
working. - Placeholder. - Broken. - Not implemented.

Implement the existing promised tools first. Do not ignore current
entries to add a long list of unrelated tools.

## Tool quality contract

Every tool must have: - A clear purpose. - Correct input controls. -
Input validation. - Real processing logic. - Useful output. - Error
handling. - Copy action where appropriate. - Reset or clear action where
appropriate. - Mobile-friendly layout. - Keyboard accessibility. - Empty
state. - Example input if useful. - Brief explanation of limitations.

The result must be generated by actual logic, not hardcoded sample
output.

## Candidate browser tools

Prioritize according to the existing product data and available
dependencies.

### Text utilities

-   Text case converter: uppercase, lowercase, title case, sentence
    case, alternating case only if useful.
-   Word counter.
-   Character counter.
-   Line counter.
-   Paragraph counter.
-   Text cleaner.
-   Duplicate-line remover.
-   Whitespace cleaner.
-   Text sorter.
-   Text comparison/diff for ordinary text.
-   Find and replace.
-   Markdown preview.
-   Slug generator.
-   Text reversal if useful.

Ensure Unicode and whitespace handling are considered. Explain how word
counting treats punctuation and whitespace if relevant.

### Developer utilities

-   JSON formatter.
-   JSON validator.
-   JSON minifier.
-   URL encoder.
-   URL decoder.
-   Base64 encoder and decoder for ordinary text.
-   HTML entity encoder/decoder for text.
-   Timestamp converter if accurately implemented.
-   UUID generator using cryptographically appropriate browser
    randomness where supported.
-   Color format converter.
-   Regex tester only with safe execution boundaries and clear warnings.
-   Markdown previewer.

Do not execute arbitrary code entered by users. Do not use `eval` or
`Function` to implement formatting tools.

### Calculators and converters

-   Percentage calculator.
-   Basic calculator.
-   Average calculator.
-   Ratio calculator.
-   Unit converter for clearly defined supported units.
-   Date difference calculator.
-   Age/date calculator only with clear date handling.
-   Time duration calculator.
-   Data-size converter.

Validate division by zero, invalid dates, precision, unit compatibility,
and numeric overflow.

### Other practical utilities

-   QR code generator if an appropriate safe implementation is already
    available or can be added without excessive risk.
-   Color palette helper.
-   Contrast checker.
-   Password-strength estimator that processes the text locally and does
    not transmit it.
-   Random generator for ordinary non-security use, clearly labelled as
    non-cryptographic if not using cryptographic randomness.

Do not market a password-strength estimate as a security audit.

Do not generate passwords using weak random functions.

Do not add unsafe tools for weapon construction, harmful chemical use,
credential theft, surveillance, or other harmful activity.

## Tool implementation standards

-   Keep pure processing logic separate from React UI.
-   Add tests for processing functions.
-   Use deterministic test cases.
-   Handle empty input and malformed input.
-   Avoid unnecessary rerenders.
-   Avoid storing sensitive input in local storage.
-   Clear sensitive fields when the user requests it.
-   Do not transmit inputs to third parties.

## Tool registry

Where appropriate, use a typed registry so each tool has: - Stable ID. -
Name. - Description. - Category. - Availability. - Route slug. -
Component or implementation mapping. - Tags. - Related tools.

Preserve existing IDs and routes.

------------------------------------------------------------------------

# 9. ENTRY DETAIL EXPERIENCE

Improve the individual entry experience.

Include appropriate elements: - Breadcrumbs. - Space identity. - Entry
title. - Clear description. - Actual content or working tool. -
Instructions. - Input/output interface where appropriate. - Copy
action. - Save/bookmark action. - Share link. - Tags. - Related
entries. - Helpful next steps. - Error and empty states.

The entry page must not merely display a blueprint describing a tool
that has not been built.

## Share links

-   Use the current route to construct the share URL.
-   Prefer the browser's actual origin and current pathname.
-   Handle unavailable clipboard APIs gracefully.
-   Provide a manual-copy fallback where possible.
-   Never claim copied if the copy operation failed.

## Bookmarks

-   Connect to the real Library persistence system.
-   Provide a visible saved/unsaved state.
-   Prevent duplicate saved records.
-   Handle removal.
-   Keep state consistent between entry pages and Library.

------------------------------------------------------------------------

# 10. LIBRARY: A REAL LOCAL PERSONAL WORKSPACE

Implement the Library with reliable local persistence.

## Core sections

-   Saved Items.
-   Collections.
-   Recently Viewed.
-   Reading History.
-   Saved Tools.
-   Saved Resources.

Only show categories that have actual data or useful empty states.

## Saved items

Users should be able to: - Save an entry. - Remove a saved entry. - See
whether an entry is already saved. - Open the original entry. - Search
saved items. - Filter by Space or content type. - Sort saved items.

## Collections

Users should be able to: - Create a collection. - Name it. - Add a
description if useful. - Add existing saved entries. - Remove items. -
Rename a collection. - Delete a collection. - Open a collection detail
page. - See empty collection states.

Prevent duplicate items inside a collection unless there is a deliberate
reason to support them.

Confirm destructive actions where appropriate.

## Recently viewed and reading history

-   Record meaningful navigation events.
-   Avoid recording every tiny route transition as a new item.
-   Deduplicate or update recent timestamps.
-   Provide a clear-history action.
-   Do not fabricate activity.
-   Do not collect sensitive form contents.

## Persistence

Use versioned local storage or another appropriate existing
browser-local persistence mechanism.

Requirements: - Validate stored values. - Handle malformed JSON. -
Handle missing storage. - Handle quota errors. - Include schema
versioning. - Migrate old data safely if a schema changes. - Avoid
overwriting user data unexpectedly. - Keep persistence logic out of
presentation components. - Provide reset and clear controls.

Explain that local data is stored in this browser/device and does not
automatically sync to other devices.

Do not pretend there is cloud synchronization.

------------------------------------------------------------------------

# 11. SEARCH: A COMPLETE SEARCH EXPERIENCE

Keep one underlying search engine and one consistent search data source.

Implement or complete a dedicated `/search` route.

## Search behavior

-   Search all six Spaces.
-   Search all actual entries.
-   Search titles, descriptions, tags, and relevant content fields.
-   Use sensible normalization.
-   Handle case differences.
-   Handle extra whitespace.
-   Rank exact title matches above weak description matches.
-   Avoid duplicate results.
-   Provide useful empty states.
-   Support keyboard navigation.
-   Support mobile touch.
-   Preserve query in the URL when appropriate.
-   Allow direct links to search results.

## Filters

-   Space.
-   Content type.
-   Category where available.
-   Availability where meaningful.

## Suggestions

-   Suggestions from actual content.
-   Recent queries stored locally.
-   Clear recent search history.
-   Avoid suggestions based on fabricated popularity.

## Search integration

-   Existing modal remains.
-   Existing keyboard shortcut remains.
-   Existing drawer entry remains.
-   TopContextBar search remains.
-   Compressed dock Search remains.
-   Expanded dock has no Search pill.

Do not create two separate indexes or conflicting result ranking
systems.

Test: - Exact title. - Partial title. - Description match. - Tag
match. - No results. - Empty query. - Special characters. - Case
variations. - Multiple filters. - Direct URL query. - Keyboard
operation.

------------------------------------------------------------------------

# 12. SETTINGS: MAKE REAL PREFERENCES WORK

Implement a complete, honest Settings experience.

## Appearance

-   Dark theme.
-   Light theme.
-   System theme if reliably supported.
-   Persistent selection.
-   Reduced glass effect.
-   High contrast.
-   Accent selection only if it fits the existing token system and
    remains accessible.

## Personalisation

-   Content display preferences.
-   Compact or comfortable density if implemented consistently.
-   Navigation preferences only if supported by the current dock
    architecture.
-   Remember suitable user preferences.

## Accessibility

-   Reduced motion.
-   Text scale.
-   Enhanced focus indicators.
-   High contrast.
-   Clear keyboard accessibility information.

Do not add a control unless it changes the actual application behavior.

## Privacy and Data

-   Explain local storage.
-   Clear search history.
-   Clear reading history.
-   Clear saved data.
-   Reset preferences.
-   Clear all local UVORA data with clear confirmation.

Be careful not to delete unrelated website storage.

## Search

-   Search history preferences.
-   Clear search history.
-   Default search scope only if supported by actual search behavior.

## Language and Region

-   Show languages only if translations actually exist.
-   Do not present untranslated UI as a completed language option.
-   Use appropriate locale-aware formatting where useful.

## Notifications

-   Do not create fake notifications.
-   If there is no real notification source, clearly mark this
    capability as not available or omit the setting.
-   Do not request browser notification permission without a real
    feature and an appropriate user action.

## Storage

-   Show measurable local data information where possible.
-   Provide safe clearing actions.
-   Handle storage measurement limitations honestly.

## Settings architecture

Use typed preference definitions and a versioned persistence layer.
Validate persisted values. Provide safe defaults. Ensure theme and
accessibility preferences apply consistently.

------------------------------------------------------------------------

# 13. EDUCATION: BUILD A USEFUL LEARNING EXPERIENCE

Improve the Education Space.

Possible capabilities: - Topic and subject navigation. - Structured
lesson pages. - Learning objectives. - Clear explanations. - Key
points. - Examples. - Related lessons. - Topic search. - Reading
progress. - Mark as completed where meaningful. - Resume learning. -
Saved lessons. - Useful empty states.

Do not fabricate a huge curriculum.

Use existing content first. Add only a modest amount of high-quality,
accurate content when it materially improves the experience.

If content is factual, distinguish established facts from opinions or
illustrative examples.

Do not invent citations or sources.

## Learning progress

If implemented locally: - Store completed lesson IDs. - Store progress
safely. - Allow users to reset progress. - Do not claim synchronization.

------------------------------------------------------------------------

# 14. TECHNOLOGY: A CLEAR KNOWLEDGE EXPERIENCE

Improve Technology Space with: - Topic categories. - Article and concept
pages. - Clear introductions. - Practical explanations. - Related
topics. - Glossary terms where useful. - Search and filtering. - Content
update information only where real.

Avoid unverified claims about rapidly changing technology.

Do not present outdated content as current.

------------------------------------------------------------------------

# 15. EXPLORE: CURATED DISCOVERY

Improve Explore with: - Curated topic collections. - Useful pathways. -
Related content. - Featured resources. - Browse by interest or
category. - Clear navigation. - Search and filters.

Use actual entries and editorial curation.

Do not invent personalized recommendations based on nonexistent user
analytics.

If recommendations are simple rules based on saved or recently viewed
items, describe them as such.

------------------------------------------------------------------------

# 16. ANSWERS: DIRECT, USEFUL INFORMATION

Improve Answers with: - Clear question titles. - Direct answer first. -
Supporting explanation. - Related questions. - Topic navigation. -
Search. - Copy/share actions where useful.

Avoid presenting generated or unverified claims as authoritative.

Use a clear source field only when a source is actually available.

------------------------------------------------------------------------

# 17. RESOURCES: REAL MATERIALS, NOT FAKE DOWNLOADS

Improve Resources with: - Templates. - Reference materials. -
Checklists. - Guides. - Actual downloadable files if they exist. -
Copyable content. - File details. - Source information. - Related
resources.

Never invent a download URL or claim a file exists when it does not.

If a resource is copyable text, implement a real copy action with
fallback behavior.

------------------------------------------------------------------------

# 18. MORE, HELP, FEEDBACK AND LEGAL PAGES

## More

Make More a clear hub for secondary destinations and product
information.

## Help Centre

Implement: - Searchable help topics if there is enough real help
content. - Navigation help. - Search help. - Library help. - Tool usage
help. - Theme and settings help. - Troubleshooting.

## FAQ

Use clear questions and accurate answers about actual UVORA behavior.

## Feedback

Implement a useful local feedback draft workflow: - Feedback category. -
Message field. - Input validation. - Copy/export action. - Clear privacy
explanation.

If no backend exists, do not say feedback was sent.

## Report a problem

Allow a user to prepare a report with: - Page or route. - Problem
category. - Description. - Optional steps to reproduce. - Copy report
action.

Do not automatically include private user content.

## What's New

Only show actual implemented changes with reliable dates. Do not invent
release history.

## About

Explain UVORA accurately. Do not invent company details, founders,
employees, legal status, or partnerships.

## Privacy and Terms

Create clear draft informational pages only within the actual
capabilities of the product. Do not claim legal review or regulatory
compliance.

Do not invent contact details.

------------------------------------------------------------------------

# 19. CONTENT SYSTEM AND DATA QUALITY

Review the current content data architecture.

Where practical, use typed content models for: - Space. - Category. -
Entry. - Tool entry. - Lesson entry. - Technology article. - Explore
collection. - Answer. - Resource. - Related content. - Tags. -
Availability.

Preserve current IDs and slugs.

Avoid fake dates. Avoid fabricated metadata. Avoid duplicated content.
Avoid hardcoded data repeated in multiple components.

Use one authoritative content registry where appropriate.

Add validation for: - Duplicate IDs. - Duplicate slugs. - Missing Space
references. - Broken related-entry references. - Invalid availability
values. - Missing required fields.

Create tests or scripts for these checks if the existing environment
supports them without unnecessary dependencies.

------------------------------------------------------------------------

# 20. ROUTING, DEEP LINKS AND PAGE METADATA

Verify all routes.

Implement or improve: - Direct page navigation. - Detail page URLs. -
Search query URLs. - Collection detail URLs. - Correct breadcrumbs. -
Browser Back and Forward. - Not Found page. - Error boundaries. - Lazy
route loading. - Loading skeletons. - Page titles. - Meta descriptions
where appropriate. - Canonical URL strategy where appropriate. -
Shareable routes.

Ensure Cloudflare Pages serves the application shell for supported
client routes.

Preserve the current SPA fallback configuration unless a verified
problem requires a change.

Do not claim that SEO is complete merely because meta tags exist.
Identify any remaining prerendering or indexing limitations.

------------------------------------------------------------------------

# 21. RESPONSIVE DESIGN: PRIORITIZE REAL PHONES

The product is used on mobile devices. Treat mobile as a first-class
experience.

Verify widths including: - 320px. - 360px. - 375px. - 390px. - 430px. -
768px. - 1023px. - 1024px. - Wider desktop screens.

Check: - No horizontal overflow. - No clipped labels. - No overlapping
controls. - No unreachable content. - Correct bottom safe-area
spacing. - Drawer width. - Dialog dimensions. - Long entry titles. -
Tool input/output layouts. - Tables and code blocks. - Search modal. -
Empty states. - Footer clearance. - Touch target sizes. - Keyboard focus
visibility.

Do not assume a responsive CSS build is correct without inspecting
actual rendered pages where browser tools are available.

------------------------------------------------------------------------

# 22. ACCESSIBILITY

Implement and verify: - Semantic HTML. - Correct heading order. -
Accessible names. - Labels for inputs. - Keyboard navigation. - Visible
focus. - Focus management in dialogs. - Escape handling. - Appropriate
ARIA state. - Reduced-motion behavior. - Contrast. - Touch targets. -
Screen-reader-friendly status messages. - Error messages associated with
fields.

Avoid unnecessary ARIA when semantic HTML already provides the behavior.

Do not use clickable `div` elements when a button or link is
appropriate.

------------------------------------------------------------------------

# 23. PERFORMANCE AND SECURITY

## Performance

Inspect: - Main bundle size. - Route chunks. - Unnecessary
dependencies. - Large components. - Unnecessary rerenders. - Repeated
computations. - Event listener cleanup. - Animation performance. - Image
loading. - CSS complexity. - Storage reads and writes.

Use lazy loading where appropriate. Keep heavy code out of the initial
bundle when it is not needed. Avoid loading every tool implementation on
the home page.

Do not break functionality to achieve a smaller bundle.

## Security

-   Never hardcode API keys or secrets.
-   Never expose private credentials.
-   Do not use `eval` or `Function` for user input.
-   Validate and sanitize data appropriately.
-   Avoid unsafe HTML rendering.
-   Avoid transmitting user inputs without a real requirement and clear
    disclosure.
-   Do not create insecure client-side admin access.
-   Do not implement fake authentication.
-   Do not store passwords or sensitive credentials.
-   Do not add third-party tracking without authorization and a
    legitimate product requirement.

------------------------------------------------------------------------

# 24. TESTING STRATEGY

Use the existing test setup if one exists.

Do not install a large testing framework without a clear reason.

If tests are missing, prioritize tests for pure logic and high-risk
workflows.

## Data integrity

Verify: - Unique entry IDs. - Unique slugs. - Valid Space references. -
Valid related-entry references. - Valid tool registry mappings.

## Search

Test: - Exact match. - Partial match. - Description. - Tags. -
Filters. - No results. - Empty input. - Query parameters.

## Tools

For every tool: - Normal input. - Empty input. - Invalid input. -
Boundary values. - Reset. - Copy. - Mobile layout where possible.

## Library

Test: - Save. - Remove. - Duplicate prevention. - Collection creation. -
Rename. - Delete. - Add and remove collection entries. - Refresh
persistence. - Invalid stored data. - Clear data.

## Settings

Test: - Theme changes. - Persistence. - Reduced motion. - Contrast. -
Reset. - Invalid preference values.

## Navigation

Test: - All five destinations. - Direct routes. - Back and Forward. -
Legacy redirects. - Drawer. - Search entry points. - Adaptive dock
expanded state. - Adaptive dock compressed state. - Contextual action
changes. - Drag and tap behavior where browser testing is available.

## Honest test reporting

Clearly distinguish: 1. Static code inspection. 2. TypeScript checks. 3.
Unit tests. 4. Component tests. 5. Simulated assertions. 6. HTTP route
fallback checks. 7. Real browser automation. 8. Actual Android device
testing.

Do not claim category 7 or 8 when only category 2 or 6 was performed.

------------------------------------------------------------------------

# 25. DEVELOPMENT PRIORITIES AND EXECUTION ORDER

Use this order as a default. Change it only when actual dependencies
require it.

## Batch 0 --- Audit and stability

-   Inspect the complete project.
-   Verify current build.
-   Verify existing functionality.
-   Identify critical defects.
-   Create a prioritized backlog.

## Batch 1 --- Core navigation and product shell

-   Verify five destinations.
-   Verify adaptive dock behavior.
-   Ensure expanded state contains only five navigation destinations.
-   Ensure compressed state includes Search and optional contextual
    action.
-   Verify desktop preservation.
-   Fix obvious navigation and shell defects.

## Batch 2 --- Real Tools

-   Complete existing tools first.
-   Implement high-value browser-based tools.
-   Separate processing logic from UI.
-   Add meaningful validation and tests.

## Batch 3 --- Library

-   Saved items.
-   Bookmarks.
-   Collections.
-   Recently viewed.
-   Reading history.
-   Local persistence.

## Batch 4 --- Search

-   Dedicated search route.
-   Unified index.
-   Filters.
-   Suggestions.
-   Search history.
-   Deep links.

## Batch 5 --- Settings

-   Appearance.
-   Accessibility.
-   Privacy and data.
-   Search preferences.
-   Local persistence.

## Batch 6 --- Spaces

-   Improve all six Spaces.
-   Give each a useful and appropriate experience.
-   Improve categories, filtering and content navigation.

## Batch 7 --- Home and Discover

-   Useful homepage.
-   Featured content.
-   Real recent activity.
-   Curated collections.
-   Discovery filters.

## Batch 8 --- Help and supporting pages

-   Help.
-   FAQ.
-   Feedback draft.
-   Problem report.
-   What's New.
-   About.
-   Privacy.
-   Terms.

## Batch 9 --- Content and architecture quality

-   Data validation.
-   Reusable page architecture.
-   Route metadata.
-   Error handling.
-   Code splitting.
-   Remove obsolete code only when safe.

## Batch 10 --- Full regression and polish

-   Test all major workflows.
-   Fix bugs.
-   Review mobile and desktop.
-   Check performance.
-   Check accessibility.
-   Run final build.

After Batch 10, inspect remaining high-value work and continue if time
and environment allow.

Do not spend the session polishing minor shadows while core tools remain
nonfunctional.

------------------------------------------------------------------------

# 26. PRIORITY RULE WHEN TIME IS LIMITED

If execution time is limited, use this priority order:

1.  Existing broken features and critical bugs.
2.  Existing Tools that are promised but not functional.
3.  Library save/bookmark and persistence.
4.  Search.
5.  Settings that genuinely work.
6.  Core Space experiences.
7.  Home and Discover.
8.  Help and support.
9.  Visual refinements.
10. Low-priority future features.

Prefer several complete, reliable workflows over dozens of half-built
features.

------------------------------------------------------------------------

# 27. FILE AND ARCHITECTURE DISCIPLINE

Use the existing feature-based structure where it already exists.

Keep distinct page components in distinct page files where appropriate.

Suggested organization, adapt to the real project rather than forcing a
migration:

-   `src/pages/` for page-level route components.
-   `src/components/` for shared visual components.
-   `src/features/` for substantial feature-specific logic.
-   `src/data/` for structured content.
-   `src/hooks/` for reusable React hooks.
-   `src/lib/` or existing utilities folder for pure logic.
-   `src/types/` for shared types.
-   `src/app/` for routing, providers and application shell.

Do not create a new folder system if the current architecture already
has an equivalent.

Avoid enormous components containing unrelated pages and workflows.

Avoid excessive fragmentation into tiny files that make the code harder
to understand.

Keep business logic testable and separate from presentation.

------------------------------------------------------------------------

# 28. EXTERNAL REQUIREMENTS AND BLOCKED FEATURES

Some capabilities cannot honestly be completed with a static frontend
alone.

Examples: - Real accounts and secure authentication. - Cross-device
cloud synchronization. - Server-side saved data. - Secure admin/content
management. - Server-side feedback delivery. - Email sending. - Push
notification delivery. - AI services requiring private API keys. -
Analytics based on actual visitors. - Payments. - Secure file uploads. -
Shared multi-user collaboration.

For each such feature: 1. Identify what is missing. 2. Do not fabricate
it. 3. Implement a useful local frontend where appropriate. 4. Explain
the external requirement. 5. Add a clear future integration boundary. 6.
Continue with independent work.

Do not create fake sign-in screens or fake cloud-synced data just to
make the product appear complete.

Do not expose API keys in browser code.

Do not make paid service calls or create external accounts.

------------------------------------------------------------------------

# 29. STRICT WORKSPACE AND DEPLOYMENT BOUNDARY

All work must remain inside the existing Google AI Studio local
workspace.

You are authorized to: - Inspect source files. - Create relevant source
files. - Modify existing source files. - Remove obsolete files only when
their replacement is verified. - Install a dependency only if genuinely
necessary, justified, and compatible with the existing project. - Run
available checks and builds.

You are NOT authorized to: - Sync to GitHub. - Commit changes. - Push
changes. - Deploy to Cloudflare. - Change GitHub permissions. - Change
Cloudflare settings. - Modify repository configuration remotely. -
Create or expose secrets. - Delete the project. - Replace the entire app
with a new scaffold.

Leave deployment untouched.

------------------------------------------------------------------------

# 30. CONTINUOUS AUTONOMOUS IMPROVEMENT LOOP

This instruction is essential.

Do not treat the numbered batches as a one-pass checklist.

After completing the main batches:

1.  Reinspect the entire application.
2.  Navigate through every major page.
3.  Identify unfinished workflows.
4.  Identify controls that still do nothing.
5.  Identify repeated or confusing UX.
6.  Identify data inconsistencies.
7.  Identify responsive problems.
8.  Identify console errors and warnings where observable.
9.  Identify accessibility problems.
10. Identify performance problems.
11. Rank the remaining issues by user impact.
12. Fix the highest-impact issue.
13. Re-run relevant tests.
14. Repeat.

Continue this improvement loop while meaningful work and execution
capacity remain.

Do not: - Repeatedly change the same design without a reason. - Rebuild
completed systems from scratch. - Generate fake tasks or no-op
changes. - Use artificial delays or infinite loops to appear busy. -
Claim to work until a particular clock time if the execution environment
cannot guarantee that.

If the environment pauses or reaches its limit, leave the workspace in a
stable, buildable state and provide a precise continuation point.

------------------------------------------------------------------------

# 31. FINAL ACCEPTANCE STANDARD

UVORA V1.0 should be considered substantially improved only when:

-   The five primary destinations work.
-   The adaptive dock follows the latest expanded/compressed design.
-   Search is available through the correct entry points.
-   Existing entries open correctly.
-   Existing tools work or have honest availability status.
-   Library can save and manage items locally.
-   Collections work.
-   Search returns useful results.
-   Settings actually change application behavior.
-   Themes persist.
-   The six Spaces are useful and navigable.
-   Home and Discover contain real useful routes.
-   Entry details expose real actions.
-   Help and support pages are honest.
-   Direct routes and browser history work.
-   Mobile layouts are usable.
-   Desktop behavior is preserved.
-   No major regression has been introduced.
-   The production build succeeds.
-   Known limitations are documented.

Do not mark the whole product complete if important workflows remain
broken.

------------------------------------------------------------------------

# 32. FINAL REPORT: EXACTLY WHAT WAS DONE

At the end of the available development session, provide a comprehensive
report.

## A. Overall result

-   What the project looked like before.
-   What was improved.
-   What is now genuinely usable.

## B. Feature-by-feature status

For each feature, report one of: - COMPLETE AND TESTED. - IMPLEMENTED,
TESTING INCOMPLETE. - PARTIALLY IMPLEMENTED. - NOT IMPLEMENTED. -
BLOCKED BY EXTERNAL REQUIREMENT.

## C. Tools

For each tool: - Name. - Route. - Actual functionality. - Input
validation. - Tests performed. - Known limitations.

## D. Pages

For each page: - Purpose. - Working features. - Persistence behavior. -
Navigation behavior. - Known limitations.

## E. Library and Settings

Explain exactly what is stored, where it is stored, and how the user can
clear it.

## F. Search

Explain the search index, ranking, filters, suggestions, URL behavior
and tested cases.

## G. Engineering

-   Files created.
-   Files modified.
-   Files deleted and reasons.
-   Dependencies added or changed.
-   Architecture changes.
-   TypeScript results.
-   Build results.
-   Bundle sizes.
-   Warnings.

## H. Verification

List actual test commands and actual results. Separate static checks
from real browser tests. State whether Android device testing was
performed.

## I. Remaining work

List: - Bugs. - Incomplete features. - Backend requirements. - External
service requirements. - Future priorities.

## J. Deployment boundary

Explicitly confirm: - No GitHub sync. - No commit. - No push. - No
Cloudflare deployment.

------------------------------------------------------------------------

# FINAL COMMAND

Begin by auditing the current actual workspace.

Then immediately implement the highest-priority incomplete
functionality.

Continue autonomously through the development batches and repeated
improvement cycles.

Make UVORA more useful, not merely larger.

Prioritize working features, reliable state, honest behavior, mobile
usability, accessibility, and maintainability.

Do not stop after writing a plan.

Do not stop after a single batch.

Do not wait for routine approvals.

Do not invent successful tests.

Do not fake external services.

Do not deploy.

Leave the local project in a stable, buildable state and return the
complete final report when the available execution session ends.
