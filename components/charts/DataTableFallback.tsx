export interface ChartTable {
  columns: string[];
  rows: string[][];
}

// REQ-035: the accessible twin of each chart, with the same values
export function DataTableFallback({ caption, table }: { caption: string; table: ChartTable }) {
  return (
    // Focusable so keyboard users can scroll it (REQ-035)
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="max-h-80 overflow-auto rounded-md border border-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
    >
      <table className="w-full border-collapse text-sm tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-slate-100">
          <tr>
            {table.columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={`px-3 py-2 font-medium text-slate-700 ${index === 0 ? "text-left" : "text-right"}`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row[0]} className="border-t border-slate-200">
              {row.map((cell, index) => (
                <td
                  key={table.columns[index]}
                  className={`px-3 py-1.5 text-slate-800 ${index === 0 ? "text-left" : "text-right"}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
