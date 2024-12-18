import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../index";

const router = Router();

// POST /api/monitor/region
router.post("/region", (req: Request, res: Response) => {
  const { name, country, lat, lon, crisisTypes, alertThreshold } = req.body;
  if (!name || !lat || !lon) return res.status(400).json({ error: "name, lat, lon required" });

  const id = uuidv4();
  db.prepare("INSERT INTO monitored_regions (id, name, country, lat, lon, crisis_types, alert_threshold) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
    id, name, country ?? "Unknown", lat, lon, JSON.stringify(crisisTypes ?? ["flood", "drought", "famine", "conflict"]), alertThreshold ?? 0.75
  );
  res.status(201).json({ id, name, message: "Region added to monitoring" });
});

// GET /api/monitor/regions
router.get("/regions", (_req: Request, res: Response) => {
  const regions = db.prepare("SELECT * FROM monitored_regions ORDER BY created_at DESC").all() as any[];
  res.json({
    regions: regions.map(r => ({ ...r, crisis_types: JSON.parse(r.crisis_types ?? "[]") })),
  });
});

// DELETE /api/monitor/regions/:id
router.delete("/regions/:id", (req: Request, res: Response) => {
  db.prepare("DELETE FROM monitored_regions WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

export default router;
