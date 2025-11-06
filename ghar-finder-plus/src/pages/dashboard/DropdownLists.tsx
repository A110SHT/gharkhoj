import React, { useEffect, useState } from 'react';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { api, DropdownLists } from '@/services/api';
import { X, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const GroupEditor: React.FC<{
  name: string;
  items: string[];
  onAdd: (value: string) => void;
  onRemove: (value: string) => void;
  onRemoveGroup: () => void;
  placeholder?: string;
}> = ({ name, items, onAdd, onRemove, onRemoveGroup, placeholder }) => {
  const [value, setValue] = useState('');

  const add = () => {
    const v = value.trim();
    if (!v) return;
    if (!items.includes(v)) onAdd(v);
    setValue('');
  };

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{name}</CardTitle>
        <Button
          variant="ghost"
          size="icon"
          onClick={onRemoveGroup}
          aria-label="Remove group"
          title="Remove group"
          className="text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <Label>{name} option</Label>
            <Input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={placeholder || `Add option...`}
            />
          </div>
          <Button onClick={add} variant="secondary">Add</Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {items.length === 0 ? (
            <span className="text-sm text-muted-foreground">No options added yet.</span>
          ) : (
            items.map((it) => (
              <div key={it} className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">{it}</Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(it)}
                  aria-label="Remove item"
                  title="Remove item"
                  className="text-destructive hover:bg-destructive/10"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};

const DropdownListsPage: React.FC = () => {
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lists, setLists] = useState<DropdownLists>({ groups: {} });
  const [newGroupName, setNewGroupName] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.settings.getDropdowns();
      setLists({
        groups: (data.groups ?? {}),
        propertyTypes: data.propertyTypes,
        rentalScopes: data.rentalScopes,
        amenities: data.amenities,
      });
    } catch (err: any) {
      toast({ title: 'Failed to load', description: err?.message || 'Unable to fetch dropdown lists', variant: 'destructive' });
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const addGroup = () => {
    const name = newGroupName.trim();
    if (!name) return;
    const exists = Object.keys(lists.groups || {}).some(k => k.toLowerCase() === name.toLowerCase());
    if (exists) {
      toast({ title: 'Duplicate group', description: 'A group with this name already exists', variant: 'destructive' });
      return;
    }
    setLists(prev => ({ ...prev, groups: { ...(prev.groups || {}), [name]: [] } }));
    setNewGroupName('');
  };

  const removeGroup = (name: string) => {
    setLists(prev => {
      const copy = { ...(prev.groups || {}) };
      delete copy[name];
      return { ...prev, groups: copy };
    });
  };

  const addItem = (groupKey: string, value: string) => {
    const v = value.trim();
    if (!v) return;
    setLists(prev => ({
      ...prev,
      groups: {
        ...(prev.groups || {}),
        [groupKey]: [ ...((prev.groups || {})[groupKey] || []), v ]
      }
    }));
  };

  const removeItem = (groupKey: string, value: string) => {
    setLists(prev => ({
      ...prev,
      groups: {
        ...(prev.groups || {}),
        [groupKey]: ((prev.groups || {})[groupKey] || []).filter(v => v !== value)
      }
    }));
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload: DropdownLists = { groups: lists.groups || {} };
      const res = await api.settings.updateDropdowns(payload);
      const raw = (res as any);
      const msg = raw?.message || raw?.data?.message || 'Saved successfully';
      toast({ title: 'Updated', description: msg });
    } catch (err: any) {
      toast({ title: 'Save failed', description: err?.message || 'Unable to update dropdown lists', variant: 'destructive' });
    } finally { setSaving(false); }
  };

  return (
    <RoleGuard roles={["Admin"]}>
      <PageHeader title="Dropdown Lists" subtitle="Add main dropdown groups and manage their options" />

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Add a new dropdown group</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Label>Group name</Label>
                <Input
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="e.g. Furnishing Types, Heating Types"
                />
              </div>
              <Button onClick={addGroup} variant="secondary">Add Group</Button>
            </div>
          </CardContent>
        </Card>

        {Object.entries(lists.groups || {}).length === 0 ? (
          <div className="text-sm text-muted-foreground">No groups yet. Add your first group above.</div>
        ) : (
          Object.entries(lists.groups || {}).map(([name, items]) => (
            <GroupEditor
              key={name}
              name={name}
              items={items}
              onAdd={(v) => addItem(name, v)}
              onRemove={(v) => removeItem(name, v)}
              onRemoveGroup={() => removeGroup(name)}
            />
          ))
        )}

        <div className="flex items-center gap-3 pt-2">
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

export default DropdownListsPage;