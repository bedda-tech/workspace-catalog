# @bedda/workspace-catalog

![A page header, two cards and a progress bar rendered from one JSON spec](docs/render.png)

**What it is, in 30 seconds.** A [json-render](https://github.com/vercel-labs/json-render) catalog: 41 components
(layout, forms, table, board, chart, dialogs) that an AI model is allowed to put on screen, with a zod schema for each
one's props. A model writes a JSON spec; `catalog.validate(spec)` rejects any component or prop that is not in the
catalog; `@json-render/react` renders the spec with the shadcn implementations. One catalog, so a chat reply and a page
are the same artifact: [Nozio](https://github.com/bedda-tech/nozio) pages and Familiar's chat both render from this
package. Unknown component = visible validation error, never a silent drop.

## Install

Not on npm yet (planned name: `@bedda/workspace-catalog`). Install from GitHub; `dist/` is committed, so there is no
build step:

```sh
npm i github:bedda-tech/workspace-catalog @json-render/core @json-render/react @json-render/shadcn zod react react-dom
```

Tested against json-render **0.23.2** (and 0.19). Peers: `@json-render/core`, `react`, `shadcn` `^0.19 || ^0.23`,
`zod` `^4`, `react` 18 or 19.

## Example 1: validate a spec (no React, runs on a server)

[`examples/validate.mjs`](examples/validate.mjs): copy it into your project and run `node validate.mjs`.

```js
import { catalog } from "@bedda/workspace-catalog";

const spec = {
  root: "page",
  elements: {
    page: { type: "Stack", props: { direction: "vertical", gap: "md" }, children: ["head", "card"] },
    head: { type: "PageHeader", props: { title: "Release 0.4", subtitle: "Ships Friday", badgeText: "Draft", badgeVariant: "secondary" }, children: [] },
    card: { type: "Card", props: { title: "Checklist" }, children: ["t"] },
    t: { type: "Text", props: { text: "3 of 5 done" }, children: [] },
  },
};
console.log(catalog.validate(spec).success);          // true

spec.elements.t.type = "Textt";                        // a model's typo
console.log(catalog.validate(spec).success);          // false: "Textt" is not one of the allowed component names
```

Output of the real run: `success: true` for the first spec, then `{"success":false, ...}` with the list of allowed
component names for the second.

## Example 2: render it (what the screenshot above is)

[`examples/render.mjs`](examples/render.mjs) renders a spec to static HTML with `react-dom/server`, using the
display-only registry (`displayRegistry`; for a live surface use `createRegistry(handlers)` and see
[Surfaces](#surfaces-and-handlers)). The shadcn classes are built in JS at render time, so Tailwind needs an `@source`
for this package (see [below](#tailwind-consumers-add-an-source-for-this-package--shadcn)); `examples/styles.src.css`
has it, plus the shadcn color tokens.

```sh
npm i -D tailwindcss @tailwindcss/cli
cp node_modules/@bedda/workspace-catalog/examples/* .      # validate.mjs render.mjs styles.src.css
node render.mjs                                            # writes out.html
npx tailwindcss -i styles.src.css -o styles.css            # builds the CSS (re-run after render.mjs)
open out.html                                              # or xdg-open
```

`render.mjs` is the whole integration: `catalog.validate(spec)`, then
`<JSONUIProvider registry={displayRegistry}><Renderer spec={spec} registry={displayRegistry} /></JSONUIProvider>`.
The screenshot is `docs/render.png`, taken from that `out.html` in headless Chromium.

## Surfaces and handlers

Component definitions and the five shared actions (`answer`, `navigate`, `createPage`, `updatePage`, `deletePage`) are
defined once here. What an action *does* is what a surface is, so `createRegistry({ answer, navigate, createPage,
updatePage, deletePage })` from `@bedda/workspace-catalog/react` takes each surface's handlers and returns a registry
bound to the one catalog. Import `/react` in client code only; the root export is server-safe (plain data + zod).

## Consumers

| surface | repo | how |
|---|---|---|
| Nozio app pages | `bedda-tech/nozio` | `src/app/json-render/catalog.ts` re-exports this |
| Familiar chat | `bedda-tech/familiar` | dashboard renders chat blocks through it |

Context: the generative-workspace note "Converge on the spec, not the apps": a chat block and a page are the same
artifact at two lifetimes, so "promote to page" is a database write, not a translation layer. Both consumers are on
zod 4 by design; the version split is what previously forced an `as any` cast in Nozio that disabled all prop-schema
checking.

Component names: `import { COMPONENT_NAMES } from "@bedda/workspace-catalog"`.

License: MIT.

## dist/ is committed

`dist/` is checked in and must be rebuilt (`npm run build`) in the same commit as any `src/`
change. Committed output is what makes this installable as a git dep with no prepare-time
toolchain — a deliberate trade against drift, checked by `npm test`.

## `catalog.validate()` checks prop schemas too

`catalog.validate(spec)` (from `@json-render/core`'s `defineCatalog`) checks spec structure
and that every element's `type` names a real component — as of 0.6.0 it *also* runs each
component's own prop schema (`catalog.data.components[type].props`) against the props an
element was actually given, patched onto the catalog instance in `src/catalog.ts`. Before
that, a spec like `Table {columns:[{key,label}]}` against a `columns: z.array(z.string())`
schema passed validation and only failed at render (React #31), taking the whole tree down —
call sites did not need to change, since the fix lives inside the one `catalog.validate()`
call every consumer already makes. `$`-prefixed bound values (`{"$state": "/path"}`, etc.)
are deferred and skipped — they can't be type-checked until resolved at render time.

## Tailwind consumers: add an `@source` for this package + shadcn

The shadcn component defs in this catalog build their classes in JS at render time (not in
any file Tailwind's default content scan will parse), so **every Tailwind consumer must add
an explicit `@source`** for this package's dist output and for `@json-render/shadcn`'s dist,
or those classes never get generated and components render completely unstyled with no
error. Example (Tailwind v4 CSS-first config):

```css
@source "../node_modules/@bedda/workspace-catalog/dist/**/*.{js,mjs}";
@source "../node_modules/@json-render/shadcn/dist/**/*.{js,mjs}";
```

This produced silently unstyled output in the workspace repo for an unknown length of time
before being traced back to a missing `@source` — check this first if a fresh consumer's
catalog components render with no classes applied.

## Rules

1. **The catalog is the allowlist.** Unknown component → visible validation failure, never a
   silent drop.
2. **Curate, don't dump.** 41 deliberate components beat 200 primitives.
3. **Actions are shared or they don't exist.** An action only one surface understands breaks
   the promotion path. Familiar's ask semantics (auditable answers, single-use cards,
   retraction, free-text notes) land here next.
