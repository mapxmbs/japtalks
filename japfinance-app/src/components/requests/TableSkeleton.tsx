import clsx from 'clsx';

export const TableSkeleton = () => {
  return (
    <div
      className={clsx(
        'overflow-hidden rounded-2xl border border-japhub-gray-light',
        'bg-gradient-to-b from-japhub-gray-light/90 to-japhub-gray-light/50',
        'shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full font-sans">
          <thead className="border-b border-japhub-gray-light bg-japhub-gray-light/90">
            <tr>
              {Array.from({ length: 10 }).map((_, i) => (
                <th key={i} className="px-3 py-3">
                  <div className="h-3.5 w-20 animate-pulse rounded-md bg-japhub-gray-medium/35" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-japhub-gray-light bg-japhub-gray-light/50">
            {Array.from({ length: 10 }).map((_, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-japhub-gray-light/70'}>
                {Array.from({ length: 10 }).map((_, j) => (
                  <td key={j} className="px-3 py-3">
                    <div className="h-3 w-full animate-pulse rounded bg-japhub-gray-medium/20/70" />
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
