import React from 'react';

/** Single-choice switch. `strong` marks top-level view changes; the default is for local options. */
export default function Segmented({ label, options, value, onChange, strong = false, className = '' }) {
  const active = strong ? 'bg-brand text-white' : 'bg-white text-brand';
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex flex-wrap items-center gap-1 w-fit bg-mist p-0.5 rounded-lg border border-line-strong text-xs ${className}`}
    >
      {options.map(({ id, label: text, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
            value === id ? active : 'text-ink-2 hover:text-ink'
          }`}
        >
          {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
          {text}
        </button>
      ))}
    </div>
  );
}
