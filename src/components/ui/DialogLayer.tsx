"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

// Native modal dialogs contain keyboard focus and restore it on close.
export default function DialogLayer({ label, close, children, className }: {
  label: string; close: () => void; children: ReactNode; className: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      dialog.close();
    };
  }, []);
  return <dialog ref={ref} className={"dialog-layer " + className} aria-label={label}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    {children}
  </dialog>;
}
