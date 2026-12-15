# UVORA V1.0 — Experience Repair, Navigation Reinvention & Functional Quality Pass
## AI Studio Build Directive | Implementation Required | Use the Existing Project

You are working inside the existing UVORA project in Google AI Studio Build mode. This is a continuation of the current codebase, not a new project and not a request for another report-only blueprint.

Your job is to inspect the current implementation, understand the real interactions, then IMPLEMENT the fixes and improvements below. Work carefully across the whole user experience. Do not merely describe what you would do.

The owner has reviewed the current mobile website in a screen recording and found several usability and visual-quality problems. Treat the requirements below as actual acceptance criteria.

---

# 1. First: inspect the current project and preserve it

Before changing anything:

1. Inspect the current source tree, routes, providers, navigation components, page components, tool implementations, styles, data modules and existing tests.
2. Identify the current implementation of:
   - Clean Text & Case Formatter (or whichever current page contains Sentence case, Title Case, UPPERCASE and lowercase actions).
   - The mobile five-destination navigation bar and its drag/active-indicator behavior.
   - The left-side slide-out drawer/menu and every trigger that opens it.
   - Home, Discover, Spaces, all six Space pages, entry details, Library, More and Settings.
3. Verify which features genuinely work and which are placeholders. Do not assume a feature works just because a button is visible.
4. Preserve the existing React/TypeScript/Vite architecture, route definitions, existing content IDs, all six Spaces, all 19 current entries, editorial highlights, copyable templates, theme system, search index and existing working tools.
5. Do not replace the application with a generic landing page, a template dashboard, or a fresh scaffold.
6. Do not delete working functionality merely to make the code simpler.
7. Do not add paid services, paid APIs, API keys, subscriptions, authentication providers or backend dependencies without explicit approval.
8. Do not add dependencies unless there is a clear technical need. Prefer the libraries already installed.
9. Do not expose developer test controls, debug panels, fake analytics or internal diagnostics to normal visitors.

If the current source differs from the paths mentioned in this directive, locate the real implementation and work with it. Do not create duplicate components because a path differs.

---

# 2. Critical functional repair: make the text and case converter genuinely usable

This is a high-priority bug, not a cosmetic request.

## The observed problem

On the text utility page, the user can apply transformations such as lowercase or UPPERCASE. After converting text, they cannot reliably return to the exact original capitalization. A lowercased string does not contain enough information to reconstruct the original mixed capitalization. Do not pretend that an algorithm can infer it.

The tool must preserve the original input separately from the transformed working text.

## Required interaction model

Build a clear, reliable editor with these distinct concepts:

- **Original text:** the exact text first entered or pasted for the current editing session.
- **Working text:** the current editable result. Case and text operations act on this value.
- **Preview/result:** show the current transformed text clearly, without hiding the editable result behind an unclear state.

The exact visual layout is your design decision, but the distinction must be obvious.

### Required behavior

1. When a user types or pastes new text into the input editor, establish/update the session's original snapshot in a predictable way.
2. Applying Sentence case, Title Case, UPPERCASE, lowercase, alternating case, or any other existing conversion must update the working result, not destroy the original snapshot.
3. Applying another transformation must operate on the current working result, so transformations can be chained.
4. Provide a prominent **Restore Original** action that restores the exact original capitalization and text captured for the current session.
5. Provide **Undo** and **Redo** for transformations and manual edits. They must work repeatedly, not just once.
6. Provide **Reset** with a clear meaning. Do not make Reset ambiguously mean both clear and restore.
7. Provide **Clear** as a separate action, with a sensible confirmation only if the text is substantial and unsaved work would be lost.
8. Provide **Copy Result** with visible success feedback and graceful clipboard failure handling.
9. If the user manually edits the working result, keep the original snapshot unchanged until the user explicitly starts a new source-text session or chooses to replace the original.
10. Add a clear way to load the current working result as a new original/source session, if useful. Label it clearly.
11. Preserve line breaks, spacing and punctuation unless the selected operation is specifically intended to change them.
12. Do not silently trim the user's text.
13. Do not lose text when switching between conversion options.
14. Keep the tool fully client-side unless the existing project has a deliberate, approved reason otherwise.

### Case conversion quality

Test real edge cases:
- empty text;
- one word;
- multiple sentences;
- multiple paragraphs;
- line breaks;
- contractions and apostrophes;
- hyphenated words;
- numbers mixed with text;
- punctuation;
- non-English letters and accented characters;
- emoji;
- very long pasted text.

Sentence case must not turn every word into lowercase blindly if that damages acronyms or proper nouns without warning. Title Case should handle common small words sensibly, while documenting that language-specific title casing can vary. Avoid breaking Unicode text. Use locale-aware JavaScript casing where appropriate.

### Readability and editing

- The text area must be large enough to edit comfortably on a phone.
- Use readable font size, line height, contrast and padding.
- Provide word count, character count and line count without making them dominate the screen.
- On mobile, keep essential actions reachable without covering the editor or result.
- Avoid tiny horizontally scrolling button rows. Group actions into clear sections or a compact responsive menu.
- Show which text state is currently being edited.
- Do not display fake sample output as if it were the user's result.

### Acceptance tests

The following exact sequence must pass:

A. Enter `HeLLo WoRLD. THIS is UVORA.`  
B. Apply lowercase. The working result becomes lowercase.  
C. Apply Title Case. The working result changes again.  
D. Press Undo. The previous lowercase result returns.  
E. Press Redo. The Title Case result returns.  
F. Press Restore Original. The exact initial text `HeLLo WoRLD. THIS is UVORA.` returns.  
G. Edit the working result manually, then apply UPPERCASE. The transformation uses the edited working value.  
H. Restore Original still returns the original snapshot, not the manually edited result.  
I. Start a new source-text session with different text. Restore Original now restores that new session's original text.  
J. Copy Result copies the visible current working result, not a stale value.

Add automated tests for the state/history logic. Do not claim these tests passed unless they were actually run.

---

# 3. Navigation: make dragging feel continuous, stable and intentional

The current navigation interaction feels jumpy. When the user drags across the bottom navigation from Home toward another destination such as More or Settings, the active indicator jumps rather than following the finger naturally.

The navigation must feel physically connected to the user's gesture.

## Keep the agreed navigation model

- Five primary destinations remain: **Home, Discover, Spaces, Library, More**.
- In the **expanded state**, show the five navigation destinations. Do **not** show a Search bar in this expanded five-icon state.
- In the **compressed state**, use the agreed compact three-element concept when a genuine contextual action exists:
  - left circle: icon for the currently active primary destination;
  - centre: compact Search pill;
  - right circle: real page-specific contextual action.
- If the current page has no real contextual action, omit the right circle and allow Search to use the extra space.
- Search must remain available through the compressed pill and other existing accessible paths such as keyboard shortcut where applicable.
- Do not invent fake actions just to fill the right-hand circle.
- Desktop navigation remains a separate desktop experience and must not be stretched into a giant mobile dock.

## Drag behavior requirements

1. A horizontal drag across the five-tab navigation must move the active glass indicator continuously with the finger.
2. The indicator must not jump to a tab as soon as the pointer crosses a threshold.
3. The indicator's position must be derived from the measured navigation track and current pointer position, not hard-coded screen widths.
4. Use a single consistent coordinate system. Account for the track's actual left edge, inner padding, slot widths and indicator width.
5. On release, snap to the nearest valid destination with a controlled spring. Navigate only once.
6. On cancellation, return to the currently active route without accidental navigation.
7. A normal tap must still work immediately.
8. A vertical swipe beginning over the dock must continue to scroll the page. Do not block native vertical scrolling.
9. Do not allow a drag to trigger multiple route changes.
10. Prevent click-through after a completed drag.
11. Handle pointer capture and pointer cancellation safely. No stuck drag state.
12. Recalculate geometry after viewport resize, orientation change, font scaling or responsive layout changes.
13. The active destination must always be derived from the real router pathname. Browser Back and Forward must update the selected destination.
14. Do not make the selected tab depend on stale local component state.
15. On a route such as an individual tool detail page, highlight its parent Space destination only if that matches the established routing rules. A 404 must not falsely highlight Home.
16. Respect reduced-motion preferences. When reduced motion is enabled, keep navigation clear and responsive without spring travel or decorative scaling.
17. Keyboard users must be able to reach and activate all five destinations without dragging.

## Critical geometry and state tests

Test at widths 320, 360, 375, 390, 430 and 768 CSS pixels. Check for overflow and hit-target collisions.

Test:
- tap each of the five destinations;
- drag slowly from Home to Discover;
- drag from Home across multiple tabs to More;
- drag in reverse;
- release between two slots;
- vertical swipe over the dock;
- pointer cancellation;
- rapid repeated swipes;
- browser Back and Forward;
- route changes while the dock is compressed;
- route changes while a contextual action is visible.

The indicator must remain visually attached to the finger during the gesture. No sudden snap to an unrelated slot.

---

# 4. Remove the messy left slide-out drawer completely

The current left-opening menu is cluttered, confusing and visually inconsistent. Do not merely recolor it or rearrange the same long list.

**Remove the left slide-out drawer as a navigation pattern.**

That means:
- remove the hamburger/menu trigger that opens it;
- remove the drawer panel and its backdrop/gesture handler if they are no longer used;
- remove dead drawer-only state and event handlers;
- remove duplicate navigation links that existed only to support the drawer;
- remove left-edge swipe gestures that open the drawer;
- ensure no invisible overlay remains intercepting touches;
- remove unused code only after checking that it is not shared by another feature.

Do not leave a hamburger button that does nothing.

## Replace its useful destinations intelligently

Every useful destination must remain reachable without the drawer.

Use the five primary destinations as the main navigation:
- Home
- Discover
- Spaces
- Library
- More

The **More** page becomes a well-designed secondary hub, not a dumping ground. Organize it into a small number of clear groups, for example:
- Workspace: Settings, appearance and preferences;
- Support: Help Centre, FAQs, feedback and report a problem;
- About: What's New, About UVORA, Privacy and Terms.

The **Spaces** page must provide direct access to all six Spaces. A user must be able to reach Tools, Education, Technology, Explore, Answers and Resources without opening a hidden drawer.

The **Library** page must provide access to saved items and collections if those functions are implemented. If a function is not yet implemented, show a truthful, useful empty state rather than a dead button.

The Home page may provide a compact quick-access area, but do not duplicate every navigation item in multiple places.

## Navigation replacement design

Do not create another drawer under a different name. Invent a coherent navigation experience using the existing visual language. Explore at least three internal design directions, choose the strongest one, then implement it. Possible directions include:
- a clean full-page Spaces directory;
- a contextual More hub;
- a compact top-level navigation with clear page hierarchy;
- a visual Space switcher that is part of the Spaces page rather than a global overlay.

You may choose a better concept. The result must be easy to understand on a phone and must not hide essential destinations.

---

# 5. Make the website feel alive, without turning it into visual noise

The current experience feels static and lifeless. The solution is not to add random glowing circles, constant animation or dozens of gradients.

Create a distinctive UVORA experience with meaningful visual rhythm and feedback.

## Visual direction

Preserve the Aurora Liquid Glass identity:
- deep midnight surfaces for dark mode;
- clean bright crystal surfaces for light mode;
- restrained violet, electric blue and cyan accents;
- layered depth, carefully controlled translucency and subtle reflections;
- clear typography and strong contrast;
- a modern, welcoming, intelligent atmosphere.

However:
- do not put every section inside an identical glass card;
- do not use the same card grid on every page;
- do not blur every surface;
- do not use tiny text;
- do not fill the screen with badges, pills and decorative labels;
- do not use huge empty hero areas that push useful content below the fold;
- do not use generic SaaS dashboard patterns without a reason.

Give each major page a distinct layout personality while keeping shared design tokens and navigation consistent.

## Meaningful motion and feedback

Use restrained motion for:
- page transitions;
- active navigation changes;
- opening and closing real dialogs;
- card hover/press feedback;
- loading and completion states;
- saving/bookmarking;
- copying;
- filtering and search results;
- expanding sections.

Motion must communicate cause and effect. It must not delay actions or make the app feel slower.

Respect reduced motion. Keep animation performance suitable for mid-range Android phones. Avoid animating large blurred layers continuously.

## Real content and activity

- Remove fake "recent activity" claims when no history exists.
- Build real Recently Viewed data only if the app can persist and display actual visits.
- Use useful empty states with one clear next action.
- Make the Home page useful immediately, not a wall of decorative cards.
- Make Discover feel like discovery, with real filters and meaningful groupings based on actual content.
- Make each Space visually identifiable without making the six Spaces feel like six unrelated websites.
- Give entry detail pages readable content hierarchy, clear actions and useful related links.
- Show source/update information only when it exists. Never invent dates, authors, ratings, popularity or usage counts.

---

# 6. Make the five main destinations coherent

Review and improve all five destinations as a connected product.

## Home
- Clear identity and one concise value statement.
- Useful primary action.
- Direct access to all six Spaces.
- Curated content only when it is real and available.
- Recently viewed only when backed by actual local history.
- Avoid duplicating the full Spaces directory and Discover feed.

## Discover
- A genuine cross-Space discovery experience.
- Filters must change the displayed results.
- Search and filters must work together.
- Categories must reflect actual content.
- Provide clear no-results and reset-filter states.
- Do not fabricate trending, popular or personalized rankings.

## Spaces
- All six Spaces visible and reachable.
- Each Space has a clear purpose and identity.
- Search/filter/category controls must work, not just look interactive.
- Entry counts must match actual data.
- Entry cards open the correct route.

## Library
Implement useful local-first functionality if it is within the current architecture:
- save/unsave supported entries;
- collections if feasible;
- saved items view;
- remove from Library;
- empty state;
- persistence across reloads;
- graceful handling of malformed or outdated local storage.

Do not add a bookmark button that does nothing. If bookmarks are implemented, ensure the same saved state is reflected consistently on detail pages and in Library.

## More
- A clean secondary hub for Settings, Help, Feedback, What's New and About/legal pages.
- Clear grouping and concise descriptions.
- No repeated giant list of every Space.
- No dead arrows or cards that navigate to the wrong destination.

---

# 7. Audit every visible control and make it work

Perform a full interaction audit of the current website.

For every visible:
- button;
- icon button;
- navigation item;
- card;
- tab;
- filter;
- select;
- text input;
- toggle;
- copy action;
- save action;
- link;
- menu item;

verify that it performs the action its label and appearance promise.

Rules:
1. If a control is not implemented, do not style it as if it works.
2. Either implement it properly or present it as a clearly labelled unavailable/future feature without a misleading click affordance.
3. Remove dead arrows, dead buttons, fake toggles and placeholder actions.
4. Show clear feedback after successful actions.
5. Show understandable error feedback when an action fails.
6. Preserve entered data when switching tabs or opening a dialog unless the user explicitly clears it.
7. Ensure disabled controls look disabled and expose disabled semantics.
8. Ensure external links are clearly identified when appropriate.
9. Do not claim that a local-only action is synced to an account or cloud.

Prioritize the text converter and navigation bugs first, then fix the highest-impact dead controls across the app.

---

# 8. Search must remain consistent

Preserve the existing universal search implementation and its data coverage.

- One search system only.
- All search entry points open the same search interface.
- Search results open the correct clean route.
- Search scope and filters must be accurate.
- Empty and no-results states must be useful.
- Search must not lose the user's query when opening a result and returning.
- Keyboard shortcut must not conflict with ordinary typing.
- On mobile, the agreed compressed dock Search pill is available.
- In expanded five-tab mode, there is intentionally no Search bar inside the navigation dock. Keep another clear, accessible search entry point elsewhere in the page/header if needed. Do not reintroduce a Search pill into the expanded dock.

---

# 9. Responsive and accessibility quality

Test real layouts at:
- 320 × 640;
- 360 × 800;
- 375 × 812;
- 390 × 844;
- 430 × 932;
- 768 × 1024;
- 1024 × 768;
- 1366 × 768.

Check:
- no horizontal page overflow;
- no text hidden behind the navigation;
- no buttons smaller than practical touch targets;
- no footer links hidden by the dock;
- no clipped drawer remnants;
- no headings cut off;
- no input controls covered by the soft keyboard;
- no accidental horizontal scrolling on normal pages;
- correct safe-area handling;
- readable light and dark themes;
- visible keyboard focus;
- semantic buttons and links;
- accessible names for icon-only controls;
- reduced-motion behavior;
- suitable contrast.

Do not claim that a viewport has been tested in a real browser/device if only a build or static calculation was run.

---

# 10. Performance and code quality

- Avoid adding large libraries for small interactions.
- Avoid unnecessary re-renders during pointer movement.
- Clean up event listeners, observers, animation frames and pointer capture.
- Prevent stale route-specific actions from surviving navigation.
- Keep route state derived from the router.
- Keep browser Back/Forward functional.
- Avoid duplicate search components and duplicate navigation state.
- Avoid broad CSS overrides that fight each other.
- Use shared design tokens instead of scattering arbitrary colors.
- Keep components reasonably focused and maintainable.
- Avoid a giant single component containing all pages and features.
- Keep data separate from page presentation.
- Do not fabricate test success.

---

# 11. Required implementation order

Work in this order. Do not spend the entire run polishing one animation while core functionality remains broken.

## Pass 1 — Fix the text converter
Implement original/working text separation, restore original, undo/redo, copy result, clear/reset semantics, readable mobile editing and automated tests.

## Pass 2 — Fix navigation drag behavior
Make the five-tab indicator follow the finger continuously, snap correctly on release, preserve tap and vertical scrolling, handle cancellation and derive active state from the router.

## Pass 3 — Remove and replace the left drawer
Remove the drawer, hamburger trigger and left-edge drawer gesture. Make all destinations reachable through the five primary destinations, Spaces directory and More hub. Do not leave dead overlays.

## Pass 4 — Improve the overall visual experience
Improve Home, Discover, Spaces, Library, More and detail pages with meaningful hierarchy, variety, motion and responsive layouts. Preserve the established UVORA identity.

## Pass 5 — Audit all visible controls
Find dead, misleading or placeholder controls. Implement the important ones, or clearly label unavailable features. Prioritize features already represented in the interface.

## Pass 6 — Test, fix, retest
Run the project checks. Fix errors. Repeat the tests after fixes. Inspect the actual app preview where available, especially on mobile. Do not stop after the first successful build.

---

# 12. Required test checklist

At minimum, verify and report the actual result of each item:

### Text utility
- original snapshot preserved;
- transformations chain from current working text;
- Restore Original returns exact original text;
- Undo/Redo work;
- manual editing works;
- Copy Result copies current result;
- empty input handled;
- long text and multiline text handled;
- Unicode and punctuation do not crash the tool.

### Navigation
- all five destinations work;
- active state follows route changes;
- drag indicator follows finger continuously;
- release snaps to nearest tab;
- tap still works;
- vertical scrolling is not blocked;
- cancellation does not navigate;
- browser Back/Forward updates the active destination;
- no drawer remains;
- no hidden overlay blocks interaction.

### Website
- all six Spaces open;
- existing entries remain reachable;
- search works;
- filters work;
- detail pages work;
- Library controls work if shown;
- Settings controls work if shown;
- More links work;
- dark and light themes work;
- no horizontal overflow at the listed mobile widths;
- no critical console errors.

Use automated tests for pure logic and stateful functionality wherever practical. Use real browser/device testing if the environment supports it. If it does not, state exactly what could not be verified.

---

# 13. Execution rules and stop conditions

This is an implementation task, not a request to run forever.

- Work autonomously through the passes in order for as long as the current AI Studio execution session allows.
- After each pass, run the relevant checks before moving on.
- If a pass fails, diagnose and fix it before proceeding.
- Do not repeatedly rewrite already-working code just to consume time.
- Do not make unrelated architectural migrations.
- Do not delete content or data to simplify the UI.
- Do not add fake activity, fake statistics, fake personalization or fake cloud sync.
- Do not claim a feature is complete if it is only a placeholder.
- If execution time is limited, finish and verify the highest-priority completed pass rather than leaving the project half-broken.
- Keep a concise internal change log while working.

## GitHub and deployment safety

For this task:
- Work only in the current AI Studio workspace.
- Do not sync to GitHub.
- Do not commit or push.
- Do not deploy to Cloudflare.
- Do not change repository permissions or deployment settings.
- Do not expose secrets or request API keys.

The owner will review the local preview and approve syncing/deployment separately.

---

# 14. Final report required

At the end, provide a precise report with:

1. Files created.
2. Files modified.
3. Files deleted and why.
4. Text converter behavior before and after.
5. Navigation behavior before and after.
6. Confirmation that the left drawer and its triggers were removed, or exact reason if any part remains.
7. Other working features improved.
8. Features deliberately left unimplemented.
9. Tests actually run and their actual results.
10. Build/typecheck/lint results, distinguishing what each command checks.
11. Browser/device testing actually performed, if any.
12. Known bugs and risks.
13. Confirmation that all six Spaces and existing content IDs/data remain intact.
14. Confirmation that no GitHub sync, commit, push or deployment occurred.

Do not write "everything is perfect" or "100% complete". Be honest and specific.

---

# FINAL DIRECTIVE

Make UVORA more usable, coherent, lively and distinctive. Fix the real text-editing problem. Make the navigation indicator physically follow the user's drag instead of jumping. Remove the messy left drawer and replace its useful destinations with a cleaner navigation experience. Improve the rest of the website through working interactions and meaningful design, not decorative mockups.

Inspect first. Implement in passes. Test. Fix. Retest. Preserve the existing project. Stop before GitHub sync or deployment.
