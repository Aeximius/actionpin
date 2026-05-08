"use client"

import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  type PaginationState,
  useReactTable,
} from "@tanstack/react-table"
import * as React from "react"

import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

type DataTableProps<TData, TValue> = {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  emptyMessage?: string
  pagination?:
    | false
    | {
    initialPageSize?: number
    pageSizeOptions?: number[]
      }
}

export function DataTable<TData, TValue>({
  columns,
  data,
  emptyMessage = "No results.",
  pagination,
}: DataTableProps<TData, TValue>) {
  const paginationConfig = pagination === false ? null : pagination ?? {}
  const pageSizeOptions = paginationConfig?.pageSizeOptions ?? [10, 25, 50]
  const [paginationState, setPaginationState] =
    React.useState<PaginationState>({
      pageIndex: 0,
      pageSize: paginationConfig?.initialPageSize ?? pageSizeOptions[0] ?? 10,
    })

  // TanStack Table intentionally returns table APIs with function members.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    ...(paginationConfig
      ? {
          getPaginationRowModel: getPaginationRowModel(),
          onPaginationChange: setPaginationState,
          state: {
            pagination: paginationState,
          },
        }
      : {}),
  })
  const rows = table.getRowModel().rows
  const totalRows = table.getPrePaginationRowModel().rows.length
  const pageCount = Math.max(1, table.getPageCount())

  return (
    <div className="overflow-hidden rounded-md border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className="h-12 px-4 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase"
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.length > 0 ? (
            rows.map((row) => (
              <TableRow key={row.id} className="text-sm hover:bg-muted/50">
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="px-4 py-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-24 text-center text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {paginationConfig ? (
        <div className="flex flex-col gap-3 border-t px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-muted-foreground">
            <span>Show</span>
            <Select
              onValueChange={(value) => table.setPageSize(Number(value))}
              value={String(table.getState().pagination.pageSize)}
            >
              <SelectTrigger className="h-8 w-[88px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {pageSizeOptions.map((pageSize) => (
                  <SelectItem key={pageSize} value={String(pageSize)}>
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span>of {totalRows}</span>
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-muted-foreground">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {pageCount}
            </span>
            <div className="flex items-center gap-2">
              <Button
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
                size="sm"
                type="button"
                variant="outline"
              >
                Previous
              </Button>
              <Button
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
                size="sm"
                type="button"
                variant="outline"
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
