import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { StepList } from "./StepNode.jsx";

export default function WorkflowBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [wf, setWf] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState(null);

  useEffect(() => {
    api.getWorkflow(id).then(setWf).catch((e) => setError(e.message));
  }, [id]);

  async function save() {
    setSaving(true);
    setError("");
    try {
      const updated = await api.updateWorkflow(id, {
        name: wf.name,
        description: wf.description,
        steps: wf.steps,
      });
      setWf(updated);
      setSavedAt(new Date());
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function runNow() {
    await save();
    await api.runWorkflow(id);
    navigate("/runs");
  }

  if (error && !wf) return <p className="error">{error}</p>;
  if (!wf) return <p>Loading…</p>;

  return (
    <div>
      <div className="row-between">
        <input
          className="workflow-title-input"
          value={wf.name}
          onChange={(e) => setWf({ ...wf, name: e.target.value })}
        />
        <div className="row-actions">
          {savedAt && <span className="muted small">Saved {savedAt.toLocaleTimeString()}</span>}
          <button className="secondary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          <button onClick={runNow}>▶ Run now</button>
        </div>
      </div>

      <textarea
        className="description-input"
        placeholder="What does this workflow do?"
        value={wf.description || ""}
        onChange={(e) => setWf({ ...wf, description: e.target.value })}
      />

      {error && <p className="error">{error}</p>}

      <h3>Steps</h3>
      <p className="muted small">
        Build your automation by adding steps below. Steps run top to bottom. Selectors are
        CSS selectors from the target page (e.g. <code>#email</code>, <code>.price</code>,
        <code> text=Download</code>).
      </p>
      <StepList steps={wf.steps || []} onChange={(steps) => setWf({ ...wf, steps })} />
    </div>
  );
}
