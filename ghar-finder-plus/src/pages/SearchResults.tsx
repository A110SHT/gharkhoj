import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import MultiSelect, { MultiSelectOption } from '@/components/ui/multi-select';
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
  SlidersHorizontal
} from 'lucide-react';
import api from '@/services/api';

const SearchResults = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const location = searchParams.get('location') || '';
  const type = searchParams.get('type') || '';
  
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState('relevance');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedType, setSelectedType] = useState<string>(type || '');

  // Property Type options loaded from admin dropdown lists
  const [propertyTypeOptions, setPropertyTypeOptions] = useState<string[]>([]);
  const [rentalScopeOptions, setRentalScopeOptions] = useState<MultiSelectOption[]>([]);
  const [amenitiesOptions, setAmenitiesOptions] = useState<MultiSelectOption[]>([]);
  const [selectedRentalScope, setSelectedRentalScope] = useState<string>('');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    const loadDropdowns = async () => {
      try {
        const dd = await api.settings.getDropdowns();
        if (!active) return;
        const types = (dd?.propertyTypes ?? dd?.groups?.['Property Types'] ?? []) as string[];
        setPropertyTypeOptions(types && types.length > 0 ? types : ['Apartment','Villa','Studio','Penthouse','Independent House']);

        const scopes = (dd?.rentalScopes ?? dd?.groups?.['Rental Scopes'] ?? []) as string[];
        const allOptions = (scopes && scopes.length > 0 ? scopes : ['Full House','Units'])
          .map((s) => String(s).trim())
          .filter((s) => s.length > 0)
          .reduce<MultiSelectOption[]>((acc, cur) => {
            if (acc.find(a => a.value === cur)) return acc;
            return [...acc, { value: cur, label: cur }];
          }, []);
        setRentalScopeOptions(allOptions);

        const amens = (dd?.amenities ?? dd?.groups?.['Amenities'] ?? []) as string[];
        setAmenitiesOptions(
          (amens && amens.length > 0
            ? amens
            : ['Swimming Pool','Gym','Parking','Security','Garden','Balcony','Air Conditioning','Furnished','Pet Friendly','Elevator','Power Backup','Wi-Fi']
          ).map(a => ({ value: a, label: a }))
        );
      } catch (err) {
        setPropertyTypeOptions(['Apartment','Villa','Studio','Penthouse','Independent House']);
        setRentalScopeOptions([
          { value: 'full_house', label: 'Full House' },
          { value: 'units', label: 'Units' }
        ]);
        setAmenitiesOptions([
          { value: 'Swimming Pool', label: 'Swimming Pool' },
          { value: 'Gym', label: 'Gym' },
          { value: 'Parking', label: 'Parking' },
          { value: 'Security', label: 'Security' },
          { value: 'Garden', label: 'Garden' },
          { value: 'Balcony', label: 'Balcony' },
          { value: 'Air Conditioning', label: 'Air Conditioning' },
          { value: 'Furnished', label: 'Furnished' },
          { value: 'Pet Friendly', label: 'Pet Friendly' },
          { value: 'Elevator', label: 'Elevator' },
          { value: 'Power Backup', label: 'Power Backup' },
          { value: 'Wi-Fi', label: 'Wi-Fi' },
        ]);
      }
    };
    loadDropdowns();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    // If URL type changes, sync it into local selection
    setSelectedType(type || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  // Mock search results
  const searchResults = [
    {
      id: 1,
      title: "Spacious 2BHK Near Metro Station",
      location: "Koramangala, Bangalore",
      price: "₹25,000",
      period: "/month",
      rating: 4.8,
      reviews: 24,
      image: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&h=600&fit=crop",
      amenities: ["WiFi", "Parking", "Furnished"],
      verified: true,
      featured: true,
      owner: "Sky Homes",
      bedrooms: 2,
      bathrooms: 2,
      area: "1200 sq ft",
      relevanceScore: 95
    },
    {
      id: 2,
      title: "Modern Studio with City View",
      location: "HSR Layout, Bangalore", 
      price: "₹18,000",
      period: "/month",
      rating: 4.6,
      reviews: 18,
      image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=600&fit=crop",
      amenities: ["WiFi", "Gym", "AC"],
      verified: true,
      featured: false,
      owner: "Urban Living",
      bedrooms: 1,
      bathrooms: 1,
      area: "600 sq ft",
      relevanceScore: 88
    },
    {
      id: 3,
      title: "Luxury 3BHK with Balcony",
      location: "Whitefield, Bangalore",
      price: "₹45,000", 
      period: "/month",
      rating: 4.9,
      reviews: 31,
      image: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800&h=600&fit=crop",
      amenities: ["WiFi", "Parking", "Garden"],
      verified: true,
      featured: true,
      owner: "Premium Stays",
      bedrooms: 3,
      bathrooms: 3,
      area: "1800 sq ft",
      relevanceScore: 92
    },
    {
      id: 4,
      title: "Affordable Room Near IT Hub",
      location: "Electronic City, Bangalore",
      price: "₹12,000",
      period: "/month",
      rating: 4.4,
      reviews: 12,
      image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&h=600&fit=crop",
      amenities: ["WiFi", "Meals", "Laundry"],
      verified: true,
      featured: false,
      owner: "Easy Stay",
      bedrooms: 1,
      bathrooms: 1,
      area: "300 sq ft",
      relevanceScore: 78
    }
  ];

  const PropertyCard = ({ property }: { property: any }) => (
    <Card className="group hover:shadow-feature transition-smooth overflow-hidden">
      <div className="relative overflow-hidden">
        <img 
          src={property.image} 
          alt={property.title}
          className="w-full h-64 object-cover group-hover:scale-105 transition-smooth"
        />
        
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          {property.featured && (
            <Badge className="bg-gradient-accent text-accent-foreground font-semibold">
              Featured
            </Badge>
          )}
          {property.verified && (
            <Badge variant="secondary" className="bg-background/90">
              ✓ Verified
            </Badge>
          )}
        </div>

        <Button 
          variant="ghost" 
          size="icon"
          className="absolute top-4 right-4 bg-background/80 hover:bg-background"
        >
          <Heart className="w-4 h-4" />
        </Button>

        <div className="absolute bottom-4 left-4 bg-background/90 rounded-lg px-2 py-1 flex items-center gap-1">
          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
          <span className="text-sm font-medium">{property.rating}</span>
          <span className="text-xs text-muted-foreground">({property.reviews})</span>
        </div>
      </div>

      <CardContent className="p-6">
        <Link to={`/property/${property.id}`}>
          <h3 className="text-xl font-semibold text-foreground mb-2 hover:text-primary transition-smooth line-clamp-1">
            {property.title}
          </h3>
        </Link>
        <div className="flex items-center text-muted-foreground mb-3">
          <MapPin className="w-4 h-4 mr-1" />
          <span className="text-sm">{property.location}</span>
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
            <span>{property.area}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 mb-4">
          {property.amenities.slice(0, 3).map((amenity: string) => (
            <Badge key={amenity} variant="outline" className="text-xs">
              {amenity}
            </Badge>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <div>
            <span className="text-2xl font-bold text-primary">{property.price}</span>
            <span className="text-muted-foreground">{property.period}</span>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">by</div>
            <div className="text-sm font-medium text-foreground">{property.owner}</div>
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

  // Apply client-side filtering based on selected controls
  const inferScope = (p: any): 'units' | 'full_house' => (/studio|room/i.test(p.title) ? 'units' : 'full_house');
  const normalizeSelectedScope = (v: string): 'units' | 'full_house' => {
    const r = String(v).trim().toLowerCase();
    const isUnits = /(unit|shared|room|studio|floor|commercial|office|shop)/i.test(r);
    const isFull = /(full|entire|whole|house|apartment|flat|villa|bungalow)/i.test(r) || r === 'full_house';
    return isUnits ? 'units' : 'full_house';
  };
  const matchesType = (p: any) => {
    if (!selectedType) return true;
    const t = selectedType.toLowerCase();
    return (
      String(p.title).toLowerCase().includes(t) ||
      String(p.location).toLowerCase().includes(t) ||
      String(p.owner).toLowerCase().includes(t)
    );
  };
  const matchesAmenities = (p: any) => {
    if (!selectedAmenities || selectedAmenities.length === 0) return true;
    const ams = (p.amenities || []).map((a: string) => a.toLowerCase());
    return selectedAmenities.some(a => ams.includes(String(a).toLowerCase()));
  };
  const matchesScope = (p: any) => {
    if (!selectedRentalScope) return true;
    const sel = normalizeSelectedScope(selectedRentalScope);
    return inferScope(p) === sel;
  };
  const filteredResults = searchResults.filter(p => matchesType(p) && matchesAmenities(p) && matchesScope(p));

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Search Results Header */}
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
            Search Results
            {query && <span className="text-primary"> for "{query}"</span>}
          </h1>
          <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
            {location && <span>in {location}</span>}
            {type && <span>• {type}</span>}
            <span>• {filteredResults.length} properties found</span>
          </div>
        </div>

        {/* Search Bar */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <Input 
                  placeholder="Enter location..." 
                  className="pl-10 h-12"
                  defaultValue={location}
                />
              </div>

              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="Property Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Types</SelectItem>
                  {propertyTypeOptions.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select>
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="Budget Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0-10000">₹0 - ₹10,000</SelectItem>
                  <SelectItem value="10000-25000">₹10,000 - ₹25,000</SelectItem>
                  <SelectItem value="25000-50000">₹25,000 - ₹50,000</SelectItem>
                  <SelectItem value="50000-100000">₹50,000 - ₹1,00,000</SelectItem>
                  <SelectItem value="100000+">₹1,00,000+</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="hero" size="lg" className="h-12">
                <Search className="w-5 h-5 mr-2" />
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Filters & Controls */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center mb-6">
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal className="w-4 h-4 mr-2" />
              More Filters
            </Button>
            
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="relevance">Most Relevant</SelectItem>
                <SelectItem value="price-low">Price: Low to High</SelectItem>
                <SelectItem value="price-high">Price: High to Low</SelectItem>
                <SelectItem value="rating">Highest Rated</SelectItem>
                <SelectItem value="newest">Newest First</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground mr-2">View:</span>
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

        {/* Extended Filters */}
        {showFilters && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <h3 className="font-semibold text-foreground mb-4">Advanced Filters</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
                <Select>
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

                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Furnishing" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="furnished">Furnished</SelectItem>
                    <SelectItem value="semi-furnished">Semi-Furnished</SelectItem>
                    <SelectItem value="unfurnished">Unfurnished</SelectItem>
                  </SelectContent>
                </Select>

                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Availability" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="immediate">Immediate</SelectItem>
                    <SelectItem value="within-week">Within a Week</SelectItem>
                    <SelectItem value="within-month">Within a Month</SelectItem>
                  </SelectContent>
                </Select>

                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Owner Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="individual">Individual</SelectItem>
                    <SelectItem value="agency">Agency</SelectItem>
                    <SelectItem value="verified">Verified Only</SelectItem>
                  </SelectContent>
                </Select>

                {/* Rental Scope - dynamic */}
                <Select value={selectedRentalScope} onValueChange={setSelectedRentalScope}>
                  <SelectTrigger>
                    <SelectValue placeholder="Rental Scope" />
                  </SelectTrigger>
                  <SelectContent>
                    {rentalScopeOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Amenities - dynamic multi-select */}
                <MultiSelect
                  options={amenitiesOptions}
                  value={selectedAmenities}
                  onChange={setSelectedAmenities}
                  placeholder="Amenities"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Results Count & Status */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-muted-foreground">
            Showing {filteredResults.length} of {searchResults.length} properties
          </div>
          <div className="text-sm text-muted-foreground">
            Updated 2 minutes ago
          </div>
        </div>

        {/* Search Results */}
        <div className={`grid gap-8 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
          {filteredResults.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>

        {/* Load More */}
        <div className="text-center mt-12">
          <Button variant="outline" size="lg">
            Load More Properties
          </Button>
        </div>

        {/* No Results Message */}
        {filteredResults.length === 0 && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🏠</div>
            <h3 className="text-xl font-semibold text-foreground mb-2">
              No properties found
            </h3>
            <p className="text-muted-foreground mb-6">
              Try adjusting your search criteria or browse all properties
            </p>
            <Link to="/properties">
              <Button variant="cta">
                Browse All Properties
              </Button>
            </Link>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default SearchResults;