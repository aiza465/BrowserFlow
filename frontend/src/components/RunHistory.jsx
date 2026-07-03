import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

const STATUS_COLORS = {
  queued: "grey",
  running: "blue",
  success: "green",
  failed: "red",
};

export default function RunHistory() {
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const data = await api.listRuns();
    setRuns(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 4000); // poll for in-progress runs
    return () => clearInterval(interval);
  }, []);

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h2>Run history</h2>
      {runs.length === 0 && <p className="muted">No runs yet.</p>}
      <table className="run-table">
        <thead>
          <tr>
            <th>Workflow</th>
            <th>Status</th>
            <th>Trigger</th>
            <th>Started</th>
            <th>Artifacts</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <tr key={run.id}>
              <td>{run.workflow?.name}</td>
              <td><span className={`badge ${STATUS_COLORS[run.status]}`}>{run.status}</span></td>
              <td className="muted">{run.trigger}</td>
              <td className="muted">{run.startedAt ? new Date(run.startedAt).toLocaleString() : "—"}</td>
              <td className="muted">{run.artifacts?.length || 0}</td>
              <td><Link to={`/runs/${run.id}`}>View</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
