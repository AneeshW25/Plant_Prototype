/**
 * Role-Based Access Control (RBAC) policy for FloraIndex:
 * - student: view only
 * - botanist: view + mail
 * - admin: view + modify
 */

export const ROLES = {
  STUDENT: 'student',
  BOTANIST: 'botanist',
  ADMIN: 'admin',
};

export const PERMISSIONS = {
  VIEW: 'view',
  MAIL: 'mail',
  MODIFY: 'modify',
};

export const ROLE_PERMISSIONS = {
  [ROLES.STUDENT]: new Set([PERMISSIONS.VIEW]),
  [ROLES.BOTANIST]: new Set([PERMISSIONS.VIEW, PERMISSIONS.MAIL]),
  [ROLES.ADMIN]: new Set([PERMISSIONS.VIEW, PERMISSIONS.MODIFY]),
};

export const ROLE_DESCRIPTIONS = {
  [ROLES.STUDENT]: 'View Only',
  [ROLES.BOTANIST]: 'View & Mail',
  [ROLES.ADMIN]: 'View & Modify',
};

export function normalizeRole(role) {
  const normalized = String(role || '').trim().toLowerCase();
  if (normalized === ROLES.ADMIN) return ROLES.ADMIN;
  if (normalized === ROLES.BOTANIST) return ROLES.BOTANIST;
  return ROLES.STUDENT;
}

export function getRolePermissions(role) {
  const normalized = normalizeRole(role);
  return ROLE_PERMISSIONS[normalized] || ROLE_PERMISSIONS[ROLES.STUDENT];
}

export function hasRolePermission(role, permission) {
  if (!role || !permission) return false;
  return getRolePermissions(role).has(permission);
}
