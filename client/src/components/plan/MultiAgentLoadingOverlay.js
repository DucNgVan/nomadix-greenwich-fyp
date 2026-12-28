import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  ActivityIndicator,
  ScrollView,
  AccessibilityInfo,
} from 'react-native';
import { useThemeStore } from '../../stores/theme.store';
import { usePlacesStore } from '../../stores/places.store';
import { useT } from '../../stores/language.store';
import LucideIcon from '../common/LucideIcon';

const AGENT_STAGES = [
  {
    id: 'discovery',
    icon: 'compass',
    titleKey: 'loading.stage1Label',
    enTitle: 'Discovery & Ranking Agent',
    subtitleKey: 'loading.stage1Desc',
  },
  {
    id: 'weather',
    icon: 'wallet',
    titleKey: 'loading.stage2Label',
    enTitle: 'Weather & Climate Agent',
    subtitleKey: 'loading.stage2Desc',
  },
  {
    id: 'budget',
    icon: 'sparkles',
    titleKey: 'loading.stage4Label',
    enTitle: 'Principal Synthesizer',
    subtitleKey: 'loading.stage4Desc',
  },
  {
    id: 'geo',
    icon: 'navigation',
    titleKey: 'loading.stage3Label',
    enTitle: 'Geo-Route & Transit Optimizer',
    viTitle: 'Tác nhân Tối ưu Lộ trình & Di chuyển',
    subtitleKey: 'loading.stage3Desc',
  },
  {
    id: 'critic',
    icon: 'shield-check',
    titleKey: 'loading.stage5Label',
    enTitle: '15-Rule Critic & Enricher',
    subtitleKey: 'loading.stage5Desc',
  },
];

function mapStageToIndex(stageStr) {
  const s = String(stageStr || '').toUpperCase();
  if (s.includes('CONCIERGE') || s.includes('COMPLETED')) return 4;
  if (s.includes('ROUTE')) return 3;
  if (s.includes('SYNTH')) return 2;
  if (s.includes('BUDGET') || s.includes('WEATHER')) return 1;
  return 0;
}

export default function MultiAgentLoadingOverlay({ visible = false, city = '' }) {
  const { mode, colors } = useThemeStore();
  const { t, language } = useT();
  const resolvedCity = city || (language === 'vi' ? 'điểm đến của bạn' : 'your destination');
  const agentProgress = usePlacesStore((s) => s.agentProgress);
  const [fallbackIdx, setFallbackIdx] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const breathAnim = useRef(new Animated.Value(0)).current;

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
      setFallbackIdx((prev) => (prev < AGENT_STAGES.length - 1 ? prev + 1 : prev));
    }, 2200);

    if (reduceMotion) {
      return () => clearInterval(stageTimer);
    }

    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    breathLoop.start();

    return () => {
      clearInterval(stageTimer);
      breathLoop.stop();
    };
  }, [visible, reduceMotion, breathAnim]);

  if (!visible) return null;

  const activeStageIdx = agentProgress?.stage ? mapStageToIndex(agentProgress.stage) : fallbackIdx;
  const isDark = mode === 'dark';

  // Nomadix Signature Editorial Tokens synced 1:1 with Mobile root canvas (Pine Teal #0B7A75 + Midnight Navy #0E1B2C)
  const canvasBg = colors?.background || (isDark ? '#121316' : '#F8FAFC');
  const cardBg = colors?.card || (isDark ? '#1C1D21' : '#FFFFFF');
  const activeRowBg = isDark ? 'rgba(20, 184, 166, 0.12)' : '#F0FDF9';
  const borderColor = colors?.border || (isDark ? '#2A2D35' : '#E2E8F0');
  const activeBorderColor = isDark ? 'rgba(20, 184, 166, 0.4)' : '#99F6E4';
  const textColor = isDark ? '#FFFFFF' : '#0E1B2C';
  const textSecondary = isDark ? '#CBD5E1' : '#475569';
  const textMuted = isDark ? '#94A3B8' : '#64748B';
  const tealColor = isDark ? '#14B8A6' : '#0B7A75';
  const brandBg = isDark ? '#FFFFFF' : '#0E1B2C';
  const brandGlyphColor = isDark ? '#0E1B2C' : '#FFFFFF';
  const trackBg = isDark ? '#2A2D35' : '#E2E8F0';
  const railBg = isDark ? '#2E323D' : '#E2E8F0';
  const hintBg = isDark ? '#1A2426' : '#E6F4F3';

  const numericPct = Math.min(
    100,
    Math.max(10, Math.round(agentProgress?.progressPct ?? ((activeStageIdx + 1) / AGENT_STAGES.length) * 100))
  );
  const progressPercent = `${numericPct}%`;

  const haloScale = breathAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.24],
  });
  const haloOpacity = breathAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.42, 0.08],
  });

  return (
    <View
      testID="multi-agent-loading-overlay"
      accessibilityRole="progressbar"
      accessibilityLabel={
        language === 'vi'
          ? `Đang lập lịch trình ${resolvedCity}, hoàn thành ${progressPercent}`
          : `Crafting itinerary for ${resolvedCity}, ${progressPercent} complete`
      }
      style={[styles.overlay, { backgroundColor: canvasBg }]}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.innerContainer}>
          {/* Zone 1: Editorial Header with Breathing Brand Emblem */}
          <View style={styles.headerBlock}>
            <View style={styles.emblemWrap}>
              <Animated.View
                style={[
                  styles.emblemHalo,
                  {
                    borderColor: tealColor,
                    opacity: haloOpacity,
                    transform: [{ scale: haloScale }],
                  },
                ]}
              />
              <View style={[styles.logoBadge, { backgroundColor: brandBg }]}>
                <Text style={[styles.logoGlyph, { color: brandGlyphColor }]}>N</Text>
              </View>
            </View>

            <View style={[styles.eyebrowPill, { backgroundColor: hintBg }]}>
              <LucideIcon name="sparkles" size={12} color={tealColor} />
              <Text style={[styles.eyebrow, { color: tealColor }]}>{t('loading.mobHeader')}</Text>
            </View>

            <Text style={[styles.headline, { color: textColor }]}>
              {language === 'vi'
                ? `Đang thiết kế lịch trình ${resolvedCity}`
                : `Crafting your ${resolvedCity} itinerary`}
            </Text>
            <Text style={[styles.subheadline, { color: textSecondary }]}>
              {agentProgress?.label ||
                (language === 'vi'
                  ? 'Đang quét địa điểm thực tế, tối ưu lộ trình & khung giờ tham quan'
                  : 'Searching live destinations, optimizing routes & visiting hours')}
            </Text>
          </View>

          {/* Zone 2: Elevated Timeline Stepper Card */}
          <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
            <View style={styles.progressHeaderRow}>
              <Text style={[styles.progressLabel, { color: textMuted }]}>
                {t('loading.pipelineProgressUpper')}
              </Text>
              <Text testID="multi-agent-progress-percent" style={[styles.progressValue, { color: tealColor }]}>
                {progressPercent}
              </Text>
            </View>

            <View style={[styles.progressTrack, { backgroundColor: trackBg }]}>
              <View
                style={[
                  styles.progressFill,
                  { backgroundColor: tealColor, width: progressPercent },
                ]}
              />
            </View>

            <View style={styles.stepsList}>
              {AGENT_STAGES.map((stage, idx) => {
                const isDone = idx < activeStageIdx;
                const isActive = idx === activeStageIdx;
                const isLast = idx === AGENT_STAGES.length - 1;

                return (
                  <View
                    key={stage.id}
                    testID={`ma-loading-stage-${stage.id}`}
                    style={[
                      styles.stepRow,
                      isActive && {
                        backgroundColor: activeRowBg,
                        borderColor: activeBorderColor,
                      },
                      !isActive && {
                        borderColor: 'transparent',
                      },
                    ]}
                  >
                    {/* Timeline Node + Connector Rail */}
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
                          <LucideIcon name="check" size={13} color="#FFFFFF" strokeWidth={2.8} />
                        ) : isActive ? (
                          <ActivityIndicator size="small" color={tealColor} />
                        ) : (
                          <LucideIcon name={stage.icon} size={13} color={textMuted} strokeWidth={2} />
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

                    {/* Step Text + Dynamic Tag */}
                    <View style={styles.stepContent}>
                      <View style={styles.stepTitleRow}>
                        <Text
                          style={[
                            styles.stepTitle,
                            { color: isDone || isActive ? textColor : textMuted },
                          ]}
                        >
                          {language === 'vi' ? stage.viTitle || t(stage.titleKey) : stage.enTitle || t(stage.titleKey)}
                        </Text>
                        {isDone && (
                          <Text style={[styles.stepStatusTag, { color: tealColor }]}>
                            {t('loading.done')}
                          </Text>
                        )}
                        {isActive && (
                          <View style={[styles.liveBadge, { backgroundColor: hintBg }]}>
                            <Text style={[styles.liveBadgeText, { color: tealColor }]}>
                              {t('loading.running')}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.stepSub,
                          { color: isActive ? textSecondary : textMuted },
                        ]}
                      >
                        {t(stage.subtitleKey)}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Zone 3: Reassurance Hint (Tab Freedom) */}
          <View testID="ma-background-hint" style={[styles.hintPill, { backgroundColor: hintBg }]}>
            <LucideIcon name="compass" size={14} color={tealColor} />
            <Text style={[styles.hintText, { color: textSecondary }]}>
              {t('loading.browseHint')}
            </Text>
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
    paddingTop: 16,
    paddingBottom: 92,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 12,
  },
  headerBlock: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  emblemWrap: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emblemHalo: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  logoBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1B2C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 5,
  },
  logoGlyph: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 6,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  headline: {
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  subheadline: {
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
    paddingHorizontal: 8,
  },
  card: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    shadowColor: '#0E1B2C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 4,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  progressValue: {
    fontSize: 13,
    fontWeight: '900',
  },
  progressTrack: {
    width: '100%',
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 12,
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
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 6,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  railCol: {
    width: 28,
    alignItems: 'center',
  },
  statusCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectorLine: {
    width: 2,
    flex: 1,
    minHeight: 10,
    marginTop: 4,
    borderRadius: 1,
  },
  stepContent: {
    flex: 1,
    minWidth: 0,
    paddingTop: 2,
    paddingBottom: 4,
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepTitle: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '800',
  },
  stepStatusTag: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  liveBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  liveBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  stepSub: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  hintPill: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  hintText: {
    flexShrink: 1,
    fontSize: 11.5,
    fontWeight: '600',
    lineHeight: 15,
  },
});
