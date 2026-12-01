import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Home, 
  Building, 
  Hotel, 
  MapPin,
  ArrowRight
} from 'lucide-react';
import { api } from '@/services/api';

type CategoryItem = {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  count: number;
  image: string;
  link: string;
};

const PropertyCategories: React.FC<{ tiles?: Array<{ typeKey: string; label?: string; showCount: boolean; imageUrl?: string }> }> = ({ tiles }) => {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const dd = await api.settings.getDropdowns();
        const fromSettings = Array.isArray(tiles) && tiles.length > 0 ? tiles : undefined;
        const typesRaw = (dd?.propertyTypes ?? dd?.groups?.['Property Types'] ?? []) as string[];
        const types = (!fromSettings && typesRaw && typesRaw.length > 0 ? typesRaw : ['Room', 'Apartment', 'House']).slice(0, 3);

        const imageForType = (t: string) => {
          const k = String(t).toLowerCase();
          if (/room|studio|single/.test(k)) return 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=300&fit=crop';
          if (/apartment|flat/.test(k)) return 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400&h=300&fit=crop';
          if (/house|villa|bungalow/.test(k)) return 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400&h=300&fit=crop';
          return '/placeholder.svg';
        };

        const iconForType = (t: string) => {
          const k = String(t).toLowerCase();
          if (/room|studio|single/.test(k)) return Hotel;
          if (/apartment|flat/.test(k)) return Home;
          if (/house|villa|bungalow/.test(k)) return Building;
          return Home;
        };

        const summary = await api.home.getSummary();
        const typeCounts = summary?.types ?? {};
        const getCount = (key: string) => {
          const k = String(key || '').trim();
          const direct = typeCounts?.[k];
          if (typeof direct === 'number') return Number(direct);
          const matchKey = Object.keys(typeCounts || {}).find(x => x.trim().toLowerCase() === k.toLowerCase());
          return Number(typeCounts?.[matchKey || ''] ?? 0);
        };
        const results: CategoryItem[] = fromSettings ? (
          fromSettings.slice(0, 3).map((tile) => {
            const t = String(tile.typeKey || '').trim() || 'Type';
            const title = String(tile.label || t);
            return {
              id: t.toLowerCase().replace(/\s+/g, '-'),
              title,
              description: `Browse ${title.toLowerCase()} listings from trusted owners and agencies`,
              icon: iconForType(t),
              count: tile.showCount ? getCount(t) : 0,
              image: tile.imageUrl || imageForType(t),
              link: `/properties?propertyTypes=${encodeURIComponent(t)}`,
            } as CategoryItem;
          })
        ) : (
          types.map((t) => ({
            id: t.toLowerCase().replace(/\s+/g, '-'),
            title: t,
            description: `Browse ${t.toLowerCase()} listings from trusted owners and agencies`,
            icon: iconForType(t),
            count: getCount(t),
            image: imageForType(t),
            link: `/properties?propertyTypes=${encodeURIComponent(t)}`,
          } as CategoryItem))
        );

        if (!active) return;
        setCategories(results);
      } catch (err) {
        if (!active) return;
        // Fallback static items if dynamic load fails
        setCategories([
          {
            id: 'room',
            title: 'Room',
            description: 'Perfect for students and working professionals',
            icon: Hotel,
            count: 0,
            image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=300&fit=crop',
            link: '/properties?propertyTypes=Room',
          },
          {
            id: 'apartment',
            title: 'Apartment',
            description: 'Comfortable flats for couples and small families',
            icon: Home,
            count: 0,
            image: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400&h=300&fit=crop',
            link: '/properties?propertyTypes=Apartment',
          },
          {
            id: 'house',
            title: 'House',
            description: 'Spacious homes for large families',
            icon: Building,
            count: 0,
            image: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400&h=300&fit=crop',
            link: '/properties?propertyTypes=House',
          },
        ]);
      } finally {
        setLoading(false);
      }
    };
    const defer = (cb: () => void) => {
      const w = window as any;
      if (typeof w.requestIdleCallback === 'function') {
        w.requestIdleCallback(cb);
      } else {
        setTimeout(cb, 0);
      }
    };
    defer(fetchCategories);
    return () => { active = false; };
  }, [tiles]);

  return (
    <section className="py-16 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Find Your Perfect Home
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Browse through our wide range of property types to find exactly what you're looking for
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {categories.map((category) => {
            const IconComponent = category.icon;
            return (
              <Card key={category.id} className="group hover:shadow-feature transition-smooth overflow-hidden">
                <div className="relative h-48 overflow-hidden">
                  <img 
                    src={category.image} 
                    alt={category.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-smooth"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-4 left-4 text-white">
                    <div className="flex items-center gap-2 mb-2">
                      <IconComponent className="w-6 h-6" />
                      <span className="text-2xl font-bold">{new Intl.NumberFormat('en-IN').format(category.count)}+</span>
                    </div>
                    <p className="text-sm opacity-90">Available Properties</p>
                  </div>
                </div>
                
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold text-foreground mb-2">
                    {category.title}
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    {category.description}
                  </p>
                  <Link to={category.link}>
                    <Button variant="outline" className="w-full group">
                      Browse {category.title}
                      <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-smooth" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default PropertyCategories;