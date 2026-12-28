import React, { useMemo, useState } from 'react';
import {
  Users,
  KeyRound,
  Copy,
  Check,
  UserPlus,
  Trash2,
  PackageCheck,
  Plus,
  Link2,
  UserCheck,
  X,
  Lock,
  LogOut,
} from 'lucide-react';
import {
  TripItinerary,
  isPackingAssignedToUser,
  isTripOwner,
  normalizeCollaboratorRole,
  useItineraryStore,
} from '../../stores/itinerary.store';
import { useAuthStore } from '../../stores/auth.store';
import { colorForUser, getInitials } from '../../utils/format';
import TravelerProfileModal, { PublicTravelerSeed } from '../common/TravelerProfileModal';
import { useT } from '../../stores/language.store';

interface Props {
  trip: TripItinerary;
  isOwner?: boolean;
  isViewerReadOnly?: boolean;
  onTripDeletedOrLeft?: () => void;
}

export default function ManageTab({
  trip,
  isOwner: isOwnerProp,
  isViewerReadOnly = false,
  onTripDeletedOrLeft,
}: Props) {
  const { t, language } = useT();
  const isVi = language === 'vi';
  const authUser = useAuthStore((s) => s.user);
  const {
    inviteCollaborator,
    removeCollaborator,
    deleteTrip,
    respondToInvite,
    addPackingItem,
    togglePackingItem,
    deletePackingItem,
  } = useItineraryStore();

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteFeedback, setInviteFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [packingName, setPackingName] = useState('');
  const [packingCat, setPackingCat] = useState('Essentials');
  const [selectedAssigneeKeys, setSelectedAssigneeKeys] = useState<string[]>([]);

  const [profileTarget, setProfileTarget] = useState<{
    userId?: string | null;
    seed?: PublicTravelerSeed;
  } | null>(null);

  const allCollabs = trip.collaborators || [];
  const computedOwner = isTripOwner(trip, authUser);
  const isOwner = isOwnerProp !== undefined ? isOwnerProp : computedOwner && !isViewerReadOnly;

  const pendingJoinRequests = allCollabs.filter(
    (c) => c.status === 'PENDING' && c.joinSource === 'JOIN_REQUEST'
  );
  const members = allCollabs.filter(
    (c) => c.status !== 'DECLINED' && !(c.status === 'PENDING' && c.joinSource === 'JOIN_REQUEST')
  );
  const packingList = trip.packingList || [];

  const assigneeEntries = useMemo(() => {
    const labelCounts = new Map<string, number>();
    const raw = members.map((m, idx) => {
      const baseLabel = m.fullName || m.email || `Squad Member ${idx + 1}`;
      labelCounts.set(baseLabel, (labelCounts.get(baseLabel) || 0) + 1);
      return {
        key: m.userId ? `uid-${m.userId}` : `name-${baseLabel}-${idx}`,
        label: baseLabel,
        email: m.email || '',
        userId: m.userId ? String(m.userId) : null,
      };
    });
    const list = raw.map((item) => {
      const isDuplicateName = (labelCounts.get(item.label) || 0) > 1;
      const shortEmail = item.email ? item.email.split('@')[0] : item.userId;
      return {
        key: item.key,
        label: item.label,
        displayLabel:
          isDuplicateName && shortEmail ? `${item.label} (${shortEmail})` : item.label,
        userId: item.userId,
        testId:
          isDuplicateName && item.userId
            ? `web-packing-assignee-uid-${item.userId}`
            : `web-packing-assignee-${item.label}`,
      };
    });
    list.push({
      key: '__ALL_SQUAD__',
      label: 'All Squad',
      displayLabel: isVi ? 'Cả nhóm' : 'All Squad',
      userId: null,
      testId: 'web-packing-assignee-All Squad',
    });
    return list;
  }, [members, isVi]);

  const toggleAssignee = (entryKey: string) => {
    setSelectedAssigneeKeys((prev) => {
      if (entryKey === '__ALL_SQUAD__') return ['__ALL_SQUAD__'];
      const withoutAll = prev.filter((k) => k !== '__ALL_SQUAD__');
      if (withoutAll.includes(entryKey)) return withoutAll.filter((k) => k !== entryKey);
      return [...withoutAll, entryKey];
    });
  };

  const shareLinkUrl =
    trip.inviteCode && typeof window !== 'undefined'
      ? `${window.location.origin}/join/${encodeURIComponent(trip.inviteCode)}`
      : trip.inviteCode
      ? `/join/${encodeURIComponent(trip.inviteCode)}`
      : '';

  const handleCopyCode = () => {
    if (!trip.inviteCode) return;
    navigator.clipboard?.writeText(trip.inviteCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyShareLink = () => {
    if (!shareLinkUrl) return;
    navigator.clipboard?.writeText(shareLinkUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviteFeedback(null);
    const res = await inviteCollaborator(trip.id, inviteEmail.trim(), 'USER');
    if (res.ok) {
      setInviteEmail('');
      setInviteFeedback(isVi ? 'Đã gửi lời mời!' : 'Invitation sent!');
    } else {
      setInviteFeedback(res.error || (isVi ? 'Không thể mời thành viên.' : 'Could not invite user.'));
    }
  };

  const handleAddPacking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packingName.trim()) return;
    const picked = assigneeEntries.filter((entry) => selectedAssigneeKeys.includes(entry.key));
    const chosen = picked.length > 0 ? picked.map((entry) => entry.label) : ['All Squad'];
    const assigneeIds = picked
      .filter((entry) => entry.key !== '__ALL_SQUAD__' && entry.userId)
      .map((entry) => String(entry.userId));
    const ok = await addPackingItem(trip.id, {
      name: packingName.trim(),
      category: packingCat,
      assignees: chosen,
      assignee: chosen.join(', '),
      ...(assigneeIds.length > 0 ? { assigneeIds } : {}),
    });
    if (ok) {
      setPackingName('');
      setSelectedAssigneeKeys([]);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Share Link, Owner Join Approval Queue & Squad Roster */}
      <div className="lg:col-span-6 space-y-5">
        {/* Owner Approval Queue for Join Requests (Share Link & Invite Code) */}
        {isOwner && pendingJoinRequests.length > 0 && (
          <div
            data-testid="web-owner-join-requests"
            className="nx-card p-5 space-y-3 border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20"
          >
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#0B7A75]" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B7A75]">
                {t('manage.pendingTitle')} ({pendingJoinRequests.length})
              </h3>
            </div>
            <p className="text-[11px] text-slate-500">
              {t('manage.pendingDesc')}
            </p>
            <div className="space-y-2">
              {pendingJoinRequests.map((req) => (
                <div
                  key={req.userId}
                  className="p-3 rounded-2xl bg-white dark:bg-[#1C1D21] border border-[#E3E6E0] dark:border-[#2A2D35] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">
                      {req.fullName || (isVi ? 'Du khách' : 'Traveler')}
                    </div>
                    <div className="text-[10px] font-semibold text-amber-600">
                      {isVi
                        ? 'Đã yêu cầu tham gia · Chờ phê duyệt'
                        : 'Requested to join · Pending approval'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid={`web-approve-join-${req.userId}`}
                      onClick={() => respondToInvite(trip.id, 'ACCEPTED', req.userId)}
                      className="h-8 px-3 rounded-lg bg-[#0B7A75] hover:bg-[#096460] text-white text-xs font-extrabold inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> {t('manage.approve')}
                    </button>
                    <button
                      type="button"
                      data-testid={`web-reject-join-${req.userId}`}
                      onClick={() => respondToInvite(trip.id, 'DECLINED', req.userId)}
                      className="h-8 px-2.5 rounded-lg bg-slate-200 dark:bg-[#2A2D35] text-xs font-bold inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> {t('manage.reject')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Clear Role Explanation for non-OWNER USER Collaborators */}
        {!isOwner && (
          <div
            data-testid="web-viewer-access-notice"
            className="nx-card p-4 border-sky-300/70 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 flex items-start gap-2.5 text-xs text-sky-900 dark:text-sky-200"
          >
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold">{t('manage.memberAccessTitle')}</div>
              <p className="mt-0.5 font-medium opacity-90">
                {t('manage.memberAccessDesc')}
              </p>
            </div>
          </div>
        )}

        {/* Invite Code, Share Link & Exact-Email Invite (OWNER ONLY) */}
        {isOwner && (
          <div className="nx-card p-5 space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#0B7A75]" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    {t('manage.inviteCodeLabel')}
                  </h3>
                </div>
                {trip.inviteCode && (
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-3 py-1 rounded-lg bg-[#F5F6F2] dark:bg-[#121316] border border-[#E3E6E0] dark:border-[#2A2D35] font-mono text-xs font-black text-[#0B7A75] inline-flex items-center gap-1.5"
                  >
                    <span>{trip.inviteCode}</span>
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>

              {shareLinkUrl && (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F5F6F2] dark:bg-[#121316] border border-[#E3E6E0] dark:border-[#2A2D35]">
                  <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-[#0B7A75] shrink-0" />
                    {shareLinkUrl}
                  </span>
                  <button
                    type="button"
                    data-testid="web-copy-share-link-btn"
                    onClick={handleCopyShareLink}
                    className="px-3 py-1 rounded-lg bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-[11px] font-extrabold shrink-0"
                  >
                    {copiedLink ? t('manage.copiedLink') : t('manage.shareLink')}
                  </button>
                </div>
              )}
            </div>

            {/* Privacy rule: exact email entry ONLY — ZERO autocomplete dropdown */}
            <form
              onSubmit={handleInviteSubmit}
              className="space-y-2.5 pt-2 border-t border-[#E3E6E0] dark:border-[#2A2D35]"
            >
              <label className="block text-xs font-extrabold flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#0B7A75]" /> {t('manage.inviteByEmail')}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  data-testid="web-invite-email-input"
                  autoComplete="off"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder={t('manage.inviteEmailPlaceholder')}
                  className="flex-1 h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-semibold"
                />
                <span className="h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold inline-flex items-center text-slate-600 dark:text-slate-300 shrink-0">
                  {t('wizard.roleUser')}
                </span>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-[#0B7A75] hover:bg-[#096460] text-white text-xs font-extrabold"
                >
                  {t('manage.inviteBtn')}
                </button>
              </div>
              {inviteFeedback && (
                <p className="text-[11px] font-bold text-[#0B7A75]">{inviteFeedback}</p>
              )}
            </form>
          </div>
        )}

        {/* Squad Roster */}
        <div className="nx-card p-5 space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#0B7A75]" /> {t('manage.squadMembers')} ({members.length})
          </h3>
          <div className="space-y-2.5">
            {members.map((m) => (
              <div
                key={m.userId}
                className="p-3 rounded-2xl bg-[#F5F6F2] dark:bg-[#121316] flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    setProfileTarget({
                      userId: m.userId,
                      seed: {
                        id: m.userId,
                        displayName: m.fullName || (isVi ? 'Du khách' : 'Traveler'),
                        avatarUrl: m.avatarUrl,
                      },
                    })
                  }
                  className="flex items-center gap-2.5 text-left min-w-0"
                >
                  {m.avatarUrl ? (
                    <img
                      src={m.avatarUrl}
                      alt={m.fullName || ''}
                      className="w-9 h-9 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: colorForUser(m.fullName || m.userId) }}
                      className="w-9 h-9 rounded-full text-white text-xs font-black flex items-center justify-center shrink-0"
                    >
                      {getInitials(m.fullName || 'U')}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">
                      {m.fullName || (isVi ? 'Thành viên nhóm' : 'Squad Member')}
                    </div>
                    <div className="text-[10px] font-bold text-slate-500">
                      {isVi
                        ? normalizeCollaboratorRole(m.role) === 'OWNER'
                          ? 'Trưởng nhóm'
                          : 'Thành viên'
                        : normalizeCollaboratorRole(m.role)}{' '}
                      ·{' '}
                      {isVi
                        ? m.status === 'ACCEPTED'
                          ? 'Đã tham gia'
                          : m.status === 'PENDING'
                          ? 'Đang chờ'
                          : m.status
                        : m.status}
                    </div>
                  </div>
                </button>

                {isOwner && normalizeCollaboratorRole(m.role) !== 'OWNER' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-[#2A2D35] text-[10px] font-extrabold text-slate-700 dark:text-slate-200">
                      {isVi ? 'Thành viên' : 'USER'}
                    </span>
                    <button
                      type="button"
                      data-testid={`web-kick-member-${m.userId}`}
                      aria-label={
                        isVi
                          ? `Mời ${m.fullName || 'thành viên'} rời nhóm`
                          : `Kick ${m.fullName || 'member'}`
                      }
                      onClick={() => removeCollaborator(trip.id, m.userId)}
                      className="h-8 px-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 text-red-600 dark:text-red-400 text-[11px] font-extrabold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> {t('manage.kick')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        {/* Trip Actions: Delete Plan (Owner) or Leave Trip (Invited Member/Viewer) */}
        <div className="nx-card p-5 space-y-3 border-red-200/70 dark:border-red-900/50">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            {t('manage.tripManagement')}
          </h3>
          {isOwner ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('manage.deleteMemberDesc')}
              </p>
              <button
                type="button"
                data-testid="web-manage-delete-trip-btn"
                onClick={() => setConfirmDeleteOpen(true)}
                className="h-9 px-4 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 transition"
              >
                <Trash2 className="w-3.5 h-3.5" /> {t('manage.deletePlan')}
              </button>
            </div>
          ) : authUser?.id ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('manage.leaveTripDesc')}
              </p>
              <button
                type="button"
                data-testid="web-leave-trip-btn"
                onClick={async () => {
                  const ok = await removeCollaborator(trip.id, authUser.id);
                  if (ok) onTripDeletedOrLeft?.();
                }}
                className="h-9 px-4 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 transition"
              >
                <LogOut className="w-3.5 h-3.5" /> {t('manage.leaveTrip')}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Right: Real DB Collaborative Packing Checklist with Multi-Assignee Selection */}
      <div className="lg:col-span-6 nx-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <PackageCheck className="w-4 h-4 text-[#0B7A75]" /> {t('manage.packingChecklist')} (
            {packingList.filter((p) => p.packed).length}/{packingList.length})
          </h3>
        </div>

        {isOwner && (
          <form onSubmit={handleAddPacking} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                data-testid="web-add-packing-input"
                value={packingName}
                onChange={(e) => setPackingName(e.target.value)}
                placeholder={t('manage.packingPlaceholder')}
                className="flex-1 h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-semibold"
              />
              <select
                value={packingCat}
                onChange={(e) => setPackingCat(e.target.value)}
                className="h-10 px-2.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-bold"
              >
                <option value="Essentials">{isVi ? 'Thiết yếu' : 'Essentials'}</option>
                <option value="Tech">{isVi ? 'Công nghệ' : 'Tech'}</option>
                <option value="Clothing">{isVi ? 'Trang phục' : 'Clothing'}</option>
                <option value="Health">{isVi ? 'Y tế' : 'Health'}</option>
              </select>
              <button
                type="submit"
                className="h-10 px-3.5 rounded-xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-xs font-extrabold inline-flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> {t('manage.add')}
              </button>
            </div>

            {/* Multi-Assignee Member Selector (pick 1, 2 of 3, or All Squad) */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-500">
                {t('manage.assignTo')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {assigneeEntries.map((entry) => {
                  const selected = selectedAssigneeKeys.includes(entry.key);
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      data-testid={entry.testId}
                      onClick={() => toggleAssignee(entry.key)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border transition ${
                        selected
                          ? 'bg-[#0E1B2C] text-white border-[#0E1B2C] dark:bg-white dark:text-[#0E1B2C]'
                          : 'bg-[#F5F6F2] dark:bg-[#121316] border-[#E3E6E0] dark:border-[#2A2D35] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {selected ? `✓ ${entry.displayLabel}` : entry.displayLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </form>
        )}

        {packingList.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            {t('manage.emptyPacking')}
          </p>
        ) : (
          <div className="space-y-2">
            {packingList.map((item) => {
              const rawAssigneeLabel =
                Array.isArray(item.assignees) && item.assignees.length > 0
                  ? item.assignees.join(', ')
                  : item.assignee || item.assignedTo || '';
              const assigneeLabel = isVi
                ? rawAssigneeLabel.replace(/\bAll Squad\b/g, 'Cả nhóm')
                : rawAssigneeLabel;
              const packingCatLabel = isVi
                ? item.category === 'Essentials'
                  ? 'Thiết yếu'
                  : item.category === 'Tech'
                  ? 'Công nghệ'
                  : item.category === 'Clothing'
                  ? 'Trang phục'
                  : item.category === 'Health'
                  ? 'Y tế'
                  : item.category
                : item.category;
              const canToggleItem = isOwner || isPackingAssignedToUser(item, authUser, trip);
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] flex items-center justify-between gap-2"
                >
                  <label
                    className={`flex items-center gap-2.5 text-xs font-bold flex-1 min-w-0 ${
                      canToggleItem ? 'cursor-pointer' : 'cursor-not-allowed opacity-75'
                    }`}
                    title={!canToggleItem ? t('manage.assignedOnlyHint') : undefined}
                  >
                    <input
                      type="checkbox"
                      data-testid={`web-packing-checkbox-${item.id}`}
                      disabled={!canToggleItem}
                      checked={Boolean(item.packed)}
                      onChange={() => {
                        if (canToggleItem) togglePackingItem(trip.id, item.id, !item.packed);
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <span className={item.packed ? 'line-through text-slate-400' : ''}>
                        {item.name}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                        {item.category && (
                          <span className="px-2 py-0.5 rounded-md bg-[#F5F6F2] dark:bg-[#121316] text-[10px] font-bold text-slate-500">
                            {packingCatLabel}
                          </span>
                        )}
                        {assigneeLabel && (
                          <span className="text-[10px] font-bold text-[#0B7A75]">
                            {assigneeLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  </label>
                  {isOwner && (
                    <button
                      type="button"
                      aria-label={isVi ? 'Xóa vật dụng' : 'Delete packing item'}
                      onClick={() => deletePackingItem(trip.id, item.id)}
                      className="w-7 h-7 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setConfirmDeleteOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm nx-card p-5 space-y-4"
          >
            <h3 className="text-base font-extrabold">{t('manage.deleteConfirmPrefix')} &ldquo;{trip.title}&rdquo;?</h3>
            <p className="text-xs text-slate-500">
              {t('manage.deleteConfirmDesc')}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-3.5 h-9 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs font-bold"
              >
                {t('manage.cancel')}
              </button>
              <button
                type="button"
                data-testid="web-manage-confirm-delete-btn"
                onClick={async () => {
                  setConfirmDeleteOpen(false);
                  const ok = await deleteTrip(trip.id);
                  if (ok) onTripDeletedOrLeft?.();
                }}
                className="px-4 h-9 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-extrabold"
              >
                {t('manage.deletePlan')}
              </button>
            </div>
          </div>
        </div>
      )}

      <TravelerProfileModal
        visible={Boolean(profileTarget)}
        userId={profileTarget?.userId}
        initialProfile={profileTarget?.seed}
        onClose={() => setProfileTarget(null)}
      />
    </div>
  );
}
