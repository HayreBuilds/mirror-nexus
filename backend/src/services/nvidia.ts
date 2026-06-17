import fetch from "node-fetch";

const BASE_URL = "https://integrate.api.nvidia.com/v1";

function getKey(): string {
  const k = process.env.NVIDIA_API_KEY;
  if (!k) throw new Error("NVIDIA_API_KEY not set");
  return k;
}

async function chat(model: string, messages: { role: string; content: string }[], maxTokens = 8192): Promise<string> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens }),
  });
  if (!res.ok) throw new Error(`NVIDIA API ${res.status}`);
  const d = (await res.json()) as any;
  return d.choices?.[0]?.message?.content ?? "";
}

export async function runAtmosphericForecast(lat: number, lon: number, forecastSteps: number): Promise<Record<string, unknown>> {
  const res = await fetch(`${BASE_URL}/nvidia/fourcastnet`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ latitude: lat, longitude: lon, forecast_steps: forecastSteps }),
  });
  if (!res.ok) {
    // Simulated data for demo
    return {
      temperature: Array.from({ length: forecastSteps }, (_, i) => 15 + Math.sin(i * 0.5) * 8),
      precipitation: Array.from({ length: forecastSteps }, () => Math.random() * 20),
      wind_speed: Array.from({ length: forecastSteps }, () => 10 + Math.random() * 30),
      pressure: Array.from({ length: forecastSteps }, () => 1010 + Math.random() * 20 - 10),
      simulated: true,
    };
  }
  return (await res.json()) as Record<string, unknown>;
}

export async function analyzeSatelliteImage(base64Image: string, monitoringType: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "meta/llama-3.2-90b-vision-instruct",
      messages: [{ role: "user", content: `Analyze this satellite image for ${monitoringType} crisis signals. Identify anomalies, deterioration patterns, affected areas. <img src="data:image/jpeg;base64,${base64Image}" />` }],
      max_tokens: 2048,
    }),
  });
  if (!res.ok) throw new Error(`Satellite analysis ${res.status}`);
  const d = (await res.json()) as any;
  return d.choices?.[0]?.message?.content ?? "";
}

export async function analyzeCrisisProbability(
  signals: Record<string, unknown>,
  region: string,
  crisisType: string
): Promise<{ probability: number; timeline: string; confidence: string; earlyWarnings: string[]; interventions: string[]; briefing: string }> {
  const raw = await chat("nvidia/nemotron-3-ultra-550b-a55b", [
    {
      role: "system",
      content: "You are NEXUS — the world's most advanced crisis prediction intelligence system. You analyze multi-domain signals to predict crises 3-18 months in advance. Be precise and data-driven. Return valid JSON.",
    },
    {
      role: "user",
      content: `Region: ${region}\nCrisis type: ${crisisType}\n\nSignals:\n${JSON.stringify(signals, null, 2)}\n\nReturn JSON:\n{\n  probability: number (0-1),\n  timeline: "string (e.g. '6-12 months')",\n  confidence: "Low|Medium|High",\n  earlyWarnings: string[],\n  interventions: string[],\n  briefing: "string (2-3 paragraphs)"\n}`,
    },
  ]);
  try {
    return JSON.parse(raw);
  } catch {
    return { probability: 0.5, timeline: "Unknown", confidence: "Low", earlyWarnings: [raw], interventions: [], briefing: raw };
  }
}

export async function simulateIntervention(crisisScenario: string, intervention: string): Promise<string> {
  return chat("nvidia/nemotron-3-ultra-550b-a55b", [
    { role: "system", content: "You are a crisis simulation expert. Model the outcomes of proposed interventions." },
    { role: "user", content: `Crisis scenario: ${crisisScenario}\n\nProposed intervention: ${intervention}\n\nSimulate outcomes over 3, 6, and 12 months. Include: effectiveness probability, resource requirements, unintended consequences, comparison to no-intervention baseline.` },
  ]);
}

export async function generateEmergencyAlert(situation: string, targetLanguage: string): Promise<string> {
  const message = await chat("nvidia/llama-3.1-nemotron-nano-8b-v1", [
    { role: "user", content: `Generate a concise emergency alert (max 100 words) for: ${situation}` },
  ]);
  
  if (targetLanguage.toLowerCase() !== "english") {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${getKey()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "nvidia/riva-translate-4b-instruct-v1.1", messages: [{ role: "user", content: `Translate to ${targetLanguage}: ${message}` }], max_tokens: 256 }),
    });
    if (res.ok) {
      const d = (await res.json()) as any;
      return d.choices?.[0]?.message?.content ?? message;
    }
  }
  return message;
}

export async function detectPII(text: string): Promise<Record<string, unknown>> {
  const res = await fetch(`${BASE_URL}/nvidia/gliner-pii`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ input: text }),
  });
  if (!res.ok) return {};
  return (await res.json()) as Record<string, unknown>;
}
