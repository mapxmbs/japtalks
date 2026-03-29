import clsx from 'clsx';

export const TableSkeleton = () => {
  return (
    <div
      className={clsx(
        'overflow-hidden rounded-2xl border border-zinc-200/90',
        'bg-gradient-to-b from-zinc-100/90 to-zinc-50/50',
        'shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full font-sans">
          <thead className="border-b border-zinc-200/90 bg-zinc-200/35">
            <tr>
              {Array.from({ length: 10 }).map((_, i) => (
                <th key={i} className="px-3 py-3">
                  <div className="h-3.5 w-20 animate-pulse rounded-md bg-zinc-300/60" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100/90 bg-zinc-50/50">
            {Array.from({ length: 10 }).map((_, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-zinc-50/70'}>
                {Array.from({ length: 10 }).map((_, j) => (
                  <td key={j} className="px-3 py-3">
                    <div className="h-3 w-full animate-pulse rounded bg-zinc-200/70" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
