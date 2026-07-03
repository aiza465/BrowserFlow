import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import workflowRoutes from "./routes/workflows.js";
import runRoutes from "./routes/runs.js";
import scheduleRoutes from "./routes/schedules.js";
import { bootstrapSchedules } from "./scheduler.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/workflows", workflowRoutes);
app.use("/api/runs", runRoutes);
app.use("/api/schedules", scheduleRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, async () => {
  console.log(`[api] listening on :${PORT}`);
  try {
    await bootstrapSchedules();
  } catch (err) {
    console.error("[scheduler] failed to bootstrap:", err.message);
  }
});
