"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { slides } from "@/content/site";

export function Slider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % slides.length), 5000);
    return () => clearInterval(timer);
  }, [paused]);

  const slide = slides[index];

  return (
    <section
      className="relative overflow-hidden rounded-2xl text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Chương trình đang mở"
    >
      <div className={`bg-gradient-to-br ${slide.tone} px-6 py-12 md:px-12 md:py-16`}>
        <p className="text-xs uppercase tracking-[0.2em] text-[#f0d7a4]">{slide.kicker}</p>
        <h2 className="mt-3 max-w-xl font-serif text-4xl md:text-5xl">{slide.title}</h2>
        <p className="mt-4 max-w-lg text-sm leading-6 text-white/90 md:text-base">{slide.text}</p>
        <Link href={slide.href} className="mt-6 inline-flex rounded-md bg-white px-4 py-2 text-sm font-medium text-teal-deep">
          {slide.cta}
        </Link>
      </div>
      <div className="absolute bottom-4 right-4 flex items-center gap-2">
        <button type="button" className="rounded-full bg-white/15 px-3 py-1 text-sm" onClick={() => setIndex((index + slides.length - 1) % slides.length)} aria-label="Slide trước">
          Trước
        </button>
        <button type="button" className="rounded-full bg-white/15 px-3 py-1 text-sm" onClick={() => setIndex((index + 1) % slides.length)} aria-label="Slide sau">
          Sau
        </button>
      </div>
      <div className="absolute bottom-5 left-6 flex gap-2" aria-label="Chọn slide">
        {slides.map((item, dot) => (
          <button
            key={item.title}
            type="button"
            aria-label={`Slide ${dot + 1}`}
            className={`h-2.5 w-2.5 rounded-full ${dot === index ? "bg-white" : "bg-white/40"}`}
            onClick={() => setIndex(dot)}
          />
        ))}
      </div>
    </section>
  );
}
