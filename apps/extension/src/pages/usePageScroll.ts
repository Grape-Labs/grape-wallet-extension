import { useLayoutEffect } from 'react';

export function scrollPageToTop() {
  if (window.scrollX || window.scrollY) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

// Reset before paint, only when the visible destination changes. Data refreshes,
// form edits and popovers must leave the reader's position alone.
export function usePageScroll(destination: string | number) {
  useLayoutEffect(scrollPageToTop, [destination]);
}
