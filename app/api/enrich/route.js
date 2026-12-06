import { NextResponse } from "next/server";

export async function POST(request) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "OpenAI enrichment is not configured." }, { status: 503 });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const profile = body?.profile || {};
  const prompt =
    "Rewrite this portfolio bio in 2 short sentences, first person, no buzzwords, no emoji. " +
    "Name: " + String(profile.name || "") + ". Role: " + String(profile.role || "") +
    ". Skills: " + (Array.isArray(profile.skills) ? profile.skills.join(", ") : "") +
    ". Current bio: " + String(profile.bio || "");

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7
      })
    });
    if (!response.ok) throw new Error("upstream " + response.status);
    const data = await response.json();
    const suggestion = data?.choices?.[0]?.message?.content?.trim();
    if (!suggestion) throw new Error("empty response");
    return NextResponse.json({ suggestion });
  } catch (error) {
    return NextResponse.json({ error: "OpenAI request failed: " + error.message }, { status: 502 });
  }
}