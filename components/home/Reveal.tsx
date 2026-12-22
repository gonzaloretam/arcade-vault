"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = { className: string; children: ReactNode; ariaHidden?: boolean };

/** <section> que recibe la clase `.in` al entrar en viewport (threshold 0.12). */
export default function Reveal({ className, children, ariaHidden }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add("in");
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className={`${className} reveal`}
      aria-hidden={ariaHidden}
    >
      {children}
    </section>
  );
}
