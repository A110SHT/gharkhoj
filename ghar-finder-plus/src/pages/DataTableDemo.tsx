import React, { useEffect, useMemo, useState, useCallback } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import PageHeader from '@/components/PageHeader';
import DataTablePro, { ColumnDef, SortDirection } from '@/components/DataTablePro';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Edit, Trash2 } from 'lucide-react';

type User = { id: number; name: string; email: string; status: 'active' | 'inactive'; createdAt: string };

const mockData: User[] = Array.from({ length: 25 }).map((_, i) => ({
  id: i + 1,
  name: `User ${i + 1}`,
  email: `user${i + 1}@example.com`,
  status: i % 2 === 0 ? 'active' : 'inactive',
  createdAt: new Date(Date.now() - i * 86400000).toISOString().slice(0, 10),
}));

// Columns moved inside component to access handlers for actions

const DataTableDemo: React.FC = () => {
  const [data, setData] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [pendingSearch, setPendingSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState<string>('name');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      setData(mockData);
      setLoading(false);
    }, 500);
  }, []);

  const handleEdit = useCallback((user: User) => {
    console.log('Edit user', user);
    alert(`Edit ${user.name}`);
  }, []);

  const handleDelete = useCallback((user: User) => {
    console.log('Delete user', user);
    alert(`Delete ${user.name}`);
  }, []);

  const columns: ColumnDef<User>[] = useMemo(() => [
    { id: 'id', header: 'ID', accessor: 'id', sortable: true },
    { id: 'name', header: 'Name', accessor: 'name', sortable: true },
    { id: 'email', header: 'Email', accessor: 'email', sortable: true },
    { id: 'status', header: 'Status', accessor: 'status', sortable: true },
    { id: 'createdAt', header: 'Created', accessor: 'createdAt', sortable: true },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => handleEdit(row)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="destructive" size="sm" onClick={() => handleDelete(row)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ], [handleEdit, handleDelete]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter((u) => {
      const values = [String(u.id), u.name, u.email, u.status, u.createdAt].map((v) => String(v).toLowerCase());
      return values.some((v) => v.includes(q));
    });
  }, [data, search]);

  const sorted = useMemo(() => {
    if (!sortBy) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const va = (a as any)[sortBy];
      const vb = (b as any)[sortBy];
      const na = typeof va === 'number' ? va : String(va ?? '').toLowerCase();
      const nb = typeof vb === 'number' ? vb : String(vb ?? '').toLowerCase();
      if (typeof na === 'number' && typeof nb === 'number') {
        return sortDir === 'asc' ? na - nb : nb - na;
      }
      if (na < nb) return sortDir === 'asc' ? -1 : 1;
      if (na > nb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return copy;
  }, [filtered, sortBy, sortDir]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return sorted.slice(start, end);
  }, [sorted, page, pageSize]);

  useEffect(() => {
    // Reset to first page on search change
    setPage(1);
  }, [search]);

  useEffect(() => {
    // Keep input in sync when search changes via Clear/Apply
    setPendingSearch(search);
  }, [search]);

  useEffect(() => {
    // Clamp page if pageSize or filtered count changes
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (page > pageCount) setPage(pageCount);
  }, [filtered.length, pageSize]);

  const handleChange = useCallback((next: { page: number; pageSize: number; sortBy?: string; sortDir?: SortDirection; filters: Record<string, string>; }) => {
    setPage(next.page);
    setPageSize(next.pageSize);
    if (next.sortBy) setSortBy(next.sortBy);
    if (next.sortDir) setSortDir(next.sortDir);
  }, []);

  return (
    <DashboardLayout>
      <PageHeader title="Data Table Demo" description="Reusable component preview" />
      <div className="mt-4">
        {loading ? (
          <div>Loading...</div>
        ) : (
          <>
            <div className="mb-3 flex items-center gap-2">
              <Input className="max-w-sm" placeholder="Search..." value={pendingSearch} onChange={(e) => setPendingSearch(e.target.value)} />
              <Button
                onClick={() => {
                  setSearch(pendingSearch);
                  setPage(1);
                }}
                disabled={pendingSearch === search}
              >
                Apply
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setPendingSearch('');
                  setSearch('');
                  setPage(1);
                }}
                disabled={!pendingSearch && !search}
              >
                Clear
              </Button>
            </div>
            <DataTablePro<User>
              data={paged}
              columns={columns}
              total={filtered.length}
              page={page}
              pageSize={pageSize}
              sortBy={sortBy}
              sortDir={sortDir}
              onChange={handleChange}
            />
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default DataTableDemo;