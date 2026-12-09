import type { LocalUser, UserRole } from '../types/auth';

const AUTH_KEYS = {
  users: 'tallerpro_users_v1',
  sessionUserId: 'tallerpro_session_user_id_v1',
} as const;

export function computeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function hashPin(raw: string): string {
  // Deterministic lightweight hash for local-only offline auth
  let hash = 5381;
  const normalized = raw.trim();
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 33) ^ normalized.charCodeAt(i);
  }
  return `tp_${(hash >>> 0).toString(16)}`;
}

export function getUsers(): LocalUser[] {
  try {
    const raw = window.localStorage.getItem(AUTH_KEYS.users);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalUser[]) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: LocalUser[]): void {
  try {
    window.localStorage.setItem(AUTH_KEYS.users, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCurrentUser(): LocalUser | null {
  try {
    const sessionId = window.localStorage.getItem(AUTH_KEYS.sessionUserId);
    if (!sessionId) return null;
    const users = getUsers();
    return users.find((u) => u.id === sessionId) ?? null;
  } catch {
    return null;
  }
}

function setSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      window.localStorage.setItem(AUTH_KEYS.sessionUserId, userId);
    } else {
      window.localStorage.removeItem(AUTH_KEYS.sessionUserId);
    }
  } catch {
    // Ignore storage errors
  }
}

export function registerLocalUser(params: {
  fullName: string;
  username: string;
  role: UserRole;
  workshopName?: string;
  pin: string;
}): { user?: LocalUser; error?: string } {
  const fullName = params.fullName.trim();
  const username = params.username.trim().toLowerCase();
  const pin = params.pin.trim();

  if (fullName.length < 2) {
    return { error: 'Ingresa tu nombre completo (mínimo 2 caracteres).' };
  }
  if (username.length < 3) {
    return { error: 'El usuario debe tener al menos 3 caracteres.' };
  }
  if (pin.length < 4) {
    return { error: 'El PIN o contraseña debe tener al menos 4 caracteres.' };
  }

  const users = getUsers();
  if (users.some((u) => u.username.toLowerCase() === username)) {
    return { error: `El usuario "${username}" ya existe en este dispositivo.` };
  }

  const created: LocalUser = {
    id: `usr-${Date.now()}`,
    fullName,
    username,
    role: params.role,
    workshopName: params.workshopName?.trim() || undefined,
    initials: computeInitials(fullName),
    pinHash: hashPin(pin),
    createdAt: new Date().toISOString(),
  };

  saveUsers([created, ...users]);
  setSessionUserId(created.id);
  return { user: created };
}

export function loginLocalUser(params: {
  username: string;
  pin: string;
}): { user?: LocalUser; error?: string } {
  const username = params.username.trim().toLowerCase();
  const pin = params.pin.trim();

  if (!username || !pin) {
    return { error: 'Ingresa tu usuario y PIN / contraseña.' };
  }

  const users = getUsers();
  const found = users.find((u) => u.username.toLowerCase() === username);
  if (!found) {
    return { error: 'No existe un usuario con ese nombre en este dispositivo.' };
  }
  if (found.pinHash !== hashPin(pin)) {
    return { error: 'PIN o contraseña incorrectos.' };
  }

  setSessionUserId(found.id);
  return { user: found };
}

export function logoutLocalUser(): void {
  setSessionUserId(null);
}
