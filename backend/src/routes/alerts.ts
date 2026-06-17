import { Router, Request, Response } from "express";
import { generateEmergencyAlert } from "../services/nvidia";
import { db } from "../index";

const router = Router();

// GET /api/alerts
router.get("/", (_req: Request, res: Response) => {
  const alerts = db.prepare(`
    SELECT a.*, mr.name as region_name
    FROM alerts a LEFT JOIN monitored_regions mr ON a.region_id = mr.id
    ORDER BY a.created_at DESC LIMIT 50
  `).all();
  res.json({ alerts, unacknowledged: alerts.filter((a: any) => !a.acknowledged).length });
});

// POST /api/alerts/:id/acknowledge
router.post("/:id/acknowledge", (req: Request, res: Response) => {
  db.prepare("UPDATE alerts SET acknowledged = 1 WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// POST /api/alerts/broadcast
router.post("/broadcast", async (req: Request, res: Response) => {
  try {
    const { situation, languages = ["English"] } = req.body;
    if (!situation) return res.status(400).json({ error: "situation required" });

    const alerts: Record<string, string> = {};
    for (const lang of languages.slice(0, 5)) {
      alerts[lang] = await generateEmergencyAlert(situation, lang);
    }
    res.json({ success: true, situation, alerts, model: "nemotron-nano-8b + riva-translate" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
