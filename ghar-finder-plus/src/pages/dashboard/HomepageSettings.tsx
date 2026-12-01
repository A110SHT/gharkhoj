import React, { useEffect, useMemo, useState } from 'react';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { X, Trash2, Plus } from 'lucide-react';
import api, { DropdownLists } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

interface BannerForm {
  mediaType: 'image' | 'video';
  url: string;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

interface TileForm {
  typeKey: string;
  label?: string;
  showCount: boolean;
  imageUrl?: string;
}

const MAX_ITEMS = 16;

const HomepageSettingsPage: React.FC = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dropdowns, setDropdowns] = useState<DropdownLists | null>(null);

  const [banner, setBanner] = useState<BannerForm>({
    mediaType: 'image',
    url: '/placeholder.svg',
    title: 'Find Your Perfect Home',
    subtitle: 'Browse curated listings from trusted owners and agencies',
    ctaLabel: 'Browse Properties',
    ctaUrl: '/properties',
  });
  const [popularAreas, setPopularAreas] = useState<string[]>([]);
  const [tiles, setTiles] = useState<TileForm[]>([]);

  const propertyTypes = useMemo(() => {
    // Prefer explicit propertyTypes field; otherwise, try to find a group that looks like "Property Types"
    let types = (dropdowns?.propertyTypes && dropdowns.propertyTypes.length > 0)
      ? dropdowns.propertyTypes
      : undefined;

    if (!types && dropdowns?.groups) {
      // Try exact key first
      const exact = dropdowns.groups['Property Types'];
      if (Array.isArray(exact) && exact.length > 0) types = exact;
      // Fallback: case/space-insensitive match of any group key containing 'property type'
      if (!types) {
        const entry = Object.entries(dropdowns.groups).find(([k]) => {
          const norm = k.replace(/\s+/g, '').toLowerCase();
          return norm.includes('propertytype');
        });
        if (entry && Array.isArray(entry[1])) types = entry[1];
      }
    }

    return Array.isArray(types) ? types : [];
  }, [dropdowns]);

  const load = async () => {
    setLoading(true);
    try {
      const [dd, settings] = await Promise.all([
        api.settings.getDropdowns(),
        api.home.getSettings(),
      ]);
      setDropdowns(dd);
      setBanner(settings.banner);
      setPopularAreas(settings.popularAreas || []);
      setTiles(settings.propertyTiles || []);
    } catch (err: any) {
      toast({ title: 'Failed to load settings', description: err?.message || String(err), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const addArea = () => {
    if (popularAreas.length >= MAX_ITEMS) return;
    setPopularAreas([...popularAreas, '']);
  };
  const updateArea = (idx: number, val: string) => {
    const next = [...popularAreas];
    next[idx] = val;
    setPopularAreas(next);
  };
  const removeArea = (idx: number) => {
    const next = popularAreas.filter((_, i) => i !== idx);
    setPopularAreas(next);
  };

  const addTile = () => {
    if (tiles.length >= MAX_ITEMS) return;
    setTiles([...tiles, { typeKey: propertyTypes[0] || '', label: '', showCount: true }]);
  };
  const updateTile = (idx: number, patch: Partial<TileForm>) => {
    const next = [...tiles];
    next[idx] = { ...next[idx], ...patch };
    setTiles(next);
  };
  const removeTile = (idx: number) => {
    const next = tiles.filter((_, i) => i !== idx);
    setTiles(next);
  };

  const save = async () => {
    setSaving(true);
    try {
      // Normalize payload
      const payload = {
        banner: banner,
        popularAreas: popularAreas
          .map(a => a.trim())
          .filter(a => a.length > 0)
          .slice(0, MAX_ITEMS),
        propertyTiles: tiles.map(t => ({
          typeKey: (t.typeKey || '').trim(),
          label: (t.label || '').trim() || undefined,
          showCount: !!t.showCount,
          imageUrl: (t.imageUrl || '').trim() || undefined,
        })).slice(0, MAX_ITEMS),
      };
      await api.home.updateSettings(payload);
      toast({ title: 'Saved', description: 'Homepage settings updated successfully' });
      await load();
    } catch (err: any) {
      toast({ title: 'Save failed', description: err?.message || String(err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleGuard roles={["Admin"]}>
      <PageHeader title="Homepage Settings" subtitle="Configure banner, popular areas, and property tiles" />
      <div className="space-y-6">
        {/* Banner */}
        <Card>
          <CardHeader>
            <CardTitle>Banner</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Media Type</Label>
                <Select value={banner.mediaType} onValueChange={(val) => setBanner({ ...banner, mediaType: (val as 'image'|'video') })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select media type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="image">Image</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Media URL</Label>
                <Input value={banner.url} onChange={(e) => setBanner({ ...banner, url: e.target.value })} placeholder="https://... or /uploads/..." />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input value={banner.title} onChange={(e) => setBanner({ ...banner, title: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Subtitle</Label>
                <Input value={banner.subtitle} onChange={(e) => setBanner({ ...banner, subtitle: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>CTA Label</Label>
                <Input value={banner.ctaLabel} onChange={(e) => setBanner({ ...banner, ctaLabel: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>CTA URL</Label>
                <Input value={banner.ctaUrl} onChange={(e) => setBanner({ ...banner, ctaUrl: e.target.value })} placeholder="/properties" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Popular Areas */}
        <Card>
          <CardHeader>
            <CardTitle>Popular Areas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {popularAreas.length === 0 && (
              <div className="text-sm text-muted-foreground">No areas added yet. Add your first area.</div>
            )}
            <div className="space-y-3">
              {popularAreas.map((area, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    value={area}
                    onChange={(e) => updateArea(idx, e.target.value)}
                    placeholder="e.g., Thamel, Baneshwor"
                  />
                  <Button variant="ghost" size="icon" onClick={() => removeArea(idx)} aria-label="Remove area">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <Button onClick={addArea} variant="secondary" disabled={popularAreas.length >= MAX_ITEMS}>
                <Plus className="mr-2 h-4 w-4" /> Add Area
              </Button>
              <Badge variant="outline">{popularAreas.length} / {MAX_ITEMS}</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Property Tiles */}
        <Card>
          <CardHeader>
            <CardTitle>Property Tiles</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {tiles.length === 0 && (
              <div className="text-sm text-muted-foreground">No tiles added yet. Add your first tile.</div>
            )}
            <div className="space-y-4">
              {tiles.map((t, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                  <div className="space-y-2">
                    <Label>Property Type</Label>
                    <Select value={t.typeKey} onValueChange={(val) => updateTile(idx, { typeKey: val })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {propertyTypes.length === 0 ? (
                          <div className="px-2 py-1 text-sm text-muted-foreground">
                            No property types found. Please add options in Dropdown Lists.
                          </div>
                        ) : (
                          propertyTypes.map((pt) => (
                            <SelectItem key={pt} value={pt}>{pt}</SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Label</Label>
                    <Input value={t.label || ''} onChange={(e) => updateTile(idx, { label: e.target.value })} placeholder="Optional display label" />
                  </div>
                  <div className="space-y-2">
                    <Label>Image URL</Label>
                    <Input value={t.imageUrl || ''} onChange={(e) => updateTile(idx, { imageUrl: e.target.value })} placeholder="Optional tile image" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={t.showCount} onCheckedChange={(v) => updateTile(idx, { showCount: v })} />
                    <span className="text-sm">Show Count</span>
                  </div>
                  <div className="flex items-center">
                    <Button variant="ghost" size="icon" onClick={() => removeTile(idx)} aria-label="Remove tile">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <Button onClick={addTile} variant="secondary" disabled={tiles.length >= MAX_ITEMS}>
                <Plus className="mr-2 h-4 w-4" /> Add Tile
              </Button>
              <Badge variant="outline">{tiles.length} / {MAX_ITEMS}</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button onClick={save} variant="hero" disabled={saving || loading}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          <Button onClick={load} variant="outline" disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>
      </div>
    </RoleGuard>
  );
};

export default HomepageSettingsPage;