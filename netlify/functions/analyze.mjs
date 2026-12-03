// Netlify Function: /.netlify/functions/analyze
// Handles AI incident verification (Gemini) and dispatcher AI chat.
// Expects GEMINI_API_KEY (and optionally SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)
// in Netlify environment variables.

const GEMINI_MODEL = "gemini-2.0-flash";

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  };
}

async function callGemini(apiKey, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 }
    })
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Gemini API error (${res.status}): ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

async function updateIncidentVerdict(incidentId, result) {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !serviceKey || !incidentId) return;

  await fetch(`${supabaseUrl}/rest/v1/incidents?id=eq.${encodeURIComponent(incidentId)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`
    },
    body: JSON.stringify({
      ai_verdict: result.verdict,
      ai_confidence: result.confidence,
      ai_reason: result.reason,
      is_potential_prank: result.verdict === "prank"
    })
  }).catch(() => {});
}

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Invalid JSON body" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    if (body.mode === "chat") {
      return json(503, { error: "GEMINI_API_KEY is not configured on the server." });
    }
    return json(200, {
      verdict: "unverified",
      confidence: null,
      reason: "AI check unavailable — needs manual review."
    });
  }

  try {
    if (body.mode === "chat") {
      const prompt = [
        "You are RescueGrid AI, an emergency dispatch operations assistant.",
        "Be concise, actionable, and prioritize life safety.",
        body.context ? `Live shift context:\n${body.context}` : "",
        `Dispatcher question: ${body.prompt || ""}`
      ]
        .filter(Boolean)
        .join("\n\n");

      const reply = await callGemini(apiKey, prompt);
      return json(200, { reply: reply || "No response generated." });
    }

    const analysisPrompt = [
      "Analyze this emergency report for authenticity and urgency.",
      `Description: ${body.description || "N/A"}`,
      `Location: ${body.location || "N/A"}`,
      `People affected: ${body.peopleAffected || "1"}`,
      `Photo attached: ${body.photo ? "yes" : "no"}`,
      'Reply strictly as JSON: {"verdict":"real"|"prank"|"unverified","confidence":0-100,"reason":"short explanation"}'
    ].join("\n");

    const raw = await callGemini(apiKey, analysisPrompt);
    const match = raw.match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : {};

    const result = {
      verdict: ["real", "prank", "unverified"].includes(parsed.verdict) ? parsed.verdict : "unverified",
      confidence: Number.isFinite(Number(parsed.confidence)) ? Number(parsed.confidence) : null,
      reason: parsed.reason || "Reviewed by RescueGrid AI."
    };

    if (body.incidentId) {
      await updateIncidentVerdict(body.incidentId, result);
    }

    return json(200, result);
  } catch (err) {
    return json(500, { error: err.message || "AI service error" });
  }
}
