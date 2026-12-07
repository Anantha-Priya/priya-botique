"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const TOP_THRESHOLD = 32;
const DIRECTION_THRESHOLD = 8;

export function SmartStickyHeader({ children }: { children: ReactNode }) {
  const [isFixed, setIsFixed] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [headerHeight, setHeaderHeight] = useState(0);
  const headerRef = useRef<HTMLDivElement>(null);
  const headerHeightRef = useRef(0);
  const fixedRef = useRef(false);
  const visibleRef = useRef(true);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const measureHeader = () => {
      const nextHeight = header.offsetHeight;
      if (nextHeight === headerHeightRef.current) return;
      headerHeightRef.current = nextHeight;
      setHeaderHeight(nextHeight);
    };

    const setFixed = (fixed: boolean) => {
      if (fixedRef.current === fixed) return;
      fixedRef.current = fixed;
      setIsFixed(fixed);
    };

    const setVisible = (visible: boolean) => {
      if (visibleRef.current === visible) return;
      visibleRef.current = visible;
      setIsVisible(visible);
    };

    measureHeader();
    const initialScrollY = window.scrollY;
    let previousScrollY = initialScrollY;
    let direction = 0;
    let directionDistance = 0;
    setFixed(initialScrollY > TOP_THRESHOLD);
    setVisible(true);

    const observer = new ResizeObserver(measureHeader);
    observer.observe(header);

    const handleScroll = () => {
      const currentScrollY = Math.max(0, window.scrollY);
      const scrollDelta = currentScrollY - previousScrollY;
      previousScrollY = currentScrollY;

      if (currentScrollY <= TOP_THRESHOLD) {
        direction = 0;
        directionDistance = 0;
        setFixed(false);
        setVisible(true);
        return;
      }

      setFixed(true);
      if (scrollDelta === 0) return;

      const nextDirection = Math.sign(scrollDelta);
      if (nextDirection !== direction) {
        direction = nextDirection;
        directionDistance = scrollDelta;
      } else {
        directionDistance += scrollDelta;
      }

      if (directionDistance >= DIRECTION_THRESHOLD) setVisible(false);
      if (directionDistance <= -DIRECTION_THRESHOLD) setVisible(true);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <div
      className="relative z-40"
      style={{ height: isFixed ? headerHeight : undefined }}
    >
      <div
        ref={headerRef}
        className={`${
          isFixed ? "fixed inset-x-0 top-0 z-50" : "relative"
        } ${
          isVisible ? "translate-y-0" : "-translate-y-full"
        } transition-transform duration-300 ease-out motion-reduce:transition-none`}
      >
        {children}
      </div>
    </div>
  );
}
