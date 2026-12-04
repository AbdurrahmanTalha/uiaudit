export type TSarifLevel = 'error' | 'warning' | 'note';

export interface ISarifMessage {
  text: string;
}

export interface ISarifRule {
  id: string;
  name: string;
  shortDescription: ISarifMessage;
  fullDescription?: ISarifMessage;
  help?: ISarifMessage;
  defaultConfiguration: { level: TSarifLevel };
  properties: { category?: string; source?: string };
}

export interface ISarifLocation {
  physicalLocation: {
    artifactLocation: { uri: string };
    region: { startLine: number };
  };
  logicalLocations?: { name: string; kind: string }[];
}

export interface ISarifResult {
  ruleId: string;
  ruleIndex: number;
  level: TSarifLevel;
  message: ISarifMessage;
  locations: ISarifLocation[];
  partialFingerprints: Record<string, string>;
  properties: Record<string, unknown>;
}

export interface ISarifRun {
  tool: {
    driver: {
      name: string;
      version: string;
      informationUri: string;
      rules: ISarifRule[];
    };
  };
  results: ISarifResult[];
}

export interface ISarifLog {
  $schema: string;
  version: '2.1.0';
  runs: ISarifRun[];
}
