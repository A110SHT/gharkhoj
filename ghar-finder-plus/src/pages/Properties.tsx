import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BudgetRangeSlider from '@/components/BudgetRangeSlider';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Filter, 
  MapPin, 
  Bed, 
  Bath, 
  Heart,
  Star,
  Phone,
  MessageSquare,
  Grid3X3,
  List,
  Plus
} from 'lucide-react';
import { api, Property, resolveImageUrl } from '@/services/api';

const Properties = () => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filters, setFilters] = useState({
    location: '',
    propertyType: '',
    budgetRange: [5000, 50000] as [number, number],
    bedrooms: '',
    amenities: []
  });

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        const res = await api.properties.getAll(1, 12);
        setProperties(res.data);
      } catch (error) {
        console.error('Error fetching properties', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProperties();
  }, []);

  const PropertyCard = ({ property }: { property: Property }) => (
    <Card className="group hover:shadow-feature transition-smooth overflow-hidden">
      <div className="relative overflow-hidden">
        <img
          src={resolveImageUrl(property.images?.[0]) || '/placeholder.svg'}
          alt={property.title}
          className="w-full h-64 object-cover group-hover:scale-105 transition-smooth"
        />

        <Button 
          variant="ghost" 
          size="icon"
          className="absolute top-4 right-4 bg-background/80 hover:bg-background"
        >
          <Heart className="w-4 h-4" />
        </Button>
      </div>

      <CardContent className="p-6">
        <Link to={`/property/${property.id}`}>
          <h3 className="text-xl font-semibold text-foreground mb-2 hover:text-primary transition-smooth line-clamp-1">
            {property.title}
          </h3>
        </Link>
        <div className="flex items-center text-muted-foreground mb-3">
          <MapPin className="w-4 h-4 mr-1" />
          <span className="text-sm">{property.address}, {property.city}</span>
        </div>

        <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Bed className="w-4 h-4" />
            <span>{property.bedrooms}</span>
          </div>
          <div className="flex items-center gap-1">
            <Bath className="w-4 h-4" />
            <span>{property.bathrooms}</span>
          </div>
          <div>
            <span>{property.squareFeet} sq ft</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 mb-4">
          {(property.amenities || []).slice(0, 3).map((amenity: string) => (
            <Badge key={amenity} variant="outline" className="text-xs">
              {amenity}
            </Badge>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <div>
            <span className="text-2xl font-bold text-primary">
              ₹{new Intl.NumberFormat('en-IN').format(Math.round(property.price))}
            </span>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">by</div>
            <div className="text-sm font-medium text-foreground">{property.ownerName}</div>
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
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Find Your Perfect Property
            </h1>
            <p className="text-lg text-muted-foreground">
              Browse through {properties.length} verified properties from trusted owners and agencies
            </p>
          </div>
          <Button onClick={() => navigate('/dashboard/add-property')}>
            <Plus className="w-4 h-4 mr-2" />
            Add Property
          </Button>
        </div>

        {/* Search & Filters */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <Input 
                  placeholder="Enter location..." 
                  className="pl-10 h-12"
                  value={filters.location}
                  onChange={(e) => setFilters({...filters, location: e.target.value})}
                />
              </div>

              <Select value={filters.propertyType} onValueChange={(value) => setFilters({...filters, propertyType: value})}>
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="Property Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="room">Room</SelectItem>
                  <SelectItem value="1bhk">1 BHK</SelectItem>
                  <SelectItem value="2bhk">2 BHK</SelectItem>
                  <SelectItem value="3bhk">3 BHK</SelectItem>
                  <SelectItem value="4bhk">4 BHK</SelectItem>
                  <SelectItem value="villa">Villa</SelectItem>
                </SelectContent>
              </Select>

              <div className="space-y-2">
                <BudgetRangeSlider
                  value={filters.budgetRange}
                  onChange={(value) => setFilters({...filters, budgetRange: value})}
                  min={2000}
                  max={100000}
                  step={1000}
                />
              </div>

              <Button variant="hero" size="lg" className="h-12">
                <Search className="w-5 h-5 mr-2" />
                Search
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="outline" size="sm">
                  <Filter className="w-4 h-4 mr-2" />
                  More Filters
                </Button>
                <div className="text-sm text-muted-foreground">
                  Showing {properties.length} properties
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Properties Grid */}
        <div className={`grid gap-8 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>

        {/* Load More */}
        <div className="text-center mt-12">
          <Button variant="outline" size="lg">
            Load More Properties
          </Button>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Properties;