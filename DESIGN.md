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
