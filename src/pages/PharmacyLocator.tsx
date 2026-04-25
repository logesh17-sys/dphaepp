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
  const routingControlRef = useRef<any>(null);
  const userCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  
  const [status, setStatus] = useState<'idle' | 'locating' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [selected, setSelected] = useState<Pharmacy | null>(null);
  const [instructions, setInstructions] = useState<any[]>([]);
  const markersRef = useRef<Map<number, any>>(new Map());

  // Load Leaflet & Routing Machine
  useEffect(() => {
    if ((window as any).L) return;
    
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    const routingLink = document.createElement('link');
    routingLink.rel = 'stylesheet';
    routingLink.href = 'https://unpkg.com/leaflet-routing-machine@latest/dist/leaflet-routing-machine.css';
    document.head.appendChild(routingLink);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    document.head.appendChild(script);

    script.onload = () => {
      const routingScript = document.createElement('script');
      routingScript.src = 'https://unpkg.com/leaflet-routing-machine@latest/dist/leaflet-routing-machine.js';
      document.head.appendChild(routingScript);
    };
  }, []);

  const initMap = (lat: number, lon: number, data: Pharmacy[]) => {
    if (!mapRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      markersRef.current.clear();
    }

    const map = L.map(mapRef.current, { zoomControl: false }).setView([lat, lon], 15);
    mapInstanceRef.current = map;
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap contributors © CARTO',
    }).addTo(map);

    const userIcon = L.divIcon({
      html: `<div style="width:16px;height:16px;background:#3B82F6;border:3px solid white;border-radius:50%;box-shadow:0 0 10px rgba(59,130,246,0.5)"></div>`,
      className: '', iconAnchor: [8, 8],
    });
    L.marker([lat, lon], { icon: userIcon }).addTo(map).bindPopup('<strong>Your Location</strong>');

    data.forEach((p) => {
      const icon = L.divIcon({
        html: `<div class="pharmacy-marker" style="width:28px;height:28px;background:#DC2626;border:2px solid white;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.3);color:white;font-weight:bold;transition:all 0.2s">✚</div>`,
        className: '', iconAnchor: [14, 14],
      });
      const marker = L.marker([p.lat, p.lon], { icon }).addTo(map);
      marker.on('click', () => setSelected(p));
      markersRef.current.set(p.id, marker);
    });
  };

  const drawRoute = (targetLat: number, targetLon: number) => {
    const L = (window as any).L;
    if (!L || !mapInstanceRef.current || !userCoordsRef.current) return;

    if (routingControlRef.current) {
      mapInstanceRef.current.removeControl(routingControlRef.current);
    }

    const control = L.Routing.control({
      waypoints: [
        L.latLng(userCoordsRef.current.lat, userCoordsRef.current.lon),
        L.latLng(targetLat, targetLon)
      ],
      routeWhileDragging: false,
      addWaypoints: false,
      show: false,
      createMarker: () => null,
      lineOptions: {
        styles: [{ color: '#3B82F6', opacity: 0.8, weight: 6 }]
      }
    });

    control.on('routesfound', (e: any) => {
      const routes = e.routes;
      if (routes && routes[0]) {
        setInstructions(routes[0].instructions);
      }
    });

    control.addTo(mapInstanceRef.current);
    routingControlRef.current = control;
  };

  const locate = () => {
    setStatus('locating');
    setErrorMsg('');
    setInstructions([]);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        userCoordsRef.current = { lat, lon };
        setStatus('loading');
        try {
          const data = await fetchNearbyPharmacies(lat, lon);
          setPharmacies(data);
          setStatus('ready');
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
    if (selected && mapInstanceRef.current) {
      // Highlight marker
      markersRef.current.forEach((marker, id) => {
        const el = marker.getElement();
        if (el) {
          const isSelected = id === selected.id;
          el.style.transform = isSelected ? `${el.style.transform} scale(1.4)` : el.style.transform.replace(' scale(1.4)', '');
          el.style.zIndex = isSelected ? '1000' : '1';
          el.querySelector('div').style.background = isSelected ? '#3B82F6' : '#DC2626';
          el.querySelector('div').style.boxShadow = isSelected ? '0 0 15px rgba(59,130,246,0.6)' : '0 2px 8px rgba(0,0,0,.3)';
        }
      });

      mapInstanceRef.current.flyTo([selected.lat, selected.lon], 16, { duration: 1.5 });
      drawRoute(selected.lat, selected.lon);
    }
  }, [selected]);

  useEffect(() => {
    return () => { if (mapInstanceRef.current) mapInstanceRef.current.remove(); };
  }, []);

  if (!currentUser) return null;

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight mb-1">Pharmacy Locator</h1>
          <p className="text-sm text-muted-foreground">Find nearby pharmacies and get instant routes</p>
        </div>

        {status === 'idle' && (
          <div className="clinical-card-static text-center py-16">
            <MapPin className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-sm font-medium text-foreground mb-1">Find pharmacies near you</p>
            <p className="text-xs text-muted-foreground mb-6">Uses OpenStreetMap to show nearby pharmacies and draw routes</p>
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
            <div className="lg:col-span-2 space-y-4">
              <div className="clinical-card-static p-0 overflow-hidden h-[460px] relative shadow-lg">
                <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
                {selected && (
                  <div className="absolute top-4 left-4 z-[1000] bg-background/95 backdrop-blur shadow-xl border border-border/50 p-4 rounded-2xl max-w-[280px] animate-in fade-in slide-in-from-left-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                      <p className="text-[10px] font-bold text-primary uppercase tracking-[0.1em]">Navigation Active</p>
                    </div>
                    <p className="text-sm font-bold text-foreground truncate">{selected.name}</p>
                    <p className="text-[11px] text-muted-foreground line-clamp-2 mt-1 leading-relaxed">{selected.addr}</p>
                  </div>
                )}
              </div>

              {/* Turn-by-Turn Instructions */}
              {instructions.length > 0 && (
                <div className="clinical-card-static p-5 animate-in fade-in slide-in-from-bottom-4">
                  <div className="flex items-center gap-3 mb-4 border-b border-border pb-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Navigation className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">Turn-by-Turn Directions</h3>
                      <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium">Step-by-step navigation</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar">
                    {instructions.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-3 group">
                        <div className="flex flex-col items-center shrink-0 mt-1">
                          <div className="w-5 h-5 rounded-full border-2 border-primary/30 flex items-center justify-center text-[10px] font-bold text-primary bg-background group-hover:border-primary transition-colors">
                            {idx + 1}
                          </div>
                          {idx < instructions.length - 1 && (
                            <div className="w-0.5 h-full bg-gradient-to-b from-primary/30 to-transparent min-h-[12px]" />
                          )}
                        </div>
                        <div className="pb-2">
                          <p className="text-sm text-foreground/90 group-hover:text-foreground transition-colors leading-snug">
                            {step.text}
                          </p>
                          <p className="text-[10px] font-bold text-muted-foreground/60 uppercase mt-0.5 tracking-tight">
                            {Math.round(step.distance)} meters
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar list */}
            <div className="flex flex-col gap-3 max-h-[700px] overflow-y-auto pr-1 custom-scrollbar">
              <div className="sticky top-0 bg-background/90 backdrop-blur-sm py-3 z-10 border-b border-border mb-2">
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest px-1">
                  {pharmacies.length} Nearby Pharmacies
                </p>
              </div>
              {pharmacies.length === 0 && (
                <div className="clinical-card-static text-center py-12">
                  <MapPin className="w-8 h-8 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground font-medium">No pharmacies found within 3 km.</p>
                </div>
              )}
              {pharmacies.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className={`text-left clinical-card px-4.5 py-6 w-full transition-all duration-300 relative group overflow-hidden flex items-center gap-4 ${
                    selected?.id === p.id ? 'ring-2 ring-primary bg-primary/5 border-primary/20 translate-x-1' : 'hover:bg-muted/40'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300 ${
                    selected?.id === p.id ? 'bg-primary text-white shadow-lg shadow-primary/30' : 'bg-red-500/10 text-red-500 group-hover:bg-red-500/20'
                  }`}>
                    <span className="text-xs font-bold">✚</span>
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">{p.name}</p>
                      {selected?.id === p.id && (
                        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary text-white text-[8px] font-black uppercase tracking-tighter shrink-0">
                          <Navigation className="w-2 h-2 fill-current" /> Active
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5 truncate opacity-70">{p.addr}</p>
                  </div>
                  <div className={`absolute right-3 opacity-20 transition-transform ${selected?.id === p.id ? 'rotate-90 text-primary opacity-100' : 'group-hover:translate-x-1'}`}>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="9 5l7 7-7 7" /></svg>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
