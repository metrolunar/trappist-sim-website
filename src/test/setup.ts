import '@testing-library/jest-dom/vitest';

// jsdom does not implement ResizeObserver, which useElementSize relies on to
// measure the sky panel. A no-op stub is enough for the component tests (they
// assert structure/labelling, not pixel-accurate layout).
if (typeof globalThis.ResizeObserver === 'undefined') {
  class ResizeObserverStub {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
}
