import { z } from "zod";

// A workflow is just a tree of steps. Each step has an id, a type, params
// specific to that type, and (for condition/loop) child step arrays.
// This schema is the single source of truth for what the no-code builder
// is allowed to produce, and what the executor knows how to run.

const baseStep = {
  id: z.string(),
  name: z.string().optional(),
};

export const stepSchema = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({ ...baseStep, type: z.literal("navigate"), params: z.object({
      url: z.string().url(),
      waitUntil: z.enum(["load", "domcontentloaded", "networkidle"]).default("load"),
    }) }),

    z.object({ ...baseStep, type: z.literal("click"), params: z.object({
      selector: z.string(),
      timeoutMs: z.number().default(15000),
    }) }),

    z.object({ ...baseStep, type: z.literal("type"), params: z.object({
      selector: z.string(),
      text: z.string(),
      delayMs: z.number().default(20),
    }) }),

    z.object({ ...baseStep, type: z.literal("selectOption"), params: z.object({
      selector: z.string(),
      value: z.string(),
    }) }),

    z.object({ ...baseStep, type: z.literal("waitForSelector"), params: z.object({
      selector: z.string(),
      timeoutMs: z.number().default(15000),
    }) }),

    z.object({ ...baseStep, type: z.literal("wait"), params: z.object({
      ms: z.number().min(0).max(120000),
    }) }),

    z.object({ ...baseStep, type: z.literal("extract"), params: z.object({
      selector: z.string(),
      // if multiple:true, extracts one entry per element matching selector
      multiple: z.boolean().default(false),
      attribute: z.string().optional(), // e.g. "href"; omitted = text content
      resultKey: z.string(), // key this gets stored under in the run result
    }) }),

    z.object({ ...baseStep, type: z.literal("screenshot"), params: z.object({
      fullPage: z.boolean().default(true),
    }) }),

    z.object({ ...baseStep, type: z.literal("download"), params: z.object({
      // selector to click that triggers the browser download
      selector: z.string(),
      timeoutMs: z.number().default(30000),
    }) }),

    z.object({ ...baseStep, type: z.literal("submitForm"), params: z.object({
      fields: z.array(z.object({ selector: z.string(), value: z.string() })),
      submitSelector: z.string(),
    }) }),

    z.object({ ...baseStep, type: z.literal("condition"), params: z.object({
      selector: z.string(),
      exists: z.boolean().default(true), // true = branch runs if selector exists
    }), children: z.array(z.any()).default([]), elseChildren: z.array(z.any()).default([]) }),

    z.object({ ...baseStep, type: z.literal("loop"), params: z.object({
      mode: z.enum(["count", "forEachSelector"]),
      count: z.number().optional(),
      selector: z.string().optional(),
      maxIterations: z.number().default(50),
    }), children: z.array(z.any()).default([]) }),
  ])
);

export const workflowStepsSchema = z.array(stepSchema);

export function validateSteps(steps) {
  return workflowStepsSchema.parse(steps);
}

export const STEP_CATALOG = [
  { type: "navigate", label: "Go to URL", category: "browser" },
  { type: "click", label: "Click element", category: "browser" },
  { type: "type", label: "Type text", category: "browser" },
  { type: "selectOption", label: "Select dropdown option", category: "browser" },
  { type: "waitForSelector", label: "Wait for element", category: "browser" },
  { type: "wait", label: "Wait (delay)", category: "browser" },
  { type: "submitForm", label: "Fill & submit form", category: "browser" },
  { type: "extract", label: "Extract / scrape data", category: "data" },
  { type: "screenshot", label: "Take screenshot", category: "data" },
  { type: "download", label: "Download file", category: "data" },
  { type: "condition", label: "If / else", category: "logic" },
  { type: "loop", label: "Repeat / for each", category: "logic" },
];
