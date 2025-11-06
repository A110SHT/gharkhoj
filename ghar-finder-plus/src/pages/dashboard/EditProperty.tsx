import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { useToast } from '@/hooks/use-toast';
import { api, Property, UpdatePropertyRequest, resolveImageUrl } from '@/services/api';
import { supabase } from '@/integrations/supabase/client';
import PropertyForm, { PropertyFormData } from '@/components/PropertyForm';

const EditProperty: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<PropertyFormData | null>(null);
  const [existingImages, setExistingImages] = useState<{ fileName: string; url: string }[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        if (!id) return;
        const p = await api.properties.getById(id);
        // Prefill utility pricing and services from the property itself
        const waterPricePerUnit = typeof (p as any).waterPricePerUnit === 'number' ? String((p as any).waterPricePerUnit) : '';
        const electricityPricePerUnit = typeof (p as any).electricityPricePerUnit === 'number' ? String((p as any).electricityPricePerUnit) : '';
        const services: { name: string; price: string; type: 'fixed' | 'per_unit' }[] = ((p as any).services || []).map((s: any) => ({
          name: s.name,
          price: typeof s.price === 'number' ? String(s.price) : (s.price ?? '').toString(),
          type: (s.type as 'fixed' | 'per_unit') || 'fixed',
        }));

        // Map floors/units when present (for units rental scope)
        const floorsFromBackend = ((p as any).floors || []).map((f: any) => ({
          floorNumber: Number(f.floorNumber ?? 0),
          units: ((f.units || []) as any[]).map((u: any) => ({
            unitLabel: u.unitLabel,
            bedrooms: typeof u.bedrooms === 'number' ? u.bedrooms : undefined,
            bathrooms: typeof u.bathrooms === 'number' ? u.bathrooms : undefined,
            areaSqft: Number(u.areaSqft ?? 0),
            rent: typeof u.rent === 'number' ? u.rent : undefined,
            securityDeposit: typeof u.securityDeposit === 'number' ? u.securityDeposit : undefined,
            photos: [],
            existingPhotos: ((u.images || []) as string[]).map((img) => {
              const url = resolveImageUrl(img)!;
              const fileName = (url.split('/').pop() || url);
              return { fileName, url };
            })
          }))
        }));

        setFormData({
          title: p.title || '',
          propertyType: p.propertyType || '',
          description: p.description || '',
          status: (p.status || 'available').toLowerCase(),
          rentalScope: (p as any).rentalScope || 'full_house',
          price: String(p.price || 0),
          bedrooms: String(p.bedrooms || 0),
          bathrooms: String(p.bathrooms || 0),
          area: String(p.squareFeet || 0),
          address: p.address || '',
          city: p.city || '',
          state: p.state || '',
          zipCode: p.zipCode || '',
          country: p.country || '',
          latitude: typeof (p as any).latitude === 'number' ? String((p as any).latitude) : '',
          longitude: typeof (p as any).longitude === 'number' ? String((p as any).longitude) : '',
          amenities: p.amenities || [],
          displayImage: null,
          images: [],
          services,
          waterPricePerUnit,
          electricityPricePerUnit,
          floors: floorsFromBackend,
        });
        // Images returned from API are normalized URLs; derive filename for deletion
        const imgs = (p.images || []).map((url) => {
          const fileName = (url.split('/').pop() || url);
          return { fileName, url };
        });
        // Ensure display image (if present) appears first in existingImages
        const displayUrl = (p as any).displayImage as string | undefined;
        const displayFileName = displayUrl ? (displayUrl.split('/').pop() || displayUrl) : undefined;
        let orderedImgs = imgs;
        if (displayFileName) {
          const idx = imgs.findIndex((img) => img.fileName === displayFileName);
          if (idx > 0) {
            orderedImgs = [imgs[idx], ...imgs.slice(0, idx), ...imgs.slice(idx + 1)];
          }
        }
        setExistingImages(orderedImgs);
      } catch (error: any) {
        console.error('Failed to load property', error);
        toast({ title: 'Error', description: 'Failed to load property.', variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleSubmit = async (data: PropertyFormData) => {
    if (!id) return;
    try {
      setSaving(true);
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
      const common: UpdatePropertyRequest = {
        title: data.title,
        description: data.description || undefined,
        address: data.address,
        city: data.city.trim(),
        state: data.state.trim(),
        zipCode: data.zipCode.trim(),
        country: data.country.trim() || 'India',
        propertyType: data.propertyType || undefined,
        amenities: data.amenities?.length ? data.amenities : undefined,
        status: data.status || undefined,
        rentalScope: data.rentalScope,
        latitude,
        longitude,
        waterPricePerUnit,
        electricityPricePerUnit,
        services: services.length ? services : undefined,
      };

      let payload: UpdatePropertyRequest = common;
      if (data.rentalScope === 'full_house') {
        payload = {
          ...common,
          price,
          bedrooms,
          bathrooms,
          squareFeet,
          floors: undefined,
        };
      } else {
        // Upload unit photos per unit and include both existing and new file names in payload
        const floorsPayload: UpdatePropertyRequest['floors'] = [];
        for (const f of (data.floors || [])) {
          const unitsPayload: any[] = [];
          for (const u of (f.units || [])) {
            // Upload newly selected photos for this unit (if any)
            let newFileNames: string[] = [];
            if (u.photos && u.photos.length && id) {
              const uploadedUrls = await api.properties.uploadImages(id, u.photos);
              newFileNames = uploadedUrls
                .map((url) => url.split('/').pop() || url)
                .filter(Boolean) as string[];
            }

            const existingFileNames = (u.existingPhotos || []).map((p) => p.fileName);
            const mergedImages = [...existingFileNames, ...newFileNames];

            unitsPayload.push({
              unitLabel: u.unitLabel,
              bedrooms: u.bedrooms,
              bathrooms: u.bathrooms,
              areaSqft: Number(u.areaSqft ?? 0),
              rent: u.rent,
              securityDeposit: u.securityDeposit,
              images: mergedImages.length ? mergedImages : undefined,
            });
          }

          floorsPayload.push({
            floorNumber: Number(f.floorNumber ?? 0),
            units: unitsPayload.filter((uu) => (uu.areaSqft || 0) > 0),
          });
        }

        payload = {
          ...common,
          price: undefined,
          bedrooms: undefined,
          bathrooms: undefined,
          squareFeet: undefined,
          floors: floorsPayload,
        };
      }
      await api.properties.update(id, payload);
      // Upload newly added images (including display image if set)
      const filesToUpload: File[] = [];
      if (data.displayImage) filesToUpload.push(data.displayImage);
      if (data.images?.length) filesToUpload.push(...data.images);
      if (filesToUpload.length) {
        const uploadedUrls = await api.properties.uploadImages(id, filesToUpload);
        // Set display image explicitly if provided (first uploaded file is displayImage)
        if (data.displayImage && uploadedUrls.length > 0) {
          const displayUrl = uploadedUrls[0];
          const displayFileName = displayUrl.split('/').pop() || displayUrl;
          try {
            await api.properties.update(id, { displayImage: displayFileName });
          } catch (e) {
            console.warn('Failed to set display image on update, continuing.', e);
          }
        }
        // Refresh existing images to include new ones (backend returns URLs, but delete uses file names)
        const newFiles = uploadedUrls.map((url) => {
          const fileName = url.split('/').pop() || url;
          return { fileName, url };
        });
        setExistingImages((prev) => [...prev, ...newFiles]);
      }
      toast({ title: 'Updated', description: 'Property updated successfully.' });
      navigate('/dashboard/my-properties');
    } catch (error: any) {
      console.error('Update failed', error);
      toast({ title: 'Error', description: error?.message || 'Failed to update property.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleGuard allowedRoles={['Admin', 'Landlord']}>
        <div className="space-y-6">
          <PageHeader title="Edit Property" description="Update property details" />

          {loading ? (
            <div className="text-muted-foreground">Loading...</div>
          ) : (
            formData && (
              <PropertyForm
                mode="edit"
                initialValues={formData}
                existingImages={existingImages}
                onRemoveExistingImage={async (fileName) => {
                  if (!id) return;
                  try {
                    setSaving(true);
                    await api.properties.deleteImage(id, fileName);
                    setExistingImages((prev) => prev.filter((img) => img.fileName !== fileName));
                    toast({ title: 'Image removed', description: 'The image has been deleted.' });
                  } catch (error: any) {
                    console.error('Delete image failed', error);
                    toast({ title: 'Error', description: error?.message || 'Failed to delete image.', variant: 'destructive' });
                  } finally {
                    setSaving(false);
                  }
                }}
                onSubmit={handleSubmit}
                onCancel={() => navigate(-1)}
              />
            )
          )}
        </div>
      </RoleGuard>
  );
};

export default EditProperty;