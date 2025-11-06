import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import MultiSelect, { MultiSelectOption } from '@/components/ui/multi-select';
import { Button } from '@/components/ui/button';
import api from '@/services/api';

const DropdownDemo: React.FC = () => {
  // Dynamic options populated from Admin-controlled Dropdown Lists
  const [propertyTypeOptions, setPropertyTypeOptions] = React.useState<MultiSelectOption[]>([]);
  const [rentalScopeOptions, setRentalScopeOptions] = React.useState<MultiSelectOption[]>([]);
  const [amenitiesOptions, setAmenitiesOptions] = React.useState<MultiSelectOption[]>([]);

  React.useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const dd = await api.settings.getDropdowns();
        if (!active) return;
        const types = (dd?.propertyTypes ?? dd?.groups?.['Property Types'] ?? []) as string[];
        setPropertyTypeOptions((types || []).map(t => ({ value: t, label: t })));

        const scopesRaw = (dd?.rentalScopes ?? dd?.groups?.['Rental Scopes'] ?? []) as string[];
        const scopes: MultiSelectOption[] = (scopesRaw && scopesRaw.length > 0)
          ? scopesRaw.map(s => {
              const isUnits = /unit/i.test(s);
              return { value: isUnits ? 'units' : 'full_house', label: isUnits ? 'Units' : 'Full House' };
            })
          : [
              { value: 'full_house', label: 'Full House' },
              { value: 'units', label: 'Units' },
            ];
        setRentalScopeOptions(scopes);

        const amens = (dd?.amenities ?? dd?.groups?.['Amenities'] ?? []) as string[];
        setAmenitiesOptions((amens || []).map(a => ({ value: a, label: a })));
      } catch (err) {
        // Fallbacks in case settings are not yet configured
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
    load();
    return () => { active = false; };
  }, []);

  const [propertyTypes, setPropertyTypes] = React.useState<string[]>([]);
  const [rentalScopes, setRentalScopes] = React.useState<string[]>([]);
  const [amenities, setAmenities] = React.useState<string[]>([]);

  const apply = () => {
    // In a real filter page, map selections to API params and/or client-side filters
    // propertyTypes: client-side OR send one at a time; backend supports single propertyType param
    // rentalScopes: apply client-side (units vs full_house inference)
    // amenities: apply client-side matching property.amenities
    console.log({ propertyTypes, rentalScopes, amenities });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold">Dropdown Demo</h1>
          <p className="text-muted-foreground">Multi-select dropdowns for Property Type, Rental Scope, and Amenities</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Property Type (multi-select)</Label>
                <MultiSelect
                  options={propertyTypeOptions}
                  value={propertyTypes}
                  onChange={setPropertyTypes}
                  placeholder="Select property types..."
                />
              </div>

              <div className="space-y-2">
                <Label>Rental Scope (multi-select)</Label>
                <MultiSelect
                  options={rentalScopeOptions}
                  value={rentalScopes}
                  onChange={setRentalScopes}
                  placeholder="Select rental scopes..."
                />
              </div>

              <div className="md:col-span-2 space-y-2">
                <Label>Amenities (multi-select)</Label>
                <MultiSelect
                  options={amenitiesOptions}
                  value={amenities}
                  onChange={setAmenities}
                  placeholder="Select amenities..."
                />
              </div>
            </div>

            <div className="pt-4">
              <Button onClick={apply} variant="hero">Apply</Button>
            </div>

            <div className="pt-2 text-sm text-muted-foreground">
              <p>Mapping notes:</p>
              <ul className="list-disc ml-5">
                <li>Property Type → backend `propertyType` (single at a time). Use client-side matching for multiple selections.</li>
                <li>Rental Scope → client-side (`full_house` vs `units` inference using floors/units).</li>
                <li>Amenities → client-side matching against `property.amenities` strings.</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default DropdownDemo;