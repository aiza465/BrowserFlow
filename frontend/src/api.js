const BASE = "/api";

function getToken() {
  return localStorage.getItem("bf_token");
}

async function request(path, { method = "GET", body, isBlob } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error?.toString?.() || "Request failed");
  }
  return isBlob ? res.blob() : res.json();
}

export const api = {
  register: (email, password) => request("/auth/register", { method: "POST", body: { email, password } }),
  login: (email, password) => request("/auth/login", { method: "POST", body: { email, password } }),

  listWorkflows: () => request("/workflows"),
  getWorkflow: (id) => request(`/workflows/${id}`),
  createWorkflow: (data) => request("/workflows", { method: "POST", body: data }),
  updateWorkflow: (id, data) => request(`/workflows/${id}`, { method: "PUT", body: data }),
  deleteWorkflow: (id) => request(`/workflows/${id}`, { method: "DELETE" }),
  runWorkflow: (id) => request(`/workflows/${id}/run`, { method: "POST" }),
  stepCatalog: () => request("/workflows/catalog"),

  listRuns: (workflowId) => request(`/runs${workflowId ? `?workflowId=${workflowId}` : ""}`),
  getRun: (id) => request(`/runs/${id}`),
  downloadArtifact: (runId, artifactId) => request(`/runs/${runId}/artifacts/${artifactId}/download`, { isBlob: true }),

  listSchedules: () => request("/schedules"),
  createSchedule: (data) => request("/schedules", { method: "POST", body: data }),
  updateSchedule: (id, data) => request(`/schedules/${id}`, { method: "PATCH", body: data }),
  deleteSchedule: (id) => request(`/schedules/${id}`, { method: "DELETE" }),
};

export function setToken(token) {
  localStorage.setItem("bf_token", token);
}
export function clearToken() {
  localStorage.removeItem("bf_token");
}
export function isLoggedIn() {
  return !!getToken();
}
