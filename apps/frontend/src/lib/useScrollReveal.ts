'use client';

import { useEffect } from 'react';

/**
 * Hook to automatically observe elements with '.scroll-reveal' class
 * and toggle '.is-visible' class every time they enter/exit the viewport.
 * Uses MutationObserver to seamlessly observe dynamically rendered / asynchronously
 * fetched elements (such as posts, comments, dynamic widgets) as soon as they appear.
 */
export function useScrollReveal(threshold = 0.08) {
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

    const observedSet = new WeakSet<Element>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          } else {
            // Remove to allow repeating transition when scrolled into view again
            entry.target.classList.remove('is-visible');
          }
        });
      },
      {
        threshold,
        rootMargin: '0px 0px -20px 0px',
      }
    );

    const observeAll = () => {
      const elements = document.querySelectorAll('.scroll-reveal');
      elements.forEach((el) => {
        if (!observedSet.has(el)) {
          observedSet.add(el);
          observer.observe(el);
        }
      });
    };

    // Observe initial elements in the DOM
    observeAll();

    // Listen for dynamically added elements (e.g. async fetched posts, tab switches)
    const mutationObserver = new MutationObserver(() => {
      observeAll();
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [threshold]);
}
