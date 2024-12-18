import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import Database from "better-sqlite3";
import { WebSocketServer } from "ws";
import http from "http";

dotenv.config();

import signalsRoutes from "./routes/signals";
import monitorRoutes from "./routes/monitor";
import crisisRoutes from "./routes/crisis";
import alertRoutes from "./routes/alerts";

const app = express();
const PORT = parseInt(process.env.PORT ?? "3001");

const db = new Database(process.env.DB_PATH ?? "./db.sqlite");
db.exec(`
  CREATE TABLE IF NOT EXISTS monitored_regions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    country TEXT,
    lat REAL,
    lon REAL,
    crisis_types TEXT,
    alert_threshold REAL DEFAULT 0.75,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS crisis_analyses (
    id TEXT PRIMARY KEY,
    region_id TEXT,
    crisis_type TEXT,
    probability REAL,
    timeline TEXT,
    confidence TEXT,
    briefing TEXT,
    early_warnings TEXT,
    interventions TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    region_id TEXT,
    severity TEXT,
    message TEXT,
    acknowledged INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS signals (
    id TEXT PRIMARY KEY,
    region_id TEXT,
    signal_type TEXT,
    value TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);
export { db };

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: process.env.CORS_ORIGIN ?? "*", credentials: true }));
app.use(express.json({ limit: "50mb" }));
app.use(morgan("combined"));
app.use("/api/", rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

app.use("/api/signals", signalsRoutes);
app.use("/api/monitor", monitorRoutes);
app.use("/api/crisis", crisisRoutes);
app.use("/api/alerts", alertRoutes);

app.get("/api/dashboard/global", (_req, res) => {
  const regions = (db.prepare("SELECT COUNT(*) as c FROM monitored_regions").get() as any).c;
  const activeAlerts = (db.prepare("SELECT COUNT(*) as c FROM alerts WHERE acknowledged = 0").get() as any).c;
  const analyses = (db.prepare("SELECT COUNT(*) as c FROM crisis_analyses").get() as any).c;
  const recentAnalyses = db.prepare("SELECT region_id, crisis_type, probability, confidence, created_at FROM crisis_analyses ORDER BY created_at DESC LIMIT 10").all();
  const recentAlerts = db.prepare("SELECT id, severity, message, created_at FROM alerts WHERE acknowledged = 0 ORDER BY created_at DESC LIMIT 5").all();
  res.json({ regions, activeAlerts, analyses, recentAnalyses, recentAlerts });
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "NEXUS API", version: "1.0.0", nvidia_key: !!process.env.NVIDIA_API_KEY });
});

const server = http.createServer(app);

const wss = new WebSocketServer({ server, path: "/ws/signals" });
const wsClients = new Set<any>();
wss.on("connection", (ws) => {
  wsClients.add(ws);
  ws.send(JSON.stringify({ type: "connected", message: "NEXUS real-time signal stream connected" }));
  ws.on("close", () => wsClients.delete(ws));
});

export function broadcastSignal(signal: Record<string, unknown>) {
  const msg = JSON.stringify({ type: "signal", data: signal, timestamp: new Date().toISOString() });
  wsClients.forEach(client => { try { client.send(msg); } catch {} });
}

server.listen(PORT, () => {
  console.log(`\n🌐 NEXUS API running on port ${PORT}`);
  console.log(`   NVIDIA Key: ${process.env.NVIDIA_API_KEY ? "✓ Configured" : "✗ Missing"}\n`);
});

export default app;
