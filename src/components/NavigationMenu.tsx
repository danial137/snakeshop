"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

type MenuProps = { openLabel: string; closeLabel: string; children: ReactNode };

export default function NavigationMenu(props: MenuProps) {
  // A persistent App Router header must also close on browser back/forward.
  return <Disclosure key={usePathname()} {...props} />;
}

function Disclosure({ openLabel, closeLabel, children }: MenuProps) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 48rem)");
    function outside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function onResize(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    desktop.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("pointerdown", outside);
      desktop.removeEventListener("change", onResize);
    };
  }, [open]);

  return (
    <div
      ref={container}
      className="nav-disclosure"
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        className="nav-trigger"
        type="button"
        aria-controls={panelId}
        aria-expanded={open}
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen(!open)}
      >
        {open ? (
          <X aria-hidden="true" size={23} />
        ) : (
          <Menu aria-hidden="true" size={23} />
        )}
      </button>
      <div
        id={panelId}
        className="shop-nav-links"
        data-open={open}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setOpen(false);
        }}
      >
        {children}
      </div>
    </div>
  );
}
