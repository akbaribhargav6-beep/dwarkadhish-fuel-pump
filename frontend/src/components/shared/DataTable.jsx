import { useMemo, useState } from 'react';
import { Search, FileDown, FileSpreadsheet, FileText, Printer, ChevronLeft, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { EmptyState } from './EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { exportToCsv, exportToExcel, exportToPdf } from '@/lib/exporters';

/**
 * columns: [{ key, header, render?(row), exportValue?(row) }]
 * data: array of row objects
 */
export function DataTable({ columns, data = [], loading, searchable = true, exportName = 'export', title, pageSize = 10, emptyLabel }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!search) return data;
    const q = search.toLowerCase();
    return data.filter((row) => columns.some((c) => String(row[c.key] ?? '').toLowerCase().includes(q)));
  }, [data, search, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  const exportColumns = columns.filter((c) => c.key !== '__actions');
  const exportRows = (rows) => rows.map((row) => {
    const out = {};
    exportColumns.forEach((c) => { out[c.key] = c.exportValue ? c.exportValue(row) : row[c.key]; });
    return out;
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {searchable ? (
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search..."
              className="pl-8"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        ) : <span />}
        <div className="flex gap-1 no-print">
          <Button variant="outline" size="sm" onClick={() => exportToCsv(exportName, exportColumns, exportRows(filtered))}>
            <FileDown className="mr-1 h-3.5 w-3.5" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportToExcel(exportName, exportColumns, exportRows(filtered))}>
            <FileSpreadsheet className="mr-1 h-3.5 w-3.5" /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportToPdf(exportName, title || exportName, exportColumns, exportRows(filtered))}>
            <FileText className="mr-1 h-3.5 w-3.5" /> PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="mr-1 h-3.5 w-3.5" /> Print
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => <TableHead key={c.key}>{c.header}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                {columns.map((c) => <TableCell key={c.key}><Skeleton className="h-4 w-full" /></TableCell>)}
              </TableRow>
            ))}
            {!loading && pageRows.map((row, i) => (
              <TableRow key={row.id || i}>
                {columns.map((c) => <TableCell key={c.key}>{c.render ? c.render(row) : row[c.key]}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!loading && filtered.length === 0 && <EmptyState title={emptyLabel || 'No records found'} />}
      </div>

      {filtered.length > pageSize && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {page} of {totalPages} &middot; {filtered.length} records
          </span>
          <div className="flex gap-1">
            <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
