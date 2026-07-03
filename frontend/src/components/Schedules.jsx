import React, { useEffect, useState } from "react";
import { api } from "../api.js";

const PRESETS = [
  { label: "Every day at 9am", cron: "0 9 * * *" },
  { label: "Every hour", cron: "0 * * * *" },
  { label: "Every Monday at 8am", cron: "0 8 * * 1" },
  { label: "Every 15 minutes", cron: "*/15 * * * *" },
];

export default function Schedules() {
  const [schedules, setSchedules] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [form, setForm] = useState({ workflowId: "", cron: "0 9 * * *", timezone: "UTC" });
  const [error, setError] = useState("");

  async function load() {
    const [s, w] = await Promise.all([api.listSchedules(), api.listWorkflows()]);
    setSchedules(s);
    setWorkflows(w);
    if (!form.workflowId && w.length) setForm((f) => ({ ...f, workflowId: w[0].id }));
  }

  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    setError("");
    try {
      await api.createSchedule(form);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggle(s) {
    await api.updateSchedule(s.id, { enabled: !s.enabled });
    load();
  }

  async function remove(s) {
    if (!confirm("Delete this schedule?")) return;
    await api.deleteSchedule(s.id);
    load();
  }

  return (
    <div>
      <h2>Schedules</h2>

      <form className="inline-form" onSubmit={create}>
        <select value={form.workflowId} onChange={(e) => setForm({ ...form, workflowId: e.target.value })}>
          {workflows.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select
          value={form.cron}
          onChange={(e) => setForm({ ...form, cron: e.target.value })}
        >
          {PRESETS.map((p) => <option key={p.cron} value={p.cron}>{p.label}</option>)}
          <option value="custom">Custom cron…</option>
        </select>
        {!PRESETS.some((p) => p.cron === form.cron) && (
          <input
            placeholder="* * * * * (min hour dom month dow)"
            value={form.cron}
            onChange={(e) => setForm({ ...form, cron: e.target.value })}
          />
        )}
        <input
          placeholder="Timezone e.g. Asia/Karachi"
          value={form.timezone}
          onChange={(e) => setForm({ ...form, timezone: e.target.value })}
        />
        <button type="submit" disabled={!form.workflowId}>+ Add schedule</button>
      </form>
      {error && <p className="error">{error}</p>}

      <table className="run-table">
        <thead>
          <tr><th>Workflow</th><th>Cron</th><th>Timezone</th><th>Enabled</th><th></th></tr>
        </thead>
        <tbody>
          {schedules.map((s) => (
            <tr key={s.id}>
              <td>{s.workflow?.name}</td>
              <td><code>{s.cron}</code></td>
              <td className="muted">{s.timezone}</td>
              <td>
                <label className="checkbox-row">
                  <input type="checkbox" checked={s.enabled} onChange={() => toggle(s)} />
                </label>
              </td>
              <td><button className="danger small" onClick={() => remove(s)}>Delete</button></td>
            </tr>
          ))}
          {schedules.length === 0 && (
            <tr><td colSpan={5} className="muted">No schedules yet.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
