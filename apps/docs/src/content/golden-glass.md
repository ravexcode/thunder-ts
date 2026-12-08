# Golden Glass UI

Golden Glass is the ThunderTS design system: frosted glass panels over a black canvas lit by gold and ember light. It lives in `packages/ui` and is shared by the web app and these docs. The web app shows every component at `/ui`.

## Use it in an app

```css
/* src/app.css */
@import "tailwindcss";
@import "@thunderts/ui/theme.css";

/* Let Tailwind see the classes inside the UI package. */
@source "../../../packages/ui/src";
```

```tsx
import { Backdrop, Button, Card } from "@thunderts/ui";
```

Put `<Backdrop />` once in your layout. It is the lit canvas that the glass blurs.

## Tokens

| Token | Use |
| --- | --- |
| `gold-50` … `gold-950` | Accents, glows, highlights |
| `ember-400`, `ember-500` | The warm edge of the light |
| `ink-50` … `ink-950` | Text and surfaces. `ink-950` is the canvas |
| `font-sans` | Poppins |
| `font-mono` | JetBrains Mono |
| `rounded-[var(--radius-glass)]` | The glass corner radius |
| `shadow-glow`, `shadow-glass` | Gold glow, glass depth |

## Utilities

| Class | Effect |
| --- | --- |
| `glass` | Frosted panel: blur, translucent fill, hairline border, top highlight |
| `glass-subtle` | Lighter glass for chips, nav bars and icon buttons |
| `text-silver` | White headline text that fades downward |
| `text-gold-gradient` | Gold-to-ember headline text |
| `text-watermark` | Giant outlined text that fades out |

## Components

| Component | Notes |
| --- | --- |
| `Backdrop` | The lit canvas. `intensity` from 0 to 1 |
| `Watermark` | Outlined word for the page footer |
| `Card`, `CardTitle`, `CardText` | Glass panel. `glow` adds a gold edge |
| `Button` | `primary`, `light`, `glass`, `ghost`, `danger`; `sm`, `md`, `lg`; `loading`. Renders a link when given `href` |
| `IconButton` | Square glass button. Needs `label` |
| `Input` | Dark pill input, with an optional `label` |
| `Badge` | `glass`, `gold`, `success`, `danger` |
| `Alert` | `gold` or `danger`. Danger alerts use `role="alert"` |
| `Spinner` | Loading indicator with a label |
| `cx` | Joins class names and skips falsy values |

```tsx
<Card class="max-w-xl text-center">
  <h2 class="text-2xl font-medium text-white">Join the beta</h2>
  <div class="mt-6 flex gap-2">
    <Input placeholder="Enter email" aria-label="Email" />
    <Button variant="light">Join</Button>
  </div>
</Card>
```

## Re-theme

Change the `gold`, `ember` and `ink` values in `packages/ui/src/theme.css`. Every component reads them. Motion respects `prefers-reduced-motion`.
