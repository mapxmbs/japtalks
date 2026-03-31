import clsx from 'clsx';
import { tableChrome } from './tableChrome';

export const TableSkeleton = () => {
  return (
    <div className={clsx('min-h-[360px] overflow-hidden', tableChrome.card)}>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 font-sans">
          <thead>
            <tr>
              {Array.from({ length: 10 }).map((_, i) => (
                <th
                  key={i}
                  className={clsx(
                    tableChrome.headCell,
                    tableChrome.headZ,
                    i === 9 && tableChrome.headCellLast,
                    'px-3 py-3'
                  )}
                >
                  <div className="mx-auto h-3.5 w-16 animate-pulse rounded-md bg-white/25" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 10 }).map((_, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-japhub-gray-light'}>
                {Array.from({ length: 10 }).map((_, j) => (
                  <td
                    key={j}
                    className={clsx(
                      tableChrome.bodyCell,
                      j === 9 && tableChrome.bodyCellLast,
                      'px-3 py-3'
                    )}
                  >
                    <div className="h-3 w-full animate-pulse rounded bg-japhub-gray-medium/30" />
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
