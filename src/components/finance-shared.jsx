import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export const cardClass = 'rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_8px_32px_rgba(15,23,42,0.04)] sm:p-6';
export const inputClass = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
export const smallInputClass = 'rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500';
export const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition';

export function UserBadge({ user }) {
  const colors = user === 'Jonnas'
    ? 'bg-sky-100 text-sky-800'
    : user === 'Lídia'
      ? 'bg-purple-100 text-purple-800'
      : 'bg-amber-100 text-amber-800';
  return <span className={`inline-flex max-w-full break-words items-center rounded-full px-2 py-0.5 text-xs font-medium ${colors}`}>{user}</span>;
}

export function Field({ label, children, className = '' }) {
  return (
    <label className={`block text-xs font-medium text-slate-700 ${className}`}>
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}

export function UserChoices({ value, onChange, color = 'emerald', people = ['Jonnas', 'Lídia'] }) {
  const selectedColor = {
    emerald: 'peer-checked:border-emerald-600 peer-checked:bg-emerald-600',
    rose: 'peer-checked:border-rose-600 peer-checked:bg-rose-600',
    indigo: 'peer-checked:border-indigo-600 peer-checked:bg-indigo-600'
  }[color];
  return (
    <div className="grid grid-cols-2 gap-2">
      {people.map(person => (
        <label key={person} className="cursor-pointer">
          <input
            type="radio"
            className="peer sr-only"
            name={`user-choice-${color}`}
            value={person}
            checked={value === person}
            onChange={() => onChange(person)}
          />
          <span className={`block min-w-0 break-words rounded-xl border border-slate-200 px-2 py-2 text-center text-sm font-medium leading-tight text-slate-700 transition peer-checked:text-white ${selectedColor}`}>
            {person}
          </span>
        </label>
      ))}
    </div>
  );
}

export function DataTable({ headers, rows, emptyText, colSpan, sortBy, sortDirection, onSort }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {headers.map(header => {
              const label = typeof header === 'string' ? header : header.label;
              const sortKey = typeof header === 'string' ? null : header.sortKey;
              const sortable = Boolean(onSort && sortKey);
              const isSorted = sortBy === sortKey;
              const SortIcon = isSorted
                ? sortDirection === 'asc' ? ArrowUp : ArrowDown
                : ArrowUpDown;
              return (
                <th
                  key={label}
                  className="whitespace-nowrap px-3 py-2.5"
                  aria-sort={sortable && isSorted ? sortDirection === 'asc' ? 'ascending' : 'descending' : undefined}
                >
                  {sortable ? (
                    <button
                      type="button"
                      onClick={() => onSort(sortKey)}
                      className="inline-flex items-center gap-1.5 text-left transition hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      {label}<SortIcon size={13} aria-hidden="true" />
                    </button>
                  ) : label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {rows.length ? rows : <tr><td colSpan={colSpan} className="py-8 text-center text-sm text-slate-400">{emptyText}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function ConfirmModal({ confirmation, onCancel, onConfirm }) {
  if (!confirmation) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onCancel(); }}>
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <h3 id="confirm-title" className="text-base font-bold text-slate-900">{confirmation.title}</h3>
        <p className="mt-2 text-sm text-slate-600">{confirmation.message}</p>
        <div className="mt-5 flex justify-end gap-2.5">
          <button type="button" onClick={onCancel} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200">Cancelar</button>
          <button type="button" onClick={onConfirm} className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700">Confirmar</button>
        </div>
      </div>
    </div>
  );
}
