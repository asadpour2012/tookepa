'use client';

import { useEffect, useRef, type ReactNode } from 'react';

type ScrollExperienceProps = {
  children: ReactNode;
};

const REVEAL_SELECTOR = 'h1, h2, h3, h4, p, li, blockquote';

export function ScrollExperience({ children }: ScrollExperienceProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let idleId: number | undefined;
    let fallbackTimeoutId: number | undefined;
    let mutationObserver: MutationObserver | null = null;
    let revealObserver: IntersectionObserver | null = null;
    let scanFrameId: number | undefined;

    const idleWindow = window as Window & {
      requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number },
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    const initialize = () => {
      if (cancelled) return;

      const root = rootRef.current;
      if (!root) return;

      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            entry.target.classList.toggle(
              'tk-reveal-visible',
              entry.isIntersecting,
            );
          });
        },
        {
          threshold: 0.12,
          rootMargin: '-8% 0px -8% 0px',
        },
      );

      const observeElement = (element: HTMLElement) => {
        if (
          element.dataset.scrollReveal === 'off' ||
          element.closest(
            'header:has(nav), nav, footer, button, [aria-hidden="true"], .sr-only, [data-scroll-reveal="off"]',
          ) ||
          element.classList.contains('tk-reveal-observed')
        ) {
          return;
        }

        element.classList.add('tk-reveal-observed');
        revealObserver?.observe(element);
      };

      const observeWithin = (container: Element) => {
        if (
          container instanceof HTMLElement &&
          container.matches(REVEAL_SELECTOR)
        ) {
          observeElement(container);
        }

        container
          .querySelectorAll<HTMLElement>(REVEAL_SELECTOR)
          .forEach(observeElement);
      };

      // Run the initial scan during browser idle time.
      observeWithin(root);

      // Process only newly inserted elements instead of rescanning the page.
      mutationObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node instanceof Element) {
              observeWithin(node);
            }
          });
        });
      });

      mutationObserver.observe(root, {
        childList: true,
        subtree: true,
      });
    };

    if (idleWindow.requestIdleCallback) {
      idleId = idleWindow.requestIdleCallback(initialize, {
        timeout: 2000,
      });
    } else {
      fallbackTimeoutId = window.setTimeout(initialize, 1200);
    }

    return () => {
      cancelled = true;

      if (idleId !== undefined) {
        idleWindow.cancelIdleCallback?.(idleId);
      }

      if (fallbackTimeoutId !== undefined) {
        window.clearTimeout(fallbackTimeoutId);
      }

      mutationObserver?.disconnect();
      revealObserver?.disconnect();

      if (scanFrameId !== undefined) {
        window.cancelAnimationFrame(scanFrameId);
      }
    };
  }, []);

  return (
    <div ref={rootRef} className="tk-scroll-experience">
      <div className="tk-ambient" aria-hidden="true">
        <div className="tk-orbit tk-orbit-one" />
        <div className="tk-orbit tk-orbit-two" />
        <div className="tk-orbit tk-orbit-three" />
        <div className="tk-orbit tk-orbit-four" />
        <span className="tk-star tk-star-one" />
        <span className="tk-star tk-star-two" />
        <span className="tk-star tk-star-three" />
        <span className="tk-star tk-star-four" />
        <span className="tk-star tk-star-five" />
        <span className="tk-star tk-star-six" />
        <span className="tk-star tk-star-seven" />
        <span className="tk-star tk-star-eight" />
      </div>
      {children}
    </div>
  );
}