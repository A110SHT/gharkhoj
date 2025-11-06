import React, { useEffect, useState, useMemo } from 'react';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import DataTablePro, { ColumnDef } from '@/components/DataTablePro';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { Settings, Plus, Edit, Trash2, Home, Building2, User, Shield, FileText, CreditCard, History, PlusCircle, Heart, List, Grid3X3, Star, Phone, MessageSquare, Mail, MapPin, Bed, Bath, Calendar, Eye, AlertCircle, CheckCircle, XCircle, LayoutDashboard, BarChart3, Wrench, Tag, Bookmark, BookOpen, Globe, Info, HelpCircle, Key, Lock, Unlock, Power, Upload, Download, Camera, Image, Bell, BellRing } from 'lucide-react';
import { API_BASE_URL, createHeaders, handleResponse } from '@/services/api';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from '@/components/ui/command';

interface FrontendMenu {
  id: string;
  key: string;
  displayName?: string;
  path?: string;
  isActive: boolean;
  parentId?: string | null;
  type: string;
  sortOrder: number;
  icon?: string;
}

// Icon options for searchable picker
const iconOptions = [
  { name: 'Home', Icon: Home },
  { name: 'Building2', Icon: Building2 },
  { name: 'User', Icon: User },
  { name: 'Shield', Icon: Shield },
  { name: 'FileText', Icon: FileText },
  { name: 'CreditCard', Icon: CreditCard },
  { name: 'History', Icon: History },
  { name: 'Settings', Icon: Settings },
  { name: 'PlusCircle', Icon: PlusCircle },
  { name: 'Heart', Icon: Heart },
  { name: 'List', Icon: List },
  { name: 'Grid3X3', Icon: Grid3X3 },
  { name: 'Star', Icon: Star },
  { name: 'Phone', Icon: Phone },
  { name: 'MessageSquare', Icon: MessageSquare },
  { name: 'Mail', Icon: Mail },
  { name: 'MapPin', Icon: MapPin },
  { name: 'Bed', Icon: Bed },
  { name: 'Bath', Icon: Bath },
  { name: 'Calendar', Icon: Calendar },
  { name: 'Eye', Icon: Eye },
  { name: 'Plus', Icon: Plus },
  { name: 'Edit', Icon: Edit },
  { name: 'Trash2', Icon: Trash2 },
  { name: 'AlertCircle', Icon: AlertCircle },
  { name: 'CheckCircle', Icon: CheckCircle },
  { name: 'XCircle', Icon: XCircle },
  { name: 'LayoutDashboard', Icon: LayoutDashboard },
  { name: 'BarChart3', Icon: BarChart3 },
  { name: 'Wrench', Icon: Wrench },
  { name: 'Tag', Icon: Tag },
  { name: 'Bookmark', Icon: Bookmark },
  { name: 'BookOpen', Icon: BookOpen },
  { name: 'Globe', Icon: Globe },
  { name: 'Info', Icon: Info },
  { name: 'HelpCircle', Icon: HelpCircle },
  { name: 'Key', Icon: Key },
  { name: 'Lock', Icon: Lock },
  { name: 'Unlock', Icon: Unlock },
  { name: 'Power', Icon: Power },
  { name: 'Upload', Icon: Upload },
  { name: 'Download', Icon: Download },
  { name: 'Camera', Icon: Camera },
  { name: 'Image', Icon: Image },
  { name: 'Bell', Icon: Bell },
  { name: 'BellRing', Icon: BellRing },
];

const ClientMenu: React.FC = () => {
  const [menus, setMenus] = useState<FrontendMenu[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState<boolean>(false);
  const [newMenu, setNewMenu] = useState<Partial<FrontendMenu>>({
    key: '',
    displayName: '',
    path: '',
    type: 'Menu',
    sortOrder: 0,
    isActive: true,
    parentId: undefined,
    icon: '',
  });
  const [newMenuKind, setNewMenuKind] = useState<'main' | 'sub' | 'button' | 'page'>('main');

  const [editMenu, setEditMenu] = useState<FrontendMenu | null>(null);
  const [editMenuKind, setEditMenuKind] = useState<'main' | 'sub' | 'button' | 'page'>('main');
  useEffect(() => {
    if (!editMenu) return;
    if (editMenu.type === 'Menu') {
      setEditMenuKind(editMenu.parentId ? 'sub' : 'main');
    } else if (editMenu.type === 'Button') {
      setEditMenuKind('button');
    } else {
      setEditMenuKind('page');
    }
  }, [editMenu]);
  // add confirm delete state
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; menu: FrontendMenu | null; loading: boolean }>({ open: false, menu: null, loading: false });

  useEffect(() => {
    fetchMenus();
  }, []);

  const unwrapList = (raw: any): FrontendMenu[] => {
    return Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw?.result?.data)
          ? raw.result.data
          : [];
  };

  const unwrapItem = (raw: any): FrontendMenu => {
    return (raw?.data ?? raw?.result?.data ?? raw) as FrontendMenu;
  };

  const fetchMenus = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/frontendmenus`, {
        headers: createHeaders(true),
      });
      const raw = await handleResponse<any>(response);
      const list = unwrapList(raw);
      setMenus(list);
    } catch (e: any) {
      setError(e?.message || 'Failed to load menus');
    } finally {
      setLoading(false);
    }
  };

  const createMenu = async () => {
    if (!newMenu.key || !newMenu.type) {
      toast({ title: 'Validation', description: 'Key and Type are required', variant: 'destructive' });
      return;
    }
    try {
      const payload = {
        key: (newMenu.key || '').trim(),
        displayName: (newMenu.displayName || '')?.trim() || undefined,
        path: (newMenu.path || '')?.trim() || undefined,
        type: (newMenu.type || 'Menu'),
        parentId: newMenu.parentId || undefined,
        sortOrder: typeof newMenu.sortOrder === 'number' ? newMenu.sortOrder : 0,
        isActive: typeof newMenu.isActive === 'boolean' ? newMenu.isActive : true,
        icon: (newMenu.icon || '')?.trim() || undefined,
      };
      const response = await fetch(`${API_BASE_URL}/frontendmenus`, {
        method: 'POST',
        headers: createHeaders(true),
        body: JSON.stringify(payload),
      });
      const raw = await handleResponse<any>(response);
      const created = unwrapItem(raw);
      setMenus(prev => [created, ...prev]);
      toast({ title: 'Created', description: 'Menu item added' });
      setShowCreate(false);
      setNewMenu({ key: '', displayName: '', path: '', type: 'Menu', sortOrder: 0, isActive: true, parentId: undefined, icon: '' });
      setNewMenuKind('main');
    } catch (e: any) {
      toast({ title: 'Error', description: e?.message || 'Failed to create menu', variant: 'destructive' });
    }
  };

  const updateMenu = async () => {
    if (!editMenu) return;
    try {
      const payload: any = {
        key: editMenu.key,
        displayName: editMenu.displayName,
        path: editMenu.path,
        type: editMenu.type,
        parentId: editMenu.parentId,
        sortOrder: editMenu.sortOrder,
        isActive: editMenu.isActive,
        icon: editMenu.icon,
      };
      const response = await fetch(`${API_BASE_URL}/frontendmenus/${editMenu.id}`, {
        method: 'PUT',
        headers: createHeaders(true),
        body: JSON.stringify(payload),
      });
      const raw = await handleResponse<any>(response);
      const updated = unwrapItem(raw);
      setMenus(prev => prev.map(m => (m.id === updated.id ? updated : m)));
      toast({ title: 'Updated', description: 'Menu item saved' });
      setEditMenu(null);
    } catch (e: any) {
      toast({ title: 'Error', description: e?.message || 'Failed to update menu', variant: 'destructive' });
    }
  };

  const deleteMenu = async (id: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/frontendmenus/${id}`, {
        method: 'DELETE',
        headers: createHeaders(true),
      });
      await handleResponse<void>(response);
      setMenus(prev => prev.filter(m => m.id !== id));
      toast({ title: 'Deleted', description: 'Menu item removed' });
    } catch (e: any) {
      toast({ title: 'Error', description: e?.message || 'Failed to delete menu', variant: 'destructive' });
    }
  };

  const openConfirmDelete = (menu: FrontendMenu) => {
    setConfirmDelete({ open: true, menu, loading: false });
  };

  const cancelDeleteAction = () => {
    setConfirmDelete({ open: false, menu: null, loading: false });
  };

  const confirmDeleteAction = async () => {
    if (!confirmDelete.menu) return;
    try {
      setConfirmDelete(prev => ({ ...prev, loading: true }));
      await deleteMenu(confirmDelete.menu.id);
    } finally {
      setConfirmDelete({ open: false, menu: null, loading: false });
    }
  };

  const parentOptions = menus
    .filter(m => m.type === 'Menu' && !m.parentId)
    .map(m => ({ id: m.id, label: m.displayName || m.key }));

  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const columns: ColumnDef<FrontendMenu>[] = [
    { id: 'key', header: 'Key', accessor: 'key', sortable: true },
    { id: 'label', header: 'Label', accessor: (m) => m.displayName || '—' },
    { id: 'path', header: 'Path', accessor: (m) => m.path || '—' },
    { id: 'type', header: 'Type', accessor: 'type' },
    { id: 'icon', header: 'Icon', accessor: (m) => m.icon || '—' },
    { id: 'sortOrder', header: 'Sort', accessor: 'sortOrder', sortable: true },
    {
      id: 'status',
      header: 'Status',
      cell: (m) => (
        <Badge variant={m.isActive ? 'default' : 'outline'} className={m.isActive ? '' : 'text-muted-foreground'}>
          {m.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: (m) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditMenu(m)}
            aria-label="Edit"
            title="Edit"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="destructive"
            size="icon"
            onClick={() => openConfirmDelete(m)}
            aria-label="Delete"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return menus.slice(start, start + pageSize);
  }, [menus, page, pageSize]);

  return (
    <RoleGuard allowedRoles={['Admin']}>
        <div className="space-y-6">
          <PageHeader
            title="Client Menu"
            description="Manage frontend dashboard menu items for clients"
            action={
              <Dialog open={showCreate} onOpenChange={setShowCreate}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Menu
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Settings className="h-5 w-5 text-primary" />
                      Create Menu Item
                    </DialogTitle>
                  </DialogHeader>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Key *</Label>
                      <Input value={newMenu.key as string} onChange={e => setNewMenu({ ...newMenu, key: e.target.value })} placeholder="unique-key" />
                    </div>
                    <div className="space-y-2">
                      <Label>Display Name</Label>
                      <Input value={newMenu.displayName as string} onChange={e => setNewMenu({ ...newMenu, displayName: e.target.value })} placeholder="Menu Label" />
                    </div>
                    <div className="space-y-2">
                      <Label>Path</Label>
                      <Input value={newMenu.path as string} onChange={e => setNewMenu({ ...newMenu, path: e.target.value })} placeholder="/dashboard/client-menu" />
                    </div>
                    <div className="space-y-2">
                      <Label>Type *</Label>
                      <Select
                        value={newMenuKind}
                        onValueChange={(v) => {
                          const next = v as 'main' | 'sub' | 'button' | 'page';
                          setNewMenuKind(next);
                          const map = { main: 'Menu', sub: 'Menu', button: 'Button', page: 'Page' } as const;
                          setNewMenu({ ...newMenu, type: map[next], parentId: next === 'main' ? undefined : newMenu.parentId });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="main">Main menu</SelectItem>
                          <SelectItem value="sub">Sub menu</SelectItem>
                          <SelectItem value="button">Action button</SelectItem>
                          <SelectItem value="page">Single page</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Sort Order</Label>
                      <Input type="number" value={newMenu.sortOrder as number} onChange={e => setNewMenu({ ...newMenu, sortOrder: Number(e.target.value || 0) })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Icon</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start">
                            {(() => {
                              const Selected = iconOptions.find(x => x.name === (newMenu.icon as string))?.Icon || Settings;
                              return (
                                <>
                                  <Selected className="mr-2 h-4 w-4" />
                                  {(newMenu.icon as string) || 'Select icon'}
                                </>
                              );
                            })()}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="p-0 w-[300px]">
                          <Command>
                            <CommandInput placeholder="Search icon..." />
                            <CommandList>
                              <CommandEmpty>No icons found.</CommandEmpty>
                              {iconOptions.map(opt => (
                                <CommandItem
                                  key={opt.name}
                                  value={opt.name}
                                  onSelect={(val) => setNewMenu({ ...newMenu, icon: val })}
                                >
                                  <opt.Icon className="mr-2 h-4 w-4" />
                                  {opt.name}
                                </CommandItem>
                              ))}
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                    {newMenuKind !== 'main' && (
                      <div className="space-y-2">
                        <Label>Parent</Label>
                        <Select value={(newMenu.parentId as string) || 'none'} onValueChange={(v) => setNewMenu({ ...newMenu, parentId: v === 'none' ? undefined : v })}>
                          <SelectTrigger>
                            <SelectValue placeholder="None" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            {parentOptions.map(p => (
                              <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select value={(newMenu.isActive ? 'active' : 'inactive')} onValueChange={(v) => setNewMenu({ ...newMenu, isActive: v === 'active' })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
                    <Button onClick={createMenu}>Create</Button>
                  </div>
                </DialogContent>
              </Dialog>
            }
          />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary" />
                Menu Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              {error ? <p className="text-sm text-destructive mb-2">{error}</p> : null}
              <DataTablePro<FrontendMenu>
                data={paged}
                columns={columns}
                total={menus.length}
                page={page}
                pageSize={pageSize}
                loading={loading}
                getRowId={(m) => m.id}
                onChange={(next) => {
                  setPage(next.page);
                  setPageSize(next.pageSize);
                }}
              />
            </CardContent>
          </Card>

          {/* Edit dialog */}
          <Dialog open={!!editMenu} onOpenChange={(open) => !open && setEditMenu(null)}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5 text-primary" />
                  Edit Menu Item
                </DialogTitle>
              </DialogHeader>
              {editMenu && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Key</Label>
                    <Input value={editMenu.key} onChange={e => setEditMenu({ ...editMenu, key: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Display Name</Label>
                    <Input value={editMenu.displayName || ''} onChange={e => setEditMenu({ ...editMenu, displayName: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Path</Label>
                    <Input value={editMenu.path || ''} onChange={e => setEditMenu({ ...editMenu, path: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Type</Label>
                    <Select
                      value={editMenuKind}
                      onValueChange={(v) => {
                        const next = v as 'main' | 'sub' | 'button' | 'page';
                        setEditMenuKind(next);
                        const map = { main: 'Menu', sub: 'Menu', button: 'Button', page: 'Page' } as const;
                        setEditMenu({ ...editMenu, type: map[next], parentId: next === 'main' ? undefined : editMenu.parentId });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="main">Main menu</SelectItem>
                        <SelectItem value="sub">Sub menu</SelectItem>
                        <SelectItem value="button">Action button</SelectItem>
                        <SelectItem value="page">Single page</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Sort Order</Label>
                    <Input type="number" value={editMenu.sortOrder} onChange={e => setEditMenu({ ...editMenu, sortOrder: Number(e.target.value || 0) })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Icon</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start">
                          {(() => {
                            const Selected = iconOptions.find(x => x.name === (editMenu.icon as string))?.Icon || Settings;
                            return (
                              <>
                                <Selected className="mr-2 h-4 w-4" />
                                {(editMenu.icon as string) || 'Select icon'}
                              </>
                            );
                          })()}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="p-0 w-[300px]">
                        <Command>
                          <CommandInput placeholder="Search icon..." />
                          <CommandList>
                            <CommandEmpty>No icons found.</CommandEmpty>
                            {iconOptions.map(opt => (
                              <CommandItem
                                key={opt.name}
                                value={opt.name}
                                onSelect={(val) => setEditMenu({ ...editMenu, icon: val })}
                              >
                                <opt.Icon className="mr-2 h-4 w-4" />
                                {opt.name}
                              </CommandItem>
                            ))}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  {editMenuKind !== 'main' && (
                    <div className="space-y-2">
                      <Label>Parent</Label>
                      <Select value={(editMenu.parentId as string) || 'none'} onValueChange={(v) => setEditMenu({ ...editMenu, parentId: v === 'none' ? undefined : v })}>
                        <SelectTrigger>
                          <SelectValue placeholder="None" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          {parentOptions.map(p => (
                            <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={editMenu.isActive ? 'active' : 'inactive'} onValueChange={(v) => setEditMenu({ ...editMenu, isActive: v === 'active' })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setEditMenu(null)}>Cancel</Button>
                <Button onClick={updateMenu}>Save</Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Confirm delete dialog */}
          <ConfirmDialog
            open={confirmDelete.open}
            title="Delete menu item?"
            description={confirmDelete.menu ? `This will permanently delete '${confirmDelete.menu.displayName || confirmDelete.menu.key}'.` : 'This action cannot be undone.'}
            confirmText={confirmDelete.loading ? 'Deleting...' : 'Delete'}
            cancelText="Cancel"
            onConfirm={confirmDeleteAction}
            onCancel={cancelDeleteAction}
            loading={confirmDelete.loading}
          />
        </div>
      </RoleGuard>
  );
};

export default ClientMenu;