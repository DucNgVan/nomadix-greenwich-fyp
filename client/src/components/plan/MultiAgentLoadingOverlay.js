import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  AccessibilityInfo,
} from 'react-native';
import { useThemeStore } from '../../stores/theme.store';
import { usePlacesStore } from '../../stores/places.store';
import {
  localizeCityName,
  localizePlanningStageLabel,
  useT,
} from '../../stores/language.store';
import LucideIcon from '../common/LucideIcon';

const TRIP_STAGES = [
  {
    id: 'discovery',
    icon: 'compass',
    titleKey: 'loading.stage1Label',
    subtitleKey: 'loading.stage1Desc',
  },
  {
    id: 'weather',
    icon: 'sun',
    titleKey: 'loading.stage2Label',
    subtitleKey: 'loading.stage2Desc',
  },
  {
    id: 'budget',
    icon: 'wallet',
    titleKey: 'loading.stage3Label',
    subtitleKey: 'loading.stage3Desc',
  },
  {
    id: 'geo',
    icon: 'navigation',
    titleKey: 'loading.stage4Label',
    subtitleKey: 'loading.stage4Desc',
  },
  {
    id: 'critic',
    icon: 'map-pin',
    titleKey: 'loading.stage5Label',
    subtitleKey: 'loading.stage5Desc',
  },
];

function mapStageToIndex(stageStr) {
  const s = String(stageStr || '').toUpperCase();
  if (s.includes('CONCIERGE') || s.includes('COMPLETED') || s.includes('READY')) return 4;
  if (s.includes('ROUTE') || s.includes('CLOCK') || s.includes('GEO')) return 3;
  if (s.includes('SYNTH') || s.includes('CRITIC')) return 2;
  if (s.includes('BUDGET') || s.includes('WEATHER')) return 1;
  return 0;
}

export default function MultiAgentLoadingOverlay({ visible = false, city = '' }) {
  const { mode, colors } = useThemeStore();
  const { t, language } = useT();
  const resolvedCity = city
    ? localizeCityName(city, language)
    : language === 'vi'
    ? 'điểm đến của bạn'
    : 'your destination';
  const agentProgress = usePlacesStore((s) => s.agentProgress);
  const [fallbackIdx, setFallbackIdx] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo?.isReduceMotionEnabled?.()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      setFallbackIdx(0);
      return undefined;
    }
    setFallbackIdx(0);
    const stageTimer = setInterval(() => {
      setFallbackIdx((prev) => (prev < TRIP_STAGES.length - 1 ? prev + 1 : prev));
    }, 2200);
    return () => clearInterval(stageTimer);
  }, [visible, reduceMotion]);

  if (!visible) return null;

  const activeStageIdx = agentProgress?.stage ? mapStageToIndex(agentProgress.stage) : fallbackIdx;
  const isDark = mode === 'dark';

  const canvasBg = colors?.background || (isDark ? '#121316' : '#F8FAFC');
  const cardBg = colors?.card || (isDark ? '#1C1D21' : '#FFFFFF');
  const borderColor = colors?.border || (isDark ? '#2A2D35' : '#E2E8F0');
  const textColor = isDark ? '#FFFFFF' : '#0E1B2C';
  const textSecondary = isDark ? '#CBD5E1' : '#475569';
  const textMuted = isDark ? '#94A3B8' : '#64748B';
  const tealColor = isDark ? '#14B8A6' : '#0B7A75';
  const brandBg = isDark ? '#FFFFFF' : '#0E1B2C';
  const brandGlyphColor = isDark ? '#0E1B2C' : '#FFFFFF';
  const trackBg = isDark ? '#2A2D35' : '#E2E8F0';
  const railBg = isDark ? '#2E323D' : '#E2E8F0';
  const activeBg = isDark ? 'rgba(20, 184, 166, 0.08)' : '#F8FAFC';

  const hasExplicitPct = typeof agentProgress?.progressPct === 'number';
  const numericPct = Math.min(
    100,
    Math.max(10, Math.round(agentProgress?.progressPct ?? ((activeStageIdx + 1) / TRIP_STAGES.length) * 100))
  );
  const progressPercent = `${numericPct}%`;

  const calmStatusText = localizePlanningStageLabel(
    agentProgress?.stage,
    agentProgress?.label,
    language
  );

  const headingTitle =
    language === 'vi'
      ? `Lịch trình ${resolvedCity}`
      : `Your ${resolvedCity} itinerary`;

  return (
    <View
      testID="multi-agent-loading-overlay"
      accessibilityRole="progressbar"
      accessibilityLabel={`${headingTitle}, ${calmStatusText}`}
      style={[styles.overlay, { backgroundColor: canvasBg }]}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.innerContainer}>
          {/* Quiet Editorial Concierge Card */}
          <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
            <View style={styles.headerBlock}>
              <View style={[styles.logoBadge, { backgroundColor: brandBg }]}>
                <Text style={[styles.logoGlyph, { color: brandGlyphColor }]}>N</Text>
              </View>
              <Text style={[styles.headline, { color: textColor }]}>{headingTitle}</Text>
              <Text style={[styles.subheadline, { color: tealColor }]}>{calmStatusText}</Text>
            </View>

            {/* Minimal Progress Bar */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeaderRow}>
                <Text style={[styles.progressLabel, { color: textMuted }]}>
                  {t('loading.pipelineProgressUpper')}
                </Text>
                {hasExplicitPct || activeStageIdx >= 0 ? (
                  <Text testID="multi-agent-progress-percent" style={[styles.progressValue, { color: tealColor }]}>
                    {progressPercent}
                  </Text>
                ) : null}
              </View>
              <View style={[styles.progressTrack, { backgroundColor: trackBg }]}>
                <View
                  style={[
                    styles.progressFill,
                    { backgroundColor: tealColor, width: progressPercent },
                  ]}
                />
              </View>
            </View>

            {/* Quiet 5-Step Editorial Timeline */}
            <View style={styles.stepsList}>
              {TRIP_STAGES.map((stage, idx) => {
                const isDone = idx < activeStageIdx;
                const isActive = idx === activeStageIdx;
                const isLast = idx === TRIP_STAGES.length - 1;

                return (
                  <View
                    key={stage.id}
                    testID={`ma-loading-stage-${stage.id}`}
                    style={[
                      styles.stepRow,
                      isActive && { backgroundColor: activeBg, borderColor },
                      !isActive && { borderColor: 'transparent' },
                    ]}
                  >
                    <View style={styles.railCol}>
                      <View
                        style={[
                          styles.statusCircle,
                          isDone
                            ? { backgroundColor: tealColor, borderColor: tealColor }
                            : isActive
                            ? { backgroundColor: cardBg, borderColor: tealColor, borderWidth: 2 }
                            : { backgroundColor: canvasBg, borderColor: railBg, borderWidth: 1.5 },
                        ]}
                      >
                        {isDone ? (
                          <LucideIcon name="check" size={12} color="#FFFFFF" strokeWidth={2.8} />
                        ) : isActive ? (
                          <View style={[styles.activeDot, { backgroundColor: tealColor }]} />
                        ) : (
                          <LucideIcon name={stage.icon} size={12} color={textMuted} strokeWidth={2} />
                        )}
                      </View>
                      {!isLast && (
                        <View
                          style={[
                            styles.connectorLine,
                            { backgroundColor: isDone ? tealColor : railBg },
                          ]}
                        />
                      )}
                    </View>

                    <View style={styles.stepContent}>
                      <View style={styles.stepTitleRow}>
                        <Text
                          style={[
                            styles.stepTitle,
                            { color: isDone || isActive ? textColor : textMuted },
                          ]}
                        >
                          {t(stage.titleKey)}
                        </Text>
                        {isDone ? (
                          <Text style={[styles.stepStatusTag, { color: tealColor }]}>
                            {t('loading.done')}
                          </Text>
                        ) : isActive ? (
                          <Text style={[styles.stepStatusTag, { color: tealColor }]}>
                            {t('loading.running')}
                          </Text>
                        ) : null}
                      </View>
                      {isActive ? (
                        <Text style={[styles.stepSub, { color: textSecondary }]}>
                          {t(stage.subtitleKey)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Plain Reassurance Hint (Navigation Unblocked) */}
          <View testID="ma-background-hint" style={[styles.hintRow, { borderColor, backgroundColor: cardBg }]}>
            <LucideIcon name="compass" size={14} color={tealColor} />
            <Text style={[styles.hintText, { color: textSecondary }]}>{t('loading.browseHint')}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 5,
    elevation: 0,
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 100,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 12,
  },
  card: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    gap: 16,
    shadowColor: '#0E1B2C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
  },
  headerBlock: {
    alignItems: 'center',
    gap: 6,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logoGlyph: {
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  headline: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  subheadline: {
    fontSize: 13.5,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 19,
  },
  progressSection: {
    gap: 6,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  progressValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  stepsList: {
    width: '100%',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  railCol: {
    width: 24,
    alignItems: 'center',
  },
  statusCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  connectorLine: {
    width: 1.5,
    flex: 1,
    minHeight: 10,
    marginTop: 4,
    borderRadius: 1,
  },
  stepContent: {
    flex: 1,
    minWidth: 0,
    paddingTop: 1,
    paddingBottom: 2,
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  stepStatusTag: {
    fontSize: 11,
    fontWeight: '700',
  },
  stepSub: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 17,
  },
  hintRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
  },
  hintText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
});
