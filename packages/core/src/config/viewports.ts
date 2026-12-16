import { DEFAULT_VIEWPORTS, VIEWPORT_PRESETS } from '../constants/index';
import type { IViewport, TViewportSpec } from '../types/index';
import { UiauditConfigError } from '../utils/index';

const resolveViewport = (spec: TViewportSpec): IViewport => {
  if (typeof spec !== 'string') {
    return spec;
  }

  const preset = VIEWPORT_PRESETS[spec];

  if (!preset) {
    throw new UiauditConfigError(
      `Unknown viewport '${spec}'. Use one of: ${Object.keys(VIEWPORT_PRESETS).join(', ')}.`,
    );
  }

  return preset;
};

export const resolveViewports = (specs?: readonly TViewportSpec[]): IViewport[] =>
  (specs && specs.length > 0 ? specs : DEFAULT_VIEWPORTS).map(resolveViewport);
