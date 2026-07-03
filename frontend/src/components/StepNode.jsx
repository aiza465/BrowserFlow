import React, { useState } from "react";

const TYPE_LABELS = {
  navigate: "🌐 Go to URL",
  click: "🖱️ Click",
  type: "⌨️ Type text",
  selectOption: "🔽 Select option",
  waitForSelector: "⏳ Wait for element",
  wait: "⏱️ Wait (delay)",
  submitForm: "📝 Fill & submit form",
  extract: "🔍 Extract data",
  screenshot: "📸 Screenshot",
  download: "⬇️ Download file",
  condition: "🔀 If / else",
  loop: "🔁 Repeat / for each",
};

function newId() {
  return Math.random().toString(36).slice(2, 10);
}

export function newStep(type) {
  const base = { id: newId(), type, name: "" };
  switch (type) {
    case "navigate": return { ...base, params: { url: "https://", waitUntil: "load" } };
    case "click": return { ...base, params: { selector: "", timeoutMs: 15000 } };
    case "type": return { ...base, params: { selector: "", text: "", delayMs: 20 } };
    case "selectOption": return { ...base, params: { selector: "", value: "" } };
    case "waitForSelector": return { ...base, params: { selector: "", timeoutMs: 15000 } };
    case "wait": return { ...base, params: { ms: 1000 } };
    case "submitForm": return { ...base, params: { fields: [{ selector: "", value: "" }], submitSelector: "" } };
    case "extract": return { ...base, params: { selector: "", multiple: false, attribute: "", resultKey: "" } };
    case "screenshot": return { ...base, params: { fullPage: true } };
    case "download": return { ...base, params: { selector: "", timeoutMs: 30000 } };
    case "condition": return { ...base, params: { selector: "", exists: true }, children: [], elseChildren: [] };
    case "loop": return { ...base, params: { mode: "count", count: 3, maxIterations: 50 }, children: [] };
    default: return base;
  }
}

function ParamsForm({ step, onChange }) {
  const set = (patch) => onChange({ ...step, params: { ...step.params, ...patch } });
  const p = step.params;

  switch (step.type) {
    case "navigate":
      return (
        <>
          <Field label="URL"><input value={p.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://example.com" /></Field>
          <Field label="Wait until">
            <select value={p.waitUntil} onChange={(e) => set({ waitUntil: e.target.value })}>
              <option value="load">Page loaded</option>
              <option value="domcontentloaded">DOM ready</option>
              <option value="networkidle">Network idle</option>
            </select>
          </Field>
        </>
      );
    case "click":
      return (
        <>
          <Field label="Selector"><input value={p.selector} onChange={(e) => set({ selector: e.target.value })} placeholder="#submit-btn or text=Submit" /></Field>
          <Field label="Timeout (ms)"><input type="number" value={p.timeoutMs} onChange={(e) => set({ timeoutMs: +e.target.value })} /></Field>
        </>
      );
    case "type":
      return (
        <>
          <Field label="Selector"><input value={p.selector} onChange={(e) => set({ selector: e.target.value })} placeholder="input[name=email]" /></Field>
          <Field label="Text to type"><input value={p.text} onChange={(e) => set({ text: e.target.value })} /></Field>
        </>
      );
    case "selectOption":
      return (
        <>
          <Field label="Selector"><input value={p.selector} onChange={(e) => set({ selector: e.target.value })} placeholder="select#country" /></Field>
          <Field label="Value"><input value={p.value} onChange={(e) => set({ value: e.target.value })} /></Field>
        </>
      );
    case "waitForSelector":
      return (
        <>
          <Field label="Selector"><input value={p.selector} onChange={(e) => set({ selector: e.target.value })} /></Field>
          <Field label="Timeout (ms)"><input type="number" value={p.timeoutMs} onChange={(e) => set({ timeoutMs: +e.target.value })} /></Field>
        </>
      );
    case "wait":
      return <Field label="Delay (ms)"><input type="number" value={p.ms} onChange={(e) => set({ ms: +e.target.value })} /></Field>;
    case "submitForm":
      return (
        <>
          <Field label="Fields to fill">
            {p.fields.map((f, i) => (
              <div className="inline-row" key={i}>
                <input placeholder="Selector" value={f.selector} onChange={(e) => {
                  const fields = [...p.fields]; fields[i] = { ...f, selector: e.target.value }; set({ fields });
                }} />
                <input placeholder="Value" value={f.value} onChange={(e) => {
                  const fields = [...p.fields]; fields[i] = { ...f, value: e.target.value }; set({ fields });
                }} />
                <button type="button" className="danger small" onClick={() => set({ fields: p.fields.filter((_, j) => j !== i) })}>✕</button>
              </div>
            ))}
            <button type="button" className="secondary small" onClick={() => set({ fields: [...p.fields, { selector: "", value: "" }] })}>+ field</button>
          </Field>
          <Field label="Submit button selector"><input value={p.submitSelector} onChange={(e) => set({ submitSelector: e.target.value })} /></Field>
        </>
      );
    case "extract":
      return (
        <>
          <Field label="Selector"><input value={p.selector} onChange={(e) => set({ selector: e.target.value })} placeholder=".price, table td" /></Field>
          <Field label="Attribute (blank = text)"><input value={p.attribute} onChange={(e) => set({ attribute: e.target.value })} placeholder="href" /></Field>
          <Field label="Save result as">
            <input value={p.resultKey} onChange={(e) => set({ resultKey: e.target.value })} placeholder="prices" />
          </Field>
          <Field label="">
            <label className="checkbox-row">
              <input type="checkbox" checked={p.multiple} onChange={(e) => set({ multiple: e.target.checked })} />
              Extract a list (one entry per matching element)
            </label>
          </Field>
        </>
      );
    case "screenshot":
      return (
        <Field label="">
          <label className="checkbox-row">
            <input type="checkbox" checked={p.fullPage} onChange={(e) => set({ fullPage: e.target.checked })} />
            Capture full page
          </label>
        </Field>
      );
    case "download":
      return (
        <>
          <Field label="Selector that triggers download"><input value={p.selector} onChange={(e) => set({ selector: e.target.value })} placeholder="a.download-report" /></Field>
          <Field label="Timeout (ms)"><input type="number" value={p.timeoutMs} onChange={(e) => set({ timeoutMs: +e.target.value })} /></Field>
        </>
      );
    case "condition":
      return (
        <>
          <Field label="Selector"><input value={p.selector} onChange={(e) => set({ selector: e.target.value })} /></Field>
          <Field label="Branch runs when">
            <select value={String(p.exists)} onChange={(e) => set({ exists: e.target.value === "true" })}>
              <option value="true">Element exists</option>
              <option value="false">Element does NOT exist</option>
            </select>
          </Field>
        </>
      );
    case "loop":
      return (
        <>
          <Field label="Repeat mode">
            <select value={p.mode} onChange={(e) => set({ mode: e.target.value })}>
              <option value="count">Fixed number of times</option>
              <option value="forEachSelector">Once per matching element</option>
            </select>
          </Field>
          {p.mode === "count" ? (
            <Field label="Count"><input type="number" value={p.count} onChange={(e) => set({ count: +e.target.value })} /></Field>
          ) : (
            <Field label="Selector"><input value={p.selector || ""} onChange={(e) => set({ selector: e.target.value })} /></Field>
          )}
          <Field label="Max iterations (safety cap)"><input type="number" value={p.maxIterations} onChange={(e) => set({ maxIterations: +e.target.value })} /></Field>
        </>
      );
    default:
      return null;
  }
}

function Field({ label, children }) {
  return (
    <div className="field">
      {label && <label>{label}</label>}
      {children}
    </div>
  );
}

export default function StepNode({ step, onChange, onDelete, onMove, isFirst, isLast, addStepButton }) {
  const [open, setOpen] = useState(true);

  return (
    <div className="step-node">
      <div className="step-header" onClick={() => setOpen(!open)}>
        <span className="step-toggle">{open ? "▾" : "▸"}</span>
        <span className="step-type">{TYPE_LABELS[step.type] || step.type}</span>
        <input
          className="step-name"
          placeholder="optional label"
          value={step.name || ""}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onChange({ ...step, name: e.target.value })}
        />
        <div className="step-controls" onClick={(e) => e.stopPropagation()}>
          <button type="button" disabled={isFirst} onClick={() => onMove(-1)}>↑</button>
          <button type="button" disabled={isLast} onClick={() => onMove(1)}>↓</button>
          <button type="button" className="danger small" onClick={onDelete}>✕</button>
        </div>
      </div>

      {open && (
        <div className="step-body">
          <ParamsForm step={step} onChange={onChange} />

          {step.type === "condition" && (
            <div className="branches">
              <div className="branch">
                <div className="branch-label">✅ Then</div>
                <StepList
                  steps={step.children || []}
                  onChange={(children) => onChange({ ...step, children })}
                />
              </div>
              <div className="branch">
                <div className="branch-label">❌ Else</div>
                <StepList
                  steps={step.elseChildren || []}
                  onChange={(elseChildren) => onChange({ ...step, elseChildren })}
                />
              </div>
            </div>
          )}

          {step.type === "loop" && (
            <div className="branches">
              <div className="branch">
                <div className="branch-label">🔁 Steps to repeat</div>
                <StepList
                  steps={step.children || []}
                  onChange={(children) => onChange({ ...step, children })}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function StepList({ steps, onChange }) {
  function updateAt(i, updated) {
    const next = [...steps]; next[i] = updated; onChange(next);
  }
  function deleteAt(i) {
    onChange(steps.filter((_, j) => j !== i));
  }
  function moveAt(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= steps.length) return;
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }
  function addStep(type) {
    onChange([...steps, newStep(type)]);
  }

  return (
    <div className="step-list">
      {steps.map((step, i) => (
        <StepNode
          key={step.id}
          step={step}
          onChange={(updated) => updateAt(i, updated)}
          onDelete={() => deleteAt(i)}
          onMove={(dir) => moveAt(i, dir)}
          isFirst={i === 0}
          isLast={i === steps.length - 1}
        />
      ))}
      <AddStepMenu onAdd={addStep} />
    </div>
  );
}

const STEP_TYPES = Object.keys(TYPE_LABELS);

function AddStepMenu({ onAdd }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="add-step-menu">
      <button type="button" className="secondary" onClick={() => setOpen(!open)}>+ Add step</button>
      {open && (
        <div className="add-step-dropdown">
          {STEP_TYPES.map((t) => (
            <button type="button" key={t} onClick={() => { onAdd(t); setOpen(false); }}>
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
