import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  MapPin, 
  Bed, 
  Bath, 
  Wifi, 
  Car, 
  Heart,
  Star,
  Phone,
  MessageSquare
} from 'lucide-react';
import { api, type Property, resolveImageUrl } from '@/services/api';

const FeaturedProperties = () => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        setLoading(true);
        const res = await api.properties.getAll(1, 9);
        // Take first 3 as featured display
        setProperties(res.data);
      } catch (err) {
        console.error('Failed to load properties', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  const displayProperties = properties.slice(0, 3);

  const formatPrice = (value?: number) => {
    if (!value && value !== 0) return '';
    try {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
    } catch {
      return `₹${value}`;
    }
  };

  const getImageUrl = (url?: string) => resolveImageUrl(url) || '/placeholder.svg';

  return (
    <section className="py-16 bg-secondary/30">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Featured Properties
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Hand-picked properties from verified owners and top-rated agencies
          </p>
        </div>

        {/* Properties Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {(loading ? Array.from({ length: 3 }) : displayProperties).map((property, idx) => (
            <Card key={typeof property === 'object' ? property.id : idx} className="group hover:shadow-feature transition-smooth overflow-hidden">
              {/* Property Image */}
              <div className="relative overflow-hidden">
                {loading ? (
                  <div className="w-full h-64 bg-muted animate-pulse" />
                ) : (
                  <img 
                    src={property.displayImage || getImageUrl(property.images?.[0])} 
                    alt={property.title}
                    className="w-full h-64 object-cover group-hover:scale-105 transition-smooth"
                  />
                )}
                
                {/* Heart Icon */}
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="absolute top-4 right-4 bg-background/80 hover:bg-background"
                >
                  <Heart className="w-4 h-4" />
                </Button>
              </div>

              <CardContent className="p-6">
                {/* Property Title & Location */}
                {loading ? (
                  <div className="h-6 w-2/3 bg-muted animate-pulse mb-2" />
                ) : (
                  <Link to={`/property/${property.id}`}>
                    <h3 className="text-xl font-semibold text-foreground mb-2 hover:text-primary transition-smooth line-clamp-1">
                      {property.title}
                    </h3>
                  </Link>
                )}
                <div className="flex items-center text-muted-foreground mb-3">
                  <MapPin className="w-4 h-4 mr-1" />
                  {loading ? (
                    <div className="h-4 w-40 bg-muted animate-pulse" />
                  ) : (
                    <span className="text-sm">{[property.city, property.state].filter(Boolean).join(', ') || property.address}</span>
                  )}
                </div>

                {/* Property Details */}
                <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Bed className="w-4 h-4" />
                    {loading ? <div className="h-4 w-6 bg-muted animate-pulse" /> : <span>{property.bedrooms}</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    <Bath className="w-4 h-4" />
                    {loading ? <div className="h-4 w-6 bg-muted animate-pulse" /> : <span>{property.bathrooms}</span>}
                  </div>
                  <div>
                    {loading ? <div className="h-4 w-16 bg-muted animate-pulse" /> : <span>{property.squareFeet} sq ft</span>}
                  </div>
                </div>

                {/* Amenities */}
                {!loading && (
                  <div className="flex flex-wrap gap-1 mb-4">
                    {property.amenities?.slice(0, 3).map((amenity) => (
                      <Badge key={amenity} variant="outline" className="text-xs">
                        {amenity}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Price & Owner */}
                <div className="flex items-center justify-between">
                  <div>
                    {loading ? (
                      <div className="h-6 w-24 bg-muted animate-pulse" />
                    ) : (
                      <span className="text-2xl font-bold text-primary">{formatPrice(property.price)}</span>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">by</div>
                    {loading ? (
                      <div className="h-4 w-24 bg-muted animate-pulse" />
                    ) : (
                      <div className="text-sm font-medium text-foreground">{property.ownerName}</div>
                    )}
                  </div>
                </div>
              </CardContent>

              <CardFooter className="p-6 pt-0 flex gap-2">
                <Button variant="outline" size="sm" className="flex-1">
                  <Phone className="w-4 h-4 mr-2" />
                  Call
                </Button>
                <Button variant="cta" size="sm" className="flex-1">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Contact
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* View All Button */}
        <div className="text-center mt-12">
          <Link to="/properties">
            <Button variant="hero" size="lg">
              View All Properties
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FeaturedProperties;