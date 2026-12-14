"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface FallingTextProps {
  as: "h1" | "h2" | "p" | "span" | "div";
  text: string;
  className?: string;
  id?: string;
  ariaHidden?: boolean;
}

export function FallingText({ as: Tag, text, className = "", id, ariaHidden = false }: FallingTextProps) {
  const ref = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isReady, setIsReady] = useState(
    () =>
      typeof document !== "undefined" &&
      document.body?.dataset.storeLoaded === "true",
  );

  useEffect(() => {
    if (document.body.dataset.storeLoaded === "true") {
      const frame = window.requestAnimationFrame(() => setIsReady(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const handleStoreLoaded = () => setIsReady(true);
    window.addEventListener("priya:store-loaded", handleStoreLoaded, { once: true });
    return () => window.removeEventListener("priya:store-loaded", handleStoreLoaded);
  }, []);

  useEffect(() => {
    if (!isReady) return;

    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.2) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [isReady]);

  let letterIndex = 0;

  return (
    <Tag
      ref={ref as never}
      id={id}
      aria-label={ariaHidden ? undefined : text}
      aria-hidden={ariaHidden || undefined}
      className={`falling-text${isVisible ? " is-visible" : ""} ${className}`}
    >
      <span aria-hidden={!ariaHidden || undefined}>
        {text.split(/(\s+)/).map((word, wordIndex) =>
          /^\s+$/.test(word) ? (
            <span key={`space-${wordIndex}`}>{word}</span>
          ) : (
            <span className="falling-word" key={`word-${wordIndex}`}>
              {Array.from(word).map((character, characterIndex) => {
                const delay = Math.min(letterIndex++ * 6, 140);
                return (
                  <span
                    key={`letter-${characterIndex}`}
                    className="falling-letter"
                    style={{ animationDelay: `${delay}ms` }}
                  >
                    {character}
                  </span>
                );
              })}
            </span>
          ),
        )}
      </span>
    </Tag>
  );
}

interface FallingContentProps {
  as: "p" | "span" | "div";
  children: ReactNode;
  className?: string;
}

export function FallingContent({ as, children, className = "" }: FallingContentProps) {
  return (
    <FallingText
      as={as}
      text={String(children).replace(/\s+/g, " ").trim()}
      className={className}
    />
  );
}

interface FallingLettersProps {
  text: string;
}

export function FallingLetters({ text }: FallingLettersProps) {
  return <FallingText as="span" text={text} ariaHidden />;
}
