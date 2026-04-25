import { useEffect, useRef, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { MapPin, Phone, Clock, Loader2, AlertCircle, Navigation, Star } from 'lucide-react';

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

interface Pharmacy {
  id: string;
  name: string;
  lat: number;
  lon: number;
  phone?: string;
  opening_hours?: string;
  addr?: string;
  rating?: number;
  user_ratings_total?: number;
  open_now?: boolean;
}

export default function PharmacyLocator() {
  const { currentUser } = useAuth();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const [status, setStatus] = useState<'idle' | 'locating' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [selected, setSelected] = useState<Pharmacy | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);

  // Load Google Maps API once
  useEffect(() => {
    if ((window as any).google?.maps) return;
    
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_KEY}&libraries=places`;
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);

    script.onload = () => {
      console.log('Google Maps loaded');
    };
  }, []);

  const initMapAndSearch = (lat: number, lon: number) => {
    if (!mapRef.current || !(window as any).google?.maps) return;

    const google = (window as any).google;
    const center = { lat, lng: lon };

    // Initialize Map
    const map = new google.maps.Map(mapRef.current, {
      center,
      zoom: 15,
      styles: [
        { elementType: 'geometry', stylers: [{ color: '#111e33' }] },
        { elementType: 'labels.text.stroke', stylers: [{ color: '#111e33' }] },
        { elementType: 'labels.text.fill', stylers: [{ color: '#637796' }] },
        { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
        { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
        { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#263c3f' }] },
        { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#6b9a76' }] },
        { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1a2b45' }] },
        { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1a2b45' }] },
        { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca5b9' }] },
        { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#2b3d5b' }] },
        { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#07101f' }] },
      ],
      disableDefaultUI: true,
      zoomControl: true,
    });
    mapInstanceRef.current = map;

    // User marker
    new google.maps.Marker({
      position: center,
      map,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        fillColor: '#3B82F6',
        fillOpacity: 1,
        strokeColor: '#FFFFFF',
        strokeWeight: 2,
        scale: 7,
      },
      title: 'Your Location',
    });

    // Places Search
    const service = new google.maps.places.PlacesService(map);
    service.nearbySearch(
      { location: center, radius: 3000, type: 'pharmacy' },
      (results, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && results) {
          const mapped: Pharmacy[] = results.map(r => ({
            id: r.place_id || Math.random().toString(),
            name: r.name || 'Pharmacy',
            lat: r.geometry?.location?.lat() || 0,
            lon: r.geometry?.location?.lng() || 0,
            addr: r.vicinity,
            rating: r.rating,
            user_ratings_total: r.user_ratings_total,
            open_now: r.opening_hours?.isOpen(),
          }));
          setPharmacies(mapped);
          setStatus('ready');

          // Create pharmacy markers
          markersRef.current = mapped.map(p => {
            const marker = new google.maps.Marker({
              position: { lat: p.lat, lng: p.lon },
              map,
              title: p.name,
              icon: {
                path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
                fillColor: '#EF4444',
                fillOpacity: 1,
                strokeWeight: 1,
                strokeColor: '#FFFFFF',
                scale: 1.5,
                anchor: new google.maps.Point(12, 24),
              }
            });
            marker.addListener('click', () => setSelected(p));
            return marker;
          });
        } else {
          setErrorMsg('No pharmacies found in this area.');
          setStatus('error');
        }
      }
    );
  };

  const locate = () => {
    setStatus('locating');
    setErrorMsg('');
    if (!GOOGLE_MAPS_KEY || GOOGLE_MAPS_KEY === 'your_google_maps_api_key_here') {
      setErrorMsg('Google Maps API Key is missing. Please add VITE_GOOGLE_MAPS_API_KEY to your .env file.');
      setStatus('error');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        setStatus('loading');
        // Wait for google maps to be available
        const checkGoogle = setInterval(() => {
          if ((window as any).google?.maps) {
            clearInterval(checkGoogle);
            initMapAndSearch(lat, lon);
          }
        }, 100);
        // Timeout after 10s
        setTimeout(() => clearInterval(checkGoogle), 10000);
      },
      (err) => {
        setErrorMsg('Location access denied. Please allow location access and try again.');
        setStatus('error');
      }
    );
  };

  useEffect(() => {
    if (selected && mapInstanceRef.current) {
      mapInstanceRef.current.panTo({ lat: selected.lat, lng: selected.lon });
    }
  }, [selected]);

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
            <p className="text-xs text-muted-foreground mb-6">Uses Google Maps to show verified pharmacies and ratings</p>
            <button
              onClick={locate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Navigation className="w-4 h-4" /> Use Google Maps Location
            </button>
          </div>
        )}

        {(status === 'locating' || status === 'loading') && (
          <div className="clinical-card-static text-center py-16">
            <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              {status === 'locating' ? 'Getting your location…' : 'Finding verified pharmacies via Google…'}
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
              <div className="clinical-card-static p-0 overflow-hidden h-[520px]">
                <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
              </div>
            </div>

            {/* Sidebar list */}
            <div className="flex flex-col gap-3 max-h-[520px] overflow-y-auto pr-1 custom-scrollbar">
              <p className="text-xs text-muted-foreground font-medium sticky top-0 bg-background/95 backdrop-blur-sm py-2 z-10">
                {pharmacies.length} pharmacies found near you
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
                  className={`text-left clinical-card p-3 w-full transition-all hover:bg-muted/30 ${
                    selected?.id === p.id ? 'ring-1 ring-primary bg-primary/5 border-primary/20' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-red-500 text-xs font-bold">✚</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate">{p.name}</p>
                      {p.addr && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{p.addr}</p>}
                      <div className="flex items-center gap-3 mt-1.5">
                        {p.rating && (
                          <div className="flex items-center gap-1 text-[11px] text-amber-500 font-medium">
                            <Star className="w-3 h-3 fill-current" /> {p.rating}
                          </div>
                        )}
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${p.open_now ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                          {p.open_now ? 'OPEN' : 'CLOSED'}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Selected pharmacy detail */}
        {selected && status === 'ready' && (
          <div className="clinical-card-static border-primary/20 bg-primary/5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center shrink-0 border border-red-500/20">
                <span className="text-red-500 font-bold text-lg">✚</span>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-semibold text-lg text-foreground">{selected.name}</h3>
                  {selected.rating && (
                    <div className="flex items-center gap-1 text-sm text-amber-500 font-bold bg-amber-500/5 px-2 py-0.5 rounded-full">
                      <Star className="w-3.5 h-3.5 fill-current" /> {selected.rating}
                      <span className="text-muted-foreground font-normal text-xs ml-1">({selected.user_ratings_total})</span>
                    </div>
                  )}
                </div>
                {selected.addr && <p className="text-sm text-muted-foreground">{selected.addr}</p>}
                
                <div className="flex flex-wrap gap-4 mt-4">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lon}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-all shadow-sm shadow-primary/20"
                  >
                    <Navigation className="w-4 h-4" /> Get Directions on Google Maps
                  </a>
                  
                  {selected.phone && (
                    <a href={`tel:${selected.phone}`} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted border border-border text-sm font-medium hover:bg-muted/80 transition-all">
                      <Phone className="w-4 h-4" /> Call Pharmacy
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
