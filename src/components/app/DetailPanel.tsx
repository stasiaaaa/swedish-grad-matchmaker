import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
export function DetailPanel({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [title]);
  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-label={title}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      className="fixed inset-0 z-30 overflow-auto bg-card p-5 shadow-card md:sticky md:top-4 md:z-auto md:max-h-[85vh] md:self-start md:rounded-2xl md:border"
    >
      <button
        className="float-right rounded-lg p-2 hover:bg-secondary"
        aria-label="Close details"
        onClick={close}
      >
        <X size={18} />
      </button>
      {children}
    </aside>
  );
}
