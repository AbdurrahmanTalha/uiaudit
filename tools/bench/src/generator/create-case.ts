import { SITE_PAGE_ID } from '../constants/index';
import type { IBenchCase, IFaultDefinition, IGroundTruthLabel, IInjectedFault, TPageId, TRandom } from '../types/index';
import { pickOne } from '../utils/index';
import { createBaseSite } from './base-site';
import { faultCatalog } from './fault-catalog';

const slotKey = (fault: IFaultDefinition, pageId: TPageId): string =>
  fault.siteWide ? fault.slot : `${pageId}:${fault.slot}`;

const usedSlots = (faults: IInjectedFault[]): Set<string> => {
  const slots = new Set<string>();

  for (const injected of faults) {
    const fault = faultById(injected.faultId);

    slots.add(fault.slot);
    slots.add(slotKey(fault, injected.pageId));
  }

  return slots;
};

const faultById = (faultId: string): IFaultDefinition => {
  const fault = faultCatalog().find((candidate) => candidate.id === faultId);

  if (!fault) {
    throw new Error(`Unknown fault ${faultId}`);
  }

  return fault;
};

const freePages = (fault: IFaultDefinition, slots: Set<string>): TPageId[] =>
  fault.pages.filter((pageId) => !slots.has(slotKey(fault, pageId)) && !(fault.siteWide && slots.has(fault.slot)));

const pickFaults = (random: TRandom, count: number): IInjectedFault[] => {
  const injected: IInjectedFault[] = [];
  const remaining = faultCatalog();

  while (injected.length < count && remaining.length > 0) {
    const fault = remaining.splice(Math.floor(random() * remaining.length), 1)[0];

    if (!fault) {
      break;
    }

    const pages = freePages(fault, usedSlots(injected));

    if (pages.length === 0) {
      continue;
    }

    injected.push({ faultId: fault.id, pageId: pickOne(random, pages) });
  }

  return injected;
};

const labelFor = (injected: IInjectedFault): IGroundTruthLabel => {
  const fault = faultById(injected.faultId);

  return {
    faultId: fault.id,
    ruleIds: [...fault.ruleIds],
    category: fault.category,
    pageId: fault.siteWide ? SITE_PAGE_ID : injected.pageId,
  };
};

export const createCase = (random: TRandom, id: string, faultCount: number): IBenchCase => {
  const site = createBaseSite(random);
  const faults = faultCount > 0 ? pickFaults(random, faultCount) : [];

  for (const injected of faults) {
    faultById(injected.faultId).apply(site, injected.pageId);
  }

  return { id, site, faults, labels: faults.map(labelFor) };
};
