export const MODELS: string[];
export type SiteFile = { name: string; size: number } & ({ kind: 'text'; text: string } | { kind: 'pdf'; data: string } | { kind: 'image'; url: string; mime: string });
export function extractHtml(text: string): string;
export function generateSite(o: { key: string; title: string; prompt: string; current?: string; files?: SiteFile[] }): Promise<string>;
