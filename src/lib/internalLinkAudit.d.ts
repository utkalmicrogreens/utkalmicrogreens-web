export interface InternalLinkSource {
  filePath: string;
  source: string;
}

export interface InternalDestination {
  destination: string;
  pathname: string;
  hash: string;
  filePath: string;
  line: number;
}

export function extractRoutePaths(appSource: string): string[];
export function extractInternalDestinations(
  source: string,
  filePath: string
): InternalDestination[];
export function collectStaticIds(sources: InternalLinkSource[]): Set<string>;
export function auditInternalDestinations(options: {
  sources: InternalLinkSource[];
  routePaths: string[];
  anchorIds: Set<string>;
  publicAssets: Set<string>;
}): { checked: number; failures: Array<InternalDestination & { reason: string }> };
