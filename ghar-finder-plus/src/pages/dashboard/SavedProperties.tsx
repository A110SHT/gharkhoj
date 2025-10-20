import React from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Heart, MapPin, Bed, Bath, Home, X } from 'lucide-react';

const SavedProperties = () => {
  const savedProperties = [
    {
      id: 1,
      title: "Luxury Apartment in Downtown",
      location: "Mumbai, Maharashtra",
      price: 2500000,
      bedrooms: 3,
      bathrooms: 2,
      type: "Apartment",
      savedDate: "2024-01-15",
      image: "/placeholder.svg"
    },
    {
      id: 2,
      title: "Modern Villa with Garden",
      location: "Pune, Maharashtra", 
      price: 4200000,
      bedrooms: 4,
      bathrooms: 3,
      type: "Villa",
      savedDate: "2024-01-12",
      image: "/placeholder.svg"
    }
  ];

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Admin', 'Landlord', 'Tenant']}>
        <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Saved Properties</h1>
            <p className="text-muted-foreground">Properties you've saved for later</p>
          </div>
          <Badge variant="secondary">{savedProperties.length} Properties</Badge>
        </div>

        {savedProperties.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No saved properties yet</h3>
              <p className="text-muted-foreground mb-4">Start browsing properties and save your favorites</p>
              <Button>Browse Properties</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedProperties.map((property) => (
              <Card key={property.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-video bg-muted relative">
                  <img 
                    src={property.image} 
                    alt={property.title}
                    className="w-full h-full object-cover"
                  />
                  <Button 
                    size="icon" 
                    variant="destructive"
                    className="absolute top-2 right-2"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  <Badge className="absolute bottom-2 left-2">
                    Saved {new Date(property.savedDate).toLocaleDateString()}
                  </Badge>
                </div>
                
                <CardContent className="p-4 space-y-3">
                  <div>
                    <h3 className="font-semibold text-lg">{property.title}</h3>
                    <p className="text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {property.location}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Bed className="h-4 w-4" />
                      {property.bedrooms} Bed
                    </span>
                    <span className="flex items-center gap-1">
                      <Bath className="h-4 w-4" />
                      {property.bathrooms} Bath
                    </span>
                    <Badge variant="secondary">
                      <Home className="h-3 w-3 mr-1" />
                      {property.type}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-bold text-primary">
                      ₹{property.price.toLocaleString('en-IN')}
                    </span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">Contact</Button>
                      <Button size="sm">View Details</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
};

export default SavedProperties;