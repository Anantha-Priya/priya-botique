"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { FallingContent, FallingLetters } from "./falling-letters";

const heroSlides = [
  {
    src: "/images/hero5.webp",
    mobileSrc: "/images/homepage-jewellery.webp",
    alt: "Woman wearing an ivory embroidered lehenga in a sandstone palace archway.",
  },
  {
    src: "/images/hero7.webp",
    mobileSrc: "/images/homepage-slide-kurta.jpg",
    alt: "Woman wearing a navy embroidered lehenga beside a tropical lakeside.",
  },
  {
    src: "/images/hero6.webp",
    mobileSrc: "/images/homepage-slide-saree.jpg",
    alt: "Woman wearing a green saree sitting in a grassy field.",
  },
] as const;

const slideInterval = 6500;

export function HomeHero() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);

    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (isPaused || prefersReducedMotion) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveSlide((currentSlide) => (currentSlide + 1) % heroSlides.length);
    }, slideInterval);

    return () => window.clearInterval(intervalId);
  }, [isPaused, prefersReducedMotion]);

  function showSlide(index: number) {
    setActiveSlide((index + heroSlides.length) % heroSlides.length);
  }

  function handleTouchStart(event: TouchEvent<HTMLElement>) {
    if (
      event.touches.length !== 1 ||
      (event.target instanceof Element && event.target.closest("a, button"))
    ) {
      touchStart.current = null;
      return;
    }

    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event: TouchEvent<HTMLElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    showSlide(activeSlide + (deltaX < 0 ? 1 : -1));
  }

  function handleDiscoverClick(event: React.MouseEvent<HTMLAnchorElement>) {
    const categories = document.getElementById("categories");
    if (!categories) return;

    event.preventDefault();
    if (window.location.hash !== "#categories") {
      window.history.pushState(null, "", "#categories");
    }

    categories.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <section
      aria-labelledby="home-hero-title"
      aria-roledescription="carousel"
      className="relative isolate min-h-[calc(100svh-8rem)] touch-pan-y overflow-hidden bg-[#241915] text-white"
      role="region"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touchStart.current = null;
      }}
    >
      <div aria-live="off" className="absolute inset-0">
        {heroSlides.map((slide, index) => (
          <div
            key={slide.src}
            aria-hidden={index !== activeSlide}
            aria-label={`${index + 1} of ${heroSlides.length}`}
            aria-roledescription="slide"
            className={`absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none ${
              index === activeSlide ? "opacity-100" : "opacity-0"
            }`}
            role="group"
          >
            <picture className="absolute inset-0">
              <source media="(max-width: 767px)" srcSet={slide.mobileSrc} />
              <Image
                src={slide.src}
                alt=""
                fill
                sizes="100vw"
                aria-hidden="true"
                className="scale-110 object-cover blur-xl brightness-50"
              />
            </picture>
            <picture className="absolute inset-0">
              <source media="(max-width: 767px)" srcSet={slide.mobileSrc} />
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                preload={index === 0}
                loading={index === 0 ? undefined : "lazy"}
                sizes="100vw"
                className="object-cover"
              />
            </picture>
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-[#241915]/85 via-[#241915]/55 to-[#241915]/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#241915]/65 via-transparent to-[#241915]/10" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-8rem)] max-w-7xl items-center px-5 pt-14 pb-24 sm:px-8 lg:px-14">
        <div className="max-w-2xl">
          <FallingContent as="p" className="text-xs font-semibold uppercase tracking-[0.24em] text-[#f4d8a4]">
             PRIYA&rsquo;S BOUTIQUE · CHENNAI
          </FallingContent>
          <h1
            id="home-hero-title"
            aria-label="Crafted to be remembered."
            className="mt-6 max-w-xl text-5xl leading-[1.08] font-medium tracking-tight text-white sm:text-6xl lg:text-7xl"
          >
            <FallingLetters text="Crafted to be remembered" />
          </h1>
          <FallingContent as="p" className="mt-6 max-w-lg text-base leading-7 text-white/85 sm:text-lg sm:leading-8">
            Timeless Kanjivarams, temple-inspired jewellery, and handcrafted
            accessories curated for moments that stay with you.

          </FallingContent>
           <div className="mt-8 flex flex-wrap items-center gap-5">
             <Link
               href="#categories"
               onClick={handleDiscoverClick}
               className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-burgundy px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-burgundy/90"
             >
               <FallingContent as="span">Discover Your Style</FallingContent>
               <ArrowDown aria-hidden="true" className="size-4" />
             </Link>
           </div>
        </div>
      </div>

      <div className="absolute inset-x-4 bottom-5 z-20 mx-auto flex max-w-7xl items-center justify-between sm:inset-x-8 lg:inset-x-14">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Show previous slide"
            className="inline-flex size-10 items-center justify-center rounded-full border border-white/35 bg-black/20 text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={() => showSlide(activeSlide - 1)}
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Show next slide"
            className="inline-flex size-10 items-center justify-center rounded-full border border-white/35 bg-black/20 text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={() => showSlide(activeSlide + 1)}
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          {heroSlides.map((slide, index) => (
            <button
              key={slide.src}
              type="button"
              aria-label={`Show slide ${index + 1}`}
              aria-pressed={index === activeSlide}
              className="inline-flex size-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              onClick={() => showSlide(index)}
            >
              <span
                aria-hidden="true"
                className={`size-2.5 rounded-full transition-colors ${
                  index === activeSlide ? "bg-white" : "bg-white/50"
                }`}
              />
            </button>
          ))}
          {/* <button
            type="button"
            aria-label={
              prefersReducedMotion
                ? "Automatic slideshow disabled by reduced-motion preference"
                : isPaused
                  ? "Resume automatic slide changes"
                  : "Pause automatic slide changes"
            }
            aria-pressed={isPaused || prefersReducedMotion}
            className="inline-flex size-10 items-center justify-center rounded-full border border-white/35 bg-black/20 text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-70"
            disabled={prefersReducedMotion}
            onClick={() => setIsPaused((paused) => !paused)}
          >
            {isPaused || prefersReducedMotion ? (
              <Play aria-hidden="true" className="size-4" />
            ) : (
              <Pause aria-hidden="true" className="size-4" />
            )}
          </button> */}
        </div>
      </div>
    </section>
  );
}
