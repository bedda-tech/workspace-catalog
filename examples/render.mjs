// Run: node render.mjs  -> writes out.html (needs styles.css, see README). Copy this file to your project root.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { writeFileSync } from "node:fs";
import { JSONUIProvider, Renderer } from "@json-render/react";
import { catalog } from "@bedda/workspace-catalog";
import { displayRegistry } from "@bedda/workspace-catalog/react";

const spec = {
  root: "page",
  elements: {
    page: { type: "Stack", props: { direction: "vertical", gap: "md" }, children: ["head", "grid"] },
    head: { type: "PageHeader", props: { title: "Release 0.4", subtitle: "Ships Friday", badgeText: "Draft", badgeVariant: "secondary" }, children: [] },
    grid: { type: "Grid", props: { columns: 2, gap: "md" }, children: ["c1", "c2"] },
    c1: { type: "Card", props: { title: "Checklist" }, children: ["t1", "p"] },
    t1: { type: "Text", props: { text: "3 of 5 done" }, children: [] },
    p: { type: "Progress", props: { value: 60 }, children: [] },
    c2: { type: "Card", props: { title: "Owner" }, children: ["b"] },
    b: { type: "Badge", props: { text: "Priya Shah", variant: "outline" }, children: [] },
  },
};
const ok = catalog.validate(spec);
if (!ok.success) throw new Error("spec invalid: " + ok.error.message.slice(0, 300));
const html = renderToStaticMarkup(
  h(JSONUIProvider, { registry: displayRegistry }, h(Renderer, { spec, registry: displayRegistry })),
);
writeFileSync("out.html", `<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body><div class="p-6 max-w-xl">${html}</div></body></html>`);
console.log("rendered", html.length, "bytes");
