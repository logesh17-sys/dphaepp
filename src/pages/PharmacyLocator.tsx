import { useEffect, useRef, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { MapPin, Phone, Clock, Loader2, AlertCircle, Navigation } from 'lucide-react';

interface Pharmacy {
  id: number;
  name: string;
  lat: number;
  lon: number;
  phone?: string;
  opening_hours?: string;
  addr?: string;
}

async function fetchNearbyPharmacies(lat: number, lon: number): Promise<Pharmacy[]> {
  const radius = 3000; // 3km
  const query = `
    [out:json][timeout:25];
    node["amenity"="pharmacy"](around:${radius},${lat},${lon});
    out body;
  `;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: query,
  });
  const data = await res.json();
  return (data.elements || []).map((el: any) => ({
    id: el.id,
    name: el.tags?.name || 'Pharmacy',
    lat: el.lat,
    lon: el.lon,
    phone: el.tags?.phone || el.tags?.['contact:phone'],
    opening_hours: el.tags?.opening_hours,
    addr: [el.tags?.['addr:housenumber'], el.tags?.['addr:street'], el.tags?.['addr:city']]
      .filter(Boolean).join(', ') || undefined,
  }));
}

export default function PharmacyLocator() {
  const { currentUser } = useAuth();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const [status, setStatus] = useState<'idle' | 'locating' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [selected, setSelected] = useState<Pharmacy | null>(null);
  const markersRef = useRef<any[]>([]);

  // Load Leaflet CSS + JS once
  useEffect(() => {
    if ((window as any).L) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    document.head.appendChild(script);
  }, []);

  const initMap = (lat: number, lon: number, data: Pharmacy[]) => {
    if (!mapRef.current) return;

    // If map already exists, remove it
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const L = (window as any).L;
    if (!L) return;

    const map = L.map(mapRef.current).setView([lat, lon], 15);
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
    }).addTo(map);

    // User pin
    const userIcon = L.divIcon({
      html: `<div style="width:14px;height:14px;background:#3B82F6;border:2px solid white;border-radius:50%;box-shadow:0 0 0 4px rgba(59,130,246,0.3)"></div>`,
      className: '', iconAnchor: [7, 7],
    });
    L.marker([lat, lon], { icon: userIcon }).addTo(map)
      .bindPopup('<strong>Your Location</strong>').openPopup();

    // Pharmacy pins
    markersRef.current = data.map((p) => {
      const icon = L.divIcon({
        html: `<div style="width:26px;height:26px;background:#DC2626;border:2px solid white;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:13px;">✚</div>`,
        className: '', iconAnchor: [13, 13],
      });
      const marker = L.marker([p.lat, p.lon], { icon }).addTo(map);
      marker.on('click', () => setSelected(p));
      return marker;
    });
  };

  const locate = () => {
    setStatus('locating');
    setErrorMsg('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        setStatus('loading');
        try {
          const data = await fetchNearbyPharmacies(lat, lon);
          setPharmacies(data);
          setStatus('ready');
          // Wait a tick for the map div to be rendered
          setTimeout(() => initMap(lat, lon, data), 100);
        } catch (e) {
          setErrorMsg('Failed to fetch pharmacies. Please try again.');
          setStatus('error');
        }
      },
      (err) => {
        setErrorMsg('Location access denied. Please allow location access and try again.');
        setStatus('error');
      }
    );
  };

  useEffect(() => {
    return () => { if (mapInstanceRef.current) mapInstanceRef.current.remove(); };
  }, []);

  if (!currentUser) return null;

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight mb-1">Pharmacy Locator</h1>
          <p className="text-sm text-muted-foreground">Find nearby pharmacies that accept your e-prescription</p>
        </div>

        {status === 'idle' && (
          <div className="clinical-card-static text-center py-16">
            <MapPin className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-sm font-medium text-foreground mb-1">Find pharmacies near you</p>
            <p className="text-xs text-muted-foreground mb-6">Uses your device location to show nearby pharmacies on a map</p>
            <button
              onClick={locate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Navigation className="w-4 h-4" /> Use My Location
            </button>
          </div>
        )}

        {(status === 'locating' || status === 'loading') && (
          <div className="clinical-card-static text-center py-16">
            <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              {status === 'locating' ? 'Getting your location…' : 'Finding nearby pharmacies…'}
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="clinical-card-static text-center py-12">
            <AlertCircle className="w-8 h-8 text-destructive mx-auto mb-3" />
            <p className="text-sm text-destructive font-medium mb-4">{errorMsg}</p>
            <button
              onClick={locate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90"
            >
              Try Again
            </button>
          </div>
        )}

        {status === 'ready' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Map */}
            <div className="lg:col-span-2">
              <div className="clinical-card-static p-0 overflow-hidden h-[480px]">
                <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
              </div>
            </div>

            {/* Sidebar list */}
            <div className="flex flex-col gap-3 max-h-[480px] overflow-y-auto pr-1">
              <p className="text-xs text-muted-foreground font-medium sticky top-0 bg-background py-1 z-10">
                {pharmacies.length} pharmac{pharmacies.length === 1 ? 'y' : 'ies'} found within 3 km
              </p>
              {pharmacies.length === 0 && (
                <div className="clinical-card-static text-center py-8">
                  <p className="text-sm text-muted-foreground">No pharmacies found nearby.</p>
                </div>
              )}
              {pharmacies.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className={`text-left clinical-card p-3 w-full transition-all ${
                    selected?.id === p.id ? 'ring-1 ring-primary border-primary/30' : ''
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div className="w-7 h-7 rounded-full bg-red-500/10 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-red-500 text-xs font-bold">✚</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{p.name}</p>
                      {p.addr && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{p.addr}</p>}
                      {p.opening_hours && (
                        <p className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                          <Clock className="w-3 h-3" /> {p.opening_hours}
                        </p>
                      )}
                      {p.phone && (
                        <p className="flex items-center gap-1 text-xs text-primary mt-0.5">
                          <Phone className="w-3 h-3" /> {p.phone}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Selected pharmacy detail */}
        {selected && status === 'ready' && (
          <div className="clinical-card-static">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                <span className="text-red-500 font-bold">✚</span>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{selected.name}</h3>
                {selected.addr && <p className="text-sm text-muted-foreground">{selected.addr}</p>}
                <div className="flex flex-wrap gap-4 mt-2">
                  {selected.phone && (
                    <a href={`tel:${selected.phone}`} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
                      <Phone className="w-3.5 h-3.5" /> {selected.phone}
                    </a>
                  )}
                  {selected.opening_hours && (
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Clock className="w-3.5 h-3.5" /> {selected.opening_hours}
                    </span>
                  )}
                  <a
                    href={`https://www.openstreetmap.org/directions?to=${selected.lat},${selected.lon}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-sm text-primary hover:underline"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Get Directions
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
