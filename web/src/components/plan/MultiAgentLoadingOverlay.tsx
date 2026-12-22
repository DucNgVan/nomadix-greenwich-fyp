import React, { useEffect, useState } from 'react';
import { Compass, CloudSun, Wallet, Sparkles, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { usePlacesStore } from '../../stores/places.store';

const AGENT_STAGES = [
  { id: 'scout', label: 'Scout & Discovery Agent', desc: 'Scanning up to 36 GPS-verified local & culinary spots', icon: Compass },
  { id: 'weather', label: 'Weather & Climate Agent', desc: 'Checking forecasts, rain-risk & indoor backups', icon: CloudSun },
  { id: 'budget', label: 'Budget Architect Agent', desc: 'Allocating food, ticket, transit & buffer ledger', icon: Wallet },
  { id: 'synthesizer', label: 'Principal Synthesizer', desc: 'Sequencing opening hours, meals & 1-way corridors', icon: Sparkles },
  { id: 'critic', label: '15-Rule Critic & Enricher', desc: 'Auditing rules (up to 4 passes) + survival kit', icon: ShieldCheck },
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
  const pct = agentProgress?.progressPct ?? Math.round(((activeIdx + 1) / AGENT_STAGES.length) * 100);

  return (
    <div
      data-testid="web-multi-agent-overlay"
      className="fixed top-16 right-0 bottom-20 left-0 lg:left-64 lg:bottom-0 z-20 bg-[#0E1B2C]/95 backdrop-blur-md text-white flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#16263C] border border-white/15 p-7 space-y-5 shadow-2xl">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-2xl bg-[#0B7A75] text-white mx-auto flex items-center justify-center animate-pulse">
            <Sparkles className="w-6 h-6" />
          </div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-300">
            Nomadix Perfectionist Multi-Pass AI
          </p>
          <h2 className="text-xl font-extrabold">
            Crafting Your {city || 'Custom'} Journey...
          </h2>
          {agentProgress?.label && (
            <p className="text-xs font-semibold text-emerald-200">{agentProgress.label}</p>
          )}
        </div>

        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-[#0B7A75] transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(10, pct))}%` }}
          />
        </div>

        <div className="space-y-2.5">
          {AGENT_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const active = idx === activeIdx;
            const done = idx < activeIdx;
            return (
              <div
                key={stage.id}
                className={`p-3 rounded-2xl border flex items-center gap-3 transition ${
                  active
                    ? 'bg-[#0B7A75]/25 border-emerald-400/60'
                    : done
                    ? 'bg-white/5 border-white/10 opacity-90'
                    : 'bg-white/[0.03] border-white/5 opacity-55'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    done ? 'bg-emerald-600 text-white' : active ? 'bg-[#0B7A75] text-white' : 'bg-white/10 text-emerald-300'
                  }`}
                >
                  {done ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold">{stage.label}</div>
                  <div className="text-[11px] text-slate-300 truncate">{stage.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
