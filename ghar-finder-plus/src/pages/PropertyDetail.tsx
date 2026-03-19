import React from 'react';
import { useParams, Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { api, Property } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { 
  MapPin, 
  Bed, 
  Bath, 
  Heart,
  Star,
  Phone,
  MessageSquare,
  ArrowLeft,
  Share2,
  Calendar,
  CheckCircle,
  Wifi,
  Car,
  Utensils,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw
} from 'lucide-react';

const PropertyDetail = () => {
  const { id } = useParams();
  const [property, setProperty] = React.useState<Property | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<{
    images: string[];
    index: number;
    origin: 'property' | 'unit';
    unitLabel?: string;
  } | null>(null);
  const [zoom, setZoom] = React.useState<number>(1);
  const [recommended, setRecommended] = React.useState<Property[]>([]);
  const [recLoading, setRecLoading] = React.useState<boolean>(false);
  const [saved, setSaved] = React.useState<boolean>(false);
  const [saving, setSaving] = React.useState<boolean>(false);
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const amenityIconMap: Record<string, any> = {
    wifi: Wifi,
    parking: Car,
    kitchen: Utensils,
    furnished: CheckCircle,
  };

  React.useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await api.properties.getById(id);
        if (!mounted) return;
        setProperty(data);
      } catch (e: any) {
        if (!mounted) return;
        setError(e?.message || 'Failed to load property');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [id]);

  // Load recommended listings based on city/propertyType
  React.useEffect(() => {
    let active = true;
    const fetchRecommended = async () => {
      if (!property) return;
      setRecLoading(true);
      try {
        const res = await api.properties.getAll(1, 12, {
          city: property.city || undefined,
          propertyType: property.propertyType || undefined,
        });
        let items = (res.data || []).filter(p => p.id !== property.id);
        // Fallback to general list if not enough
        if (items.length < 4) {
          const fallback = await api.properties.getAll(1, 12);
          const fallbackItems = (fallback.data || []).filter(p => p.id !== property.id);
          // Merge unique by id
          const map = new Map<string, Property>();
          for (const it of [...items, ...fallbackItems]) {
            map.set(it.id, it);
          }
          items = Array.from(map.values());
        }
        // Sort by createdAt desc and take top 4
        const sorted = items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        if (active) setRecommended(sorted.slice(0, 4));
      } catch (err) {
        console.error('Failed to load recommended properties', err);
      } finally {
        if (active) setRecLoading(false);
      }
    };
    fetchRecommended();
    return () => { active = false; };
  }, [property?.id, property?.city, property?.propertyType]);

  // Check if current property is saved (only if authenticated)
  React.useEffect(() => {
    const checkSaved = async () => {
      try {
        if (!property?.id) return;
        if (!isAuthenticated) { setSaved(false); return; }
        const list = await api.savedProperties.getAll(1, 100);
        const isSaved = (list.data || []).some(sp => (sp.property?.id || sp.propertyId) === property.id);
        setSaved(isSaved);
      } catch (err) {
        console.warn('Failed to check saved state', err);
      }
    };
    checkSaved();
  }, [property?.id, isAuthenticated]);

  const toggleSave = async () => {
    try {
      if (!property?.id) return;
      // Gate by auth: do not prompt login; show info message instead
      if (!isAuthenticated) {
        toast({
          title: 'Login required',
          description: 'Please log in to save properties.',
        });
        return;
      }
      setSaving(true);
      if (saved) {
        await api.savedProperties.unsave(property.id);
        setSaved(false);
        toast({ title: 'Removed', description: 'Property removed from Saved.' });
      } else {
        await api.savedProperties.save(property.id);
        setSaved(true);
        toast({ title: 'Saved', description: 'Property added to Saved list.' });
      }
    } catch (err) {
      console.error('Failed to toggle saved state', err);
      toast({
        title: 'Error',
        description: 'Could not update Saved properties. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const openPreview = React.useCallback((images: string[] = [], index: number = 0, origin: 'property' | 'unit' = 'property', unitLabel?: string) => {
    if (!images || images.length === 0) return;
    const clamped = Math.min(Math.max(index, 0), images.length - 1);
    setPreview({ images, index: clamped, origin, unitLabel });
    setZoom(1);
  }, []);

  React.useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        setPreview(p => (p ? { ...p, index: Math.max(0, p.index - 1) } : p));
      } else if (e.key === 'ArrowRight') {
        setPreview(p => (p ? { ...p, index: Math.min(p.images.length - 1, p.index + 1) } : p));
      } else if (e.key === '+') {
        setZoom(z => Math.min(3, z + 0.25));
      } else if (e.key === '-') {
        setZoom(z => Math.max(0.5, z - 0.25));
      } else if (e.key === '0') {
        setZoom(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <div className="mb-6">
          <Link to="/properties">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Properties
            </Button>
          </Link>
        </div>
        {loading && (
          <div className="text-sm text-muted-foreground">Loading property details...</div>
        )}
        {error && (
          <div className="text-sm text-destructive">{error}</div>
        )}
        {!loading && !error && !property && (
          <div className="text-sm text-muted-foreground">No property found.</div>
        )}
        {property && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Image Gallery */}
            <div className="mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(() => {
                  const propImages = property.images || [];
                  const preferred = property.displayImage || propImages[0];
                  const mainIndexRaw = propImages.findIndex(img => img === preferred);
                  const mainIndex = mainIndexRaw >= 0 ? mainIndexRaw : 0;
                  const mainSrc = preferred || '/placeholder.svg';
                  const thumbItems = propImages
                    .map((img, idx) => ({ img, idx }))
                    .filter(it => it.idx !== mainIndex)
                    .slice(0, 3);
                  return (
                    <>
                      <div className="md:col-span-2">
                        <img
                          src={mainSrc}
                          alt={property.title}
                          className="w-full h-80 object-cover rounded-lg cursor-zoom-in"
                          onClick={() => openPreview(propImages, mainIndex, 'property')}
                        />
                      </div>
                      {thumbItems.map(({ img, idx }, i) => (
                        <img
                          key={idx}
                          src={img}
                          alt={`${property.title} ${i + 2}`}
                          className="w-full h-40 object-cover rounded-lg cursor-zoom-in"
                          onClick={() => openPreview(propImages, idx, 'property')}
                        />
                      ))}
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Property Info */}
            <Card className="mb-6">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                      {property.title}
                    </h1>
                    <div className="flex items-center text-muted-foreground mb-2">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span>{[property.address, property.city, property.state, property.zipCode].filter(Boolean).join(', ')}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {property.propertyType && (
                        <Badge variant="secondary" className="capitalize">{property.propertyType}</Badge>
                      )}
                      {(() => {
                        const scope = String(property.rentalScope || 'full_house').toLowerCase();
                        const hasUnitsStructure = (property.floors || []).some(f => (f.units || []).length > 0);
                        const isUnits = scope.startsWith('uni') || scope.includes('flat system') || hasUnitsStructure;
                        return (
                          <Badge variant="outline" className="capitalize">
                            {isUnits ? 'Units' : 'Full House'}
                          </Badge>
                        );
                      })()}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon" onClick={toggleSave} disabled={saving}>
                      <Heart className={`w-4 h-4 ${saved ? 'text-destructive' : ''}`} />
                    </Button>
                    <Button variant="outline" size="icon">
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Property Details */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-secondary/30 rounded-lg">
                  {(() => {
                    const scope = String(property.rentalScope || 'full_house').toLowerCase();
                    const hasUnitsStructure = (property.floors || []).some(f => (f.units || []).length > 0);
                    const isUnits = scope.startsWith('uni') || scope.includes('flat system') || hasUnitsStructure;
                    return !isUnits;
                  })() ? (
                    <>
                      <div className="text-center">
                        <Bed className="w-6 h-6 mx-auto mb-1 text-primary" />
                        <div className="font-semibold">{property.bedrooms}</div>
                        <div className="text-sm text-muted-foreground">Bedrooms</div>
                      </div>
                      <div className="text-center">
                        <Bath className="w-6 h-6 mx-auto mb-1 text-primary" />
                        <div className="font-semibold">{property.bathrooms}</div>
                        <div className="text-sm text-muted-foreground">Bathrooms</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold text-primary">{property.squareFeet ? `${property.squareFeet} sq ft` : '—'}</div>
                        <div className="text-sm text-muted-foreground">Area</div>
                      </div>
                      <div className="text-center">
                        <Calendar className="w-6 h-6 mx-auto mb-1 text-primary" />
                        <div className="font-semibold">Available</div>
                        <div className="text-sm text-muted-foreground">Now</div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-center">
                        <CheckCircle className="w-6 h-6 mx-auto mb-1 text-primary" />
                        <div className="font-semibold">{(property.floors || []).reduce((sum, f) => sum + ((f.units || []).length), 0)}</div>
                        <div className="text-sm text-muted-foreground">Units</div>
                      </div>
                      <div className="text-center">
                        <Bath className="w-6 h-6 mx-auto mb-1 text-primary" />
                        <div className="font-semibold">—</div>
                        <div className="text-sm text-muted-foreground">Bathrooms</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold text-primary">—</div>
                        <div className="text-sm text-muted-foreground">Area</div>
                      </div>
                      <div className="text-center">
                        <Calendar className="w-6 h-6 mx-auto mb-1 text-primary" />
                        <div className="font-semibold">Available</div>
                        <div className="text-sm text-muted-foreground">Now</div>
                      </div>
                    </>
                  )}
                </div>

                {/* Price Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 border rounded-lg">
                  {(() => {
                    const scope = String(property.rentalScope || 'full_house').toLowerCase();
                    const hasUnitsStructure = (property.floors || []).some(f => (f.units || []).length > 0);
                    const isUnits = scope.startsWith('uni') || scope.includes('flat system') || hasUnitsStructure;
                    return !isUnits;
                  })() ? (
                    <>
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Monthly Rent</div>
                        <div className="text-2xl font-bold text-primary">{
                          typeof property.price === 'number'
                            ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(property.price)
                            : '—'
                        }</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Security Deposit</div>
                        <div className="text-lg font-semibold">—</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Maintenance</div>
                        <div className="text-lg font-semibold">—</div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Units Rent</div>
                        <div className="text-2xl font-bold text-primary">
                          {(() => {
                            const rents = (property.floors || []).flatMap(f => (f.units || []).map(u => u.rent || 0)).filter(r => r > 0);
                            const fmt = (v: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);
                            if (rents.length === 0) {
                              const fallback = typeof property.price === 'number' && property.price > 0 ? property.price : 0;
                              return fallback > 0 ? fmt(fallback) : '—';
                            }
                            const min = Math.min(...rents);
                            const max = Math.max(...rents);
                            return min === max ? fmt(min) : `${fmt(min)} – ${fmt(max)}`;
                          })()}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Water Rate</div>
                        <div className="text-lg font-semibold">
                          {typeof property.waterPricePerUnit === 'number' ? `₹${property.waterPricePerUnit}/m³` : '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Electricity Rate</div>
                        <div className="text-lg font-semibold">
                          {typeof property.electricityPricePerUnit === 'number' ? `₹${property.electricityPricePerUnit}/kWh` : '—'}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Description */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-3">Description</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {property.description || 'No description provided.'}
                  </p>
                </div>

                {/* Units Listing (for units scope) */}
                {(() => {
                  const scope = String(property.rentalScope || 'full_house').toLowerCase();
                  const hasUnitsStructure = (property.floors || []).some(f => (f.units || []).length > 0);
                  const isUnits = scope.startsWith('uni') || scope.includes('flat system') || hasUnitsStructure;
                  return isUnits;
                })() && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold mb-3">Units Available</h3>
                    {(property.floors || []).length === 0 ? (
                      <p className="text-sm text-muted-foreground">No units defined for this property.</p>
                    ) : (
                      <div className="space-y-4">
                        {(property.floors || []).map((floor, fi) => (
                          <div key={`floor-${fi}`} className="border rounded-lg">
                            <div className="px-4 py-2 border-b bg-secondary/40 flex items-center justify-between">
                              <span className="text-sm font-medium">Floor {floor.floorNumber}</span>
                              <Badge variant="secondary">{(floor.units || []).length} units</Badge>
                            </div>
                            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                              {(floor.units || []).map((u, ui) => (
                                <div key={`unit-${ui}`} className="p-4 border rounded-lg">
                                  <div className="flex items-center justify-between mb-2">
                                    <div className="font-semibold">{u.unitLabel || `Unit ${ui + 1}`}</div>
                                    <Badge variant="outline">{typeof u.rent === 'number' && u.rent > 0 ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(u.rent) : '—'}</Badge>
                                  </div>
                                  <div className="grid grid-cols-3 gap-2 text-center text-sm">
                                    <div>
                                      <Bed className="w-4 h-4 mx-auto text-primary" />
                                      <div className="font-medium">{typeof u.bedrooms === 'number' ? u.bedrooms : '—'}</div>
                                      <div className="text-muted-foreground">Beds</div>
                                    </div>
                                    <div>
                                      <Bath className="w-4 h-4 mx-auto text-primary" />
                                      <div className="font-medium">{typeof u.bathrooms === 'number' ? u.bathrooms : '—'}</div>
                                      <div className="text-muted-foreground">Baths</div>
                                    </div>
                                    <div>
                                      <div className="font-medium text-primary">{typeof u.areaSqft === 'number' ? `${u.areaSqft} sq ft` : '—'}</div>
                                      <div className="text-muted-foreground">Area</div>
                                    </div>
                                  </div>
                                  {(u.images || []).length > 0 && (
                                    <div className="grid grid-cols-3 gap-2 mt-3">
                                      {(u.images || []).slice(0, 3).map((img, ii) => (
                                        <img
                                          key={`unit-img-${ui}-${ii}`}
                                          src={img}
                                          alt={`${u.unitLabel || `Unit ${ui + 1}`} photo ${ii + 1}`}
                                          className="w-full h-24 object-cover rounded-md cursor-zoom-in"
                                          onClick={() => openPreview(u.images || [], ii, 'unit', u.unitLabel || `Unit ${ui + 1}`)}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Amenities */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-3">Amenities</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {(property.amenities || []).map((a, index) => {
                      const Icon = amenityIconMap[(a || '').toLowerCase()] || CheckCircle;
                      return (
                        <div key={index} className="flex items-center gap-2 p-2 rounded-lg bg-secondary/30">
                          <Icon className="w-4 h-4 text-primary" />
                          <span className="text-sm">{a}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
            </CardContent>
          </Card>

          {/* Location Map */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-3">Location</h3>
              <div className="flex items-center text-muted-foreground mb-3">
                <MapPin className="w-4 h-4 mr-1" />
                <span className="text-sm">{[property.address, property.city, property.state, property.zipCode].filter(Boolean).join(', ') || 'Address unavailable'}</span>
              </div>
              {typeof property.latitude === 'number' && typeof property.longitude === 'number' ? (
                <div className="w-full h-64 rounded-lg overflow-hidden border">
                  <iframe
                    title="Property location"
                    src={`https://www.google.com/maps?q=${property.latitude},${property.longitude}&z=16&output=embed`}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : (
                <div className="p-4 bg-secondary/30 rounded-lg text-sm text-muted-foreground">
                  Coordinates not provided.
                  {([property.address, property.city, property.state, property.zipCode].filter(Boolean).length > 0) && (
                    <>
                      {' '}
                      <a
                        className="text-primary hover:underline"
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([property.address, property.city, property.state, property.zipCode].filter(Boolean).join(', '))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Search by address
                      </a>
                    </>
                  )}
                </div>
              )}
              {typeof property.latitude === 'number' && typeof property.longitude === 'number' && (
                <div className="mt-2">
                  <a
                    className="text-sm text-primary hover:underline"
                    href={`https://www.google.com/maps?q=${property.latitude},${property.longitude}&z=16`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View on Google Maps
                  </a>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recommended Listings */}
          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-3">Recommended Listings</h3>
              {recLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Card key={`rec-skel-${i}`} className="overflow-hidden">
                      <div className="w-full h-40 bg-muted animate-pulse" />
                      <CardContent className="p-4">
                        <div className="h-4 w-2/3 bg-muted animate-pulse mb-2" />
                        <div className="h-3 w-40 bg-muted animate-pulse mb-3" />
                        <div className="h-4 w-24 bg-muted animate-pulse" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : recommended.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {recommended.map((rp) => (
                    <Card key={rp.id} className="group hover:shadow-feature transition-smooth overflow-hidden">
                      <div className="relative overflow-hidden">
                        <img
                          src={rp.images?.[0] || '/placeholder.svg'}
                          alt={rp.title}
                          className="w-full h-40 object-cover group-hover:scale-105 transition-smooth"
                        />
                      </div>
                      <CardContent className="p-4">
                        <Link to={`/property/${rp.id}`}>
                          <h4 className="font-semibold text-foreground mb-2 hover:text-primary transition-smooth line-clamp-2 text-sm">
                            {rp.title}
                          </h4>
                        </Link>
                        <div className="flex items-center text-muted-foreground mb-2">
                          <MapPin className="w-3 h-3 mr-1" />
                          <span className="text-xs line-clamp-1">{[rp.city, rp.state].filter(Boolean).join(', ') || rp.address}</span>
                        </div>
                        <div className="text-sm font-semibold text-primary">
                          {typeof rp.price === 'number' && rp.price > 0
                            ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(rp.price)
                            : 'View details'}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No recommendations available.</p>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div>
            {/* Contact Card */}
            <Card className="sticky top-8">
              <CardContent className="p-6">
                <div className="text-center mb-4">
                  <h3 className="text-lg font-semibold mb-2">Interested in this property?</h3>
                  <p className="text-sm text-muted-foreground">Contact the owner for more details</p>
                </div>

                <div className="mb-6 p-4 bg-secondary/30 rounded-lg">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 bg-gradient-hero rounded-full flex items-center justify-center">
                      <span className="text-white font-semibold text-lg">
                        {(property.ownerName || 'U').charAt(0)}
                      </span>
                    </div>
                    <div>
                      <div className="font-semibold">{property.ownerName || 'Unknown'}</div>
                      <div className="text-sm text-muted-foreground">Owner</div>
                    </div>
                  </div>
                </div>

                {/* Contact Actions */}
                <div className="space-y-3">
                  <Button variant="cta" className="w-full" size="lg">
                    <Phone className="w-4 h-4 mr-2" />
                    Call Now
                  </Button>
                  <Button variant="outline" className="w-full">
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Send Message
                  </Button>
                  <Button variant="outline" className="w-full">
                    Schedule Visit
                  </Button>
                </div>

                {/* Safety Note */}
                <div className="mt-6 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="text-sm text-yellow-800">
                    <strong>Safety Tip:</strong> Always verify property details and owner credentials before making any payments.
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        )}
      </main>

      {/* Image Preview Dialog with navigation & zoom */}
      <Dialog open={!!preview} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-5xl p-0">
          {/* Controls Bar */}
          <div className="flex items-center justify-between p-2 border-b">
            <div className="text-sm font-medium">
              {preview?.origin === 'unit' ? (preview?.unitLabel || 'Unit') : (property?.title || 'Image')}
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" aria-label="Zoom out" onClick={() => setZoom(z => Math.max(0.5, z - 0.25))}>
                <ZoomOut className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Zoom in" onClick={() => setZoom(z => Math.min(3, z + 0.25))}>
                <ZoomIn className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Reset zoom" onClick={() => setZoom(1)}>
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </div>
          {/* Image Area */}
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 bg-background/80 border"
              onClick={() => setPreview(p => (p ? { ...p, index: Math.max(0, p.index - 1) } : p))}
              disabled={!preview || preview.index <= 0}
              aria-label="Previous"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 bg-background/80 border"
              onClick={() => setPreview(p => (p ? { ...p, index: Math.min(p.images.length - 1, p.index + 1) } : p))}
              disabled={!preview || preview.index >= ((preview?.images.length || 1) - 1)}
              aria-label="Next"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
            <div className="max-h-[80vh] overflow-auto p-2 flex items-center justify-center">
              {preview && (
                <img
                  src={preview.images[preview.index]}
                  alt="Preview"
                  className="object-contain rounded"
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                  onDoubleClick={() => setZoom(z => (z === 1 ? 2 : 1))}
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default PropertyDetail;