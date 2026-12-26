/**
 * The React half of the shared registry: catalog names bound to their shadcn
 * implementations, via `defineRegistry`.
 *
 * This exists so the name→implementation mapping is written ONCE. Before it, Nozio's
 * registry.tsx repeated the same 36-name list as the catalog, and Familiar was about to
 * become the third copy. A component added to the catalog without a binding here (or vice
 * versa) is a defect this package's build catches — consumers cannot drift individually.
 *
 * Actions are the deliberate exception to "written once": their DEFINITIONS are shared
 * (actions.ts — a spec must validate identically on every surface), but their HANDLERS are
 * what a surface IS. Familiar routes `answer` into its chat pipeline; Nozio routes it into
 * a page's data model. So this module is a factory: each surface supplies its handlers and
 * gets a registry bound to the one catalog.
 *
 * Import from "@bedda/workspace-catalog/react" in client code only; the root export stays
 * server-safe (the catalog is plain data + zod, no React).
 */
import { createElement, lazy, Suspense } from "react";
import { defineRegistry } from "@json-render/react";
import type { BaseComponentProps } from "@json-render/react";
import { shadcnComponents as impl } from "@json-render/shadcn";
import { catalog } from "./catalog.js";
import { Board } from "./board-react.js";
import { Table } from "./table-react.js";
import { DataTableDetail, DataTablePreview } from "./datatable-react.js";
import { PageHeader } from "./pageheader-react.js";
import type { ChartProps } from "./chart.js";
import type {
  AnswerParams,
  NavigateParams,
  CreatePageParams,
  UpdatePageParams,
  DeletePageParams,
} from "./actions.js";

/**
 * Chart pulls in the charting library (~100 KB compressed). Load it only when a chart is
 * actually drawn, so surfaces that never render one do not download it. The placeholder
 * has the chart's height so nothing jumps when it resolves.
 */
const LazyChart = lazy(() => import("./chart-react.js").then((m) => ({ default: m.Chart })));

function Chart(p: BaseComponentProps<ChartProps>) {
  const height = p.props.height ?? 200;
  return createElement(
    Suspense,
    {
      fallback: createElement("div", {
        style: { height },
        className: "w-full animate-pulse rounded-md border border-border bg-muted/40",
        "aria-hidden": true,
      }),
    },
    createElement(LazyChart, p),
  );
}

export interface SurfaceHandlers {
  /** Commit a decision. Familiar: send `[ask:<id>] <json>` through chat. Nozio: write page data. */
  answer: (params: AnswerParams) => void | Promise<void>;
  /** Go to an internal route. Wire to the surface's router. */
  navigate: (params: NavigateParams) => void | Promise<void>;
  /** Create a page/row in a database. Nozio: documents.create (+ updateProperties). */
  createPage: (params: CreatePageParams) => void | Promise<void>;
  /** Edit a page's title/properties, shallow-merged. Nozio: documents.update / updateProperties. */
  updatePage: (params: UpdatePageParams) => void | Promise<void>;
  /** Archive a page — recoverable, never a hard delete. Nozio: documents.archive. */
  deletePage: (params: DeletePageParams) => void | Promise<void>;
}

export function createRegistry(handlers: SurfaceHandlers) {
  return defineRegistry(catalog, {
    components: {
      PageHeader,
      Board,
      Card: impl.Card,
      Stack: impl.Stack,
      Grid: impl.Grid,
      Tabs: impl.Tabs,
      Separator: impl.Separator,
      Table,
      DataTablePreview,
      DataTableDetail,
      Chart,
      Heading: impl.Heading,
      Text: impl.Text,
      Badge: impl.Badge,
      Alert: impl.Alert,
      Progress: impl.Progress,
      Avatar: impl.Avatar,
      Image: impl.Image,
      Accordion: impl.Accordion,
      Spinner: impl.Spinner,
      Skeleton: impl.Skeleton,
      Input: impl.Input,
      Select: impl.Select,
      Checkbox: impl.Checkbox,
      Switch: impl.Switch,
      Textarea: impl.Textarea,
      Radio: impl.Radio,
      Slider: impl.Slider,
      Button: impl.Button,
      Link: impl.Link,
      Pagination: impl.Pagination,
      Collapsible: impl.Collapsible,
      Dialog: impl.Dialog,
      Drawer: impl.Drawer,
      Toggle: impl.Toggle,
      ToggleGroup: impl.ToggleGroup,
      ButtonGroup: impl.ButtonGroup,
      Carousel: impl.Carousel,
      Tooltip: impl.Tooltip,
      DropdownMenu: impl.DropdownMenu,
      Popover: impl.Popover,
    },
    actions: {
      answer: async (params) => {
        if (params) await handlers.answer(params as AnswerParams);
      },
      navigate: async (params) => {
        if (params) await handlers.navigate(params as NavigateParams);
      },
      createPage: async (params) => {
        if (params) await handlers.createPage(params as CreatePageParams);
      },
      updatePage: async (params) => {
        if (params) await handlers.updatePage(params as UpdatePageParams);
      },
      deletePage: async (params) => {
        if (params) await handlers.deletePage(params as DeletePageParams);
      },
    },
  });
}

/**
 * A registry for display-only surfaces (previews, exports) where no handler makes sense.
 * Interactions warn instead of throwing — a preview must not crash on a stray click.
 */
export const { registry: displayRegistry } = createRegistry({
  answer: (p) => console.warn("[workspace-catalog] answer ignored on display-only surface:", p.id),
  navigate: (p) => console.warn("[workspace-catalog] navigate ignored on display-only surface:", p.href),
  createPage: (p) => console.warn("[workspace-catalog] createPage ignored on display-only surface:", p.parent),
  updatePage: (p) => console.warn("[workspace-catalog] updatePage ignored on display-only surface:", p.id),
  deletePage: (p) => console.warn("[workspace-catalog] deletePage ignored on display-only surface:", p.id),
});
