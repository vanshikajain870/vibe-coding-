import { present, budgetSummary } from './trip.js';

async function claude(system, messages, maxTokens = 1200) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: maxTokens, system, messages }),
  });
  const data = await resp.json();
  if (!resp.ok) throw Object.assign(new Error(data.error?.message || 'AI request failed'), { status: 502 });
  return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
}

const context = (trip) => {
  const t = present(trip);
  return JSON.stringify({
    title: t.title, destination: t.destination, currency: t.currency, budget: t.budgetSummary,
    saved: t.destinations.map((d) => ({ name: d.name, rating: d.rating, notes: d.notes })),
    days: t.days.map((d) => ({ day: d.dayNumber, date: d.date, activities: d.activities.map((a) => ({ time: a.startTime, title: a.title, est: a.estimatedCost, actual: a.actualCost })) })),
  });
};

// Feature 1: context-aware travel assistant chatbot
export async function chat(trip, message, history = []) {
  const system = `You are a concise, friendly travel assistant inside a trip planner. Use this trip data to answer (budget tips, what to do, packing, local advice). Keep replies under 150 words.\nTRIP: ${context(trip)}`;
  const msgs = [...history.slice(-8).filter((m) => m.role && m.content), { role: 'user', content: message }];
  const reply = await claude(system, msgs);
  if (reply) return reply;
  const b = budgetSummary(trip);
  return `AI key not configured, so here is a quick budget check: you have planned ${b.planned} of ${b.budget} (${b.percentPlanned}%). Add ANTHROPIC_API_KEY on the server for full answers.`;
}

// Feature 2: AI itinerary generator that writes activities into the trip
export async function generate(trip, prompt) {
  const days = trip.days.length;
  const system = `You create trip itineraries. Return ONLY JSON: {"activities":[{"day":1,"title":"","startTime":"HH:MM","estimatedCost":0,"notes":""}]}. Trip has ${days} days, currency ${trip.currency}, total budget ${trip.budget}. Day is 1..${days}. Max 4 activities per day. Keep total estimated cost within budget.`;
  const text = await claude(system, [{ role: 'user', content: `Destination: ${trip.destination || trip.title}. Preferences: ${prompt || 'balanced sightseeing and food'}` }], 2000);
  if (!text) throw Object.assign(new Error('ANTHROPIC_API_KEY is not configured on the server'), { status: 503 });
  let parsed;
  try { parsed = JSON.parse(text.replace(/```json|```/g, '').trim()); } catch { throw Object.assign(new Error('AI returned an unreadable itinerary, try again'), { status: 502 }); }
  const sorted = [...trip.days].sort((a, b) => a.date - b.date);
  let added = 0;
  for (const a of parsed.activities || []) {
    const day = sorted[Number(a.day) - 1];
    if (!day || !a.title) continue;
    day.activities.push({
      title: String(a.title).slice(0, 120),
      startTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(a.startTime) ? a.startTime : '10:00',
      estimatedCost: Math.max(0, Number(a.estimatedCost) || 0),
      notes: String(a.notes || '').slice(0, 300),
    });
    added++;
  }
  await trip.save();
  return added;
}
