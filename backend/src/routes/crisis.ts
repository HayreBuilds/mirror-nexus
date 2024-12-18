import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { runAtmosphericForecast, analyzeCrisisProbability, simulateIntervention } from "../services/nvidia";
import { db, broadcastSignal } from "../index";

const router = Router();

// POST /api/crisis/analyze
router.post("/analyze", async (req: Request, res: Response) => {
  try {
    const { regionId, crisisType } = req.body;
    if (!regionId || !crisisType) return res.status(400).json({ error: "regionId and crisisType required" });

    const region = db.prepare("SELECT * FROM monitored_regions WHERE id = ?").get(regionId) as any;
    if (!region) return res.status(404).json({ error: "Region not found" });

    // Gather signals
    const signals: Record<string, unknown> = {
      atmospheric: await runAtmosphericForecast(region.lat, region.lon, 28),
      recentSignals: db.prepare("SELECT signal_type, value, timestamp FROM signals WHERE region_id = ? ORDER BY timestamp DESC LIMIT 20").all(regionId),
    };

    const analysis = await analyzeCrisisProbability(signals, region.name, crisisType);

    const id = uuidv4();
    db.prepare("INSERT INTO crisis_analyses (id, region_id, crisis_type, probability, timeline, confidence, briefing, early_warnings, interventions) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(id, regionId, crisisType, analysis.probability, analysis.timeline, analysis.confidence,
        analysis.briefing, JSON.stringify(analysis.earlyWarnings), JSON.stringify(analysis.interventions));

    // Auto-alert if above threshold
    const threshold = parseFloat(process.env.ALERT_THRESHOLD_HIGH ?? "0.75");
    if (analysis.probability >= threshold) {
      const alertId = uuidv4();
      const severity = analysis.probability >= parseFloat(process.env.ALERT_THRESHOLD_CRITICAL ?? "0.9") ? "CRITICAL" : "HIGH";
      db.prepare("INSERT INTO alerts (id, region_id, severity, message) VALUES (?, ?, ?, ?)").run(
        alertId, regionId, severity, `${crisisType} crisis in ${region.name}: ${Math.round(analysis.probability * 100)}% probability within ${analysis.timeline}`
      );
      broadcastSignal({ type: "alert", severity, regionId, crisisType, probability: analysis.probability });
    }

    res.json({ id, analysis, region: region.name, crisisType });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/crisis/simulate-intervention
router.post("/simulate-intervention", async (req: Request, res: Response) => {
  try {
    const { scenario, intervention } = req.body;
    if (!scenario || !intervention) return res.status(400).json({ error: "scenario and intervention required" });

    const result = await simulateIntervention(scenario, intervention);
    res.json({ success: true, scenario, intervention, simulation: result, model: "nemotron-3-ultra-550b-a55b" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/crisis/analyses
router.get("/analyses", (_req: Request, res: Response) => {
  const analyses = db.prepare("SELECT ca.*, mr.name as region_name FROM crisis_analyses ca LEFT JOIN monitored_regions mr ON ca.region_id = mr.id ORDER BY ca.created_at DESC LIMIT 50").all() as any[];
  res.json({
    analyses: analyses.map(a => ({ ...a, early_warnings: JSON.parse(a.early_warnings ?? "[]"), interventions: JSON.parse(a.interventions ?? "[]") })),
  });
});

export default router;
