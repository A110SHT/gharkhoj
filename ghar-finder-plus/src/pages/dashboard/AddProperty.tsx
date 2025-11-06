import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import api, { CreatePropertyRequest } from '@/services/api';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import PropertyForm, { PropertyFormData } from '@/components/PropertyForm';

const AddProperty = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const normalizeRentalScope = (s: string): 'full_house' | 'units' => {
    const t = (s || '').trim().toLowerCase();
    if (t === 'full_house' || t === 'full house' || t === 'house' || t === 'entire place') return 'full_house';
    if (t === 'units' || t === 'unit') return 'units';
    if (/(unit|room|shared|office|commercial|floor|space)/i.test(s)) return 'units';
    return 'full_house';
  };
  const handleSubmit = async (data: PropertyFormData) => {
    try {
      const city = data.city.trim();
      const state = data.state.trim();
      const country = data.country.trim() || 'India';
      const zipCode = data.zipCode.trim();

      const bedrooms = data.bedrooms === '5+' ? 5 : parseInt(data.bedrooms || '0', 10);
      const bathrooms = data.bathrooms === '5+' ? 5 : parseInt(data.bathrooms || '0', 10);
      const squareFeet = parseInt(data.area || '0', 10);
      const price = parseFloat(data.price || '0');
      const latitude = data.latitude ? parseFloat(data.latitude) : undefined;
      const longitude = data.longitude ? parseFloat(data.longitude) : undefined;
      const waterPricePerUnit = data.waterPricePerUnit ? parseFloat(data.waterPricePerUnit) : undefined;
      const electricityPricePerUnit = data.electricityPricePerUnit ? parseFloat(data.electricityPricePerUnit) : undefined;
      const services = (data.services || []).map(s => ({ name: s.name, price: parseFloat(s.price), type: s.type }));

      // Common fields across both rental scopes
      const common: Omit<CreatePropertyRequest, 'rentalScope'> = {
        title: data.title,
        description: data.description || undefined,
        address: data.address,
        city,
        state,
        zipCode,
        country,
        propertyType: data.propertyType || undefined,
        amenities: data.amenities.length ? data.amenities : undefined,
        latitude,
        longitude,
        waterPricePerUnit,
        electricityPricePerUnit,
        services: services.length ? services : undefined,
      };

      const scope = normalizeRentalScope(data.rentalScope);
      let created;
      if (scope === 'units') {
        const floors = (data.floors || [])
          .map((f) => ({
            floorNumber: Number(f.floorNumber ?? 0),
            units: (f.units || [])
              .map((u) => ({
                unitLabel: u.unitLabel,
                bedrooms: u.bedrooms,
                bathrooms: u.bathrooms,
                areaSqft: Number(u.areaSqft ?? 0),
                rent: u.rent,
                securityDeposit: u.securityDeposit,
              }))
              .filter((u) => (u.areaSqft || 0) > 0),
          }))
          .filter((f) => (f.units || []).length > 0);

        const payloadUnits: CreatePropertyRequest = {
          rentalScope: scope,
          ...common,
          floors,
        };
        created = await api.properties.create(payloadUnits);
      } else {
        const payloadFull: CreatePropertyRequest = {
          rentalScope: scope,
          ...common,
          price: price > 0 ? price : undefined,
          bedrooms: bedrooms >= 0 ? bedrooms : undefined,
          bathrooms: bathrooms >= 0 ? bathrooms : undefined,
          squareFeet: squareFeet > 0 ? squareFeet : undefined,
        };
        created = await api.properties.create(payloadFull);
      }

      const filesToUpload: File[] = [];
      if (data.displayImage) filesToUpload.push(data.displayImage);
      if (data.images?.length) filesToUpload.push(...data.images);

      if (filesToUpload.length) {
        const uploadedUrls = await api.properties.uploadImages(created.id, filesToUpload);
        // If a display image was provided, set it explicitly using the uploaded file name
        if (data.displayImage && uploadedUrls.length > 0) {
          const displayUrl = uploadedUrls[0];
          const displayFileName = displayUrl.split('/').pop() || displayUrl;
          try {
            await api.properties.update(created.id, { displayImage: displayFileName });
          } catch (e) {
            console.warn('Failed to set display image on create, continuing.', e);
          }
        }
      }

      // For units scope: upload unit photos per unit, then update floors with image file names and optional status
      if (scope === 'units') {
        const floorsWithImages: any[] = [];
        for (const f of (data.floors || [])) {
          const unitsWithImages: any[] = [];
          for (const u of (f.units || [])) {
            let newFileNames: string[] = [];
            if (u.photos && u.photos.length) {
              const urls = await api.properties.uploadImages(created.id, u.photos);
              newFileNames = urls.map((url) => url.split('/').pop() || url).filter(Boolean) as string[];
            }
            unitsWithImages.push({
              unitLabel: u.unitLabel,
              bedrooms: u.bedrooms,
              bathrooms: u.bathrooms,
              areaSqft: Number(u.areaSqft ?? 0),
              rent: u.rent,
              securityDeposit: u.securityDeposit,
              images: newFileNames.length ? newFileNames : undefined,
            });
          }
          floorsWithImages.push({
            floorNumber: Number(f.floorNumber ?? 0),
            units: unitsWithImages.filter((uu) => (uu.areaSqft || 0) > 0),
          });
        }

        try {
          await api.properties.update(created.id, {
            floors: floorsWithImages,
            status: data.status || undefined,
          });
        } catch (e) {
          console.warn('Failed to set unit images or status on create, continuing.', e);
        }
      } else if (data.status) {
        // Full-house scope: only status update
        try {
          await api.properties.update(created.id, { status: data.status });
        } catch (e) {
          console.warn('Failed to set status on create, continuing.', e);
        }
      }

      toast({ title: 'Property listed', description: 'Your property has been created successfully.' });
      navigate('/dashboard/my-properties');
    } catch (error: any) {
      const message = error?.message || 'Failed to create property';
      toast({ title: 'Error', description: message, variant: 'destructive' });
      console.error('Create property failed:', error);
    }
  };

  return (
    <RoleGuard allowedRoles={['Admin', 'Landlord', 'Agent']}>
      <div className="space-y-6 pb-6">
        <PageHeader 
          title="Add Property" 
          description="List your property for rent or sale with dynamic utility pricing"
        />

        <PropertyForm
          mode="add"
          initialValues={{}}
          onSubmit={handleSubmit}
          onCancel={() => navigate(-1)}
        />
      </div>
    </RoleGuard>
  );
};

export default AddProperty;