# Doctor Booking CRM design system

This document is the source of truth for all visual decisions. Implement values as CSS custom properties and expose them through Tailwind theme tokens. Use only the values and component patterns below; update this document before introducing another visual value.

## Visual direction

Calm, human and clinical without feeling cold. The supplied references combine compact metric tiles, generous but information-rich rounded cards, clear black headings, slim navigation, patient lists with avatars, and structured day/week calendar grids. Take inspiration from their hierarchy and layout rather than copying a particular product. Adapt the blue, yellow and purple examples to the approved teal, black and neutral palette below. A softly rounded teal card with a small uppercase, letter-spaced heading and list rows containing a checkbox, name, muted subtitle and circular avatar aligned right remains the signature patient-list pattern.

The phase-one preview should show a compact summary, upcoming appointments and a readable weekly schedule sample in an asymmetric card layout. Calendar events use pale teal or approved status-soft fills with black text. Patient information uses an avatar, primary name and muted supporting details; later phases may use a detail panel beside lists on larger screens and a stacked or modal view on mobile. A horizontal top bar and a quiet sidebar frame the content without competing with it. Do not imply that preview controls are connected to actual workflows.

## Color tokens

All foreground/background pairs must meet WCAG AA (4.5:1 for normal text and 3:1 for large text and UI boundaries). Primary teal is never paired with white text. Disabled controls are exempt from contrast requirements but must remain legible.

| Token | Value | Usage |
| --- | --- | --- |
| primary | #5CA7A7 | Primary buttons, highlights, feature card |
| primary-hover | #4B9292 | Hover on primary |
| primary-soft | #E6F2F1 | Selected backgrounds, pale surfaces |
| secondary / ink | #000000 | Primary text, button text on teal |
| white | #FFFFFF | Surface, text on dark surfaces |
| canvas | #F5F7F6 | Page background |
| gray-50 | #F8FAF9 | Subtle backgrounds |
| gray-100 | #EDF1EF | Dividers, muted chips |
| gray-200 | #D6DFDC | Input and card outlines |
| gray-500 | #52615E | Secondary text on light backgrounds |
| gray-700 | #263532 | Navigation and high-contrast muted text |
| success | #176B4D | Success text/icons |
| success-soft | #E2F3EA | Success background |
| warning | #805300 | Warning text/icons |
| warning-soft | #FFF1CE | Warning background |
| error | #A32929 | Error text/icons |
| error-soft | #FCE9E7 | Error background |
| info | #245D80 | Info text/icons |
| info-soft | #E6F2F9 | Info background |
| focus | #064F52 | Focus outline |

## Typography

Inter only, loaded with `next/font`. Weights: regular 400, medium 500, semibold 600, bold 700. Type scale (size / line-height): xs 12/16px, sm 14/20px, base 16/24px, lg 18/28px, xl 20/28px, 2xl 24/32px, 3xl 30/36px, 4xl 36/44px. Eyebrows use xs semibold uppercase with 0.12em tracking. Normal body text uses base/regular. Card titles use lg/semibold; page titles use 3xl/bold.

## Geometry and layout

Spacing uses a 4px base: 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 and 80px. Border radius: sm 8px, md 12px, lg 16px, xl 24px, full 9999px. Shadows: card `0 8px 24px rgba(0,0,0,0.06)` and overlay `0 20px 48px rgba(0,0,0,0.16)`. One-pixel borders use gray-200. Breakpoints: sm 640px, md 768px, lg 1024px, xl 1280px. Desktop sidebar 256px; top bar 72px. Minimum touch target 44px. Responsive padding is 16px on small screens and 32px at lg.

## Components and states

All controls require an accessible label, visible 2px focus outline with 2px offset, and keyboard operation. Hover changes surface or border; disabled controls use 0.5 opacity and `not-allowed`; loading controls keep their label and show an accessible busy indicator. Empty and error states include a concise description and an appropriate recovery action where available.

- **Button:** 44px minimum height, 16px horizontal padding, md radius, sm semibold. Primary is teal with black text; secondary is white with gray-200 border; ghost is transparent; danger uses error-soft with error text. Hover uses primary-hover or gray-100 as applicable. Focus, disabled, and loading follow the common rules.
- **Input / select:** 44px minimum height, white surface, gray-200 border, md radius, 12px horizontal padding; label sm medium above. Hover border gray-500; focus uses the shared ring; errors use error border and text and `aria-describedby`; disabled uses gray-100. Required and invalid states are explicit.
- **Checkbox:** 20px square, sm radius, gray-500 outline; checked teal with black check. Focus ring and disabled rules apply. Labels remain clickable.
- **Avatar:** circular, 40px default, 32px small, 48px large. Use primary-soft and ink initials; images need meaningful alt text or empty alt when decorative.
- **List row:** 16px vertical gap; 12px internal gap; checkbox at left, name sm semibold and subtitle xs gray-700, avatar at right. Teal-card rows use black / gray-700 for contrast. Hover uses primary-soft or a subtle gray surface. Empty rows show empty state; loading uses gray-100 placeholders.
- **Card:** white or primary surface, xl radius, 24px padding, optional card shadow. Title and actions align across the top. Error and empty states use the shared patterns.
- **Table:** white card surface, 12px/16px cell padding, left aligned text, xs uppercase column headings, gray-100 dividers, gray-50 hover. Keep semantic table markup and enable horizontal scroll on small screens. Include loading, empty and error rows.
- **Badge:** full radius, 4px vertical and 8px horizontal padding, xs semibold; use the matching status color and soft background, with a text label rather than color alone.
- **Modal:** white surface, xl radius, 24px padding, overlay shadow on a black translucent backdrop. Include labeled title, close control, focus trap, Escape close and focus restoration. Stack actions on small screens.
- **Toast:** white or status-soft surface, md radius and card shadow, status text and dismiss control. Announce success/info with polite live region and errors assertively.
- **Calendar:** 7-column semantic grid with 44px day targets; selected day primary with black text, today outlined, unavailable disabled. Provide labeled previous/next controls and keyboard navigation.
- **Schedule preview:** an accessible day-by-day list with a responsive five-column layout at large widths; event cards have md radius, 12px padding and primary-soft or gray-50 surfaces. Times use xs semibold and names use sm semibold. Show days without bookings explicitly. In later phases, interactive day, week and month views include keyboard-accessible controls and retain the same visual treatment.
- **Slot picker:** 44px outlined pill buttons in a responsive grid; selected primary with black text; unavailable disabled and labeled. Provide loading, no-slots and error/retry states.
- **Sidebar:** desktop 256px white surface, gray-100 separator, 12px rounded navigation links. Active links use primary-soft and black. Mobile uses a dismissible navigation drawer and a visible menu button. Mark current page.
- **Top bar:** 72px white surface with separator, page title, optional search and profile avatar; collapse optional content on mobile. Focus, disabled and loading use shared states.

## Accessibility and behavior

Use semantic landmarks, headings, native inputs and buttons, visible keyboard focus, proper names, live regions, and associated error messages. Respect reduced motion. Never rely on color alone. Text over teal must be black (including buttons). Verify contrast for every new pairing. Mock data is fictional, with no real medical information. Responsive layouts must work at 320px and above without page-level horizontal overflow.

## Patient portal

- Follow the horizontal navigation and clinician photography in reference 2. Use a full-width white 80px header with the teal cross mark, tightly set 24px semibold Careline wordmark, centered text links, notifications and a circular account control. Current page uses a primary-soft pill and ink. Below lg use a modal navigation drawer. Constrain the interior to 1280px, with 16 / 24 / 40px gutters. Use 20–24px gaps between surfaces and 32–40px between major sections. Collapse the 1.85fr / 1fr dashboard to one column below lg. Use a 3-column catalogue (two at md, one on phones), 512px form, 800px reading and 960px booking widths. Stack actions and allow labels to wrap on narrow screens.
- Use Inter 36/44 semibold on the welcome and clinician headings (30/36 or 24/32 on phones), 20/28 semibold for panels and 14/20 medium for controls. Heading tracking −0.04em, panel titles −0.025em, eyebrows 0.12em, default normal. Use line icons at 16, 18, 20 or 24px, 32–40px for identity marks. Use 1.75 stroke weight. Keep each actionable area at least 44px. Use ink on white, gray-500 for secondary copy, focus for underlined links and teal accents.
- Use white panels with a gray-100 hairline and 24px radius, no elevation except popovers. Patient panel padding is 16, 24 or 32px. Use ink pills with white text for the main action and neutral outlined or white pills for related actions. On hover use gray-700 and gray-100 respectively. Standard primary actions keep black on primary. Field boundaries use gray-500 for contrast. Chips, tabs and selectable cards use a focus-colored outline and primary-soft fill on selection. Inactive surfaces use white with a neutral outline. Progress uses primary or focus on gray-100, 8px high with round ends. Status pills may include a 8px dot in the text color. Icons on soft square tiles use the status pairs or focus on primary-soft. Text links use an arrow, underline on hover. Use 150ms color transitions and disable motion on request.
- The next appointment panel uses a mint wash from #E1F3F0 to #B7E1DD, paired with ink and gray-700. Place the isolated, waist-up clinician portrait on the right over large translucent concentric circles in white and primary, clipped at the panel edge. Keep the text clear. On small screens the portrait becomes a circular thumbnail. Other clinician photos use the same assets, framed by soft teal, info, warning or gray, at 48, 64, 80, 112 or 160px. Decorative portraits have empty alternatives. Progress, comparison, appointment and invoice rows use 12–20px vertical padding, 12–16px gaps and gray-100 dividers. Details use muted labels above dark values.
- The overview calendar uses round days, an ink disc for today, a focus-colored dot for bookings and a white dot on ink. Selecting a date opens the day's agenda. Use seven equal columns, targets 44px tall, fluid width down to 32px when constrained. Calendar arrows and icon-only actions are round with gray-100 hover. Weekday labels use xs medium. Show blocked time slots struck through. Booking steps use numbered circles, a line and text, with ink for the active step. Dialogs use a 40% ink backdrop. Position status messages below the header or in the form. Printed invoices show the document alone.
- Additional sizing tokens include 28, 36, 44, 56 and 112px on the 4px grid. Use the existing radii, spacing, palette and typography everywhere else. Use dimensionless percentages for fluid sizing, photo cropping and decorative geometry. In compact mode use 64px for the top bar. All patient flows must retain keyboard access, visible focus, readable error and empty states, and a clear way back.
- Comparison tables scroll horizontally inside the dialog. Keep the white row header column pinned at the left, at least 80px wide on phones and 112px at sm. Value columns have a minimum width of 112px on phones and 160px at sm. Use normal word wrapping with xs text and 8px horizontal padding on phones, sm text and 12px padding at sm. Keep focus visible when scrolling.

## Doctor workspace

- Use the same canvas, portal gutters, Inter scale, navigation, buttons, panels and fields as the patient portal. The default view is the working queue. Keep unrelated metrics out of the way. The large page title sits beside a quiet date link. Put the primary add action opposite. The desktop queue and the focused patient occupy columns in a 1.55 to 1 ratio with a 24px gap. Below lg, show the queue at full width and open patient details in a dialog. Keep active consultations visible above the queue on phones.
- Navigation uses line icons with labels, a primary-soft current pill and a doctor photo at the end. Within panels, use text tabs with a 2px ink underline, muted inactive text, count chips in gray-100 or primary-soft and a 44px search toggle. Collapse controls or let them wrap on small screens. Time, count and position use tabular numerals.
- Waiting rows use a 44px grip target, 48px circular patient photos (40px on phones), medium or semibold names, a muted subtitle, clock and visit time, and a round overflow action. Selected rows have a primary-soft background, 16px radius and a 1px primary outline. Use subtle gray separators between unselected rows. Emphasize the first position with a small dot and text on a white pill. Use a muted grip hint below the list. Clickable rows show a gray-50 hover. For drag, lift the row on white with the overlay shadow and a focus outline. Reflow the other rows over 150ms. Show an ink toast with white text, Undo and a dismiss control. Also support keyboard sorting, explicit move actions, spoken positions and reduced motion.
- The active patient card uses the approved mint gradient, an uppercase tracked label with a small halo dot, a linked 64–80px photo with a 4px white ring, a 24–30px heading, and a decorative fan of fine teal curves at the upper right. Keep it clear of text. Place visit details on an inset white rounded surface. Use small line icons, muted labels, gray-100 separators, 12–20px gaps and a full-width black action. Progress is a white panel with a count, a segmented 8px strip and text summary. Use primary for completed segments and gray-100 for the remainder.
- Reuse the month calendar with an adjacent agenda, compact lists for cases, history and follow-ups, and the native modal for actions. Use pill choices for multi-selection and textareas with the field treatment and 112px minimum height. The same status labels and soft fills apply across views. Waiting uses teal, scheduled uses info, in consultation uses ink, completed uses success and cancelled uses error. Disable actions that would conflict with an active consultation. No change to the waiting order changes a scheduled time.

## Administration and staff

- Keep the same full-width white Careline header, icon navigation, account menu, mobile drawer, 1280px portal, Inter hierarchy, section spacing and ink action pills. Keep the clinic overview focused on bookings. Use one row of compact, equal metric cards, 12–16px gaps, 16–20px padding, muted labels, thin line icons and 24–30px semibold tabular amounts. Lead with a mint appointment card and the decorative curve motif. Wrap to two columns on phones. Use clickable metrics to access the related lists.
- Use a single white calendar with 24px corners. Keep previous, next and Today near the visible date range. The segmented Day, Week and Month selector uses a gray-100 track, 4px inset and white current pill. Use native select controls with 44px targets, neutral outlines and pill corners for compact filters. Use a white sticky time gutter and a ruled gray-100 grid. Day columns identify clinicians with circular portraits. Week columns show compact weekday and date labels, today in an ink circle. Group more than one event in a cell with a count action to expose the remaining visits. Allow horizontal scrolling inside the calendar only. Use at least 64px for times, 144px per week column, 180px per doctor, 128px per month day and 80px per time row. A small screen can start in day view. Keep date navigation, filtering and the booking action in reach.
- Use softly tinted appointment tiles, 12px corners, a 4px identity stripe, sm or xs semibold names and xs time and clinician details. Use primary-soft with focus, info-soft with info, warning-soft with warning, success-soft with success, and gray-100 with gray-700. Pair the stripe with text. Use small circular portraits where space permits. Preserve a 44px target for opening or dragging. Show a plus on empty slot hover or focus. Drag a lifted copy with overlay shadow, fade its source to half opacity and show a focus outline over the mint target or an error outline on error-soft over a blocked slot. Provide a non-drag editor, a spoken result and a dismissible Undo notice. Honor reduced motion.
- Reuse patient and doctor panels, avatars, table rows, underlined tabs, status badges, fields, form errors and native dialogs. Use a compact action at the end of each row and stack secondary fields on mobile. Use a white print surface for invoices, hide navigation and controls when printing. Include loading, access denied, empty and recoverable error states. Use only existing tokens plus the additional 128, 144 and 180px column sizes on the 4px grid.

### Patient and doctor profiles

- Directory rows open the matching profile on click and show a pointer with a gray-50 hover. Keep a keyboard-accessible View action on the right next to Edit. Use the existing pill and text action styles. The contact or appointment controls inside the row keep their own actions.
- Open a wide white dialog over the directory to retain filters and scroll position. Use a compact mint gradient identity panel with a circular patient or clinician portrait, 24px semibold name, muted ID or specialty and wrapping contact details. Place key totals below the name in two or four columns, with 24px tabular numbers aligned below wrapping xs labels. Use existing underlined desk tabs with wrapping labels. Keep the profile content scrollable in the dialog.
- Use two columns of flat white outlined panels for summaries, one column below md. Use 16px padding and gaps, rounded-lg corners, 18px line icons, semibold sm headings, muted secondary lines and 44px text actions. Include explicit empty states. List visits, bookings, conditions and reports using the shared rows, dividers, badges and report preview. Use date ranges for leave and explicit times for blocked slots.

### Attendance and transfers

- In day view, use a 44px calendar header action with a portrait, name and xs attendance label. Show unavailable leave slots as centered xs text on warning-soft. Keep the annual chart at least 672px wide inside its scroll area.

- Show annual attendance as a white outlined profile panel with a 16px inset. Align the title with compact previous and next year controls and a dark Mark attendance button. Use sm semibold numbers, muted xs labels, and a Monday-first seven-row grid with xs month and weekday guides. Each week is a fluid column with a 12px minimum, 4px gaps, square cells and 4px radius. Scroll only the grid on narrow screens. Use primary-hover for present, warning with a white dash for leave, diagonal half fills for morning and afternoon leave, gray-100 for off days and gray-200 for unmarked days. Use an ink outline for the selected date. Show a legend, selected date and status in text, separate planned leave, and a date input with full-size controls as the equivalent to selecting a small chart mark. Support arrow navigation, visible focus, date labels and keyboard activation.
- Use the shared dialog, date fields and pill choices for full days and morning or afternoon half days. Put today's status and a 44px Mark action in the directory. In the doctor form reuse grouped checkboxes for services. Place the care owner and Transfer patient action beside one another in a wrapping row on the patient profile. Use the standard modal, doctor portrait, selects, checked visit list, a muted explanation of unchanged visits and explicit confirmation. Reuse existing empty, busy and error states.

### Medical records

- Use the same circular patient photo or initials beside the name and muted patient ID throughout the picker, record list and details. Use a searchable field with a 16–20px search icon or a selected avatar, an end chevron and 8–12px gaps. Open a white, md-radius list with the overlay shadow, 4px inset, 256px maximum height, 8px row padding and sm corners. Highlight the active row in primary-soft and show a check for the selected patient. Support keyboard navigation, empty search results and accessible validation.
- Keep the add form in the standard white dialog. Use a compact 80px minimum notes area. Put a full-width gray-50 drop target below it with a dashed gray-500 border, md corners, 16px padding and a 40px soft teal upload tile. Use focus-colored action text, xs muted file limits and an ink-on-primary-soft drag state with focus outline. Offer the file browser and a visible focus ring. Show reports with a type icon on a 40px soft tile, sm medium filename, xs secondary size, and 44px remove, preview or download actions. Use a paperclip and count for attached files in the table. Show images and PDFs on a neutral surface in the wide dialog with a 60vh preview and a download fallback. Announce validation, loading and retrieval failures. Use existing tokens for spacing, control states and mobile wrapping.
