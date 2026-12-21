'use client';

import { useEffect, useRef, type ReactNode } from 'react';

type ScrollExperienceProps = {
  children: ReactNode;
};

const REVEAL_SELECTOR = 'h1, h2, h3, h4, p, li, blockquote';

export function ScrollExperience({ children }: ScrollExperienceProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('tk-reveal-visible', entry.isIntersecting);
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
        element.closest('header:has(nav), nav, footer, button, [aria-hidden="true"], .sr-only, [data-scroll-reveal="off"]') ||
        element.classList.contains('tk-reveal-observed')
      ) {
        return;
      }

      element.classList.add('tk-reveal-observed');
      revealObserver.observe(element);
    };

    const observeWithin = (container: Element) => {
      if (
        container instanceof HTMLElement &&
        container.matches(REVEAL_SELECTOR)
      ) {
        observeElement(container);
      }

      container.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach(
        observeElement,
      );
    };

    // Scan the existing page once.
    observeWithin(root);

    // Process only newly inserted elements instead of rescanning the whole page.
    const mutationObserver = new MutationObserver((mutations) => {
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

    return () => {
      mutationObserver.disconnect();
      revealObserver.disconnect();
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