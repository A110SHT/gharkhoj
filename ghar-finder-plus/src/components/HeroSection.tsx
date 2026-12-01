import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import BudgetRangeSlider from '@/components/BudgetRangeSlider';
import { Search, MapPin, Filter } from 'lucide-react';
import heroImage from '@/assets/hero-property.jpg';
import MultiSelect, { MultiSelectOption } from '@/components/ui/multi-select';
import api from '@/services/api';
import { resolveImageUrl } from '@/services/api';
import { useNavigate } from 'react-router-dom';

type BannerProps = {
  mediaType: 'image' | 'video';
  url: string;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaUrl?: string;
};

const HeroSection: React.FC<{ banner?: BannerProps }> = ({ banner }) => {
  const navigate = useNavigate();
  const [budgetRange, setBudgetRange] = useState<[number, number]>([5000, 50000]);
  const [location, setLocation] = useState('');
  const [propertyTypes, setPropertyTypes] = useState<string[]>([]);
  const [rentalScopes, setRentalScopes] = useState<string[]>([]);
  const [amenities, setAmenities] = useState<string[]>([]);

  const [propertyTypeOptions, setPropertyTypeOptions] = useState<MultiSelectOption[]>([]);
  const [rentalScopeOptions, setRentalScopeOptions] = useState<MultiSelectOption[]>([]);
  const [amenitiesOptions, setAmenitiesOptions] = useState<MultiSelectOption[]>([]);

  useEffect(() => {
    let active = true;
    const loadDropdowns = async () => {
      try {
        const dd = await api.settings.getDropdowns();
        if (!active) return;
        const types = (dd?.propertyTypes ?? dd?.groups?.['Property Types'] ?? []) as string[];
        setPropertyTypeOptions(types.map(t => ({ value: t, label: t })));

        const scopesRaw = (dd?.rentalScopes ?? dd?.groups?.['Rental Scopes'] ?? []) as string[];
        const scopeOptions: MultiSelectOption[] = (scopesRaw && scopesRaw.length > 0 ? scopesRaw : ['Full House','Units'])
          .map(s => String(s).trim())
          .filter(s => s.length > 0)
          .reduce<MultiSelectOption[]>((acc, cur) => acc.find(a => a.value === cur) ? acc : [...acc, { value: cur, label: cur }], []);
        setRentalScopeOptions(scopeOptions);

        const amens = (dd?.amenities ?? dd?.groups?.['Amenities'] ?? []) as string[];
        setAmenitiesOptions(amens.map(a => ({ value: a, label: a })));
      } catch (err) {
        // Fallbacks
        setPropertyTypeOptions([
          { value: 'Apartment', label: 'Apartment' },
          { value: 'Villa', label: 'Villa' },
          { value: 'Studio', label: 'Studio' },
          { value: 'Penthouse', label: 'Penthouse' },
          { value: 'Independent House', label: 'Independent House' },
        ]);
        setRentalScopeOptions([
          { value: 'Full House', label: 'Full House' },
          { value: 'Units', label: 'Units' },
        ]);
        setAmenitiesOptions([
          { value: 'Furnished', label: 'Furnished' },
          { value: 'Near Metro', label: 'Near Metro' },
          { value: 'Pet Friendly', label: 'Pet Friendly' },
          { value: 'Short Stay', label: 'Short Stay' },
        ]);
      }
    };
    loadDropdowns();
    return () => { active = false; };
  }, []);

  return (
    <section className="relative min-h-[80vh] flex items-center justify-center overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        {banner?.mediaType === 'video' && banner?.url ? (
          <video
            src={resolveImageUrl(banner.url) || banner.url}
            className="w-full h-full object-cover"
            autoPlay
            muted
            loop
            playsInline
          />
        ) : (
          <img 
            src={(banner?.url ? (resolveImageUrl(banner.url) || banner.url) : heroImage)} 
            alt="Beautiful modern home" 
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-primary/70 to-accent/60" />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center">
        <div className="max-w-4xl mx-auto">
          {/* Main Heading */}
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
            {banner?.title || 'Find Your Perfect'}
            <span className="block bg-gradient-to-r from-accent-glow to-white bg-clip-text text-transparent">
              { 'Dream Home' }
            </span>
          </h1>
          
          <p className="text-xl md:text-2xl text-white/90 mb-6 max-w-2xl mx-auto">
            {banner?.subtitle || 'Discover thousands of properties, rooms, and flats with verified owners and agencies across the city'}
          </p>

          {(banner?.ctaLabel || banner?.ctaUrl) && (
            <div className="mb-2">
              <Button
                variant="hero"
                size="lg"
                className="h-12 font-semibold"
                onClick={() => navigate(banner?.ctaUrl || '/properties')}
              >
                {banner?.ctaLabel || 'Browse Properties'}
              </Button>
            </div>
          )}

          {/* Search Bar (mirrors /properties filters) */}
          <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 shadow-elegant max-w-4xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
              {/* Location */}
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Enter location..."
                  className="pl-10 h-12 border-border/20 focus:border-primary"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>

              {/* Property Types (Multi) */}
              <div className="space-y-2">
                <MultiSelect
                  options={propertyTypeOptions}
                  value={propertyTypes}
                  onChange={setPropertyTypes}
                  placeholder="Property Types"
                />
              </div>

              {/* Rental Scopes (Multi) */}
              <div className="space-y-2">
                <MultiSelect
                  options={rentalScopeOptions}
                  value={rentalScopes}
                  onChange={setRentalScopes}
                  placeholder="Rental Scope"
                />
              </div>

              {/* Budget Range */}
              <div className="space-y-2">
                <BudgetRangeSlider
                  value={budgetRange}
                  onChange={setBudgetRange}
                  min={2000}
                  max={100000}
                  step={1000}
                />
              </div>

              {/* Amenities (Multi) */}
              <div className="space-y-2">
                <MultiSelect
                  options={amenitiesOptions}
                  value={amenities}
                  onChange={setAmenities}
                  placeholder="Amenities"
                />
              </div>

              {/* Search Button */}
              <Button
                variant="hero"
                size="lg"
                className="h-12 font-semibold"
                onClick={() => {
                  const params = new URLSearchParams();
                  const DEFAULT_MIN = 5000;
                  const DEFAULT_MAX = 50000;
                  if (location.trim()) params.set('location', location.trim());
                  if (propertyTypes.length > 0) params.set('propertyTypes', propertyTypes.join(','));
                  if (rentalScopes.length > 0) params.set('rentalScopes', rentalScopes.join(','));
                  if (amenities.length > 0) params.set('amenities', amenities.join(','));
                  if (Array.isArray(budgetRange) && budgetRange.length === 2) {
                    const [min, max] = budgetRange;
                    if (min !== DEFAULT_MIN || max !== DEFAULT_MAX) {
                      params.set('minPrice', String(min));
                      params.set('maxPrice', String(max));
                    }
                  }
                  const qs = params.toString();
                  navigate(`/properties${qs ? `?${qs}` : ''}`);
                }}
              >
                <Search className="w-5 h-5 mr-2" />
                Search Properties
              </Button>
            </div>

            {/* Quick Filters */}
            <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-border/20">
              <span className="text-sm text-muted-foreground mr-2">Popular:</span>
              <Button variant="outline" size="sm" className="h-8 text-xs">
                Furnished
              </Button>
              <Button variant="outline" size="sm" className="h-8 text-xs">
                Near Metro
              </Button>
              <Button variant="outline" size="sm" className="h-8 text-xs">
                Pet Friendly
              </Button>
              <Button variant="outline" size="sm" className="h-8 text-xs">
                Short Stay
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 border-2 border-white/50 rounded-full flex justify-center">
          <div className="w-1 h-3 bg-white/70 rounded-full mt-2"></div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;