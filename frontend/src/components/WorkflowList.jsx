import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function WorkflowList() {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api.listWorkflows().then(setWorkflows).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  async function createNew() {
    const wf = await api.createWorkflow({ name: "Untitled workflow", steps: [] });
    navigate(`/workflows/${wf.id}`);
  }

  async function remove(id) {
    if (!confirm("Delete this workflow and all its run history?")) return;
    await api.deleteWorkflow(id);
    setWorkflows((wfs) => wfs.filter((w) => w.id !== id));
  }

  async function runNow(id) {
    await api.runWorkflow(id);
    navigate("/runs");
  }

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <div className="row-between">
        <h2>Workflows</h2>
        <button onClick={createNew}>+ New workflow</button>
      </div>
      {error && <p className="error">{error}</p>}
      {workflows.length === 0 && <p className="muted">No workflows yet — create your first one.</p>}
      <div className="card-grid">
        {workflows.map((wf) => (
          <div className="card" key={wf.id}>
            <h3>{wf.name}</h3>
            <p className="muted">{wf.description || "No description"}</p>
            <p className="muted small">{Array.isArray(wf.steps) ? wf.steps.length : 0} step(s)</p>
            <div className="card-actions">
              <Link to={`/workflows/${wf.id}`}><button>Edit</button></Link>
              <button onClick={() => runNow(wf.id)}>Run now</button>
              <button className="danger" onClick={() => remove(wf.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
