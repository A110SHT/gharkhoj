import React from 'react';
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

const PropertyCategories = () => {
  const categories = [
    {
      id: 'rooms',
      title: 'Single Rooms',
      description: 'Perfect for students and working professionals',
      icon: Hotel,
      count: '2,500+',
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=300&fit=crop',
      link: '/properties?type=room'
    },
    {
      id: 'flats',
      title: '1-2 BHK Flats',
      description: 'Comfortable apartments for couples and small families',
      icon: Home,
      count: '1,800+',
      image: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400&h=300&fit=crop',
      link: '/properties?type=flat'
    },
    {
      id: 'villas',
      title: '3+ BHK Houses',
      description: 'Spacious homes for large families',
      icon: Building,
      count: '950+',
      image: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400&h=300&fit=crop',
      link: '/properties?type=house'
    }
  ];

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
                      <span className="text-2xl font-bold">{category.count}</span>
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