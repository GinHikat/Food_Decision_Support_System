import React, { useLayoutEffect, useRef } from 'react';

/** Native modal dialog: focus containment, Escape and focus restoration come from the browser. */
export default function Dialog({ labelledBy, onClose, className = '', children }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node.open) node.showModal();
    return () => node.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      // The close event is async: ignore it if StrictMode has already reopened the dialog.
      onClose={() => {
        if (ref.current && !ref.current.open) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`m-auto p-0 w-[calc(100%-2rem)] bg-white text-ink rounded-2xl overflow-hidden shadow-2xl backdrop:bg-ink/45 ${className}`}
    >
      <div className="flex flex-col max-h-[inherit]">{children}</div>
    </dialog>
  );
}
