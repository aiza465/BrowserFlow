import React, { useState } from "react";
import { Routes, Route, Link, Navigate, useNavigate } from "react-router-dom";
import Login from "./components/Login.jsx";
import WorkflowList from "./components/WorkflowList.jsx";
import WorkflowBuilder from "./components/WorkflowBuilder.jsx";
import RunHistory from "./components/RunHistory.jsx";
import RunDetail from "./components/RunDetail.jsx";
import Schedules from "./components/Schedules.jsx";
import { isLoggedIn, clearToken } from "./api.js";

function Protected({ children }) {
  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const [, forceRerender] = useState(0);
  const navigate = useNavigate();

  function handleLogout() {
    clearToken();
    forceRerender((n) => n + 1);
    navigate("/login");
  }

  return (
    <div className="app-shell">
      {isLoggedIn() && (
        <nav className="topnav">
          <div className="brand">🧭 BrowserFlow</div>
          <Link to="/workflows">Workflows</Link>
          <Link to="/runs">Run history</Link>
          <Link to="/schedules">Schedules</Link>
          <button className="link-btn" onClick={handleLogout}>Log out</button>
        </nav>
      )}
      <main className="content">
        <Routes>
          <Route path="/login" element={<Login onAuthed={() => navigate("/workflows")} />} />
          <Route path="/workflows" element={<Protected><WorkflowList /></Protected>} />
          <Route path="/workflows/:id" element={<Protected><WorkflowBuilder /></Protected>} />
          <Route path="/runs" element={<Protected><RunHistory /></Protected>} />
          <Route path="/runs/:id" element={<Protected><RunDetail /></Protected>} />
          <Route path="/schedules" element={<Protected><Schedules /></Protected>} />
          <Route path="*" element={<Navigate to={isLoggedIn() ? "/workflows" : "/login"} replace />} />
        </Routes>
      </main>
    </div>
  );
}
