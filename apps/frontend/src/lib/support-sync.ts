export interface SharedSupportMsg {
  _id?: string;
  id?: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  senderRole: string;
  message: string;
  createdAt?: string;
}

const STORAGE_KEY = 'shehab_support_bridge_v1';

export function readLocalSupportMessages(): SharedSupportMsg[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SharedSupportMsg[]) : [];
  } catch {
    return [];
  }
}

export function appendLocalSupportMessage(msg: SharedSupportMsg): SharedSupportMsg {
  const withId: SharedSupportMsg = {
    ...msg,
    id: msg.id || msg._id || `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: msg.createdAt || new Date().toISOString(),
  };
  if (typeof window === 'undefined') return withId;
  const list = readLocalSupportMessages();
  if (!list.some((item) => (item.id || item._id) === withId.id)) {
    const updated = [...list, withId].slice(-120);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('shehab-support-bridge'));
  }
  return withId;
}
