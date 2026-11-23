// Run: node validate.mjs  -> prints success:true for a good spec and the list of allowed component names for a bad one.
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
console.log(JSON.stringify(catalog.validate(spec), null, 1).slice(0, 600));
const bad = structuredClone(spec); bad.elements.t.type = "Textt";
console.log(JSON.stringify(catalog.validate(bad)).slice(0, 400));
