import { useEffect, useRef, useState } from 'react';
const KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;
let loader;
const loadMaps = () => (loader ||= new Promise((res, rej) => {
  if (window.google?.maps) return res(window.google.maps);
  const s = document.createElement('script');
  s.src = `https://maps.googleapis.com/maps/api/js?key=${KEY}`;
  s.async = true; s.onload = () => res(window.google.maps); s.onerror = () => rej(new Error('Google Maps failed to load'));
  document.head.appendChild(s);
}));

export default function MapView({ trip }) {
  const el = useRef(null), map = useRef(null), markers = useRef([]);
  const [err, setErr] = useState(KEY ? '' : 'Set VITE_GOOGLE_MAPS_KEY in client/.env to show the map.');

  useEffect(() => {
    if (!KEY) return;
    loadMaps().then((maps) => {
      map.current ||= new maps.Map(el.current, { center: { lat: 20.59, lng: 78.96 }, zoom: 4, mapTypeControl: false });
      markers.current.forEach((m) => m.setMap(null));
      const info = new maps.InfoWindow();
      const bounds = new maps.LatLngBounds();
      markers.current = trip.destinations.map((d, i) => {
        const m = new maps.Marker({ position: { lat: d.lat, lng: d.lng }, map: map.current, label: String(i + 1), title: d.name });
        m.addListener('click', () => { info.setContent(`<strong>${d.name}</strong><br/>${d.address || ''}${d.rating ? `<br/>${d.rating}★` : ''}`); info.open(map.current, m); });
        bounds.extend(m.getPosition());
        return m;
      });
      if (markers.current.length) { map.current.fitBounds(bounds, 60); if (markers.current.length === 1) map.current.setZoom(13); }
    }).catch((e) => setErr(e.message));
  }, [trip.destinations]);

  return (
    <section className="map">
      <h2>Map</h2>
      {err ? <p className="empty">{err}</p> : <div ref={el} className="canvas" />}
    </section>
  );
}
