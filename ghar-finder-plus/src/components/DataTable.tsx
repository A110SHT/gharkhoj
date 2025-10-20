import React from 'react';

export type Column<T> = {
  header: string;
  accessor: keyof T | string;
};

export type DataTableProps<T> = {
  data: T[];
  columns: Column<T>[];
};

function DataTable<T extends Record<string, any>>({ data, columns }: DataTableProps<T>) {
  return (
    <div className="w-full border rounded p-4">
      <div className="font-semibold mb-2">Data Table</div>
      <div className="hidden md:grid md:grid-cols-12 border-b">
        {columns.map((c, i) => (
          <div key={i} className="p-2 col-span-3 font-medium">{c.header}</div>
        ))}
      </div>
      {data.map((row, idx) => (
        <div key={idx} className="hidden md:grid md:grid-cols-12 border-b">
          {columns.map((c, i) => (
            <div key={i} className="p-2 col-span-3">{String(typeof c.accessor === 'string' ? (row as any)[c.accessor] : row[c.accessor])}</div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default DataTable;