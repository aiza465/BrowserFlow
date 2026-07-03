import fs from "fs";
import path from "path";

/**
 * Interprets a workflow's step tree against a Playwright `page`.
 * Never evals user input as code — every step is a fixed, whitelisted
 * operation with typed params, which is what keeps this "no-code" safe.
 */
export class Executor {
  constructor({ page, runId, storageDir, onLog }) {
    this.page = page;
    this.runId = runId;
    this.storageDir = storageDir;
    this.onLog = onLog || (() => {});
    this.result = {}; // populated by `extract` steps
    this.artifacts = []; // { type, filename, path }
  }

  log(level, message, extra = {}) {
    this.onLog({ level, message, at: new Date().toISOString(), ...extra });
  }

  async run(steps) {
    await this.runSteps(steps);
    return { result: this.result, artifacts: this.artifacts };
  }

  async runSteps(steps) {
    for (const step of steps) {
      await this.runStep(step);
    }
  }

  async runStep(step) {
    const label = step.name || step.type;
    this.log("info", `▶ ${label}`, { stepId: step.id, type: step.type });
    try {
      await this.handlers[step.type](step);
      this.log("success", `✓ ${label}`, { stepId: step.id });
    } catch (err) {
      this.log("error", `✗ ${label}: ${err.message}`, { stepId: step.id });
      throw err;
    }
  }

  get handlers() {
    return {
      navigate: async (s) => {
        await this.page.goto(s.params.url, { waitUntil: s.params.waitUntil });
      },

      click: async (s) => {
        await this.page.click(s.params.selector, { timeout: s.params.timeoutMs });
      },

      type: async (s) => {
        await this.page.fill(s.params.selector, ""); // clear first
        await this.page.type(s.params.selector, s.params.text, { delay: s.params.delayMs });
      },

      selectOption: async (s) => {
        await this.page.selectOption(s.params.selector, s.params.value);
      },

      waitForSelector: async (s) => {
        await this.page.waitForSelector(s.params.selector, { timeout: s.params.timeoutMs });
      },

      wait: async (s) => {
        await this.page.waitForTimeout(s.params.ms);
      },

      submitForm: async (s) => {
        for (const f of s.params.fields) {
          await this.page.fill(f.selector, f.value);
        }
        await this.page.click(s.params.submitSelector);
      },

      extract: async (s) => {
        const { selector, multiple, attribute, resultKey } = s.params;
        const grab = async (el) =>
          attribute ? await el.getAttribute(attribute) : (await el.textContent())?.trim();

        if (multiple) {
          const elements = await this.page.$$(selector);
          this.result[resultKey] = await Promise.all(elements.map(grab));
        } else {
          const el = await this.page.$(selector);
          this.result[resultKey] = el ? await grab(el) : null;
        }
      },

      screenshot: async (s) => {
        const filename = `screenshot-${this.artifacts.length + 1}-${Date.now()}.png`;
        const dir = path.join(this.storageDir, this.runId);
        fs.mkdirSync(dir, { recursive: true });
        const filePath = path.join(dir, filename);
        await this.page.screenshot({ path: filePath, fullPage: s.params.fullPage });
        this.artifacts.push({ type: "screenshot", filename, path: filePath });
      },

      download: async (s) => {
        const dir = path.join(this.storageDir, this.runId);
        fs.mkdirSync(dir, { recursive: true });
        const [download] = await Promise.all([
          this.page.waitForEvent("download", { timeout: s.params.timeoutMs }),
          this.page.click(s.params.selector),
        ]);
        const filename = download.suggestedFilename();
        const filePath = path.join(dir, filename);
        await download.saveAs(filePath);
        this.artifacts.push({ type: "download", filename, path: filePath });
      },

      condition: async (s) => {
        const el = await this.page.$(s.params.selector);
        const matched = s.params.exists ? !!el : !el;
        await this.runSteps(matched ? step_children(s) : s.elseChildren || []);
      },

      loop: async (s) => {
        if (s.params.mode === "count") {
          const n = Math.min(s.params.count ?? 0, s.params.maxIterations);
          for (let i = 0; i < n; i++) {
            this.log("info", `loop iteration ${i + 1}/${n}`);
            await this.runSteps(s.children);
          }
        } else if (s.params.mode === "forEachSelector") {
          const count = await this.page.locator(s.params.selector).count();
          const n = Math.min(count, s.params.maxIterations);
          for (let i = 0; i < n; i++) {
            this.log("info", `loop over element ${i + 1}/${n}`);
            await this.runSteps(s.children);
          }
        }
      },
    };
  }
}

function step_children(s) {
  return s.children || [];
}
