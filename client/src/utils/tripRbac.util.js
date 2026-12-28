function normIdentityKey(val) {
  return String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCollaboratorRole(role) {
  return String(role || '').toUpperCase() === 'OWNER' ? 'OWNER' : 'USER';
}

export function isTripOwner(trip, authUser) {
  if (!trip) return false;
  if (!authUser?.id && !authUser?.email) return true;
  const uid = authUser?.id ? String(authUser.id) : '';
  const email = authUser?.email ? String(authUser.email).toLowerCase() : '';
  if (uid && trip.ownerId && String(trip.ownerId) === uid) return true;
  const collabs = Array.isArray(trip.collaborators) ? trip.collaborators : [];
  const me = collabs.find(
    (c) =>
      c &&
      c.status !== 'DECLINED' &&
      ((uid && String(c.userId) === uid) || (email && c.email && String(c.email).toLowerCase() === email))
  );
  if (me) return String(me.role || '').toUpperCase() === 'OWNER';
  return !trip.ownerId;
}

export function isPackingAssignedToUser(item, authUser, trip) {
  if (!item || !authUser) return false;
  const uid = authUser.id ? String(authUser.id) : '';
  if (Array.isArray(item.assigneeIds) && uid && item.assigneeIds.some((id) => String(id) === uid)) {
    return true;
  }

  const rawTargets = [];
  if (Array.isArray(item.assignees)) {
    for (const a of item.assignees) rawTargets.push(String(a || ''));
  }
  if (typeof item.assignee === 'string' && item.assignee.trim()) {
    for (const part of item.assignee.split(',')) rawTargets.push(part);
  }
  if (typeof item.assignedTo === 'string' && item.assignedTo.trim()) {
    rawTargets.push(item.assignedTo);
  }

  const targetKeys = new Set(
    rawTargets
      .map(normIdentityKey)
      .filter((k) => k && k !== 'all squad' && k !== 'all' && k !== 'ca nhom')
  );
  if (targetKeys.size === 0) return false;

  const myCollab = (trip?.collaborators || []).find(
    (c) => c && uid && String(c.userId) === uid
  );
  const myKeys = [
    authUser.fullName,
    authUser.full_name,
    authUser.email,
    myCollab?.fullName,
    myCollab?.email,
  ]
    .map(normIdentityKey)
    .filter(Boolean);

  return myKeys.some((k) => targetKeys.has(k));
}
