import React from 'react';

export const Table = ({ children, className = '', ...props }) => (
  <div className="w-full overflow-x-auto rounded-3xl border border-gray-200 bg-white shadow-sm">
    <table className={`w-full border-collapse text-left text-sm text-slate-900 ${className}`} {...props}>
      {children}
    </table>
  </div>
);

export const THead = ({ children, className = '', ...props }) => (
  <thead className={`border-b border-gray-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 ${className}`} {...props}>
    {children}
  </thead>
);

export const TBody = ({ children, className = '', ...props }) => (
  <tbody className={`divide-y divide-gray-200 bg-white ${className}`} {...props}>
    {children}
  </tbody>
);

export const TR = ({ children, className = '', ...props }) => (
  <tr className={`hover:bg-slate-50 transition-colors duration-150 ${className}`} {...props}>
    {children}
  </tr>
);

export const TH = ({ children, className = '', ...props }) => (
  <th className={`px-6 py-3.5 font-medium ${className}`} {...props}>
    {children}
  </th>
);

export const TD = ({ children, className = '', ...props }) => (
  <td className={`px-6 py-4 whitespace-nowrap align-middle ${className}`} {...props}>
    {children}
  </td>
);
