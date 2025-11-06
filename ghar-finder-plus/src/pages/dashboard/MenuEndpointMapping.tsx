import React, { useEffect, useMemo, useState } from 'react';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from '@/components/ui/command';
import { API_BASE_URL, createHeaders, handleResponse } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface FrontendMenu {
  id: string;
  key: string;
  displayName?: string;
  path?: string;
  type: string; // Menu | Page | Button | Widget
  parentId?: string | null;
}

interface ApiEndpoint {
  id: string;
  controller?: string;
  action?: string;
  httpMethod: string;
  routeTemplate: string;
}

interface Mapping {
  id: string;
  frontendMenuId: string;
  apiEndpointId: string;
}

const MenuEndpointMapping: React.FC = () => {
  const { toast } = useToast();

  const [menus, setMenus] = useState<FrontendMenu[]>([]);
  const [endpoints, setEndpoints] = useState<ApiEndpoint[]>([]);
  const [selectedMenu, setSelectedMenu] = useState<FrontendMenu | null>(null);
  const [menuSearchOpen, setMenuSearchOpen] = useState(false);
  const [loadingMenus, setLoadingMenus] = useState(false);
  const [loadingEndpoints, setLoadingEndpoints] = useState(false);
  const [loadingMappings, setLoadingMappings] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [mappingsByEndpoint, setMappingsByEndpoint] = useState<Record<string, Mapping>>({});

  const unwrapList = (raw: any): any[] => Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.result?.data) ? raw.result.data : [];

  const loadMenus = async () => {
    setLoadingMenus(true);
    try {
      const res = await fetch(`${API_BASE_URL}/frontendmenus`, { headers: createHeaders(true) });
      const raw = await handleResponse<any>(res);
      setMenus(unwrapList(raw));
    } finally { setLoadingMenus(false); }
  };

  const loadEndpoints = async () => {
    setLoadingEndpoints(true);
    try {
      const res = await fetch(`${API_BASE_URL}/apiendpoints`, { headers: createHeaders(true) });
      const raw = await handleResponse<any>(res);
      setEndpoints(unwrapList(raw));
    } finally { setLoadingEndpoints(false); }
  };

  useEffect(() => {
    loadMenus();
    loadEndpoints();
  }, []);

  const groupedByController = useMemo(() => {
    const groups: Record<string, ApiEndpoint[]> = {};
    endpoints.forEach(ep => {
      const key = (ep.controller || 'Unknown').trim();
      if (!groups[key]) groups[key] = [];
      groups[key].push(ep);
    });
    return groups;
  }, [endpoints]);

  const fetchMappings = async (menuId: string) => {
    setLoadingMappings(true);
    try {
      const res = await fetch(`${API_BASE_URL}/frontendmenus/${menuId}/mappings`, { headers: createHeaders(true) });
      const raw = await handleResponse<any>(res);
      const list: Mapping[] = unwrapList(raw);
      const map: Record<string, Mapping> = {};
      list.forEach(m => { map[m.apiEndpointId] = m; });
      setMappingsByEndpoint(map);
    } finally { setLoadingMappings(false); }
  };

  const onSelectMenu = (menu: FrontendMenu) => {
    setSelectedMenu(menu);
    setMenuSearchOpen(false);
    fetchMappings(menu.id);
  };

  const toggleEndpoint = async (endpoint: ApiEndpoint, checked: boolean) => {
    if (!selectedMenu) {
      toast({ title: 'Select a menu first', description: 'Choose a client menu to enable endpoint mapping.', variant: 'destructive' });
      return;
    }
    const existing = mappingsByEndpoint[endpoint.id];
    try {
      if (checked && !existing) {
        const payload = { frontendMenuId: selectedMenu.id, apiEndpointId: endpoint.id };
        const res = await fetch(`${API_BASE_URL}/frontendmenus/mappings`, {
          method: 'POST', headers: createHeaders(true), body: JSON.stringify(payload)
        });
        const raw = await handleResponse<any>(res);
        const created: Mapping = (raw?.data ?? raw?.result?.data ?? raw) as Mapping;
        setMappingsByEndpoint(prev => ({ ...prev, [endpoint.id]: created }));
      } else if (!checked && existing) {
        await fetch(`${API_BASE_URL}/frontendmenus/mappings/${existing.id}`, { method: 'DELETE', headers: createHeaders(true) }).then(handleResponse);
        setMappingsByEndpoint(prev => { const { [endpoint.id]: _, ...rest } = prev; return rest; });
      }
    } catch (err: any) {
      toast({ title: 'Update failed', description: err?.message || 'Unable to update mapping.', variant: 'destructive' });
    }
  };

  const syncBackendEndpoints = async () => {
    setSyncing(true);
    try {
      const res = await fetch(`${API_BASE_URL}/sync/backend-endpoints`, { method: 'POST', headers: createHeaders(true) });
      const raw = await handleResponse<any>(res);
      await loadEndpoints();
      toast({ title: 'Backend synced', description: 'Endpoints discovery completed and database updated.' });
    } catch (err: any) {
      toast({ title: 'Sync failed', description: err?.message || 'Unable to sync backend endpoints.', variant: 'destructive' });
    } finally { setSyncing(false); }
  };

  const menuLabel = (m: FrontendMenu) => `${m.displayName || m.key}${m.type ? ` (${m.type})` : ''}`;

  return (
    <RoleGuard roles={["Admin"]}>
        <PageHeader title="Menu ↔ Endpoint Mapping" subtitle="Link frontend client menus to backend API endpoints" />
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Select Client Menu</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="w-[340px]">
                <Label>Client Menu</Label>
                <Popover open={menuSearchOpen} onOpenChange={setMenuSearchOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-between">
                      {selectedMenu ? menuLabel(selectedMenu) : 'Search & select menu'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="p-0 w-[340px]" align="start">
                    <Command>
                      <CommandInput placeholder="Search menus..." />
                      <CommandList>
                        <CommandEmpty>No menu found.</CommandEmpty>
                        {menus.map(m => (
                          <CommandItem key={m.id} value={menuLabel(m)} onSelect={() => onSelectMenu(m)}>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium">{menuLabel(m)}</span>
                              {m.path && <span className="text-xs text-muted-foreground">{m.path}</span>}
                            </div>
                          </CommandItem>
                        ))}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              {selectedMenu ? (
                <div className="text-sm text-muted-foreground">Mappings loaded: {Object.keys(mappingsByEndpoint).length}</div>
              ) : (
                <div className="text-sm text-muted-foreground">Select a client menu to enable mapping.</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Backend Endpoints</CardTitle>
              <Button variant="secondary" size="sm" onClick={syncBackendEndpoints} disabled={syncing}>
                {syncing ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Syncing...</>) : 'Sync Backend API'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple" className="w-full">
              {Object.entries(groupedByController).map(([controller, eps]) => (
                <AccordionItem key={controller} value={controller}>
                  <AccordionTrigger>{controller}</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2">
                      {eps.map(ep => (
                        <div key={ep.id} className="flex items-center gap-3">
                          <Checkbox
                            disabled={!selectedMenu || syncing || loadingMappings}
                            checked={!!mappingsByEndpoint[ep.id]}
                            onCheckedChange={(v) => { if (typeof v === 'boolean') toggleEndpoint(ep, v); }}
                          />
                          <div className="text-sm">
                            <span className="font-medium">{ep.action || 'Unknown'}</span>
                            <span className="mx-2 text-muted-foreground">{ep.httpMethod}</span>
                            <span className="text-muted-foreground">{ep.routeTemplate}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
    </RoleGuard>
  );
};

export default MenuEndpointMapping;
