import { useMemo } from 'react';
import { BRAND } from '../config/brand.ts';
import { store, useTable } from '../data/store.ts';
export function setting<T>(id: string, def: T): T { return (store.get('platform_settings', id)?.value as T | undefined) ?? def; }
export function useSetting<T>(id: string, def: T): T { const rows = useTable('platform_settings'); return (rows.find((r) => r.id === id)?.value as T | undefined) ?? def; }
export function useBrand() { const v = useSetting<Partial<typeof BRAND>>('brand', {}); return useMemo(() => ({ ...BRAND, ...v }), [v]); }
