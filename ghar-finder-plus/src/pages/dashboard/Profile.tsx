import React, { useRef, useState } from 'react';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { api, UpdateUserRequest } from '@/services/api';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Camera, Save, Phone, Mail, MapPin, User } from 'lucide-react';

const Profile = () => {
  const { user, userRole, refreshUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>(user?.avatarUrl || '');
  const [propertyTypeOptions, setPropertyTypeOptions] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    name: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    addressLine1: user?.addressLine1 || '',
    addressLine2: user?.addressLine2 || '',
    city: user?.city || '',
    state: user?.state || '',
    postalCode: user?.postalCode || '',
    country: user?.country || '',
    bio: 'Experienced property seeker looking for the perfect home in Mumbai.',
    preferences: {
      propertyType: 'Apartment',
      budget: '₹20-50 Lakhs',
      location: 'South Mumbai'
    }
  });

  React.useEffect(() => {
    const loadProfile = async () => {
      try {
        const current = await api.auth.getCurrentUser();
        setFormData(prev => ({
          ...prev,
          name: current.fullName || prev.name,
          email: current.email || prev.email,
          phone: current.phone || prev.phone,
          addressLine1: current.addressLine1 || prev.addressLine1,
          addressLine2: current.addressLine2 || prev.addressLine2,
          city: current.city || prev.city,
          state: current.state || prev.state,
          postalCode: current.postalCode || prev.postalCode,
          country: current.country || prev.country,
        }));
      } catch (err) {
        console.error('Failed to fetch current user profile:', err);
      }
    };

    loadProfile();
  }, []);

  // Load property types from centralized dropdowns for tenant preference
  React.useEffect(() => {
    let active = true;
    const loadDropdowns = async () => {
      try {
        const dd = await api.settings.getDropdowns();
        if (!active) return;
        const types = (dd?.propertyTypes ?? dd?.groups?.['Property Types'] ?? []) as string[];
        setPropertyTypeOptions(types && types.length > 0 ? types : ['Apartment','Villa','Studio','Penthouse']);
      } catch (err) {
        setPropertyTypeOptions(['Apartment','Villa','Studio','Penthouse']);
      }
    };
    loadDropdowns();
    return () => { active = false; };
  }, []);

  const handleSave = async () => {
    try {
      if (!user?.id) {
        throw new Error('User not available');
      }
      const payload: UpdateUserRequest = {
        fullName: formData.name,
        phone: formData.phone,
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2,
        city: formData.city,
        state: formData.state,
        postalCode: formData.postalCode,
        country: formData.country,
      };
      const updated = await api.users.update(user.id, payload);
      // Update local form state with any normalized values from server
      setFormData(prev => ({
        ...prev,
        name: updated.fullName || prev.name,
        phone: updated.phone || prev.phone,
        addressLine1: updated.addressLine1 || prev.addressLine1,
        addressLine2: updated.addressLine2 || prev.addressLine2,
        city: updated.city || prev.city,
        state: updated.state || prev.state,
        postalCode: updated.postalCode || prev.postalCode,
        country: updated.country || prev.country,
      }));
      setIsEditing(false);
      // Refresh global auth user so header and other parts reflect changes
      await refreshUser();
    } catch (err) {
      console.error('Failed to save profile:', err);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  React.useEffect(() => {
    setAvatarUrl(user?.avatarUrl || '');
  }, [user?.avatarUrl]);

  const handleAvatarClick = () => {
    if (isEditing && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;

    try {
      const objectUrl = URL.createObjectURL(file);
      const previousUrl = avatarUrl;
      setAvatarUrl(objectUrl);
      const updated = await api.users.uploadAvatar(user.id, file);
      setAvatarUrl(updated.avatarUrl || objectUrl);
      // Refresh user to propagate avatar change across the app
      await refreshUser();
      // revoke temp object URL after successful upload
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      // Silently handle error: revert to previous avatar and no toast
      setAvatarUrl(user?.avatarUrl || '');
      // Optional: keep console for debugging but avoid UI noise
      console.warn('Avatar upload failed, reverting to previous image.');
    } finally {
      // reset input value to allow re-uploading same file if needed
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <RoleGuard allowedRoles={['Admin', 'Landlord', 'Tenant']}>
        <div className="space-y-6">
        <PageHeader 
          title="Profile"
          description="Manage your account information"
          action={
            <Button 
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              className="flex items-center gap-2"
            >
              {isEditing ? (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              ) : (
                'Edit Profile'
              )}
            </Button>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Overview */}
          <Card className="lg:col-span-1">
            <CardContent className="p-6 text-center">
              <div className="relative inline-block mb-4">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={avatarUrl || '/placeholder.svg'} alt={formData.name} />
                  <AvatarFallback className="text-2xl">{formData.name?.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                {isEditing && (
                  <Button 
                    size="icon" 
                    className="absolute bottom-0 right-0 h-8 w-8 rounded-full"
                    onClick={handleAvatarClick}
                    aria-label="Upload avatar"
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>
              
              <h2 className="text-xl font-semibold mb-1">{formData.name}</h2>
              <Badge variant="secondary" className="mb-4 capitalize">
                {userRole}
              </Badge>
              
              <div className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-center justify-center gap-2">
                  <Mail className="h-4 w-4" />
                  {user?.email}
                </div>
                <div className="flex items-center justify-center gap-2">
                  <Phone className="h-4 w-4" />
                  {formData.phone}
                </div>
                <div className="flex items-center justify-center gap-2">
                  <MapPin className="h-4 w-4" />
                  {[formData.addressLine1, formData.addressLine2, formData.city, formData.state, formData.postalCode, formData.country]
                    .filter(Boolean)
                    .join(', ') || '—'}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Profile Details */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    disabled={!isEditing}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    disabled={!isEditing}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    disabled={!isEditing}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="addressLine1">Address Line 1</Label>
                  <Input
                    id="addressLine1"
                    value={formData.addressLine1}
                    onChange={(e) => handleInputChange('addressLine1', e.target.value)}
                    disabled={!isEditing}
                    placeholder="Street address"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="addressLine2">Address Line 2</Label>
                  <Input
                    id="addressLine2"
                    value={formData.addressLine2}
                    onChange={(e) => handleInputChange('addressLine2', e.target.value)}
                    disabled={!isEditing}
                    placeholder="Apartment, suite, etc. (optional)"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    disabled={!isEditing}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={formData.state}
                    onChange={(e) => handleInputChange('state', e.target.value)}
                    disabled={!isEditing}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="postalCode">Postal Code</Label>
                  <Input
                    id="postalCode"
                    value={formData.postalCode}
                    onChange={(e) => handleInputChange('postalCode', e.target.value)}
                    disabled={!isEditing}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    value={formData.country}
                    onChange={(e) => handleInputChange('country', e.target.value)}
                    disabled={!isEditing}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  rows={3}
                  value={formData.bio}
                  onChange={(e) => handleInputChange('bio', e.target.value)}
                  disabled={!isEditing}
                  placeholder="Tell us about yourself..."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preferences (only for tenants) */}
        {userRole === 'Tenant' && (
          <Card>
            <CardHeader>
              <CardTitle>Search Preferences</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Preferred Property Type</Label>
                  {isEditing ? (
                    <Select
                      value={formData.preferences.propertyType}
                      onValueChange={(val) =>
                        setFormData(prev => ({
                          ...prev,
                          preferences: { ...prev.preferences, propertyType: val }
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select property type" />
                      </SelectTrigger>
                      <SelectContent>
                        {propertyTypeOptions.map((t) => (
                          <SelectItem key={t} value={t}>{t}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      value={formData.preferences.propertyType}
                      disabled
                      placeholder="e.g., Apartment, Villa"
                    />
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label>Budget Range</Label>
                  <Input
                    value={formData.preferences.budget}
                    disabled={!isEditing}
                    placeholder="e.g., ₹20-50 Lakhs"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Preferred Location</Label>
                  <Input
                    value={formData.preferences.location}
                    disabled={!isEditing}
                    placeholder="e.g., South Mumbai"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Account Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">
                {userRole === 'Tenant' ? '12' : '8'}
              </div>
              <p className="text-sm text-muted-foreground">
                {userRole === 'Tenant' ? 'Saved Properties' : 'Listed Properties'}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">
                {userRole === 'Tenant' ? '5' : '23'}
              </div>
              <p className="text-sm text-muted-foreground">
                {userRole === 'Tenant' ? 'Applications' : 'Inquiries'}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">
                {userRole === 'Tenant' ? '28' : '1,240'}
              </div>
              <p className="text-sm text-muted-foreground">
                {userRole === 'Tenant' ? 'Profile Views' : 'Total Views'}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">4.8</div>
              <p className="text-sm text-muted-foreground">Rating</p>
            </CardContent>
          </Card>
        </div>
      </div>
      </RoleGuard>
  );
};

export default Profile;