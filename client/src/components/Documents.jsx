import { api } from '../api.js';
export default function Documents({ trip, run }) {
  return (
    <section>
      <h2>Travel documents</h2>
      <label className="drop">Upload a ticket, booking or ID (PDF, PNG, JPG, up to 10 MB)
        <input type="file" accept=".pdf,image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files[0]; if (f) run(() => api.upload(trip._id, f)); e.target.value = ''; }} />
      </label>
      {trip.documents.length === 0 && <p className="empty">No documents stored yet.</p>}
      <ul className="docs">
        {trip.documents.map((d) => (
          <li key={d._id}>
            <a href={'/uploads/' + d.filename} target="_blank" rel="noreferrer">{d.originalName}</a>
            <small>{Math.ceil(d.size / 1024)} KB</small>
            <button className="x" aria-label={`Delete ${d.originalName}`} onClick={() => run(() => api.removeDoc(trip._id, d._id))}>×</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
