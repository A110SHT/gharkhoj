import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  MapPin, 
  Clock,
  Bed,
  Bath,
  Heart,
  Phone,
  MessageSquare
} from 'lucide-react';
import { api, type Property, resolveImageUrl } from '@/services/api';

const RecentProperties = () => {
  const [recentProperties, setRecentProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const fetchRecent = async () => {
      try {
        setLoading(true);
        const res = await api.properties.getAll(1, 12);
        // Sort by createdAt desc and take top 4 as recent
        const sorted = [...res.data].sort((a, b) => {
          const ta = new Date(a.createdAt).getTime();
          const tb = new Date(b.createdAt).getTime();
          return tb - ta;
        });
        setRecentProperties(sorted.slice(0, 4));
      } catch (err) {
        console.error('Failed to load recent properties', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRecent();
  }, []);

  const formatPrice = (value?: number) => {
    if (!value && value !== 0) return '';
    try {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
    } catch {
      return `₹${value}`;
    }
  };

  const getImageUrl = (url?: string) => resolveImageUrl(url) || '/placeholder.svg';

  const formatRelativeTime = (iso?: string) => {
    if (!iso) return '';
    const deltaMs = Date.now() - new Date(iso).getTime();
    const minutes = Math.floor(deltaMs / 60000);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    return `${days} days ago`;
  };

  return (
    <section className="py-16 bg-background">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Recently Added Properties
            </h2>
            <p className="text-lg text-muted-foreground">
              Fresh listings from verified owners and trusted agencies
            </p>
          </div>
          <Link to="/properties?sort=newest">
            <Button variant="outline">
              View All Recent
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(loading ? Array.from({ length: 4 }) : recentProperties).map((property, idx) => (
            <Card key={typeof property === 'object' ? property.id : idx} className="group hover:shadow-feature transition-smooth overflow-hidden">
              <div className="relative overflow-hidden">
                {loading ? (
                  <div className="w-full h-48 bg-muted animate-pulse" />
                ) : (
                  <img 
                    src={property.displayImage || getImageUrl(property.images?.[0])} 
                    alt={property.title}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-smooth"
                  />
                )}
                
                <div className="absolute top-3 left-3 flex flex-col gap-1">
                  {typeof property === 'object' && Date.now() - new Date(property.createdAt).getTime() < 7 * 24 * 60 * 60 * 1000 && (
                    <Badge className="bg-gradient-accent text-accent-foreground text-xs">
                      New
                    </Badge>
                  )}
                </div>

                <Button 
                  variant="ghost" 
                  size="icon"
                  className="absolute top-3 right-3 bg-background/80 hover:bg-background"
                >
                  <Heart className="w-4 h-4" />
                </Button>

                <div className="absolute bottom-3 left-3 bg-background/90 rounded px-2 py-1 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  {loading ? (
                    <div className="h-3 w-24 bg-muted animate-pulse" />
                  ) : (
                    <span className="text-xs font-medium">{formatRelativeTime(property.createdAt)}</span>
                  )}
                </div>
              </div>

              <CardContent className="p-4">
                {loading ? (
                  <div className="h-4 w-2/3 bg-muted animate-pulse mb-2" />
                ) : (
                  <Link to={`/property/${property.id}`}>
                    <h3 className="font-semibold text-foreground mb-2 hover:text-primary transition-smooth line-clamp-2 text-sm">
                      {property.title}
                    </h3>
                  </Link>
                )}
                
                <div className="flex items-center text-muted-foreground mb-3">
                  <MapPin className="w-3 h-3 mr-1" />
                  {loading ? (
                    <div className="h-3 w-32 bg-muted animate-pulse" />
                  ) : (
                    <span className="text-xs line-clamp-1">{[property.city, property.state].filter(Boolean).join(', ') || property.address}</span>
                  )}
                </div>

                <div className="flex items-center gap-3 mb-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Bed className="w-3 h-3" />
                    {loading ? <div className="h-3 w-6 bg-muted animate-pulse" /> : <span>{property.bedrooms}</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    <Bath className="w-3 h-3" />
                    {loading ? <div className="h-3 w-6 bg-muted animate-pulse" /> : <span>{property.bathrooms}</span>}
                  </div>
                  {loading ? <div className="h-3 w-16 bg-muted animate-pulse" /> : <span>{property.squareFeet} sq ft</span>}
                </div>

                <div className="flex items-center justify-between mb-3">
                  <div>
                    {loading ? (
                      <div className="h-4 w-20 bg-muted animate-pulse" />
                    ) : (
                      <span className="text-lg font-bold text-primary">{formatPrice(property.price)}</span>
                    )}
                  </div>
                </div>

                <div className="flex gap-1">
                  <Button variant="outline" size="sm" className="flex-1 text-xs h-8">
                    <Phone className="w-3 h-3 mr-1" />
                    Call
                  </Button>
                  <Button variant="cta" size="sm" className="flex-1 text-xs h-8">
                    <MessageSquare className="w-3 h-3 mr-1" />
                    Chat
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default RecentProperties;