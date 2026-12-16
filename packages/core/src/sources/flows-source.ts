import { defineSource } from '../define/index';
import type { ISourceContext, ITarget, TFlowDef, TFlowsSourceOptions } from '../types/index';
import { UiauditConfigError } from '../utils/index';
import { flowsSourceOptionsSchema } from '../validators/index';
import { resolveUrl } from './url-resolution';

const startPageId = (flow: TFlowDef): string => flow.start ?? flow.steps[0]?.page ?? '';

const flowStartUrl = (flow: TFlowDef, ctx: ISourceContext): string => {
  const pageId = startPageId(flow);
  const page = ctx.context?.pages.find((candidate) => candidate.id === pageId);

  if (!page) {
    throw new UiauditConfigError(
      `Flow '${flow.name}' starts at page '${pageId}', which is not listed under pages in the context file.`,
    );
  }

  return resolveUrl(page.url, ctx.baseUrl ?? ctx.context?.baseUrl);
};

const flowTarget = (flow: TFlowDef, ctx: ISourceContext): ITarget => ({
  id: `flow:${flow.name}`,
  url: flowStartUrl(flow, ctx),
  flow,
  ...(flow.profile !== undefined ? { profile: flow.profile } : {}),
});

export const flowsSource = defineSource<TFlowsSourceOptions>({
  id: 'flows',
  options: flowsSourceOptionsSchema,
  async targets(options, ctx) {
    const flows = (ctx.context?.flows ?? []).filter((flow) => !options.only || options.only.includes(flow.name));

    return flows.map((flow) => flowTarget(flow, ctx));
  },
});
