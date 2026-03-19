import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import RoleGuard from '@/components/RoleGuard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, MapPin, Bed, Bath, Home, Heart } from 'lucide-react';
import BudgetRangeSlider from '@/components/BudgetRangeSlider';
import api from '@/services/api';
import MultiSelect, { MultiSelectOption } from '@/components/ui/multi-select';

const SearchProperties = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [budget, setBudget] = useState<[number, number]>([0, 10000000]);
  const [propertyTypeOptions, setPropertyTypeOptions] = useState<string[]>([]);
  const [rentalScopeOptions, setRentalScopeOptions] = useState<MultiSelectOption[]>([]);
  const [amenitiesOptions, setAmenitiesOptions] = useState<MultiSelectOption[]>([]);
  const [rentalScope, setRentalScope] = useState('');
  const [amenities, setAmenities] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const loadDropdowns = async () => {
      try {
        const dd = await api.settings.getDropdowns();
        if (!active) return;
        const types = (dd?.propertyTypes ?? dd?.groups?.['Property Types'] ?? []) as string[];
        setPropertyTypeOptions(types && types.length > 0 ? types : ['Apartment','Villa','Studio','Penthouse']);

        const scopes = (dd?.rentalScopes ?? dd?.groups?.['Rental Scopes'] ?? []) as string[];
        const allOptions = (scopes && scopes.length > 0 ? scopes : ['Full House','Units'])
          .map(s => String(s).trim())
          .filter(s => s.length > 0)
          .reduce<MultiSelectOption[]>((acc, cur) => acc.find(a => a.value === cur) ? acc : [...acc, { value: cur, label: cur }], []);
        setRentalScopeOptions(allOptions);

        const amens = (dd?.amenities ?? dd?.groups?.['Amenities'] ?? []) as string[];
        setAmenitiesOptions(
          (amens && amens.length > 0
            ? amens
            : ['Swimming Pool','Gym','Parking','Security','Garden','Balcony','Air Conditioning','Furnished','Pet Friendly','Elevator','Power Backup','Wi-Fi']
          ).map(a => ({ value: a, label: a }))
        );
      } catch (err) {
        setPropertyTypeOptions(['Apartment','Villa','Studio','Penthouse']);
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
  // Apply client-side filtering to show updates when filters change
  const inferScope = (p: typeof properties[number]): 'units' | 'full_house' => (
    /studio/i.test(p.type) ? 'units' : 'full_house'
  );
  const normalizeSelectedScope = (v: string): 'units' | 'full_house' => {
    const r = String(v).trim().toLowerCase();
    const isUnits = /(unit|shared|room|studio|floor|commercial|office|shop|flat system)/i.test(r);
    const isFull = /(full|entire|whole|house|apartment|flat|villa|bungalow)/i.test(r) && !r.includes('flat system') || r === 'full_house';
    return isUnits ? 'units' : 'full_house';
  };

  const filtered = properties.filter(p => {
    const matchQuery = searchQuery
      ? (p.title + ' ' + p.location).toLowerCase().includes(searchQuery.toLowerCase())
      : true;
    const matchType = propertyType ? String(p.type).toLowerCase() === propertyType.toLowerCase() : true;
    const matchBedrooms = bedrooms
      ? (bedrooms === '4+' ? p.bedrooms >= 4 : p.bedrooms === Number(bedrooms))
      : true;
    const matchBudget = p.price >= budget[0] && p.price <= budget[1];
    const matchScope = rentalScope ? inferScope(p) === normalizeSelectedScope(rentalScope) : true;
    return matchQuery && matchType && matchBedrooms && matchBudget && matchScope;
  });

  return (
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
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
                  {propertyTypeOptions.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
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

              <Select value={rentalScope} onValueChange={setRentalScope}>
                <SelectTrigger>
                  <SelectValue placeholder="Rental Scope" />
                </SelectTrigger>
                <SelectContent>
                  {rentalScopeOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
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

            <div className="space-y-2">
              <label className="text-sm font-medium">Amenities</label>
              <MultiSelect
                options={amenitiesOptions}
                value={amenities}
                onChange={setAmenities}
                placeholder="Select amenities"
              />
            </div>
          </CardContent>
        </Card>

        {/* Search Results */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((property) => (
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
                  <Link to={`/property/${property.id}`}>
                    <Button size="sm">View Details</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      </RoleGuard>
  );
};

export default SearchProperties;