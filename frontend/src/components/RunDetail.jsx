import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api.js";

export default function RunDetail() {
  const { id } = useParams();
  const [run, setRun] = useState(null);

  async function load() {
    const data = await api.getRun(id);
    setRun(data);
  }

  useEffect(() => {
    load();
    const interval = setInterval(() => {
      if (run && (run.status === "queued" || run.status === "running")) load();
    }, 3000);
    return () => clearInterval(interval);
  }, [run?.status]);

  async function download(artifact) {
    const blob = await api.downloadArtifact(id, artifact.id);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = artifact.filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!run) return <p>Loading…</p>;

  return (
    <div>
      <h2>Run <span className="muted small">{run.id}</span></h2>
      <p>
        Status: <span className={`badge ${run.status}`}>{run.status}</span>
        {run.error && <span className="error"> — {run.error}</span>}
      </p>

      {run.result && Object.keys(run.result).length > 0 && (
        <>
          <h3>Extracted data</h3>
          <pre className="log-box">{JSON.stringify(run.result, null, 2)}</pre>
        </>
      )}

      {run.artifacts?.length > 0 && (
        <>
          <h3>Artifacts</h3>
          <div className="card-grid">
            {run.artifacts.map((a) => (
              <div className="card" key={a.id}>
                <p>{a.type === "screenshot" ? "📸" : "⬇️"} {a.filename}</p>
                <button onClick={() => download(a)}>Download</button>
              </div>
            ))}
          </div>
        </>
      )}

      <h3>Logs</h3>
      <div className="log-box">
        {(run.logs || []).map((l, i) => (
          <div key={i} className={`log-line log-${l.level}`}>
            <span className="muted small">{new Date(l.at).toLocaleTimeString()}</span> {l.message}
          </div>
        ))}
        {(!run.logs || run.logs.length === 0) && <span className="muted">No logs yet.</span>}
      </div>
    </div>
  );
}
