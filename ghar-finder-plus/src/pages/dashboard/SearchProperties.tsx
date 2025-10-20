import React, { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, MapPin, Bed, Bath, Home, Heart } from 'lucide-react';
import BudgetRangeSlider from '@/components/BudgetRangeSlider';

const SearchProperties = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [budget, setBudget] = useState<[number, number]>([0, 10000000]);

  const properties = [
    {
      id: 1,
      title: "Luxury Apartment in Downtown",
      location: "Mumbai, Maharashtra",
      price: 2500000,
      bedrooms: 3,
      bathrooms: 2,
      type: "Apartment",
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
      image: "/placeholder.svg"
    },
    {
      id: 3,
      title: "Cozy Studio Near IT Park",
      location: "Bangalore, Karnataka",
      price: 1800000,
      bedrooms: 1,
      bathrooms: 1,
      type: "Studio",
      image: "/placeholder.svg"
    }
  ];

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Admin', 'Landlord', 'Tenant']}>
        <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Search Properties</h1>
          <p className="text-muted-foreground">Find your perfect home</p>
        </div>

        {/* Search Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Search Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input
                placeholder="Search by location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
              />
              
              <Select value={propertyType} onValueChange={setPropertyType}>
                <SelectTrigger>
                  <SelectValue placeholder="Property Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="apartment">Apartment</SelectItem>
                  <SelectItem value="villa">Villa</SelectItem>
                  <SelectItem value="studio">Studio</SelectItem>
                  <SelectItem value="penthouse">Penthouse</SelectItem>
                </SelectContent>
              </Select>

              <Select value={bedrooms} onValueChange={setBedrooms}>
                <SelectTrigger>
                  <SelectValue placeholder="Bedrooms" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 Bedroom</SelectItem>
                  <SelectItem value="2">2 Bedrooms</SelectItem>
                  <SelectItem value="3">3 Bedrooms</SelectItem>
                  <SelectItem value="4+">4+ Bedrooms</SelectItem>
                </SelectContent>
              </Select>

              <Button className="w-full">
                <Search className="mr-2 h-4 w-4" />
                Search
              </Button>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Budget Range</label>
              <BudgetRangeSlider 
                value={budget} 
                onChange={setBudget}
                min={0}
                max={10000000}
                step={100000}
              />
            </div>
          </CardContent>
        </Card>

        {/* Search Results */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((property) => (
            <Card key={property.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="aspect-video bg-muted relative">
                <img 
                  src={property.image} 
                  alt={property.title}
                  className="w-full h-full object-cover"
                />
                <Button 
                  size="icon" 
                  variant="ghost"
                  className="absolute top-2 right-2 bg-background/80 hover:bg-background"
                >
                  <Heart className="h-4 w-4" />
                </Button>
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
                  <Button size="sm">View Details</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
};

export default SearchProperties;