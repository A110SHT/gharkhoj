import React, { useMemo, useState } from 'react';

export type SortDirection = 'asc' | 'desc';

export type ColumnDef<T> = {
  id?: string;
  header: string | React.ReactNode;
  accessor?: keyof T | ((row: T) => React.ReactNode | string | number);
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
};

export interface DataTableProProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  total?: number;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: SortDirection;
  filters?: Record<string, string>;
  loading?: boolean;
  selectableRows?: boolean;
  getRowId?: (row: T, index: number) => string;
  onChange?: (state: {
    page: number;
    pageSize: number;
    sortBy?: string;
    sortDir?: SortDirection;
    filters: Record<string, string>;
  }) => void;
}

function DataTablePro<T extends Record<string, any>>({
  data,
  columns,
  total,
  page = 1,
  pageSize = 10,
  sortBy,
  sortDir = 'asc',
  filters = {},
  loading,
  selectableRows = false,
  getRowId,
  onChange,
}: DataTableProProps<T>) {
  const totalCount = total ?? data.length;
  const start = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalCount);
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));

  const [localSortBy, setLocalSortBy] = useState<string | undefined>(sortBy);
  const [localSortDir, setLocalSortDir] = useState<SortDirection>(sortDir);

  const rowId = (row: T, index: number) => (getRowId ? getRowId(row, index) : String(index));

  const changePage = (next: number) => {
    const clamped = Math.max(1, Math.min(pageCount, next));
    if (clamped === page) return;
    onChange?.({ page: clamped, pageSize, sortBy, sortDir, filters });
  };

  const changePageSize = (next: number) => {
    onChange?.({ page: 1, pageSize: next, sortBy, sortDir, filters });
  };

  const sortedData = useMemo(() => {
    if (!localSortBy) return data;
    const col = columns.find(c => (typeof c.accessor === 'string' && c.accessor === localSortBy) || c.id === localSortBy);
    if (!col) return data;
    const getVal = (row: T) => {
      if (typeof col.accessor === 'function') {
        const v = col.accessor(row);
        return typeof v === 'number' ? v : String(v ?? '');
      } else if (col.accessor) {
        const v = row[col.accessor];
        return typeof v === 'number' ? v : String(v ?? '');
      }
      return '';
    };
    const copy = [...data];
    copy.sort((a, b) => {
      const va = getVal(a);
      const vb = getVal(b);
      if (typeof va === 'number' && typeof vb === 'number') {
        return localSortDir === 'asc' ? (va as number) - (vb as number) : (vb as number) - (va as number);
      }
      const sa = String(va).toLowerCase();
      const sb = String(vb).toLowerCase();
      if (sa < sb) return localSortDir === 'asc' ? -1 : 1;
      if (sa > sb) return localSortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return copy;
  }, [data, columns, localSortBy, localSortDir]);

  const handleSort = (col: ColumnDef<T>) => {
    let targetId: string | undefined = col.id ?? (typeof col.accessor === 'string' ? (col.accessor as string) : undefined);
    if (!col.sortable || !targetId) return;
    const nextDir: SortDirection = localSortBy === targetId && localSortDir === 'asc' ? 'desc' : 'asc';
    setLocalSortBy(targetId);
    setLocalSortDir(nextDir);
    onChange?.({ page, pageSize, sortBy: targetId, sortDir: nextDir, filters });
  };

  return (
    <div className="w-full border rounded p-4 space-y-3">
      <div className="font-semibold">Data Table Pro</div>

      <div className="overflow-x-auto border rounded-md">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((col, idx) => {
                const activeId = localSortBy;
                const thisId = col.id ?? (typeof col.accessor === 'string' ? (col.accessor as string) : undefined);
                const isActive = !!activeId && !!thisId && activeId === thisId;
                return (
                  <th
                    key={idx}
                    className={`px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider ${col.sortable ? 'cursor-pointer select-none' : ''}`}
                    onClick={() => handleSort(col)}
                  >
                    <span className="inline-flex items-center gap-1">
                      {typeof col.header === 'string' ? col.header : col.header}
                      {col.sortable && (
                        <span className="text-gray-500 text-[10px]">
                          {isActive ? (localSortDir === 'asc' ? '▲' : '▼') : ''}
                        </span>
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td className="px-3 py-4" colSpan={columns.length}>Loading...</td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td className="px-3 py-4" colSpan={columns.length}>No records found.</td>
              </tr>
            ) : (
              (localSortBy ? sortedData : data).map((row, i) => (
                <tr key={rowId(row, i)} className="hover:bg-gray-50">
                  {columns.map((col, cidx) => {
                    let content: React.ReactNode = null;
                    if (col.cell) content = col.cell(row);
                    else if (typeof col.accessor === 'function') content = col.accessor(row) as React.ReactNode;
                    else if (col.accessor) content = String(row[col.accessor]);
                    return (
                      <td key={`${i}-${cidx}`} className="px-3 py-2 text-sm text-gray-900">{content}</td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="text-sm text-gray-600">Showing {totalCount === 0 ? 0 : start}-{end} of {totalCount}</div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">Rows per page</label>
          <select value={pageSize} onChange={(e) => changePageSize(Number(e.target.value))} className="px-2 py-1 border rounded-md text-sm">
            {[5, 10, 20, 50].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => changePage(page - 1)} className="px-2 py-1 rounded-md border text-sm hover:bg-gray-50" disabled={page <= 1}>Prev</button>
            <span className="text-sm text-gray-700">{page} / {pageCount}</span>
            <button type="button" onClick={() => changePage(page + 1)} className="px-2 py-1 rounded-md border text-sm hover:bg-gray-50" disabled={page >= pageCount}>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DataTablePro;