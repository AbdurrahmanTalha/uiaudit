import type { IViewport, TViewportPreset } from '../types/index.js';

export const VIEWPORT_PRESETS: Record<TViewportPreset, IViewport> = {
  mobile: { name: 'mobile', width: 390, height: 844 },
  tablet: { name: 'tablet', width: 820, height: 1180 },
  desktop: { name: 'desktop', width: 1440, height: 900 },
};
