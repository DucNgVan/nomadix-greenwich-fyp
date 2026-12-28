import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '../../stores/auth.store';
import { useItineraryStore } from '../../stores/itinerary.store';
import { useT } from '../../stores/language.store';

export const PENDING_JOIN_CODE_KEY = 'nomadix_pending_join_code';

export default function JoinTripPage() {
  const { language } = useT();
  const isVi = language === 'vi';
  const { inviteCode } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isGuest } = useAuthStore();
  const joinByInviteCode = useItineraryStore((s) => s.joinByInviteCode);

  const [status, setStatus] = useState<'loading' | 'pending' | 'joined' | 'error'>('loading');
  const [tripTitle, setTripTitle] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const cleanCode = String(inviteCode || '').trim();
    if (!cleanCode) {
      setStatus('error');
      setErrorMessage(
        isVi ? 'Liên kết mời không hợp lệ hoặc bị thiếu.' : 'Invalid or missing invite link.'
      );
      return;
    }

    if (!isAuthenticated || isGuest) {
      try {
        localStorage.setItem(PENDING_JOIN_CODE_KEY, cleanCode);
      } catch {
        // ignore
      }
      navigate('/login', { replace: true });
      return;
    }

    let active = true;
    (async () => {
      try {
        localStorage.removeItem(PENDING_JOIN_CODE_KEY);
      } catch {
        // ignore
      }
      const res = await joinByInviteCode(cleanCode);
      if (!active) return;
      if (!res) {
        setStatus('error');
        setErrorMessage(
          isVi
            ? 'Mã mời không hợp lệ hoặc đã hết hạn. Vui lòng hỏi trưởng nhóm để lấy liên kết mới.'
            : 'Invalid or expired invite code. Please ask the trip owner for a new link.'
        );
        return;
      }
      setTripTitle(res.itinerary?.title || (isVi ? 'Chuyến đi nhóm' : 'Squad Trip'));
      if (res.pendingApproval) {
        setStatus('pending');
      } else {
        setStatus('joined');
        if (res.itinerary?.id) {
          window.setTimeout(() => {
            if (active) navigate(`/plan/${encodeURIComponent(res.itinerary.id)}`, { replace: true });
          }, 800);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [inviteCode, isAuthenticated, isGuest, joinByInviteCode, navigate, isVi]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md nx-card p-7 text-center space-y-4">
        {status === 'loading' && (
          <>
            <Clock className="w-10 h-10 text-[#0B7A75] mx-auto animate-pulse" />
            <h1 className="text-xl font-extrabold">
              {isVi ? 'Đang gửi yêu cầu tham gia...' : 'Sending Join Request...'}
            </h1>
            <p className="text-xs text-slate-500">
              {isVi ? 'Đang xác thực mã mời' : 'Validating invite code'}{' '}
              <span className="font-mono font-bold">{inviteCode}</span>
            </p>
          </>
        )}

        {status === 'pending' && (
          <>
            <Clock className="w-12 h-12 text-amber-500 mx-auto" />
            <h1 className="text-xl font-extrabold">
              {isVi ? 'Đang chờ trưởng nhóm phê duyệt' : 'Waiting for Owner Approval'}
            </h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              {isVi ? (
                <>
                  Yêu cầu tham gia{' '}
                  <strong className="text-[#0E1B2C] dark:text-white">{tripTitle}</strong> đã được
                  gửi. Để bảo mật, trưởng nhóm cần phê duyệt trước khi bạn có thể xem lịch trình.
                </>
              ) : (
                <>
                  Your request to join{' '}
                  <strong className="text-[#0E1B2C] dark:text-white">{tripTitle}</strong> has been
                  sent. For privacy, the trip owner must approve your request before you can view
                  the itinerary.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => navigate('/plan')}
              className="w-full h-11 rounded-xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />{' '}
              {isVi ? 'Quay lại Lịch trình của tôi' : 'Back to My Plans'}
            </button>
          </>
        )}

        {status === 'joined' && (
          <>
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h1 className="text-xl font-extrabold">
              {isVi ? `Chào mừng đến với ${tripTitle}!` : `Welcome to ${tripTitle}!`}
            </h1>
            <p className="text-xs text-slate-500">
              {isVi ? 'Đang mở lịch trình nhóm của bạn...' : 'Opening your squad itinerary...'}
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
            <h1 className="text-xl font-extrabold">
              {isVi ? 'Không thể tham gia chuyến đi' : 'Could Not Join Trip'}
            </h1>
            <p className="text-xs text-slate-500">{errorMessage}</p>
            <button
              type="button"
              onClick={() => navigate('/plan')}
              className="w-full h-11 rounded-xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-xs font-extrabold"
            >
              {isVi ? 'Quay lại Lịch trình của tôi' : 'Back to My Plans'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
