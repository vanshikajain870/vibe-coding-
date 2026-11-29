import { useEffect, useState } from 'react';
import { api } from './api.js';
import BudgetBar from './components/BudgetBar.jsx';
import MapView from './components/MapView.jsx';
import Timeline from './components/Timeline.jsx';
import Destinations from './components/Destinations.jsx';
import Documents from './components/Documents.jsx';
import ChatPanel from './components/ChatPanel.jsx';
import Home from './components/Home.jsx';
import TripForm from './components/TripForm.jsx';

export default function App() {
  const [trips, setTrips] = useState([]);
  const [trip, setTrip] = useState(null);
  const [creating, setCreating] = useState(null);
  const [error, setError] = useState('');

  const refreshList = () => api.listTrips().then(setTrips).catch((e) => setError(e.message));
  useEffect(() => { refreshList(); }, []);

  // Every mutation returns the full updated trip from the server (incl. budget summary).
  const run = async (fn) => {
    setError('');
    try { const t = await fn(); if (t) { setTrip(t); refreshList(); } return t; }
    catch (e) { setError(e.message); }
  };
  const open = (id) => run(() => api.getTrip(id));
  const create = async (form) => { const t = await run(() => api.createTrip(form)); if (t) setCreating(null); };
  const remove = async () => {
    if (!confirm(`Delete "${trip.title}"?`)) return;
    await api.deleteTrip(trip._id); setTrip(null); refreshList();
  };

  return (
    <div className="app">
      <header className="top">
        <h1><button className="logo" onClick={() => setTrip(null)}>Wayfarer</button></h1>
        <select value={trip?._id || ''} onChange={(e) => e.target.value && open(e.target.value)} aria-label="Choose a trip">
          <option value="">{trips.length ? 'Choose a trip' : 'No trips yet'}</option>
          {trips.map((t) => <option key={t._id} value={t._id}>{t.title}</option>)}
        </select>
        <button className="primary" onClick={() => setCreating({})}>New trip</button>
        {trip && <button className="ghost" onClick={remove}>Delete trip</button>}
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {creating && <TripForm key={JSON.stringify(creating)} initial={creating} onSubmit={create} onCancel={() => setCreating(null)} />}

      {!trip ? (
        <Home onOpen={open} onCreate={setCreating} refreshKey={trips} />
      ) : (
        <>
          <BudgetBar trip={trip} onBudget={(budget) => run(() => api.updateTrip(trip._id, { budget }))} />
          <main className="grid">
            <Timeline trip={trip} run={run} />
            <aside>
              <MapView trip={trip} />
              <Destinations trip={trip} run={run} />
              <Documents trip={trip} run={run} />
            </aside>
          </main>
          <ChatPanel trip={trip} run={run} />
        </>
      )}
    </div>
  );
}
