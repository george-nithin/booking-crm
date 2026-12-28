import { catalog } from './patient-catalog';
import type { Right, Settings, Policy } from '../admin';
import { rights } from '../admin';
import type { Catalog } from '../patient';

export const adminKey = 'careline.admin.v1';
export function settings(): Settings | null {
  const raw = localStorage.getItem(adminKey);
  return raw ? JSON.parse(raw) : null;
}
export const defaultPolicy: Policy = { notice: 0, days: 3 };
export function practiceCatalog(): Catalog {
  return settings()?.catalog ?? catalog;
}
export function policy() {
  return settings()?.policy ?? defaultPolicy;
}
export function initialSettings(): Settings {
  return {
    catalog: structuredClone(catalog),
    categories: [
      { id: 'primary', name: 'General medicine' },
      { id: 'heart', name: 'Cardiology' },
      { id: 'bones', name: 'Orthopaedics' },
      { id: 'skin', name: 'Dermatology' },
    ],
    policy: defaultPolicy,
    team: [
      {
        id: 'owner',
        name: 'Asha Mathew',
        email: 'asha@example.test',
        roleId: 'admin',
        disabled: false,
      },
      {
        id: 'reception',
        name: 'Jay Varma',
        email: 'jay@example.test',
        roleId: 'desk',
        disabled: false,
      },
      {
        id: 'billing',
        name: 'Tara Singh',
        email: 'tara@example.test',
        roleId: 'finance',
        disabled: false,
      },
    ],
    roles: [
      { id: 'admin', name: 'Administrator', rights: Object.keys(rights) as Right[] },
      { id: 'desk', name: 'Front desk', rights: ['schedule', 'people'] },
      { id: 'finance', name: 'Billing', rights: ['billing'] },
    ],
    logs: [],
    records: [],
  };
}
export function writeSettings(data: Settings) {
  localStorage.setItem(adminKey, JSON.stringify(data));
}

// Keep cross-portal activity free of consultation content and account credentials.
export function logActivity(actor: string, action: string, detail: string, recipient?: string) {
  const config = settings();
  if (!config) return;
  config.logs.unshift({
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    actor,
    action,
    detail,
    recipient,
  });
  writeSettings(config);
}
