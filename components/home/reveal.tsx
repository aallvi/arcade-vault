"use client";

import { useEffect, useRef } from "react";

interface RevealProps {
  className?: string;
  as?: "section" | "div";
  children: React.ReactNode;
}

/** Agrega la clase `in` cuando el bloque entra en el viewport. */
export function Reveal({ className = "", as: Tag = "section", children }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref as React.RefObject<HTMLDivElement>} className={`${className} reveal`.trim()}>
      {children}
    </Tag>
  );
}
