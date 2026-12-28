import React, { useEffect, useState } from 'react';
import {
  Compass,
  CloudSun,
  Wallet,
  Sparkles,
  ShieldCheck,
  Check,
  Loader2,
} from 'lucide-react';
import { usePlacesStore } from '../../stores/places.store';
import { useT } from '../../stores/language.store';

const AGENT_STAGES = [
  {
    id: 'scout',
    labelEn: 'Scout & Discovery Agent',
    labelVi: 'Đặc vụ Khám phá & Tuyển chọn Địa điểm',
    descEn: 'Scanning up to 36 GPS-verified local landmarks, cafes & cultural spots',
    descVi: 'Quét tối đa 36 điểm tham quan, quán cà phê & địa danh văn hóa xác thực GPS',
    icon: Compass,
  },
  {
    id: 'weather',
    labelEn: 'Weather & Climate Agent',
    labelVi: 'Đặc vụ Thời tiết & Khí hậu',
    descEn: 'Checking forecasts, rain-risk advisories & indoor fallback venues',
    descVi: 'Kiểm tra dự báo, cảnh báo mưa & phương án địa điểm trong nhà dự phòng',
    icon: CloudSun,
  },
  {
    id: 'budget',
    labelEn: 'Budget Architect Agent',
    labelVi: 'Đặc vụ Kiến trúc Ngân sách',
    descEn: 'Allocating food, ticket, local transit & contingency reserve ledger',
    descVi: 'Phân bổ ngân sách ăn uống, vé tham quan, di chuyển nội địa & quỹ dự phòng',
    icon: Wallet,
  },
  {
    id: 'synthesizer',
    labelEn: 'Principal Synthesizer',
    labelVi: 'Tổng hợp viên Lịch trình Chính',
    descEn: 'Sequencing opening hours, meal cadence & 1-way scenic corridors',
    descVi: 'Sắp xếp giờ mở cửa, nhịp bữa ăn & tuyến hành lang tham quan một chiều',
    icon: Sparkles,
  },
  {
    id: 'critic',
    labelEn: '15-Rule Critic & Enricher',
    labelVi: 'Kiểm định viên 15 Quy tắc & Bổ sung',
    descEn: 'Auditing hard rules (up to 4 passes) & building travel survival kit',
    descVi: 'Kiểm tra các quy tắc nghiêm ngặt (tối đa 4 lượt) & tạo cẩm nang sinh tồn du lịch',
    icon: ShieldCheck,
  },
];

function mapStageToIdx(stageStr?: string): number {
  const s = String(stageStr || '').toUpperCase();
  if (s.includes('CONCIERGE') || s.includes('COMPLETED') || s.includes('ROUTE')) return 4;
  if (s.includes('SYNTH')) return 3;
  if (s.includes('BUDGET')) return 2;
  if (s.includes('WEATHER')) return 1;
  return 0;
}

interface Props {
  visible: boolean;
  city?: string;
}

export default function MultiAgentLoadingOverlay({ visible, city }: Props) {
  const { language } = useT();
  const isVi = language === 'vi';
  const agentProgress = usePlacesStore((s) => s.agentProgress);
  const [fallbackIdx, setFallbackIdx] = useState(0);

  useEffect(() => {
    if (!visible) return undefined;
    setFallbackIdx(0);
    const id = setInterval(() => {
      setFallbackIdx((prev) => (prev < AGENT_STAGES.length - 1 ? prev + 1 : prev));
    }, 2200);
    return () => clearInterval(id);
  }, [visible]);

  if (!visible) return null;

  const activeIdx = agentProgress?.stage ? mapStageToIdx(agentProgress.stage) : fallbackIdx;
  const pct = Math.min(
    100,
    Math.max(10, Math.round(agentProgress?.progressPct ?? ((activeIdx + 1) / AGENT_STAGES.length) * 100))
  );
  const ratio = Number((pct / 100).toFixed(4));

  return (
    <div
      data-testid="web-multi-agent-overlay"
      role="status"
      aria-live="polite"
      className="fixed top-16 right-0 bottom-0 left-0 lg:left-64 z-20 bg-[#F5F6F2]/95 dark:bg-[#121316]/95 backdrop-blur-md text-[#0E1B2C] dark:text-white flex flex-col p-4 pb-24 sm:p-6 lg:pb-6 overflow-y-auto"
    >
      <div
        data-testid="web-ma-card"
        className="my-auto mx-auto w-full max-w-xl rounded-3xl bg-white dark:bg-[#1C1D21] border border-[#E3E6E0] dark:border-[#2A2D35] p-5 sm:p-7 space-y-5 shadow-xl"
      >
        {/* Header Zone: Editorial Brand Emblem + Live Destination Status */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="relative w-14 h-14 flex items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute w-12 h-12 rounded-2xl border-[1.5px] border-[#0B7A75] nx-anim-breath motion-reduce:animate-none"
            />
            <div className="relative w-11 h-11 rounded-2xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] flex items-center justify-center font-black text-xl shadow-md">
              N
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F4F3] dark:bg-emerald-950/60 text-[#0B7A75] dark:text-emerald-300 text-[10.5px] font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            {isVi ? 'AI Đa Tác Tử Nomadix' : 'Nomadix Multi-Agent AI'}
          </span>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#0E1B2C] dark:text-white">
            {isVi
              ? `Đang thiết kế hành trình ${city || 'tùy chỉnh'} của bạn`
              : `Crafting Your ${city || 'Custom'} Journey`}
          </h2>
          <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 max-w-md leading-relaxed">
            {agentProgress?.label ||
              (isVi
                ? 'Đang tìm kiếm điểm đến trực tiếp, tối ưu tuyến đường & giờ mở cửa'
                : 'Searching live destinations, optimizing routes & visiting hours')}
          </p>
        </div>

        {/* Pipeline Progress Bar with Live Percentage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isVi ? 'Tiến độ xử lý' : 'Pipeline Progress'}
            </span>
            <span
              data-testid="web-ma-progress-pct"
              className="tabular-nums text-[#0B7A75] dark:text-emerald-300"
            >
              {pct}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#2A2D35] overflow-hidden">
            <div
              style={{
                transform: `scaleX(${ratio})`,
                transformOrigin: 'left center',
              }}
              className="w-full h-full rounded-full bg-[#0B7A75] dark:bg-emerald-500 transition-transform duration-500 ease-out"
            />
          </div>
        </div>

        {/* 5-Stage Connected Vertical Stepper */}
        <div className="space-y-1.5">
          {AGENT_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const active = idx === activeIdx;
            const done = idx < activeIdx;
            const isLast = idx === AGENT_STAGES.length - 1;

            return (
              <div
                key={stage.id}
                className={`flex items-stretch gap-3.5 px-3 py-2.5 rounded-2xl border transition ${
                  active
                    ? 'bg-[#F0FDF9] dark:bg-emerald-950/35 border-[#99F6E4] dark:border-emerald-500/40'
                    : 'border-transparent'
                }`}
              >
                {/* Node + Vertical Connector Rail */}
                <div className="flex flex-col items-center shrink-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center border ${
                      done
                        ? 'bg-[#0B7A75] border-[#0B7A75] text-white'
                        : active
                        ? 'bg-white dark:bg-[#1C1D21] border-2 border-[#0B7A75] text-[#0B7A75] dark:text-emerald-300'
                        : 'bg-[#F5F6F2] dark:bg-[#121316] border-[#E3E6E0] dark:border-[#2E323D] text-slate-400'
                    }`}
                  >
                    {done ? (
                      <Check className="w-4 h-4 stroke-[2.75]" />
                    ) : active ? (
                      <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>
                  {!isLast && (
                    <div
                      className={`w-0.5 flex-1 min-h-[12px] mt-1 rounded-full ${
                        done ? 'bg-[#0B7A75]' : 'bg-[#E3E6E0] dark:bg-[#2E323D]'
                      }`}
                    />
                  )}
                </div>

                {/* Copy without truncation */}
                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs sm:text-[13px] font-extrabold ${
                        done || active
                          ? 'text-[#0E1B2C] dark:text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isVi ? stage.labelVi : stage.labelEn}
                    </span>
                    {done && (
                      <span className="text-[11px] font-extrabold text-[#0B7A75] dark:text-emerald-400 shrink-0">
                        {isVi ? 'Xong' : 'Done'}
                      </span>
                    )}
                    {active && (
                      <span className="px-2 py-0.5 rounded-full bg-[#E6F4F3] dark:bg-emerald-950/70 text-[#0B7A75] dark:text-emerald-300 text-[10px] font-extrabold shrink-0">
                        {isVi ? 'Đang chạy' : 'Running'}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-slate-500 dark:text-slate-400">
                    {isVi ? stage.descVi : stage.descEn}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Non-blocking Background Tab Freedom Hint */}
        <div
          data-testid="web-ma-background-hint"
          className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#E6F4F3]/75 dark:bg-[#162826] text-[11.5px] font-semibold text-slate-700 dark:text-slate-200 text-center"
        >
          <Compass className="w-4 h-4 text-[#0B7A75] dark:text-emerald-300 shrink-0" />
          <span>
            {isVi
              ? 'Bạn có thể lướt Khám phá, Vé máy bay hoặc Khách sạn trong lúc AI hoàn tất — lịch trình sẽ tự động lưu.'
              : 'You can browse Explore, Flights, or Hotels while AI finishes — your itinerary will save automatically.'}
          </span>
        </div>
      </div>
    </div>
  );
}
