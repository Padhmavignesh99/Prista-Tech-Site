export interface PristaHandoff { readonly ticket: string; readonly purpose: string; readonly state: string | null; readonly valid: boolean; }
export function capturePristaHandoff(location?: Pick<Location, 'hash' | 'pathname' | 'search'>, history?: Pick<History, 'state' | 'replaceState'>): PristaHandoff;
export function safePristaReturnUrl(value: unknown, fallback?: string): string;
export class PristaBrowserSso<TSession = unknown> {
  constructor(options: { apiBase: string; defaultReturnUrl?: string; request?: (url: string, body: object) => Promise<any>; location?: Location; history?: History });
  start(returnUrl?: string): Promise<string>;
  complete(handoff?: PristaHandoff): Promise<{ auth: TSession; returnUrl: string }>;
}
