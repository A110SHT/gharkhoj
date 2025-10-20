import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Upload, X, Plus, Trash2 } from 'lucide-react';

export type PropertyFormMode = 'add' | 'edit';

export type PropertyFormData = {
  title: string;
  description: string;
  propertyType: string;
  status: string;
  rentalScope: 'full_house' | 'units';
  price: string;
  bedrooms: string;
  bathrooms: string;
  area: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  latitude?: string;
  longitude?: string;
  amenities: string[];
  images: File[];
  displayImage: File | null;
  waterPricePerUnit: string;
  electricityPricePerUnit: string;
  services: { name: string; price: string; type: 'fixed' | 'per_unit' }[];
  floors?: FloorFormData[];
};

type UnitFormData = {
  unitLabel: string; // e.g., Flat 101
  bedrooms?: number;
  bathrooms?: number;
  areaSqft?: number;
  rent?: number;
  securityDeposit?: number;
  photos?: File[];
  existingPhotos?: { fileName: string; url: string }[];
};

type FloorFormData = {
  floorNumber: number;
  units: UnitFormData[];
};

type PropertyFormProps = {
  mode: PropertyFormMode;
  initialValues?: Partial<PropertyFormData>;
  onSubmit: (data: PropertyFormData) => Promise<void> | void;
  onCancel?: () => void;
  existingImages?: { fileName: string; url: string }[];
  onRemoveExistingImage?: (fileName: string) => void;
};

const amenitiesList = [
  'Swimming Pool', 'Gym', 'Parking', 'Security', 'Garden', 'Balcony',
  'Air Conditioning', 'Furnished', 'Pet Friendly', 'Elevator', 'Power Backup', 'Wi-Fi'
];

const PropertyForm: React.FC<PropertyFormProps> = ({ mode, initialValues, onSubmit, onCancel, existingImages = [], onRemoveExistingImage }) => {
  const [formData, setFormData] = useState<PropertyFormData>({
    title: initialValues?.title || '',
    description: initialValues?.description || '',
    propertyType: initialValues?.propertyType || '',
    status: initialValues?.status || 'available',
    rentalScope: (initialValues as any)?.rentalScope || 'full_house',
    price: initialValues?.price || '',
    bedrooms: initialValues?.bedrooms || '',
    bathrooms: initialValues?.bathrooms || '',
    area: initialValues?.area || '',
    address: initialValues?.address || '',
    city: initialValues?.city || '',
    state: initialValues?.state || '',
    zipCode: initialValues?.zipCode || '',
    country: initialValues?.country || 'India',
    latitude: initialValues?.latitude || '',
    longitude: initialValues?.longitude || '',
    amenities: initialValues?.amenities || [],
    images: initialValues?.images || [],
    displayImage: initialValues?.displayImage || null,
    waterPricePerUnit: initialValues?.waterPricePerUnit || '',
    electricityPricePerUnit: initialValues?.electricityPricePerUnit || '',
    services: initialValues?.services || [],
    floors: initialValues?.floors || [],
  });

  // Keep form state in sync if parent provides/updates initialValues
  useEffect(() => {
    if (!initialValues) return;
    setFormData(prev => ({
      ...prev,
      title: initialValues.title ?? prev.title,
      description: initialValues.description ?? prev.description,
      propertyType: initialValues.propertyType ?? prev.propertyType,
      status: initialValues.status ?? prev.status,
      rentalScope: (initialValues as any)?.rentalScope ?? prev.rentalScope,
      price: initialValues.price ?? prev.price,
      bedrooms: initialValues.bedrooms ?? prev.bedrooms,
      bathrooms: initialValues.bathrooms ?? prev.bathrooms,
      area: initialValues.area ?? prev.area,
      address: initialValues.address ?? prev.address,
      city: initialValues.city ?? prev.city,
      state: initialValues.state ?? prev.state,
      zipCode: initialValues.zipCode ?? prev.zipCode,
      country: initialValues.country ?? prev.country,
      latitude: initialValues.latitude ?? prev.latitude,
      longitude: initialValues.longitude ?? prev.longitude,
      amenities: initialValues.amenities ?? prev.amenities,
      images: initialValues.images ?? prev.images,
      displayImage: initialValues.displayImage ?? prev.displayImage,
      waterPricePerUnit: initialValues.waterPricePerUnit ?? prev.waterPricePerUnit,
      electricityPricePerUnit: initialValues.electricityPricePerUnit ?? prev.electricityPricePerUnit,
      services: initialValues.services ?? prev.services,
      floors: initialValues.floors ?? prev.floors,
    }));
  }, [initialValues]);

  // Derive existing display vs additional images for edit mode
  const existingDisplayImage = (mode === 'edit' && existingImages.length > 0) ? existingImages[0] : undefined;
  const existingAdditionalImages = (mode === 'edit' && existingImages.length > 0)
    ? existingImages.slice(1)
    : existingImages;

  const [newService, setNewService] = useState({ name: '', price: '', type: 'fixed' as 'fixed' | 'per_unit' });

  const handleAmenityChange = (amenity: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      amenities: checked
        ? [...prev.amenities, amenity]
        : prev.amenities.filter(a => a !== amenity)
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setFormData(prev => ({
      ...prev,
      images: [...prev.images, ...files]
    }));
  };

  const handleDisplayImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({ ...prev, displayImage: file }));
    }
  };

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const addService = () => {
    if (newService.name && newService.price) {
      setFormData(prev => ({ ...prev, services: [...prev.services, newService] }));
      setNewService({ name: '', price: '', type: 'fixed' });
    }
  };

  const removeService = (index: number) => {
    setFormData(prev => ({ ...prev, services: prev.services.filter((_, i) => i !== index) }));
  };

  // Floors & Units handlers
  const addFloor = () => {
    setFormData(prev => ({
      ...prev,
      floors: [...(prev.floors || []), { floorNumber: (prev.floors?.length || 0) + 1, units: [] }]
    }));
  };

  const removeFloor = (floorIndex: number) => {
    setFormData(prev => ({
      ...prev,
      floors: (prev.floors || []).filter((_, i) => i !== floorIndex)
    }));
  };

  const updateFloorNumber = (floorIndex: number, value: number) => {
    setFormData(prev => ({
      ...prev,
      floors: (prev.floors || []).map((f, i) => i === floorIndex ? { ...f, floorNumber: value } : f)
    }));
  };

  const addUnit = (floorIndex: number) => {
    setFormData(prev => ({
      ...prev,
      floors: (prev.floors || []).map((f, i) => i === floorIndex ? {
        ...f,
        units: [...f.units, { unitLabel: `Unit ${f.units.length + 1}` }]
      } : f)
    }));
  };

  const removeUnit = (floorIndex: number, unitIndex: number) => {
    setFormData(prev => ({
      ...prev,
      floors: (prev.floors || []).map((f, i) => i === floorIndex ? {
        ...f,
        units: f.units.filter((_, ui) => ui !== unitIndex)
      } : f)
    }));
  };

  const updateUnit = (floorIndex: number, unitIndex: number, field: keyof UnitFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      floors: (prev.floors || []).map((f, i) => i === floorIndex ? {
        ...f,
        units: f.units.map((u, ui) => ui === unitIndex ? { ...u, [field]: value } : u)
      } : f)
    }));
  };

  // Unit photos handlers
  const handleUnitPhotosUpload = (floorIndex: number, unitIndex: number, files: File[]) => {
    setFormData(prev => ({
      ...prev,
      floors: (prev.floors || []).map((f, i) => i === floorIndex ? {
        ...f,
        units: f.units.map((u, ui) => ui === unitIndex ? { ...u, photos: [...(u.photos || []), ...files] } : u)
      } : f)
    }));
  };

  const removeUnitPhoto = (floorIndex: number, unitIndex: number, photoIndex: number) => {
    setFormData(prev => ({
      ...prev,
      floors: (prev.floors || []).map((f, i) => i === floorIndex ? {
        ...f,
        units: f.units.map((u, ui) => ui === unitIndex ? {
          ...u,
          photos: (u.photos || []).filter((_, pi) => pi !== photoIndex)
        } : u)
      } : f)
    }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Property Title</Label>
              <Input id="title" placeholder="e.g., Luxury 3BHK Apartment" value={formData.title} onChange={(e) => setFormData(prev => ({...prev, title: e.target.value}))} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="propertyType">Property Type</Label>
              <Select value={formData.propertyType} onValueChange={(value) => setFormData(prev => ({...prev, propertyType: value}))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select property type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="apartment">Apartment</SelectItem>
                  <SelectItem value="villa">Villa</SelectItem>
                  <SelectItem value="studio">Studio</SelectItem>
                  <SelectItem value="penthouse">Penthouse</SelectItem>
                  <SelectItem value="house">Independent House</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({...prev, status: value}))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="rented">Rented</SelectItem>
                  <SelectItem value="sold">Sold</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rentalScope">Rental Scope</Label>
              <Select
                value={formData.rentalScope}
                onValueChange={(value) =>
                  setFormData(prev => ({
                    ...prev,
                    rentalScope: value as 'full_house' | 'units',
                    floors: value === 'full_house' ? [] : prev.floors
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select rental scope" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_house">Full House</SelectItem>
                  <SelectItem value="units">Units</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" placeholder="Describe your property..." rows={4} value={formData.description} onChange={(e) => setFormData(prev => ({...prev, description: e.target.value}))} required />
          </div>
        </CardContent>
      </Card>

      {/* Property Details */}
      {formData.rentalScope === 'full_house' && (
      <Card>
        <CardHeader>
          <CardTitle>Property Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Price</Label>
              <Input id="price" type="number" placeholder="2500000" value={formData.price} onChange={(e) => setFormData(prev => ({...prev, price: e.target.value}))} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bedrooms">Bedrooms</Label>
              <Select value={formData.bedrooms} onValueChange={(value) => setFormData(prev => ({...prev, bedrooms: value}))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="2">2</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                  <SelectItem value="4">4</SelectItem>
                  <SelectItem value="5+">5+</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bathrooms">Bathrooms</Label>
              <Select value={formData.bathrooms} onValueChange={(value) => setFormData(prev => ({...prev, bathrooms: value}))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="2">2</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                  <SelectItem value="4">4</SelectItem>
                  <SelectItem value="5+">5+</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="area">Area (sq ft)</Label>
              <Input id="area" type="number" placeholder="1200" value={formData.area} onChange={(e) => setFormData(prev => ({...prev, area: e.target.value}))} required />
            </div>
          </div>
        </CardContent>
      </Card>
      )}

      {/* Floors & Units */}
      {formData.rentalScope === 'units' && (
      <Card>
        <CardHeader className="flex flex-col gap-1">
          <CardTitle>Floors & Units</CardTitle>
          <p className="text-sm text-muted-foreground">Add floors and units with basic details</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={addFloor}>
              <Plus className="mr-2 h-4 w-4" /> Add Floor
            </Button>
          </div>
          {(formData.floors?.length ?? 0) === 0 && (
            <p className="text-sm text-muted-foreground">No floors added yet.</p>
          )}
          {formData.floors?.map((floor, floorIndex) => (
            <div key={floorIndex} className="border rounded-md p-4 space-y-4">
              <div className="flex items-center gap-4">
                <div className="space-y-2">
                  <Label htmlFor={`floor-${floorIndex}`}>Floor Number</Label>
                  <Input
                    id={`floor-${floorIndex}`}
                    type="number"
                    value={floor.floorNumber}
                    onChange={(e) => updateFloorNumber(floorIndex, Number(e.target.value))}
                  />
                </div>
                <Button type="button" variant="destructive" onClick={() => removeFloor(floorIndex)}>
                  <Trash2 className="mr-2 h-4 w-4" /> Remove Floor
                </Button>
                <Button type="button" variant="secondary" onClick={() => addUnit(floorIndex)}>
                  <Plus className="mr-2 h-4 w-4" /> Add Unit
                </Button>
              </div>

              {(floor.units?.length ?? 0) === 0 && (
                <p className="text-sm text-muted-foreground">No units on this floor.</p>
              )}

              {floor.units?.map((unit, unitIndex) => (
                <div key={unitIndex} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div className="space-y-2">
                    <Label htmlFor={`unitLabel-${floorIndex}-${unitIndex}`}>Unit Label</Label>
                    <Input
                      id={`unitLabel-${floorIndex}-${unitIndex}`}
                      placeholder="e.g., Flat 101"
                      value={unit.unitLabel}
                      onChange={(e) => updateUnit(floorIndex, unitIndex, 'unitLabel', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`unitBedrooms-${floorIndex}-${unitIndex}`}>Bedrooms</Label>
                    <Input
                      id={`unitBedrooms-${floorIndex}-${unitIndex}`}
                      type="number"
                      value={unit.bedrooms ?? ''}
                      onChange={(e) => updateUnit(floorIndex, unitIndex, 'bedrooms', Number(e.target.value) || undefined)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`unitBathrooms-${floorIndex}-${unitIndex}`}>Bathrooms</Label>
                    <Input
                      id={`unitBathrooms-${floorIndex}-${unitIndex}`}
                      type="number"
                      value={unit.bathrooms ?? ''}
                      onChange={(e) => updateUnit(floorIndex, unitIndex, 'bathrooms', Number(e.target.value) || undefined)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`unitArea-${floorIndex}-${unitIndex}`}>Area (sq ft)</Label>
                    <Input
                      id={`unitArea-${floorIndex}-${unitIndex}`}
                      type="number"
                      value={unit.areaSqft ?? ''}
                      onChange={(e) => updateUnit(floorIndex, unitIndex, 'areaSqft', Number(e.target.value) || undefined)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`unitRent-${floorIndex}-${unitIndex}`}>Rent</Label>
                    <Input
                      id={`unitRent-${floorIndex}-${unitIndex}`}
                      type="number"
                      value={unit.rent ?? ''}
                      onChange={(e) => updateUnit(floorIndex, unitIndex, 'rent', Number(e.target.value) || undefined)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`unitDeposit-${floorIndex}-${unitIndex}`}>Security Deposit</Label>
                    <Input
                      id={`unitDeposit-${floorIndex}-${unitIndex}`}
                      type="number"
                      value={unit.securityDeposit ?? ''}
                      onChange={(e) => updateUnit(floorIndex, unitIndex, 'securityDeposit', Number(e.target.value) || undefined)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="destructive" onClick={() => removeUnit(floorIndex, unitIndex)}>
                      <Trash2 className="mr-2 h-4 w-4" /> Remove Unit
                    </Button>
                  </div>

                  {/* Unit Photos */}
                  <div className="md:col-span-3 space-y-2">
                    <Label>Unit Photos</Label>
                    <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4 text-center">
                      <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground mb-2">Upload unit photos</p>
                      <Input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        id={`unit-photo-upload-${floorIndex}-${unitIndex}`}
                        onChange={(e) => handleUnitPhotosUpload(
                          floorIndex,
                          unitIndex,
                          Array.from(e.target.files || [])
                        )}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => document.getElementById(`unit-photo-upload-${floorIndex}-${unitIndex}`)?.click()}
                      >
                        Choose Photos
                      </Button>
                    </div>
                    {mode === 'edit' && unit.existingPhotos && unit.existingPhotos.length > 0 && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {unit.existingPhotos.map((img, pi) => (
                          <div key={`${img.fileName}-${pi}`} className="relative group">
                            <img
                              src={img.url}
                              alt={`Existing unit photo ${pi + 1}`}
                              className="w-full h-24 object-cover rounded-lg"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    {unit.photos && unit.photos.length > 0 && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {unit.photos.map((photo, pi) => (
                          <div key={pi} className="relative group">
                            <img
                              src={URL.createObjectURL(photo)}
                              alt={`Unit photo ${pi + 1}`}
                              className="w-full h-24 object-cover rounded-lg"
                            />
                            <Button
                              type="button"
                              size="icon"
                              variant="destructive"
                              className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => removeUnitPhoto(floorIndex, unitIndex, pi)}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </CardContent>
      </Card>
      )}

      {/* Location */}
      <Card>
        <CardHeader>
          <CardTitle>Location</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input id="city" placeholder="e.g., Mumbai" value={formData.city} onChange={(e) => setFormData(prev => ({...prev, city: e.target.value}))} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Input id="state" placeholder="e.g., Maharashtra" value={formData.state} onChange={(e) => setFormData(prev => ({...prev, state: e.target.value}))} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="zipCode">Zip Code</Label>
              <Input id="zipCode" placeholder="e.g., 400001" value={formData.zipCode} onChange={(e) => setFormData(prev => ({...prev, zipCode: e.target.value}))} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Input id="country" placeholder="e.g., India" value={formData.country} onChange={(e) => setFormData(prev => ({...prev, country: e.target.value}))} required />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Full Address</Label>
            <Input id="address" placeholder="Street, locality, landmark" value={formData.address} onChange={(e) => setFormData(prev => ({...prev, address: e.target.value}))} required />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="latitude">Latitude</Label>
              <Input id="latitude" type="number" step="0.000001" placeholder="e.g., 19.0760" value={formData.latitude ?? ''} onChange={(e) => setFormData(prev => ({...prev, latitude: e.target.value}))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="longitude">Longitude</Label>
              <Input id="longitude" type="number" step="0.000001" placeholder="e.g., 72.8777" value={formData.longitude ?? ''} onChange={(e) => setFormData(prev => ({...prev, longitude: e.target.value}))} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Utility Pricing & Services */}
      <Card>
          <CardHeader>
            <CardTitle>Utility Pricing & Services</CardTitle>
            <p className="text-sm text-muted-foreground">Set utility rates and additional service fees</p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Utility Pricing */}
            <div>
              <h3 className="text-sm font-semibold mb-3">Utility Rates (Per Unit)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="waterPrice">Water Price (₹ per m³)</Label>
                  <Input id="waterPrice" type="number" step="0.01" placeholder="e.g., 25.50" value={formData.waterPricePerUnit} onChange={(e) => setFormData(prev => ({...prev, waterPricePerUnit: e.target.value}))} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="electricityPrice">Electricity Price (₹ per kWh)</Label>
                  <Input id="electricityPrice" type="number" step="0.01" placeholder="e.g., 8.50" value={formData.electricityPricePerUnit} onChange={(e) => setFormData(prev => ({...prev, electricityPricePerUnit: e.target.value}))} />
                </div>
              </div>
            </div>
            {/* Additional Services */}
            <div>
              <h3 className="text-sm font-semibold mb-3">Additional Services</h3>
              {/* Add New Service */}
              <div className="bg-muted/50 p-4 rounded-lg space-y-3 mb-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-5 space-y-2">
                    <Label htmlFor="serviceName">Service Name</Label>
                    <Input id="serviceName" placeholder="e.g., Waste Management" value={newService.name} onChange={(e) => setNewService(prev => ({...prev, name: e.target.value}))} />
                  </div>
                  <div className="md:col-span-3 space-y-2">
                    <Label htmlFor="servicePrice">Price (₹)</Label>
                    <Input id="servicePrice" type="number" step="0.01" placeholder="Amount" value={newService.price} onChange={(e) => setNewService(prev => ({...prev, price: e.target.value}))} />
                  </div>
                  <div className="md:col-span-3 space-y-2">
                    <Label htmlFor="serviceType">Type</Label>
                    <Select value={newService.type} onValueChange={(value: 'fixed' | 'per_unit') => setNewService(prev => ({...prev, type: value}))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fixed">Fixed</SelectItem>
                        <SelectItem value="per_unit">Per Unit</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="md:col-span-1 flex items-end">
                    <Button type="button" size="icon" onClick={addService} disabled={!newService.name || !newService.price}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
              {/* Services List */}
              {formData.services.length > 0 && (
                <div className="space-y-2">
                  {formData.services.map((service, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-background border rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{service.name}</p>
                        <p className="text-sm text-muted-foreground">
                          ₹{service.price} {service.type === 'per_unit' ? '(per unit)' : '(fixed)'}
                        </p>
                      </div>
                      <Button type="button" size="icon" variant="ghost" onClick={() => removeService(index)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

      {/* Amenities */}
      <Card>
        <CardHeader>
          <CardTitle>Amenities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {amenitiesList.map((amenity) => (
              <div key={amenity} className="flex items-center space-x-2">
                <Checkbox id={amenity} checked={formData.amenities.includes(amenity)} onCheckedChange={(checked) => handleAmenityChange(amenity, checked as boolean)} />
                <Label htmlFor={amenity} className="text-sm">{amenity}</Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Display Picture */}
      {(mode === 'add' || mode === 'edit') && (
        <Card>
          <CardHeader>
            <CardTitle>Property Display Picture</CardTitle>
            <p className="text-sm text-muted-foreground">This will be the main image shown in property listings</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-primary/25 rounded-lg p-6 text-center">
              <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-2">Upload property display picture</p>
              <Input type="file" accept="image/*" onChange={handleDisplayImageUpload} className="hidden" id="display-image-upload" />
              <Button type="button" variant="outline" onClick={() => document.getElementById('display-image-upload')?.click()}>
                Choose Display Picture
              </Button>
            </div>
            {formData.displayImage ? (
              <div className="relative group">
                <img src={URL.createObjectURL(formData.displayImage)} alt="Display picture" className="w-full h-64 object-cover rounded-lg" />
                <Button type="button" size="icon" variant="destructive" className="absolute top-2 right-2" onClick={() => setFormData(prev => ({ ...prev, displayImage: null }))}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              mode === 'edit' && existingDisplayImage && (
                <div className="relative group">
                  <img src={existingDisplayImage.url} alt="Current display picture" className="w-full h-64 object-cover rounded-lg" />
                  <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    className="absolute top-2 right-2"
                    onClick={() => onRemoveExistingImage?.(existingDisplayImage.fileName)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )
            )}
          </CardContent>
        </Card>
      )}

      {/* Additional Images */}
      {(mode === 'add' || mode === 'edit') && (
        <Card>
          <CardHeader>
            <CardTitle>Additional Property Images</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {existingAdditionalImages && existingAdditionalImages.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Existing images</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {existingAdditionalImages.map((img, index) => (
                    <div key={`${img.fileName}-${index}`} className="relative group">
                      <img src={img.url} alt={`Existing property image ${index + 1}`} className="w-full h-24 object-cover rounded-lg" />
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => onRemoveExistingImage?.(img.fileName)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
              <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-2">Drag and drop images or click to browse</p>
              <Input type="file" multiple accept="image/*" onChange={handleImageUpload} className="hidden" id="image-upload" />
              <Button type="button" variant="outline" onClick={() => document.getElementById('image-upload')?.click()}>
                Choose Images
              </Button>
            </div>
            {formData.images.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {formData.images.map((image, index) => (
                  <div key={index} className="relative group">
                    <img src={URL.createObjectURL(image)} alt={`Property image ${index + 1}`} className="w-full h-24 object-cover rounded-lg" />
                    <Button type="button" size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => removeImage(index)}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Submit */}
      <div className="flex gap-4">
        <Button type="submit" className="flex-1">
          {mode === 'add' ? 'List Property' : 'Save Changes'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
};

export default PropertyForm;