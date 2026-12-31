export const LOOKUP: string;
export const SAVE_KEY: string;
export function cleanUrl(value: unknown): string;
export function createApiBase(o: { fallback?: string; storage?: Pick<Storage, 'getItem' | 'setItem'>; fetchFn: (url: string) => Promise<Response> }): { get(): string; refresh(): Promise<boolean> };
