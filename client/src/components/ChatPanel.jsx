import { useState } from 'react';
import { api } from '../api.js';

// Extra feature 1: trip-aware travel assistant. Extra feature 2: AI itinerary generator.
export default function ChatPanel({ trip, run }) {
  const [open, setOpen] = useState(false), [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const [log, setLog] = useState([{ role: 'assistant', content: 'Ask me about your budget, what to pack, or tell me your vibe and I will draft the itinerary.' }]);
  const push = (m) => setLog((l) => [...l, m]);

  const send = async () => {
    const message = text.trim(); if (!message || busy) return;
    const history = log.slice(1); setText(''); push({ role: 'user', content: message }); setBusy(true);
    try { const { reply } = await api.chat({ tripId: trip._id, message, history }); push({ role: 'assistant', content: reply }); }
    catch (e) { push({ role: 'assistant', content: e.message }); }
    setBusy(false);
  };
  const generate = async () => {
    if (busy) return; setBusy(true); push({ role: 'user', content: 'Plan my itinerary: ' + (text || 'balanced sightseeing and food') });
    try {
      const { added, trip: t } = await api.generate({ tripId: trip._id, prompt: text }); setText('');
      await run(async () => t); push({ role: 'assistant', content: `Added ${added} activities to your timeline. Adjust costs as you go.` });
    } catch (e) { push({ role: 'assistant', content: e.message }); }
    setBusy(false);
  };

  if (!open) return <button className="fab primary" onClick={() => setOpen(true)}>Ask assistant</button>;
  return (
    <aside className="chat" aria-label="Travel assistant">
      <header><strong>Travel assistant</strong><button className="x" aria-label="Close" onClick={() => setOpen(false)}>×</button></header>
      <div className="log" aria-live="polite">{log.map((m, i) => <p key={i} className={m.role}>{m.content}</p>)}{busy && <p className="assistant">Thinking…</p>}</div>
      <div className="add">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Message, or describe your vibe" />
        <button className="primary" onClick={send}>Send</button>
        <button onClick={generate} title="Fills empty days using the text as preferences">Auto-plan</button>
      </div>
    </aside>
  );
}
