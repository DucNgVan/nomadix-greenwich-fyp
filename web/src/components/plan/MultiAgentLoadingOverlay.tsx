import React, { useEffect, useState } from 'react';
import {
  Compass,
  Sun,
  Wallet,
  Navigation,
  MapPin,
  Check,
} from 'lucide-react';
import { usePlacesStore } from '../../stores/places.store';
import {
  localizeCityName,
  localizePlanningStageLabel,
  useT,
} from '../../stores/language.store';

const TRIP_STAGES = [
  { id: 'scout', titleKey: 'loading.stage1Label' as const, descKey: 'loading.stage1Desc' as const, icon: Compass },
  { id: 'weather', titleKey: 'loading.stage2Label' as const, descKey: 'loading.stage2Desc' as const, icon: Sun },
  { id: 'budget', titleKey: 'loading.stage3Label' as const, descKey: 'loading.stage3Desc' as const, icon: Wallet },
  { id: 'synthesizer', titleKey: 'loading.stage4Label' as const, descKey: 'loading.stage4Desc' as const, icon: Navigation },
  { id: 'critic', titleKey: 'loading.stage5Label' as const, descKey: 'loading.stage5Desc' as const, icon: MapPin },
];

function mapStageToIdx(stageStr?: string): number {
  const s = String(stageStr || '').toUpperCase();
  if (s.includes('CONCIERGE') || s.includes('COMPLETED') || s.includes('READY')) return 4;
  if (s.includes('ROUTE') || s.includes('CLOCK') || s.includes('GEO')) return 3;
  if (s.includes('SYNTH') || s.includes('CRITIC')) return 2;
  if (s.includes('BUDGET') || s.includes('WEATHER')) return 1;
  return 0;
}

interface Props {
  visible: boolean;
  city?: string;
}

export default function MultiAgentLoadingOverlay({ visible, city }: Props) {
  const { t, language } = useT();
  const isVi = language === 'vi';
  const resolvedCity = city
    ? localizeCityName(city, language)
    : isVi
    ? 'điểm đến của bạn'
    : 'your destination';
  const agentProgress = usePlacesStore((s) => s.agentProgress);
  const [fallbackIdx, setFallbackIdx] = useState(0);

  useEffect(() => {
    if (!visible) return undefined;
    setFallbackIdx(0);
    const id = setInterval(() => {
      setFallbackIdx((prev) => (prev < TRIP_STAGES.length - 1 ? prev + 1 : prev));
    }, 2200);
    return () => clearInterval(id);
  }, [visible]);

  if (!visible) return null;

  const activeIdx = agentProgress?.stage ? mapStageToIdx(agentProgress.stage) : fallbackIdx;
  const pct = Math.min(
    100,
    Math.max(10, Math.round(agentProgress?.progressPct ?? ((activeIdx + 1) / TRIP_STAGES.length) * 100))
  );
  const ratio = Number((pct / 100).toFixed(4));
  const calmStatusText = localizePlanningStageLabel(
    agentProgress?.stage,
    agentProgress?.label,
    language
  );

  return (
    <div
      data-testid="web-multi-agent-overlay"
      role="status"
      aria-live="polite"
      className="fixed top-16 right-0 bottom-0 left-0 lg:left-64 z-20 bg-[#F5F6F2]/95 dark:bg-[#121316]/95 backdrop-blur-md text-[#0E1B2C] dark:text-white flex flex-col p-4 pb-24 sm:p-6 lg:pb-6 overflow-y-auto"
    >
      <div
        data-testid="web-ma-card"
        className="my-auto mx-auto w-full max-w-lg rounded-3xl bg-white dark:bg-[#1C1D21] border border-[#E3E6E0] dark:border-[#2A2D35] p-5 sm:p-7 space-y-5 shadow-lg"
      >
        {/* Quiet Brand Emblem + Heading */}
        <div className="flex flex-col items-center text-center gap-1.5">
          <div className="w-10 h-10 rounded-xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] flex items-center justify-center font-black text-lg mb-1">
            N
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0E1B2C] dark:text-white">
            {isVi ? `Lịch trình ${resolvedCity}` : `Your ${resolvedCity} itinerary`}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-[#0B7A75] dark:text-emerald-300 max-w-md leading-relaxed">
            {calmStatusText}
          </p>
        </div>

        {/* Thin Editorial Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('loading.pipelineProgress')}
            </span>
            <span
              data-testid="web-ma-progress-pct"
              className="tabular-nums font-extrabold text-[#0B7A75] dark:text-emerald-300"
            >
              {pct}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-[#2A2D35] overflow-hidden">
            <div
              style={{
                transform: `scaleX(${ratio})`,
                transformOrigin: 'left center',
              }}
              className="w-full h-full rounded-full bg-[#0B7A75] dark:bg-emerald-500 transition-transform duration-500 ease-out"
            />
          </div>
        </div>

        {/* Quiet 5-Step Editorial Timeline */}
        <div className="space-y-1">
          {TRIP_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const active = idx === activeIdx;
            const done = idx < activeIdx;
            const isLast = idx === TRIP_STAGES.length - 1;

            return (
              <div
                key={stage.id}
                className={`flex items-stretch gap-3 px-3 py-2 rounded-xl border transition ${
                  active
                    ? 'bg-[#F8FAFC] dark:bg-[#22252C] border-[#E3E6E0] dark:border-[#2E323D]'
                    : 'border-transparent'
                }`}
              >
                <div className="flex flex-col items-center shrink-0">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                      done
                        ? 'bg-[#0B7A75] border-[#0B7A75] text-white'
                        : active
                        ? 'bg-white dark:bg-[#1C1D21] border-2 border-[#0B7A75]'
                        : 'bg-[#F5F6F2] dark:bg-[#121316] border-[#E3E6E0] dark:border-[#2E323D] text-slate-400'
                    }`}
                  >
                    {done ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                    ) : active ? (
                      <span className="w-2 h-2 rounded-full bg-[#0B7A75]" />
                    ) : (
                      <Icon className="w-3.5 h-3.5" />
                    )}
                  </div>
                  {!isLast && (
                    <div
                      className={`w-[1.5px] flex-1 min-h-[10px] mt-1 rounded-full ${
                        done ? 'bg-[#0B7A75]' : 'bg-[#E3E6E0] dark:bg-[#2E323D]'
                      }`}
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs sm:text-[13px] font-bold ${
                        done || active
                          ? 'text-[#0E1B2C] dark:text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {t(stage.titleKey)}
                    </span>
                    {done && (
                      <span className="text-[11px] font-bold text-[#0B7A75] dark:text-emerald-400 shrink-0">
                        {t('loading.done')}
                      </span>
                    )}
                    {active && (
                      <span className="text-[11px] font-bold text-[#0B7A75] dark:text-emerald-300 shrink-0">
                        {t('loading.running')}
                      </span>
                    )}
                  </div>
                  {active && (
                    <p className="mt-0.5 text-[11.5px] leading-snug text-slate-500 dark:text-slate-400">
                      {t(stage.descKey)}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigation Unblocked Hint */}
        <div
          data-testid="web-ma-background-hint"
          className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F8FAFC] dark:bg-[#16181D] text-xs font-semibold text-slate-600 dark:text-slate-300 text-center"
        >
          <Compass className="w-4 h-4 text-[#0B7A75] dark:text-emerald-300 shrink-0" />
          <span>{t('loading.browseHint')}</span>
        </div>
      </div>
    </div>
  );
}
