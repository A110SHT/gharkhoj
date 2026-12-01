import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, TrendingUp } from 'lucide-react';
import { api } from '@/services/api';

type AreaItem = {
  name: string;
  city?: string;
  properties: number;
  avgPrice?: number; // optional; show only if available
  trendPct?: number; // optional; show only if available
  image: string;
  trending?: boolean;
};

const PopularAreas: React.FC<{ areas?: string[] }> = ({ areas: propsAreas }) => {
  const [areas, setAreas] = useState<AreaItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fallbackAreas = useMemo(() => [
    { name: 'Sanepa', city: 'Kathmandu', image: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1f?w=600&h=400&fit=crop' },
    { name: 'Jhamsikhel', city: 'Lalitpur', image: 'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?w=600&h=400&fit=crop' },
    { name: 'Baneshwor', city: 'Kathmandu', image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&h=400&fit=crop' },
    { name: 'Jawalakhel', city: 'Lalitpur', image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop' },
    { name: 'Thamel', city: 'Kathmandu', image: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600&h=400&fit=crop' },
    { name: 'Bhaisepati', city: 'Lalitpur', image: 'https://images.unsplash.com/photo-1555636222-cae831e670b3?w=600&h=400&fit=crop' },
  ], []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const dd = await api.settings.getDropdowns();
        const provided = Array.isArray(propsAreas) && propsAreas.length > 0 ? propsAreas : undefined;
        const groupBased = dd?.groups?.['Popular Areas'] || dd?.groups?.['Areas'] || dd?.groups?.['Cities'] || [];
        const base = provided || groupBased;
        const seeds = (base.length ? base.map((n: string) => ({ name: n })) : fallbackAreas).slice(0, 6);

        const pickImage = (n: string) => {
          const k = n.toLowerCase();
          if (k.includes('sanepa')) return 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1f?w=600&h=400&fit=crop';
          if (k.includes('jhamsikhel')) return 'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?w=600&h=400&fit=crop';
          if (k.includes('baneshwor')) return 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&h=400&fit=crop';
          if (k.includes('jawalakhel')) return 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop';
          if (k.includes('thamel')) return 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600&h=400&fit=crop';
          if (k.includes('bhaisepati')) return 'https://images.unsplash.com/photo-1555636222-cae831e670b3?w=600&h=400&fit=crop';
          return '/placeholder.svg';
        };

        const summary = await api.home.getSummary();
        const names = seeds.map((s: any) => String(s.name || ''));
        const counts = summary?.areas ?? {};
        const getCount = (key: string) => {
          const k = String(key || '').trim();
          const direct = counts?.[k];
          if (typeof direct === 'number') return Number(direct);
          const matchKey = Object.keys(counts || {}).find(x => x.trim().toLowerCase() === k.toLowerCase());
          return Number(counts?.[matchKey || ''] ?? 0);
        };
        const results: AreaItem[] = seeds.map((seed: any) => {
          const name = String(seed.name || '');
          const city = seed.city as string | undefined;
          const img = seed.image as string | undefined;
          const count = getCount(name);
          return { name, city, properties: count, image: img || pickImage(name) };
        });

        // Mark top 3 by count as trending
        results.sort((a, b) => b.properties - a.properties);
        const withTrend = results.map((r, idx) => ({ ...r, trending: idx < 3 }));

        if (active) setAreas(withTrend);
      } catch (e) {
        if (active) setAreas(fallbackAreas.map(f => ({ ...f, properties: 0 })));
      } finally {
        if (active) setLoading(false);
      }
    };
    // Defer counts to after first paint to improve TTI
    const defer = (cb: () => void) => {
      const w = window as any;
      if (typeof w.requestIdleCallback === 'function') {
        w.requestIdleCallback(cb);
      } else {
        setTimeout(cb, 0);
      }
    };
    defer(load);
    return () => { active = false; };
  }, [fallbackAreas, propsAreas]);

  return (
    <section className="py-16 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Popular Areas
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover sought-after neighborhoods with lots of great rental options
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {areas.map((area) => (
            <Link key={area.name} to={`/properties?location=${encodeURIComponent(area.name)}`}>
              <Card className="group hover:shadow-feature transition-smooth overflow-hidden h-full">
                <div className="relative h-48 overflow-hidden">
                  <img 
                    src={area.image} 
                    alt={area.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-smooth"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  
                  {area.trending && (
                    <Badge className="absolute top-4 left-4 bg-gradient-accent text-accent-foreground">
                      <TrendingUp className="w-3 h-3 mr-1" />
                      Trending
                    </Badge>
                  )}

                  <div className="absolute bottom-4 left-4 text-white">
                    {area.city && (
                      <div className="flex items-center gap-1 mb-1">
                        <MapPin className="w-4 h-4" />
                        <span className="text-sm">{area.city}</span>
                      </div>
                    )}
                    <h3 className="text-xl font-bold">{area.name}</h3>
                  </div>
                </div>

                <CardContent className="p-4">
                  {typeof area.avgPrice === 'number' && typeof area.trendPct === 'number' ? (
                    <div className="flex justify-between items-center mb-2">
                      <div>
                        <span className="text-2xl font-bold text-primary">
                          {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(area.avgPrice)}
                        </span>
                        <span className="text-sm text-muted-foreground ml-1">/month avg</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-green-600">{area.trendPct > 0 ? `+${area.trendPct}%` : `${area.trendPct}%`}</div>
                        <div className="text-xs text-muted-foreground">price trend</div>
                      </div>
                    </div>
                  ) : null}
                  <div className="text-sm text-muted-foreground">
                    {new Intl.NumberFormat('en-IN').format(area.properties)} properties available
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PopularAreas;