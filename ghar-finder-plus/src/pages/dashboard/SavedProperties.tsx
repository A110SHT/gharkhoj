import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import RoleGuard from '@/components/RoleGuard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Heart, MapPin, Bed, Bath, Home, X } from 'lucide-react';
import { api, type SavedProperty, resolveImageUrl } from '@/services/api';

const SavedProperties = () => {
  const navigate = useNavigate();
  const [savedProperties, setSavedProperties] = useState<SavedProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSaved = async () => {
      try {
        setLoading(true);
        const list = await api.savedProperties.getAll(1, 24);
        setSavedProperties(list.data || []);
      } catch (err: any) {
        setError(err?.message || 'Failed to load saved properties');
      } finally {
        setLoading(false);
      }
    };
    fetchSaved();
  }, []);

  const handleUnsave = async (propertyId: string) => {
    try {
      await api.savedProperties.unsave(propertyId);
      setSavedProperties(prev => prev.filter(sp => sp.propertyId !== propertyId));
    } catch (err: any) {
      // Silently fail for now; could add toast
      console.error('Failed to unsave property', err);
    }
  };

  return (
    <RoleGuard allowedRoles={['Admin', 'Landlord', 'Tenant']}>
        <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Saved Properties</h1>
            <p className="text-muted-foreground">Properties you've saved for later</p>
          </div>
          <Badge variant="secondary">{savedProperties.length} Properties</Badge>
        </div>

        {loading && (
          <Card>
            <CardContent className="text-center py-12">
              <div className="text-sm text-muted-foreground">Loading saved properties...</div>
            </CardContent>
          </Card>
        )}

        {!loading && error && (
          <Card>
            <CardContent className="text-center py-12">
              <div className="text-sm text-destructive">{error}</div>
            </CardContent>
          </Card>
        )}

        {!loading && !error && savedProperties.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No saved properties yet</h3>
              <p className="text-muted-foreground mb-4">Start browsing properties and save your favorites</p>
              <Button onClick={() => navigate('/properties')}>Browse Properties</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedProperties.map((sp) => {
              const p = sp.property;
              const img = resolveImageUrl(p?.images?.[0]) || '/placeholder.svg';
              return (
              <Card key={sp.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-video bg-muted relative">
                  <img
                    src={img}
                    alt={p?.title || 'Property image'}
                    className="w-full h-full object-cover"
                  />
                  <Button 
                    size="icon" 
                    variant="destructive"
                    className="absolute top-2 right-2"
                    onClick={() => p?.id && handleUnsave(p.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  <Badge className="absolute bottom-2 left-2">
                    Saved {new Date(sp.savedAt).toLocaleDateString()}
                  </Badge>
                </div>
                
                <CardContent className="p-4 space-y-3">
                  <div>
                    <h3 className="font-semibold text-lg">{p?.title}</h3>
                    <p className="text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {[p?.address, p?.city, p?.state].filter(Boolean).join(', ')}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Bed className="h-4 w-4" />
                      {p?.bedrooms ?? 0} Bed
                    </span>
                    <span className="flex items-center gap-1">
                      <Bath className="h-4 w-4" />
                      {p?.bathrooms ?? 0} Bath
                    </span>
                    <Badge variant="secondary">
                      <Home className="h-3 w-3 mr-1" />
                      {p?.propertyType || 'Property'}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-bold text-primary">
                      ₹{(p?.price ?? 0).toLocaleString('en-IN')}
                    </span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">Contact</Button>
                      <Link to={`/property/${p?.id}`}>
                        <Button size="sm">View Details</Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );})}
          </div>
        )}
      </div>
      </RoleGuard>
  );
};

export default SavedProperties;