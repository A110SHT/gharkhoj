import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import BudgetRangeSlider from '@/components/BudgetRangeSlider';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import MultiSelect, { MultiSelectOption } from '@/components/ui/multi-select';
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
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const Properties = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filters, setFilters] = useState({
    location: '',
    propertyTypes: [] as string[],
    rentalScopes: [] as string[],
    budgetRange: [5000, 50000] as [number, number],
    bedrooms: '',
    amenities: [] as string[],
  });

  const [appliedFilters, setAppliedFilters] = useState<{
    search?: string;
    city?: string;
    propertyType?: string;
    minPrice?: number;
    maxPrice?: number;
  }>({
    search: '',
    city: '',
    propertyType: '',
  });

  // Client-side filters applied on fetched results (to support units-aware BHK and rentalScope)
  const [appliedClientFilters, setAppliedClientFilters] = useState<{
    rentalScopes?: string[];
    propertyTypes?: string[];
    amenities?: string[];
    bedrooms?: number; // if set to 5, treat as ">=5"
  }>({});

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(12);
  const [totalPages, setTotalPages] = useState<number>(1);
  // Dynamic budget range
  const DEFAULT_BUDGET_MAX = 1000000; // ₹10,00,000 (10 lakh)
  const [budgetMax, setBudgetMax] = useState<number>(DEFAULT_BUDGET_MAX);
  const [budgetStep, setBudgetStep] = useState<number>(5000);
  const [budgetLoading, setBudgetLoading] = useState<boolean>(false);
  // Saved properties state
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingId, setSavingId] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  
  // Options for MultiSelects (loaded dynamically from backend dropdown lists)
  const [propertyTypeOptions, setPropertyTypeOptions] = useState<MultiSelectOption[]>([]);
  const [rentalScopeOptions, setRentalScopeOptions] = useState<MultiSelectOption[]>([]);
  const [amenitiesOptions, setAmenitiesOptions] = useState<MultiSelectOption[]>([]);

  // Prefill filters from URL params when coming from the hero search
  useEffect(() => {
    const parseCSV = (v: string | null): string[] => (v ? v.split(',').map(s => s.trim()).filter(Boolean) : []);
    const qLocation = (searchParams.get('location') || '').trim();
    const qPropertyTypes = parseCSV(searchParams.get('propertyTypes'));
    const qRentalScopes = parseCSV(searchParams.get('rentalScopes'));
    const qAmenities = parseCSV(searchParams.get('amenities'));
    const qMin = searchParams.get('minPrice');
    const qMax = searchParams.get('maxPrice');

    const hasAny = !!(
      qLocation || qPropertyTypes.length || qRentalScopes.length || qAmenities.length || qMin || qMax
    );
    if (!hasAny) return;

    const minNum = qMin ? Number(qMin) : undefined;
    const maxNum = qMax ? Number(qMax) : undefined;

    // Align incoming values to current options when possible
    const normalizeKey = (s: string) => s.toLowerCase().replace(/[_\s]+/g, '').trim();
    const alignValues = (values: string[], options: MultiSelectOption[]) => {
      if (!values?.length || !options?.length) return values;
      const optionMap = new Map(options.map(o => [normalizeKey(String(o.value)), String(o.value)]));
      const aligned = values.map(v => optionMap.get(normalizeKey(String(v))) || v);
      const seen = new Set<string>();
      return aligned.filter(v => (seen.has(v) ? false : (seen.add(v), true)));
    };
    const alignedTypes = alignValues(qPropertyTypes, propertyTypeOptions);
    const alignedScopes = alignValues(qRentalScopes, rentalScopeOptions);
    const alignedAmenities = alignValues(qAmenities, amenitiesOptions);

    setFilters(prev => ({
      ...prev,
      location: qLocation || prev.location,
      propertyTypes: alignedTypes.length ? alignedTypes : prev.propertyTypes,
      rentalScopes: alignedScopes.length ? alignedScopes : prev.rentalScopes,
      budgetRange: [
        typeof minNum === 'number' && !Number.isNaN(minNum) ? minNum : prev.budgetRange[0],
        typeof maxNum === 'number' && !Number.isNaN(maxNum) ? maxNum : prev.budgetRange[1],
      ] as [number, number],
      amenities: alignedAmenities.length ? alignedAmenities : prev.amenities,
    }));

    // Apply search across full address fields; do not restrict to city
    const singleType = alignedTypes.length === 1 ? alignedTypes[0] : '';

    setAppliedFilters({
      search: qLocation,
      propertyType: singleType,
      minPrice: typeof minNum === 'number' && !Number.isNaN(minNum) ? minNum : undefined,
      maxPrice: typeof maxNum === 'number' && !Number.isNaN(maxNum) ? maxNum : undefined,
    });
    setAppliedClientFilters({
      rentalScopes: alignedScopes,
      propertyTypes: alignedTypes,
      amenities: alignedAmenities,
    });
    setPage(1);
  }, [searchParams]);

  // Load dropdown lists for filters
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
        // Fallback to sensible defaults if dropdowns cannot be loaded
        console.warn('Failed to load dropdown lists', err);
        setPropertyTypeOptions([
          { value: 'apartment', label: 'Apartment' },
          { value: 'villa', label: 'Villa' },
          { value: 'studio', label: 'Studio' },
          { value: 'penthouse', label: 'Penthouse' },
          { value: 'house', label: 'Independent House' },
        ]);
        setRentalScopeOptions([
          { value: 'full_house', label: 'Full House' },
          { value: 'units', label: 'Units' },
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

  // Align current filter selections with loaded options (case-insensitive, normalize spaces/underscores)
  useEffect(() => {
    const normalizeKey = (s: string) => s.toLowerCase().replace(/[_\s]+/g, '').trim();
    const alignValues = (values: string[], options: MultiSelectOption[]) => {
      if (!values?.length || !options?.length) return values;
      const optionMap = new Map(options.map(o => [normalizeKey(String(o.value)), String(o.value)]));
      const aligned = values.map(v => optionMap.get(normalizeKey(String(v))) || v);
      // Remove duplicates while preserving order
      const seen = new Set<string>();
      return aligned.filter(v => (seen.has(v) ? false : (seen.add(v), true)));
    };

    const nextPropertyTypes = alignValues(filters.propertyTypes, propertyTypeOptions);
    const nextRentalScopes = alignValues(filters.rentalScopes, rentalScopeOptions);
    const nextAmenities = alignValues(filters.amenities, amenitiesOptions);

    const eq = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
    if (!eq(filters.propertyTypes, nextPropertyTypes) || !eq(filters.rentalScopes, nextRentalScopes) || !eq(filters.amenities, nextAmenities)) {
      setFilters(prev => ({
        ...prev,
        propertyTypes: nextPropertyTypes,
        rentalScopes: nextRentalScopes,
        amenities: nextAmenities,
      }));
    }
  }, [propertyTypeOptions, rentalScopeOptions, amenitiesOptions]);

  // Removed separate budget computation fetch; we will derive budget from property fetch response

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        const res = await api.properties.getAll(page, pageSize, {
          search: appliedFilters.search,
          city: appliedFilters.city || undefined,
          propertyType: appliedFilters.propertyType || undefined,
          minPrice: appliedFilters.minPrice,
          maxPrice: appliedFilters.maxPrice,
        });
        setTotalPages(res.totalPages || 1);

        // Apply client-side filters for rental scope, property type, amenities, and BHK (units-aware)
        const inferIsUnits = (p: Property) => {
          const scope = String(p.rentalScope || 'full_house').toLowerCase();
          const hasUnitsStructure = (p.floors || []).some(f => (f.units || []).length > 0);
          return scope.startsWith('uni') || scope.includes('flat system') || hasUnitsStructure;
        };
        const normalizeSelectedScope = (v: string): 'units' | 'full_house' => {
          const r = String(v).trim().toLowerCase();
          const isUnits = /(unit|shared|room|studio|floor|commercial|office|shop|flat system)/i.test(r);
          const isFull = /(full|entire|whole|house|apartment|flat|villa|bungalow)/i.test(r) && !r.includes('flat system') || r === 'full_house';
          return isUnits ? 'units' : 'full_house';
        };
        const matchesRentalScope = (p: Property) => {
          const scopesRawSel = appliedClientFilters.rentalScopes || [];
          if (scopesRawSel.length === 0) return true;
          const hasUnitsSel = scopesRawSel.some(s => normalizeSelectedScope(s) === 'units');
          const hasFullSel = scopesRawSel.some(s => normalizeSelectedScope(s) === 'full_house');
          const isUnits = inferIsUnits(p);
          return (hasUnitsSel && isUnits) || (hasFullSel && !isUnits);
        };
        const matchesPropertyType = (p: Property) => {
          const types = (appliedClientFilters.propertyTypes || []).map(t => String(t).toLowerCase());
          if (types.length === 0) return true;
          const typ = String(p.propertyType || '').toLowerCase();
          return types.includes(typ);
        };
        const matchesAmenities = (p: Property) => {
          const selected = (appliedClientFilters.amenities || []).map(a => String(a).toLowerCase());
          if (selected.length === 0) return true;
          const propAmens = (p.amenities || []).map(a => String(a).toLowerCase());
          // OR semantics: at least one selected amenity matches
          return selected.some(s => propAmens.includes(s));
        };
        const matchesBedrooms = (p: Property) => {
          const target = appliedClientFilters.bedrooms;
          if (!target) return true; // no BHK filter
          const gte = target === 5; // treat 5 as 5+
          const isUnits = inferIsUnits(p);
          if (!isUnits) {
            return gte ? (p.bedrooms >= 5) : (p.bedrooms === target);
          }
          const unitBeds = (p.floors || [])
            .flatMap(f => (f.units || []))
            .map(u => typeof u.bedrooms === 'number' ? u.bedrooms : 0)
            .filter(b => b > 0);
          if (unitBeds.length === 0) return false;
          return gte ? unitBeds.some(b => b >= 5) : unitBeds.some(b => b === target);
        };

        const filteredData = (res.data || []).filter(p => 
          matchesRentalScope(p) &&
          matchesPropertyType(p) &&
          matchesAmenities(p) &&
          matchesBedrooms(p)
        );
        setProperties(prev => (page === 1 ? filteredData : [...prev, ...filteredData]));

        // Derive budget max from this response (single request at page load)
        try {
          setBudgetLoading(true);
          const prices = (res.data || [])
            .map(p => typeof p.price === 'number' ? p.price : 0)
            .filter(v => v > 0);
          const foundMax = prices.length > 0 ? Math.max(...prices) : DEFAULT_BUDGET_MAX;
          const base = Math.max(DEFAULT_BUDGET_MAX, foundMax);
          let rounded = base;
          let step = 1000;
          if (base <= 200000) {
            rounded = Math.ceil(base / 10000) * 10000;
            step = 1000;
          } else if (base <= 1000000) {
            rounded = Math.ceil(base / 50000) * 50000;
            step = 5000;
          } else {
            rounded = Math.ceil(base / 100000) * 100000;
            step = 10000;
          }
          setBudgetMax(rounded);
          setBudgetStep(step);
          // Clamp current filter range to new max
          setFilters(prev => {
            const min = prev.budgetRange[0];
            const max = Math.min(prev.budgetRange[1], rounded);
            return { ...prev, budgetRange: [min, max] as [number, number] };
          });
        } finally {
          setBudgetLoading(false);
        }
      } catch (error) {
        console.error('Error fetching properties', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProperties();
  }, [page, pageSize, appliedFilters, appliedClientFilters]);

  // Fetch saved properties to mark hearts (only if authenticated)
  useEffect(() => {
    const fetchSaved = async () => {
      try {
        if (!isAuthenticated) {
          setSavedIds(new Set());
          return;
        }
        const list = await api.savedProperties.getAll(1, 200);
        const ids = new Set<string>((list.data || []).map(sp => sp.property?.id || sp.propertyId));
        setSavedIds(ids);
      } catch (err) {
        console.warn('Failed to load saved properties', err);
      }
    };
    fetchSaved();
  }, [isAuthenticated]);

  const toggleSave = async (propertyId: string) => {
    try {
      // Gate by auth: do not prompt login; just show info message
      if (!isAuthenticated) {
        toast({
          title: 'Login required',
          description: 'Please log in to save properties.',
        });
        return;
      }

      setSavingId(propertyId);
      if (savedIds.has(propertyId)) {
        await api.savedProperties.unsave(propertyId);
        setSavedIds(prev => {
          const next = new Set(prev);
          next.delete(propertyId);
          return next;
        });
        toast({ title: 'Removed', description: 'Property removed from Saved.' });
      } else {
        const sp = await api.savedProperties.save(propertyId);
        const id = sp.property?.id || sp.propertyId;
        setSavedIds(prev => {
          const next = new Set(prev);
          if (id) next.add(id);
          return next;
        });
        toast({ title: 'Saved', description: 'Property added to Saved list.' });
      }
    } catch (err) {
      console.error('Save/Unsave failed', err);
      toast({
        title: 'Error',
        description: 'Could not update Saved properties. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSavingId(null);
    }
  };

  const PropertyCard = ({ property }: { property: Property }) => (
    <Card className={`group hover:shadow-feature transition-smooth overflow-hidden ${viewMode === 'list' ? 'flex' : ''}`}>
      {/* Image */}
      <div className={`relative overflow-hidden ${viewMode === 'list' ? 'w-48 md:w-64 h-48 md:h-64 flex-shrink-0' : ''}`}>
        <img
          src={property.displayImage || resolveImageUrl(property.images?.[0]) || '/placeholder.svg'}
          alt={property.title}
          className={`${viewMode === 'list' ? 'w-full h-full object-cover' : 'w-full h-64 object-cover group-hover:scale-105 transition-smooth'}`}
        />

        <Button 
          variant="ghost" 
          size="icon"
          className="absolute top-4 right-4 bg-background/80 hover:bg-background"
          onClick={() => toggleSave(property.id)}
          disabled={savingId === property.id}
        >
          <Heart className={`w-4 h-4 ${savedIds.has(property.id) ? 'text-destructive' : ''}`} />
        </Button>
      </div>

      {/* Details */}
      <div className={`${viewMode === 'list' ? 'flex-1' : ''}`}>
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

        {/* Rental Scope */}
        <div className="flex items-center gap-2 mb-3">
          {(() => {
            const scope = String(property.rentalScope || 'full_house').toLowerCase();
            const hasUnitsStructure = (property.floors || []).some(f => (f.units || []).length > 0);
            const isUnits = scope.startsWith('uni') || hasUnitsStructure;
            return (
              <Badge variant="outline" className="capitalize">
                {isUnits ? 'Units' : 'Full House'}
              </Badge>
            );
          })()}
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
            {(() => {
              const scope = String(property.rentalScope || 'full_house').toLowerCase();
              const hasUnitsStructure = (property.floors || []).some(f => (f.units || []).length > 0);
              const isUnits = scope.startsWith('uni') || scope.includes('flat system') || hasUnitsStructure;
              const rents = (property.floors || [])
                .flatMap(f => (f.units || []).map(u => typeof u.rent === 'number' ? u.rent : 0))
                .filter(r => r > 0);
              const fmt = (v: number) => new Intl.NumberFormat('en-IN').format(Math.round(v));
              if (isUnits) {
                if (rents.length === 0) {
                  const fallback = typeof property.price === 'number' && property.price > 0 ? property.price : 0;
                  if (fallback > 0) {
                    return (
                      <>
                        <div className="text-xs text-muted-foreground">Monthly Rent</div>
                        <span className="text-2xl font-bold text-primary">
                          ₹{fmt(fallback)}
                        </span>
                      </>
                    );
                  }
                  return (
                    <>
                      <div className="text-xs text-muted-foreground">Unit Rent</div>
                      <span className="text-2xl font-bold text-primary">—</span>
                    </>
                  );
                }
                const min = Math.min(...rents);
                const max = Math.max(...rents);
                return (
                  <>
                    <div className="text-xs text-muted-foreground">Unit Rent</div>
                    <span className="text-2xl font-bold text-primary">
                      ₹{fmt(min)}{min !== max ? ` – ₹${fmt(max)}` : ''}
                    </span>
                  </>
                );
              }
              return (
                <>
                  <div className="text-xs text-muted-foreground">Monthly Rent</div>
                  <span className="text-2xl font-bold text-primary">
                    ₹{new Intl.NumberFormat('en-IN').format(Math.round(property.price))}
                  </span>
                </>
              );
            })()}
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
      </div>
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
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-4">
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <Input 
                  placeholder="Enter location..." 
                  className="pl-10 h-12"
                  value={filters.location}
                  onChange={(e) => setFilters({...filters, location: e.target.value})}
                />
              </div>

              {/* Property Types (Multi) */}
              <div className="space-y-2">
                <MultiSelect
                  options={propertyTypeOptions}
                  value={filters.propertyTypes}
                  onChange={(vals) => setFilters({ ...filters, propertyTypes: vals })}
                  placeholder="Property Types"
                />
              </div>

              {/* Rental Scopes (Multi) */}
              <div className="space-y-2">
                <MultiSelect
                  options={rentalScopeOptions}
                  value={filters.rentalScopes}
                  onChange={(vals) => setFilters({ ...filters, rentalScopes: vals })}
                  placeholder="Rental Scope"
                />
              </div>

              <div className="space-y-2">
                <BudgetRangeSlider
                  value={filters.budgetRange}
                  onChange={(value) => setFilters({...filters, budgetRange: value})}
                  min={2000}
                  max={budgetMax}
                  step={budgetStep}
                />
              </div>

              {/* Amenities (Multi) */}
              <div className="space-y-2">
                <MultiSelect
                  options={amenitiesOptions}
                  value={filters.amenities}
                  onChange={(vals) => setFilters({ ...filters, amenities: vals })}
                  placeholder="Amenities"
                />
              </div>
              
              <Button variant="hero" size="lg" className="h-12" onClick={() => {
                // Extract BHK from search text (supports "2bhk", "3 bhk", "bhk 2")
                const rawSearch = filters.location.trim();
                const bhkRegexes = [
                  /(\d+)\s*bhk/i,
                  /bhk\s*(\d+)/i
                ];
                let extractedBedrooms: number | undefined;
                let cleanedSearch = rawSearch;
                for (const re of bhkRegexes) {
                  const m = cleanedSearch.match(re);
                  if (m && m[1]) {
                    const n = Math.min(5, Math.max(1, parseInt(m[1], 10)));
                    extractedBedrooms = n;
                    cleanedSearch = cleanedSearch.replace(re, '').trim();
                    break;
                  }
                }

                // If exactly one property type selected, pass it to backend; otherwise filter client-side
                const singleType = filters.propertyTypes.length === 1 ? filters.propertyTypes[0] : '';
                setAppliedFilters({
                  search: cleanedSearch,
                  propertyType: singleType,
                  minPrice: filters.budgetRange[0],
                  maxPrice: filters.budgetRange[1],
                });
                setAppliedClientFilters({
                  rentalScopes: filters.rentalScopes,
                  propertyTypes: filters.propertyTypes,
                  amenities: filters.amenities,
                  bedrooms: extractedBedrooms ?? (filters.bedrooms ? Math.min(5, Math.max(1, Number(filters.bedrooms))) : undefined),
                });
                setPage(1);
              }}>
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
          <Button variant="outline" size="lg" disabled={loading || page >= totalPages} onClick={() => setPage(p => p + 1)}>
            {loading ? 'Loading...' : page >= totalPages ? 'No more properties' : 'Load More Properties'}
          </Button>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Properties;