import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, TrendingUp } from 'lucide-react';

const PopularAreas = () => {
  const areas = [
    {
      name: 'Koramangala',
      city: 'Bangalore',
      properties: 450,
      avgPrice: '₹22,000',
      trend: '+15%',
      image: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600&h=400&fit=crop',
      trending: true
    },
    {
      name: 'HSR Layout',
      city: 'Bangalore', 
      properties: 380,
      avgPrice: '₹19,500',
      trend: '+12%',
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&h=400&fit=crop',
      trending: true
    },
    {
      name: 'Whitefield',
      city: 'Bangalore',
      properties: 320,
      avgPrice: '₹28,000',
      trend: '+8%',
      image: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1f?w=600&h=400&fit=crop',
      trending: false
    },
    {
      name: 'Marathahalli',
      city: 'Bangalore',
      properties: 280,
      avgPrice: '₹17,800',
      trend: '+10%',
      image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop',
      trending: false
    },
    {
      name: 'Indiranagar',
      city: 'Bangalore',
      properties: 240,
      avgPrice: '₹25,500',
      trend: '+18%',
      image: 'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?w=600&h=400&fit=crop',
      trending: true
    },
    {
      name: 'Electronic City',
      city: 'Bangalore',
      properties: 190,
      avgPrice: '₹16,200',
      trend: '+7%',
      image: 'https://images.unsplash.com/photo-1555636222-cae831e670b3?w=600&h=400&fit=crop',
      trending: false
    }
  ];

  return (
    <section className="py-16 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Popular Areas in Bangalore
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover the most sought-after neighborhoods with the best rental options
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {areas.map((area) => (
            <Link key={area.name} to={`/search?location=${area.name}`}>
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
                    <div className="flex items-center gap-1 mb-1">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm">{area.city}</span>
                    </div>
                    <h3 className="text-xl font-bold">{area.name}</h3>
                  </div>
                </div>

                <CardContent className="p-4">
                  <div className="flex justify-between items-center mb-2">
                    <div>
                      <span className="text-2xl font-bold text-primary">{area.avgPrice}</span>
                      <span className="text-sm text-muted-foreground ml-1">/month avg</span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-green-600">{area.trend}</div>
                      <div className="text-xs text-muted-foreground">price trend</div>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {area.properties} properties available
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