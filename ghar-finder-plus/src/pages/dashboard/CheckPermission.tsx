import React, { useEffect, useMemo, useState } from 'react';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from '@/components/ui/command';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { api, RoleApiPermissionView } from '@/services/api';

const CheckPermission: React.FC = () => {
  const { toast } = useToast();
  const [roles, setRoles] = useState<string[]>([]);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [data, setData] = useState<RoleApiPermissionView[]>([]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Load roles
  useEffect(() => {
    const loadRoles = async () => {
      setLoadingRoles(true);
      try {
        const allowed = await api.roles.getAllowed();
        setRoles(allowed);
      } catch (err: any) {
        toast({ title: 'Error', description: err?.message || 'Failed to load roles', variant: 'destructive' });
      } finally {
        setLoadingRoles(false);
      }
    };
    loadRoles();
  }, []);

  // Load data
  useEffect(() => {
    const loadData = async () => {
      setLoadingData(true);
      try {
        const list = await api.permissions.getRoleApiPermissions(selectedRole ?? undefined, debouncedSearch || undefined);
        setData(list);
      } catch (err: any) {
        setData([]);
        toast({ title: 'Error', description: err?.message || 'Failed to load role API permissions', variant: 'destructive' });
      } finally {
        setLoadingData(false);
      }
    };
    loadData();
  }, [selectedRole, debouncedSearch]);

  return (
    <RoleGuard roles={["Admin", "SuperAdmin"]}>
      <PageHeader title="Check Permission" subtitle="List role-to-API endpoint permissions with filters" />

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-[320px]">
              <Label>Role</Label>
              <Popover open={roleDropdownOpen} onOpenChange={setRoleDropdownOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between">
                    {selectedRole || (loadingRoles ? 'Loading roles...' : 'Search & select role')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="p-0 w-[320px]" align="start">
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
            <div className="flex-1 min-w-[280px]">
              <Label>Search</Label>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search controller, action, method, route..."
              />
            </div>
            <div>
              <Button variant="secondary" onClick={() => { setSelectedRole(null); setSearch(''); }}>Clear</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Role API Permissions</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingData ? (
            <div className="text-sm text-muted-foreground">Loading...</div>
          ) : data.length === 0 ? (
            <div className="text-sm text-muted-foreground">No data found.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[160px]">Role</TableHead>
                    <TableHead>Controller</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Route Template</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((row, idx) => (
                    <TableRow key={`${row.role}-${row.controller}-${row.action}-${row.httpMethod}-${idx}`}>
                      <TableCell>{row.role}</TableCell>
                      <TableCell>{row.controller}</TableCell>
                      <TableCell>{row.action}</TableCell>
                      <TableCell>{row.httpMethod}</TableCell>
                      <TableCell className="font-mono text-xs">{row.routeTemplate}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </RoleGuard>
  );
};

export default CheckPermission;