// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { usePageScroll } from './usePageScroll';

function Screen({ destination, balance }: { destination: string | number; balance: number }) {
  usePageScroll(destination);
  return createElement('main', null, balance);
}

afterEach(() => vi.unstubAllGlobals());

it('opens each destination at the top and preserves scroll across data updates', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('scrollY', 485);
  const scroll = vi.fn();
  vi.stubGlobal('scrollTo', scroll);
  const root = createRoot(document.createElement('div'));
  const render = (destination: string | number, balance = 1) =>
    act(() => root.render(createElement(Screen, { destination, balance })));
  try {
    render('home/tokens');
    expect(scroll).toHaveBeenCalledWith({ left: 0, top: 0, behavior: 'instant' });
    scroll.mockClear();
    render('home/tokens', 2);
    expect(scroll).not.toHaveBeenCalled();
    for (const destination of ['home/activity', 'settings/wallet', 'settings/help', 1, 2, 1]) {
      render(destination);
      expect(scroll).toHaveBeenCalledTimes(1);
      scroll.mockClear();
    }
  } finally {
    act(() => root.unmount());
  }
});
