// Run: node validate.mjs  -> prints true, false, true (a good spec passes; a misspelled component is rejected).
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
console.log(catalog.validate(spec).success); // true
const bad = structuredClone(spec);
bad.elements.t.type = "Textt"; // a model's typo
const r = catalog.validate(bad);
console.log(r.success); // false
console.log(r.error.message.includes('"Textt"') || r.error.message.includes("PageHeader")); // true: the error lists the allowed names
