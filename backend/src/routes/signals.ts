import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { runAtmosphericForecast } from "../services/nvidia";
import { db, broadcastSignal } from "../index";

const router = Router();

// GET /api/signals/live (SSE)
router.get("/live", (req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const sendSignal = () => {
    const regions = db.prepare("SELECT * FROM monitored_regions LIMIT 5").all() as any[];
    const signal = {
      timestamp: new Date().toISOString(),
      regions: regions.map(r => ({
        name: r.name,
        riskLevel: Math.random() > 0.8 ? "High" : Math.random() > 0.5 ? "Medium" : "Low",
        signalStrength: Math.random(),
      })),
    };
    res.write(`data: ${JSON.stringify(signal)}\n\n`);
  };

  sendSignal();
  const interval = setInterval(sendSignal, 10000);
  req.on("close", () => clearInterval(interval));
});

// POST /api/signals/ingest
router.post("/ingest", async (req: Request, res: Response) => {
  try {
    const { regionId, signalType, value } = req.body;
    if (!regionId || !signalType) return res.status(400).json({ error: "regionId and signalType required" });

    const id = uuidv4();
    db.prepare("INSERT INTO signals (id, region_id, signal_type, value) VALUES (?, ?, ?, ?)").run(id, regionId, signalType, JSON.stringify(value));

    broadcastSignal({ id, regionId, signalType, value, timestamp: new Date().toISOString() });
    res.json({ id, success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/signals/atmosphere/:lat/:lon
router.get("/atmosphere/:lat/:lon", async (req: Request, res: Response) => {
  try {
    const forecast = await runAtmosphericForecast(parseFloat(req.params.lat), parseFloat(req.params.lon), 14 * 4);
    res.json({ forecast, model: "fourcastnet" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
