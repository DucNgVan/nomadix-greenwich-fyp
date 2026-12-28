import { create } from 'zustand';
import apiClient from '../api/client';
import { registerSessionReset } from './auth.store';
import { useLanguageStore } from './language.store';

export interface KbArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  steps?: string[];
}

export interface SupportMessage {
  id: string;
  sender?: 'USER' | 'AGENT' | 'SYSTEM' | 'ADMIN';
  senderRole?: string;
  senderName?: string;
  text?: string;
  message?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber?: string;
  subject: string;
  category: string;
  priority?: string;
  status: string;
  bookingRef?: string | null;
  bookingSummary?: string | null;
  refundAmount?: number;
  refundStatus?: string;
  assignedAgent?: string | null;
  messages: SupportMessage[];
  createdAt: string;
  updatedAt?: string;
}

export interface AiChatEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  guides?: { id: string; title: string }[];
  deflected?: boolean;
}

const KB_CATEGORY_LABELS: Record<string, { en: string; vi: string }> = {
  BOOKING: { en: 'Flights & Hotels', vi: 'Chuyến bay & Khách sạn' },
  PLANNER: { en: 'AI Trip Planner', vi: 'AI Lập lịch trình' },
  SQUAD: { en: 'Squad & Roles', vi: 'Nhóm & Phân quyền' },
  EXPENSES: { en: 'Bill Splitting', vi: 'Chia hóa đơn' },
  PRIVACY_EXPLORE: { en: 'Memories & Explore', vi: 'Kỷ niệm & Khám phá' },
  GAMIFICATION: { en: 'Levels & Badges', vi: 'Cấp độ & Huy hiệu' },
  ACCOUNT: { en: 'Account & Alerts', vi: 'Tài khoản & Thông báo' },
};

const OFFLINE_KB_DATA: Array<{
  id: string;
  categoryCode: string;
  categoryEn: string;
  categoryVi: string;
  titleEn: string;
  titleVi: string;
  summaryEn: string;
  summaryVi: string;
}> = [
  {
    id: 'kb-flight-change-refund',
    categoryCode: 'BOOKING',
    categoryEn: 'Flights & Hotels',
    categoryVi: 'Chuyến bay & Khách sạn',
    titleEn: 'How do I change or refund my flight ticket?',
    titleVi: 'Làm thế nào để đổi hoặc hoàn vé máy bay?',
    summaryEn: 'Self-service fare-rule lookup, schedule changes, and airline cancellation refunds via My Tickets.',
    summaryVi: 'Tự tra cứu điều kiện giá vé, đổi giờ bay hoặc yêu cầu hoàn tiền trực tiếp trong mục Vé của tôi.',
  },
  {
    id: 'kb-flight-booking-pnr',
    categoryCode: 'BOOKING',
    categoryEn: 'Flights & Hotels',
    categoryVi: 'Chuyến bay & Khách sạn',
    titleEn: 'How to search flights, pick seats & view your Boarding Pass',
    titleVi: 'Cách tìm chuyến bay, chọn ghế và xem thẻ lên tàu bay',
    summaryEn: 'Search live Vietnam & international routes, choose seats/ancillaries, and open your digital boarding pass.',
    summaryVi: 'Tìm đường bay nội địa và quốc tế, chọn ghế ngồi, hành lý ký gửi và mở thẻ lên tàu bay điện tử.',
  },
  {
    id: 'kb-hotel-cancel-policy',
    categoryCode: 'BOOKING',
    categoryEn: 'Flights & Hotels',
    categoryVi: 'Chuyến bay & Khách sạn',
    titleEn: 'Can I cancel my hotel reservation or modify check-in dates?',
    titleVi: 'Tôi có thể hủy đặt phòng khách sạn hoặc đổi ngày nhận phòng không?',
    summaryEn: 'Free cancellation windows, voucher lookup, and check-in instructions under My Bookings.',
    summaryVi: 'Thời hạn hủy phòng miễn phí, tra cứu phiếu nhận phòng và hướng dẫn nhận phòng trong Đặt phòng của tôi.',
  },
  {
    id: 'kb-ai-multi-agent-planner',
    categoryCode: 'PLANNER',
    categoryEn: 'AI Trip Planner',
    categoryVi: 'AI Lập lịch trình',
    titleEn: 'How does the 5-Agent AI Trip Planner work?',
    titleVi: 'AI Lập lịch trình 5 Tác tử hoạt động như thế nào?',
    summaryEn: 'Scout, Weather, Budget, Synthesizer & Critic agents build balanced, rain-aware, closed-loop itineraries.',
    summaryVi: 'Các tác tử Khám phá, Thời tiết, Ngân sách, Tổng hợp và Kiểm định cùng tạo lịch trình khép kín, cân đối và tránh mưa.',
  },
  {
    id: 'kb-direct-stop-edit',
    categoryCode: 'PLANNER',
    categoryEn: 'AI Trip Planner',
    categoryVi: 'AI Lập lịch trình',
    titleEn: 'How to swap, move, add, or optimize stops directly in your Plan',
    titleVi: 'Cách đổi, chuyển ngày, thêm hoặc tối ưu điểm dừng ngay trong lịch trình',
    summaryEn: 'Use Cross-Day Swap, Move & Drop, Swap with New Place, and 1-tap Undo without regenerating the whole trip.',
    summaryVi: 'Hỗ trợ hoán đổi liên ngày, chuyển sang ngày khác, thay điểm mới và hoàn tác 1 chạm mà không cần tạo lại cả chuyến đi.',
  },
  {
    id: 'kb-plan-active-history-rename',
    categoryCode: 'PLANNER',
    categoryEn: 'AI Trip Planner',
    categoryVi: 'AI Lập lịch trình',
    titleEn: 'How to rename, delete, or view Completed plans in History',
    titleVi: 'Cách đổi tên, xóa hoặc xem các chuyến đi đã hoàn thành trong Lịch sử',
    summaryEn: 'Manage Active vs History tabs, edit custom trip names, and remove unwanted itineraries.',
    summaryVi: 'Quản lý mục Đang diễn ra và Lịch sử, chỉnh sửa tên chuyến đi hoặc xóa lịch trình không còn sử dụng.',
  },
  {
    id: 'kb-squad-invite-join',
    categoryCode: 'SQUAD',
    categoryEn: 'Squad & Roles',
    categoryVi: 'Nhóm & Phân quyền',
    titleEn: 'How to invite friends to a Plan or join using an Invite Code',
    titleVi: 'Cách mời bạn bè vào lịch trình hoặc tham gia bằng mã mời',
    summaryEn: 'Invite registered Nomadix travelers by email or share your trip link/code (nomadix.app/join/...).',
    summaryVi: 'Mời thành viên đã đăng ký qua email hoặc chia sẻ liên kết/mã tham gia chuyến đi.',
  },
  {
    id: 'kb-squad-roles',
    categoryCode: 'SQUAD',
    categoryEn: 'Squad & Roles',
    categoryVi: 'Nhóm & Phân quyền',
    titleEn: 'Squad Roles: OWNER, EDITOR & VIEWER Permissions',
    titleVi: 'Phân quyền trong nhóm: Trưởng nhóm và Thành viên',
    summaryEn: 'Exact permission breakdown for Owners, Editors, and read-only Viewers.',
    summaryVi: 'Chi tiết quyền hạn của Trưởng nhóm và Thành viên tham gia chuyến đi.',
  },
  {
    id: 'kb-squad-chat-packing-realtime',
    categoryCode: 'SQUAD',
    categoryEn: 'Squad & Roles',
    categoryVi: 'Nhóm & Phân quyền',
    titleEn: 'Private Squad Chat, Shared Packing Checklist & Real-Time Sync',
    titleVi: 'Trò chuyện nhóm riêng tư, Danh sách hành lý chung và Đồng bộ tức thì',
    summaryEn: 'Everything syncs instantaneously across all squad devices via WebSockets (Socket.IO).',
    summaryVi: 'Mọi tin nhắn, ảnh check-in, chi phí và hành lý được đồng bộ trực tiếp giữa các thiết bị trong nhóm.',
  },
  {
    id: 'kb-expense-split-algorithm',
    categoryCode: 'EXPENSES',
    categoryEn: 'Bill Splitting',
    categoryVi: 'Chia hóa đơn',
    titleEn: 'How does the Squad expense splitting & Greedy debt settlement work?',
    titleVi: 'Tính năng chia tiền nhóm và tối giản công nợ hoạt động như thế nào?',
    summaryEn: 'Split bills Equally, By Amount, or By Items (with tax/tip) and condense group debts to minimal transfers.',
    summaryVi: 'Hỗ trợ chia đều, chia theo số tiền hoặc theo từng món (kèm thuế/phí) và rút gọn số lần chuyển khoản.',
  },
  {
    id: 'kb-payment-security',
    categoryCode: 'EXPENSES',
    categoryEn: 'Bill Splitting',
    categoryVi: 'Chia hóa đơn',
    titleEn: 'Is my payment card information secure on Nomadix?',
    titleVi: 'Thông tin thẻ thanh toán của tôi trên Nomadix có an toàn không?',
    summaryEn: 'PCI-DSS Level 1 tokenization, zero CVV storage, and strict validation on card checkout.',
    summaryVi: 'Mã hóa chuẩn PCI-DSS cấp độ 1, tuyệt đối không lưu mã bảo mật CVV trên máy chủ.',
  },
  {
    id: 'kb-stop-memories-photos',
    categoryCode: 'PRIVACY_EXPLORE',
    categoryEn: 'Memories & Explore',
    categoryVi: 'Kỷ niệm & Khám phá',
    titleEn: 'How to attach real check-in photos to stops in your Plan',
    titleVi: 'Cách thêm ảnh check-in thực tế vào các điểm dừng trong lịch trình',
    summaryEn: 'Tap any stop card, use the unified Add Photo popup (Camera or Library), and upload securely to Cloudflare R2.',
    summaryVi: 'Chạm vào thẻ điểm dừng, chọn chụp từ máy ảnh hoặc thư viện ảnh để lưu trữ an toàn trên đám mây Cloudflare R2.',
  },
  {
    id: 'kb-privacy-consent-revoke',
    categoryCode: 'PRIVACY_EXPLORE',
    categoryEn: 'Memories & Explore',
    categoryVi: 'Kỷ niệm & Khám phá',
    titleEn: 'Privacy-First Publishing: 3 Consent Levels & 1-Tap Instant Revoke',
    titleVi: 'Chia sẻ ưu tiên quyền riêng tư: 3 mức đồng ý & Thu hồi 1 chạm',
    summaryEn: 'Every trip is Private by Default; share Route Only or Selected Photos, and revoke back to Private anytime.',
    summaryVi: 'Mọi chuyến đi mặc định Riêng tư; bạn chọn chỉ chia sẻ Tuyến đường hoặc Ảnh đã chọn và có thể thu hồi tức thì.',
  },
  {
    id: 'kb-explore-fork-remix',
    categoryCode: 'PRIVACY_EXPLORE',
    categoryEn: 'Memories & Explore',
    categoryVi: 'Kỷ niệm & Khám phá',
    titleEn: 'How to Explore real trips & 1-Tap Fork & Remix with AI',
    titleVi: 'Cách khám phá lịch trình thực tế & Sao chép bằng AI chỉ với 1 chạm',
    summaryEn: 'Browse verified traveler trips, filter by city/pace, save favorites, and clone into your own Private Plan.',
    summaryVi: 'Duyệt các hành trình đã xác thực từ cộng đồng, lọc theo thành phố/nhịp độ, lưu yêu thích và sao chép thành chuyến đi riêng.',
  },
  {
    id: 'kb-report-fake-content',
    categoryCode: 'PRIVACY_EXPLORE',
    categoryEn: 'Memories & Explore',
    categoryVi: 'Kỷ niệm & Khám phá',
    titleEn: 'How to report fake locations, scams, or offensive photos on Explore',
    titleVi: 'Cách báo cáo địa điểm giả, lừa đảo hoặc ảnh không phù hợp trên Khám phá',
    summaryEn: 'Tap the 3-dots (⋯) menu on any public Explore card to file a moderation report & tracked safety ticket.',
    summaryVi: 'Chạm biểu tượng 3 chấm (⋯) trên thẻ bài đăng công khai để gửi báo cáo kiểm duyệt và theo dõi kết quả xử lý.',
  },
  {
    id: 'kb-xp-levels-frames',
    categoryCode: 'GAMIFICATION',
    categoryEn: 'Levels & Badges',
    categoryVi: 'Cấp độ & Huy hiệu',
    titleEn: 'How Explorer XP, Levels (Lv.1–Lv.5) & Avatar Frames work',
    titleVi: 'Điểm kinh nghiệm (XP), Cấp độ (Lv.1–Lv.5) và Khung ảnh đại diện hoạt động ra sao?',
    summaryEn: 'Earn real XP from trips & verified sharing to unlock prestige avatar rings and Level Milestone cards.',
    summaryVi: 'Tích lũy điểm XP từ chuyến đi thực tế và chia sẻ lịch trình để mở khóa khung viền cấp độ và cột mốc danh hiệu.',
  },
  {
    id: 'kb-city-stamps-public-profile',
    categoryCode: 'GAMIFICATION',
    categoryEn: 'Levels & Badges',
    categoryVi: 'Cấp độ & Huy hiệu',
    titleEn: 'Verified City Stamps & Viewing Public Traveler Profiles (No Email Shared)',
    titleVi: 'Dấu ấn thành phố xác thực & Xem hồ sơ du khách công khai (Bảo mật email)',
    summaryEn: 'Unlock City Stamps with real stop photos and tap any traveler avatar to view their public achievements.',
    summaryVi: 'Mở khóa huy hiệu thành phố bằng ảnh check-in thực tế và chạm vào ảnh đại diện để xem thành tựu công khai mà không lộ email.',
  },
  {
    id: 'kb-forgot-password-otp',
    categoryCode: 'ACCOUNT',
    categoryEn: 'Account & Alerts',
    categoryVi: 'Tài khoản & Thông báo',
    titleEn: 'How to reset your password using Phone Number OTP (+84)',
    titleVi: 'Cách đặt lại mật khẩu bằng mã OTP qua số điện thoại (+84)',
    summaryEn: 'Recover your account via country-code phone lookup, 6-digit OTP verification, and session revocation.',
    summaryVi: 'Khôi phục tài khoản qua mã quốc gia, xác thực mã OTP 6 chữ số và tự động đăng xuất các phiên cũ.',
  },
  {
    id: 'kb-notifications-alerts',
    categoryCode: 'ACCOUNT',
    categoryEn: 'Account & Alerts',
    categoryVi: 'Tài khoản & Thông báo',
    titleEn: 'How Real-Time Notifications work (Chat, Flights, Hotels, Plans & Support)',
    titleVi: 'Hệ thống thông báo thời gian thực hoạt động như thế nào?',
    summaryEn: 'Instant floating alerts + persistent Notification Center for every important event.',
    summaryVi: 'Biểu ngữ nổi tức thì kèm hộp thư Chuông lưu trữ đầy đủ thông báo tin nhắn, đặt vé, lịch trình và hỗ trợ.',
  },
  {
    id: 'kb-currency-weather',
    categoryCode: 'ACCOUNT',
    categoryEn: 'Account & Alerts',
    categoryVi: 'Tài khoản & Thông báo',
    titleEn: 'Using Live Currency Converter & Destination Weather Forecast',
    titleVi: 'Sử dụng quy đổi tiền tệ trực tiếp & Dự báo thời tiết điểm đến',
    summaryEn: 'Real-time VND/USD/EUR/JPY rates and Open-Meteo destination forecasts.',
    summaryVi: 'Tỷ giá quy đổi nhiều loại tiền tệ theo thời gian thực và dự báo thời tiết điểm đến tích hợp trong AI Lập lịch trình.',
  },
  {
    id: 'kb-trust-safety-sanctions',
    categoryCode: 'ACCOUNT',
    categoryEn: 'Account & Alerts',
    categoryVi: 'Tài khoản & Thông báo',
    titleEn: 'Trust & Safety Guidelines and Account Restrictions (SOCIAL_BAN vs ACCOUNT_BAN)',
    titleVi: 'Quy tắc an toàn cộng đồng & Phân cấp hạn chế tài khoản',
    summaryEn: 'How tiered moderation protects paid bookings while enforcing community safety.',
    summaryVi: 'Cơ chế kiểm duyệt phân tầng giúp bảo vệ toàn vẹn vé và đặt phòng đã thanh toán của bạn.',
  },
];

export function getOfflineKbFallback(lang: 'en' | 'vi' = 'en'): KbArticle[] {
  const isVi = lang === 'vi';
  return OFFLINE_KB_DATA.map((item) => ({
    id: item.id,
    category: isVi ? item.categoryVi : item.categoryEn,
    title: isVi ? item.titleVi : item.titleEn,
    summary: isVi ? item.summaryVi : item.summaryEn,
  }));
}

export function localizeKbArticle(article: KbArticle, lang: 'en' | 'vi' = 'en'): KbArticle {
  const rawCat = String(article.category || '').trim();
  const catCode = rawCat.toUpperCase();
  const mappedCat = KB_CATEGORY_LABELS[catCode];
  const match = OFFLINE_KB_DATA.find((x) => x.id === article.id || x.titleEn === article.title);

  if (lang !== 'vi') {
    return {
      ...article,
      category: mappedCat ? mappedCat.en : article.category,
    };
  }

  return {
    ...article,
    category: match ? match.categoryVi : mappedCat ? mappedCat.vi : article.category,
    title: match ? match.titleVi : article.title,
    summary: match ? match.summaryVi : article.summary,
  };
}

interface SupportState {
  kbArticles: KbArticle[];
  tickets: SupportTicket[];
  aiHistory: AiChatEntry[];
  isLoading: boolean;
  isAskingAi: boolean;
  error: string | null;
  fetchKb: () => Promise<KbArticle[]>;
  fetchTickets: () => Promise<SupportTicket[]>;
  syncTicketDetails: (ticketId: string) => Promise<SupportTicket | null>;
  askAiSupport: (question: string) => Promise<{ answer: string; guides?: { id: string; title: string }[] } | null>;
  markAiDeflected: (entryId: string, question?: string) => Promise<boolean>;
  createTicket: (payload: {
    subject: string;
    category: string;
    message: string;
    bookingRef?: string;
    bookingSummary?: string;
    refundAmount?: number;
    priority?: string;
  }) => Promise<{ ok: boolean; error?: string; ticket?: SupportTicket }>;
  sendTicketReply: (ticketId: string, text: string) => Promise<boolean>;
  appendRealtimeTicketReply: (
    ticketId: string,
    msg: SupportMessage,
    meta?: { ticketStatus?: string | null; assignedAgent?: string | null; refundStatus?: string | null }
  ) => void;
  upsertRealtimeTicket: (ticket: Partial<SupportTicket> & { id: string }) => void;
  resetSupport: () => void;
}

export const useSupportStore = create<SupportState>((set, get) => ({
  kbArticles: getOfflineKbFallback(useLanguageStore.getState().language),
  tickets: [],
  aiHistory: [],
  isLoading: false,
  isAskingAi: false,
  error: null,

  resetSupport: () =>
    set({
      kbArticles: getOfflineKbFallback(useLanguageStore.getState().language),
      tickets: [],
      aiHistory: [],
      isLoading: false,
      isAskingAi: false,
      error: null,
    }),

  fetchKb: async () => {
    const lang = useLanguageStore.getState().language;
    try {
      const res = (await apiClient.get(`/support/kb?language=${lang}`)) as
        | { articles?: KbArticle[] }
        | KbArticle[];
      const list = Array.isArray(res) ? res : Array.isArray(res?.articles) ? res.articles : [];
      if (list.length > 0) {
        const localized = list.map((a) => localizeKbArticle(a, lang));
        set({ kbArticles: localized });
        return localized;
      }
      const fallback = getOfflineKbFallback(lang);
      set({ kbArticles: fallback });
      return fallback;
    } catch {
      const fallback = getOfflineKbFallback(lang);
      set({ kbArticles: fallback });
      return fallback;
    }
  },

  fetchTickets: async () => {
    set({ isLoading: true });
    try {
      const res = (await apiClient.get('/support/tickets/my')) as
        | { tickets?: SupportTicket[] }
        | SupportTicket[];
      const list = Array.isArray(res) ? res : Array.isArray(res?.tickets) ? res.tickets : [];
      set({ tickets: list, isLoading: false });
      return list;
    } catch {
      set({ isLoading: false });
      return get().tickets;
    }
  },

  syncTicketDetails: async (ticketId) => {
    if (!ticketId) return null;
    try {
      const detail = (await apiClient.get(
        `/support/tickets/${encodeURIComponent(ticketId)}`
      )) as SupportTicket;
      if (detail?.id) {
        set((s) => {
          const exists = s.tickets.some((t) => t.id === detail.id);
          return {
            tickets: exists
              ? s.tickets.map((t) => (t.id === detail.id ? { ...t, ...detail } : t))
              : [detail, ...s.tickets],
          };
        });
        return detail;
      }
      return null;
    } catch {
      return get().tickets.find((t) => t.id === ticketId) || null;
    }
  },

  askAiSupport: async (question) => {
    const q = question.trim();
    if (!q) return null;
    const userMsg: AiChatEntry = { id: `u-${Date.now()}`, role: 'user', text: q };
    set((s) => ({ aiHistory: [...s.aiHistory, userMsg], isAskingAi: true }));

    const lang = useLanguageStore.getState().language;
    const isVi = lang === 'vi';
    try {
      const res = (await apiClient.post('/support/ai-chat', { message: q, language: lang })) as {
        answer?: string;
        reply?: string;
        guides?: { id: string; title: string }[];
      };
      const answer =
        res?.answer ||
        res?.reply ||
        (isVi
          ? 'Vui lòng kiểm tra các hướng dẫn trong Kho kiến thức phía trên.'
          : 'Please check our Knowledge Base guides above.');
      const guides = Array.isArray(res?.guides) ? res.guides : [];
      set((s) => ({
        isAskingAi: false,
        aiHistory: [
          ...s.aiHistory,
          { id: `ai-${Date.now()}`, role: 'assistant', text: answer, guides },
        ],
      }));
      return { answer, guides };
    } catch {
      const fallback = isVi
        ? 'Trợ lý Hỗ trợ AI đã đối chiếu câu hỏi ngoại tuyến. Hãy xem Kho kiến thức hoặc mở Phiếu hỗ trợ trực tuyến nếu bạn vẫn cần trợ giúp.'
        : 'Our AI Support assistant matched your query offline. Check the Knowledge Base or open a Live Ticket if you still need help.';
      set((s) => ({
        isAskingAi: false,
        aiHistory: [...s.aiHistory, { id: `ai-${Date.now()}`, role: 'assistant', text: fallback }],
      }));
      return { answer: fallback, guides: [] };
    }
  },

  markAiDeflected: async (entryId, question = '') => {
    set((s) => ({
      aiHistory: s.aiHistory.map((e) => (e.id === entryId ? { ...e, deflected: true } : e)),
    }));
    try {
      await apiClient.post('/support/triage/deflected', { question });
      return true;
    } catch {
      return false;
    }
  },

  createTicket: async (payload) => {
    set({ error: null });
    try {
      const res = (await apiClient.post('/support/tickets', payload)) as {
        ticket?: SupportTicket;
      };
      const ticket = res?.ticket || (res as unknown as SupportTicket);
      if (ticket?.id) {
        set((s) => ({ tickets: [ticket, ...s.tickets] }));
      }
      return { ok: true, ticket };
    } catch (err: unknown) {
      const isVi = useLanguageStore.getState().language === 'vi';
      const msg =
        (err as Error)?.message ||
        (isVi ? 'Không thể tạo phiếu hỗ trợ.' : 'Could not create support ticket.');
      set({ error: msg });
      return { ok: false, error: msg };
    }
  },

  sendTicketReply: async (ticketId, text) => {
    try {
      await apiClient.post(`/support/tickets/${encodeURIComponent(ticketId)}/messages`, {
        message: text,
      });
      set((s) => ({
        tickets: s.tickets.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                messages: [
                  ...(t.messages || []),
                  {
                    id: `m-${Date.now()}`,
                    sender: 'USER',
                    senderRole: 'USER',
                    text,
                    message: text,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : t
        ),
      }));
      return true;
    } catch {
      return false;
    }
  },

  appendRealtimeTicketReply: (ticketId, msg, meta) => {
    set((s) => ({
      tickets: s.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              ...(meta?.ticketStatus ? { status: meta.ticketStatus } : {}),
              ...(meta?.assignedAgent !== undefined && meta?.assignedAgent !== null
                ? { assignedAgent: meta.assignedAgent }
                : {}),
              ...(meta?.refundStatus ? { refundStatus: meta.refundStatus } : {}),
              messages: (t.messages || []).some((m) => m.id === msg.id)
                ? t.messages
                : [...(t.messages || []), msg],
            }
          : t
      ),
    }));
  },

  upsertRealtimeTicket: (ticket) => {
    if (!ticket?.id) return;
    set((s) => {
      const exists = s.tickets.some((t) => t.id === ticket.id);
      if (exists) {
        return {
          tickets: s.tickets.map((t) =>
            t.id === ticket.id
              ? {
                  ...t,
                  ...ticket,
                  messages: Array.isArray(ticket.messages) && ticket.messages.length > 0
                    ? ticket.messages
                    : t.messages,
                }
              : t
          ),
        };
      }
      return {
        tickets: [
          {
            subject: 'Support Ticket',
            category: 'GENERAL',
            status: 'OPEN',
            messages: [],
            createdAt: new Date().toISOString(),
            ...ticket,
          },
          ...s.tickets,
        ],
      };
    });
  },
}));

registerSessionReset(() => useSupportStore.getState().resetSupport());
