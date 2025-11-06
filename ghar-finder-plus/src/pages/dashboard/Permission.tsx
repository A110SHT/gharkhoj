import React, { useEffect, useMemo, useState } from 'react';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from '@/components/ui/command';
import { API_BASE_URL, createHeaders, handleResponse } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';

interface FrontendMenu {
  id: string;
  key: string;
  displayName?: string;
  path?: string;
  type: string;
  parentId?: string | null;
}

const Permission: React.FC = () => {
  const { toast } = useToast();

  const [roles, setRoles] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [menus, setMenus] = useState<FrontendMenu[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [loadingMenus, setLoadingMenus] = useState(false);
  const [loadingAllowed, setLoadingAllowed] = useState(false);
  const [allowedSet, setAllowedSet] = useState<Set<string>>(new Set());
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());

  const unwrapList = (raw: any): any[] => Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.result?.data) ? raw.result.data : [];

  const loadRoles = async () => {
    setLoadingRoles(true);
    try {
      const res = await fetch(`${API_BASE_URL}/roles`, { headers: createHeaders(false) });
      const raw = await handleResponse<any>(res);
      setRoles(Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.result?.data) ? raw.result.data : []);
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to fetch roles', variant: 'destructive' });
    } finally { setLoadingRoles(false); }
  };

  const loadMenus = async () => {
    setLoadingMenus(true);
    try {
      const res = await fetch(`${API_BASE_URL}/frontendmenus`, { headers: createHeaders(true) });
      const raw = await handleResponse<any>(res);
      setMenus(unwrapList(raw));
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to fetch client menus', variant: 'destructive' });
    } finally { setLoadingMenus(false); }
  };

  const loadAllowedForRole = async (role: string) => {
    setLoadingAllowed(true);
    try {
      const res = await fetch(`${API_BASE_URL}/roles/${encodeURIComponent(role)}/frontend-permissions/ids`, { headers: createHeaders(true) });
      const raw = await handleResponse<any>(res);
      const list: any[] = unwrapList(raw);
      const ids = list.map((id: any) => String(id));
      setAllowedSet(new Set(ids));
    } catch (err: any) {
      setAllowedSet(new Set());
      toast({ title: 'Error', description: err?.message || 'Failed to fetch allowed menus for role', variant: 'destructive' });
    } finally {
      setLoadingAllowed(false);
    }
  };

  useEffect(() => {
    loadRoles();
    loadMenus();
  }, []);

  useEffect(() => {
    if (selectedRole) {
      loadAllowedForRole(selectedRole);
    } else {
      setAllowedSet(new Set());
    }
  }, [selectedRole]);

  const menuLabel = (m: FrontendMenu) => `${m.displayName || m.key}${m.type ? ` (${m.type})` : ''}`;

  type MenuNode = FrontendMenu & { children: MenuNode[] };
  const rootNodes = useMemo(() => {
    const map = new Map<string, MenuNode>();
    const roots: MenuNode[] = [];
    menus.forEach(m => { map.set(m.id, { ...m, children: [] }); });
    menus.forEach(m => {
      const node = map.get(m.id)!;
      if (m.parentId && map.has(m.parentId)) {
        map.get(m.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });
    return roots;
  }, [menus]);

  const renderNode = (node: MenuNode, level: number = 0) => {
    return (
      <div key={node.id} className="space-y-1">
        <div className="flex items-center justify-between rounded border px-3 py-2">
          <div className="flex flex-col">
            <span className="font-medium text-sm">{menuLabel(node)}</span>
            {node.path && <span className="text-xs text-muted-foreground">{node.path}</span>}
          </div>
          <div className="flex items-center gap-3">
            <div className="text-xs text-muted-foreground">{node.type}</div>
            <div className="flex items-center gap-2">
              <Label className="text-xs">Allowed sdfsdf</Label>
              <Checkbox
                checked={allowedSet.has(node.id)}
                onCheckedChange={(v) => typeof v === 'boolean' ? togglePermission(node.id, v) : undefined}
                disabled={!selectedRole || togglingIds.has(node.id) || loadingAllowed}
              />
            </div>
          </div>
        </div>
        {node.children.length > 0 && (
          <div className="grid grid-cols-1 gap-2 mt-2">
            {node.children.map(child => renderNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  const renderRootCard = (node: MenuNode) => {
    return (
      <Card key={node.id} className="">
        <CardHeader className="py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col">
              <CardTitle className="text-sm font-semibold">{menuLabel(node)}</CardTitle>
              {node.path && (<span className="text-xs text-muted-foreground">{node.path}</span>)}
              <span className="text-xs text-muted-foreground">{node.type}</span>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs">Allowed</Label>
              <Checkbox
                checked={allowedSet.has(node.id)}
                onCheckedChange={(v) => typeof v === 'boolean' ? togglePermission(node.id, v) : undefined}
                disabled={!selectedRole || togglingIds.has(node.id) || loadingAllowed}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {node.children.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {node.children.map(child => renderNode(child, 1))}
            </div>
          ) : (
            <div className="text-xs text-muted-foreground">No child menus</div>
          )}
        </CardContent>
      </Card>
    );
  };

  const togglePermission = async (menuId: string, isAllowed: boolean) => {
    if (!selectedRole) {
      toast({ title: 'Select role first', description: 'Please select a role to change permissions', variant: 'destructive' });
      return;
    }
    setTogglingIds(prev => new Set(prev).add(menuId));
    try {
      const res = await fetch(`${API_BASE_URL}/roles/${encodeURIComponent(selectedRole)}/frontend-permissions/${encodeURIComponent(menuId)}`,
        {
          method: 'POST',
          headers: { ...createHeaders(true), 'Content-Type': 'application/json' },
          body: JSON.stringify({ isAllowed })
        }
      );
      const raw = await handleResponse<any>(res);
      // Optimistically update allowed set on success
      setAllowedSet(prev => {
        const next = new Set(prev);
        if (isAllowed) next.add(menuId);
        else next.delete(menuId);
        return next;
      });
      toast({ title: 'Permission updated', description: `Menu permission ${isAllowed ? 'granted' : 'revoked'} for ${selectedRole}` });
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to update permission', variant: 'destructive' });
    } finally {
      setTogglingIds(prev => {
        const next = new Set(prev);
        next.delete(menuId);
        return next;
      });
    }
  };

  return (
    <RoleGuard roles={["Admin"]}>
        <PageHeader title="Permission" subtitle="Select a role and view client menus" />

        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Select Role</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="w-[340px]">
                <Label>Role</Label>
                <Popover open={roleDropdownOpen} onOpenChange={setRoleDropdownOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-between">
                      {selectedRole || (loadingRoles ? 'Loading roles...' : 'Search & select role')}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="p-0 w-[340px]" align="start">
                    <Command>
                      <CommandInput placeholder="Search roles..." />
                      <CommandList>
                        <CommandEmpty>No roles found.</CommandEmpty>
                        {roles.map(r => (
                          <CommandItem key={r} value={r} onSelect={() => { setSelectedRole(r); setRoleDropdownOpen(false); }}>
                            <span className="text-sm font-medium">{r}</span>
                          </CommandItem>
                        ))}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Client Menu</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingMenus ? (
              <div className="text-sm text-muted-foreground">Loading menus...</div>
            ) : menus.length === 0 ? (
              <div className="text-sm text-muted-foreground">No client menus found.</div>
            ) : (
              <div className="space-y-3">
                {!selectedRole && (
                  <div className="text-xs text-muted-foreground">Select a role to enable checkboxes.</div>
                )}
                <div className="text-xs text-muted-foreground mb-2">Main Menus</div>
                <div className="grid grid-cols-1 gap-4">
                  {rootNodes.map(node => renderRootCard(node))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
    </RoleGuard>
  );
};

export default Permission;
