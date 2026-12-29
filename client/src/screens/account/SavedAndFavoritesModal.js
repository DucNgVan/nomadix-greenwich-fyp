import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image, StyleSheet } from 'react-native';
import { useThemeStore } from '../../stores/theme.store';
import { useBlueprintStore } from '../../stores/blueprint.store';
import { usePlacesStore, resolveMobileSpotImage } from '../../stores/places.store';
import {
  useT,
  translateLocateCategory,
  localizePlaceName,
  localizeCityName,
} from '../../stores/language.store';
import LucideIcon from '../../components/common/LucideIcon';
import LocationDetailModal from '../../components/explore/LocationDetailModal';

export default function SavedAndFavoritesModal({ visible, onClose, onUsePlan }) {
  const { t, language } = useT();
  const { mode, colors: themeColors } = useThemeStore();
  const isDark = mode === 'dark';

  const blueprints = useBlueprintStore((s) => s.blueprints) || [];
  const savedBlueprintIds = useBlueprintStore((s) => s.savedBlueprintIds) || [];
  const likedBlueprintIds = useBlueprintStore((s) => s.likedBlueprintIds) || [];
  const fetchBlueprints = useBlueprintStore((s) => s.fetchBlueprints);
  const toggleSaveBlueprint = useBlueprintStore((s) => s.toggleSaveBlueprint);
  const toggleLikeBlueprint = useBlueprintStore((s) => s.toggleLikeBlueprint);
  const forkBlueprint = useBlueprintStore((s) => s.forkBlueprint);

  const favoritePlaces = usePlacesStore((s) => s.favoritePlaces) || [];
  const fetchFavoritePlaces = usePlacesStore((s) => s.fetchFavoritePlaces);
  const toggleFavoritePlace = usePlacesStore((s) => s.toggleFavoritePlace);

  const [activeTab, setActiveTab] = useState('plans'); // 'plans' | 'liked' | 'places'
  const [selectedLocation, setSelectedLocation] = useState(null);

  useEffect(() => {
    if (!visible) return;
    if (blueprints.length === 0 && typeof fetchBlueprints === 'function') {
      fetchBlueprints();
    }
    if (typeof fetchFavoritePlaces === 'function') {
      fetchFavoritePlaces();
    }
  }, [visible]);

  if (!visible) return null;

  const savedBlueprints = blueprints.filter(
    (b) => b.isSavedByMe || savedBlueprintIds.includes(b.id)
  );
  const likedBlueprints = blueprints.filter(
    (b) => b.isLikedByMe || likedBlueprintIds.includes(b.id)
  );

  const bg = isDark ? '#121316' : '#F5F6F2';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const textColor = isDark ? '#FFFFFF' : themeColors?.text || '#0E1B2C';
  const textMuted = isDark ? '#94A3B8' : themeColors?.textMuted || '#5B6776';
  const borderColor = isDark ? '#2A2D35' : '#E3E6E0';

  const handleUseBlueprint = async (bp) => {
    if (typeof forkBlueprint === 'function') {
      await forkBlueprint(bp.id, {
        destinationCity: bp.destinationCity,
        tripPace: bp.tripPace,
      });
    }
    onClose?.();
    onUsePlan?.(bp);
  };

  const renderPlanList = (list, modeType) => {
    if (list.length === 0) {
      return (
        <View style={[styles.emptyBox, { backgroundColor: cardBg, borderColor }]}>
          <LucideIcon name={modeType === 'liked' ? 'heart' : 'bookmark'} size={28} color={textMuted} />
          <Text style={[styles.emptyTitle, { color: textColor }]}>
            {modeType === 'liked'
              ? (language === 'vi' ? 'Chưa có lịch trình yêu thích' : 'No Liked Plans Yet')
              : (language === 'vi' ? 'Chưa có lịch trình đã lưu' : 'No Saved Plans Yet')}
          </Text>
          <Text style={[styles.emptySub, { color: textMuted }]}>
            {modeType === 'liked'
              ? (language === 'vi' ? 'Chạm biểu tượng trái tim ở lịch trình mẫu trong mục Khám phá.' : 'Tap the heart on verified travel blueprints in Explore.')
              : (language === 'vi' ? 'Đánh dấu lịch trình trong mục Khám phá để truy cập nhanh tại đây.' : 'Bookmark routes in Explore to access them cleanly here.')}
          </Text>
        </View>
      );
    }

    return list.map((bp) => (
      <View key={bp.id} style={[styles.itemCard, { backgroundColor: cardBg, borderColor }]}>
        <View style={styles.itemHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.itemTitle, { color: textColor }]}>{bp.title}</Text>
            <Text style={[styles.itemSub, { color: textMuted }]}>
              {localizeCityName(bp.destinationCity, language)} · {bp.totalDays || 1}{language === 'vi' ? 'N' : 'D'} · {bp.stopCount || 0} {t('plan.stops')}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() =>
              modeType === 'liked' ? toggleLikeBlueprint?.(bp.id) : toggleSaveBlueprint?.(bp.id)
            }
            style={[styles.smallBtn, { borderColor }]}
          >
            <LucideIcon
              name={modeType === 'liked' ? 'heart' : 'bookmark'}
              size={15}
              color={modeType === 'liked' ? '#DC2626' : '#0B7A75'}
            />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          onPress={() => handleUseBlueprint(bp)}
          style={styles.usePlanBtn}
          activeOpacity={0.85}
        >
          <LucideIcon name="sparkles" size={14} color="#FFFFFF" />
          <Text style={styles.usePlanBtnText}>{t('account.useThisPlan')}</Text>
        </TouchableOpacity>
      </View>
    ));
  };

  return (
    <View testID="subscreen-saved-favorites" style={[styles.container, { backgroundColor: bg }]}>
      <View style={styles.header}>
        <TouchableOpacity
          testID="btn-close-saved-favorites"
          onPress={onClose}
          style={[styles.backBtn, { backgroundColor: cardBg, borderColor }]}
        >
          <LucideIcon name="arrow-left" size={18} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>
          {language === 'vi' ? 'Đã lưu & Yêu thích' : 'Saved & Favorites'}
        </Text>
        <View style={{ width: 42 }} />
      </View>

      <View style={styles.bodyPad}>
        <View style={[styles.segmentBar, { backgroundColor: isDark ? '#1C1D21' : '#E2E8F0' }]}>
          {[
            { id: 'plans', label: language === 'vi' ? 'Lịch trình' : 'Saved', count: savedBlueprints.length },
            { id: 'liked', label: language === 'vi' ? 'Đã thích' : 'Liked', count: likedBlueprints.length },
            { id: 'places', label: language === 'vi' ? 'Địa điểm' : 'Places', count: favoritePlaces.length },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                testID={`saved-tab-${tab.id}`}
                accessibilityLabel={`${tab.label} (${tab.count})`}
                onPress={() => setActiveTab(tab.id)}
                style={[
                  styles.segmentTab,
                  active && { backgroundColor: isDark ? '#FFFFFF' : '#0E1B2C' },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? (isDark ? '#0E1B2C' : '#FFFFFF') : textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: '700',
                    marginTop: 1,
                    color: active ? (isDark ? '#0B7A75' : '#A7F3D0') : textMuted,
                  }}
                >
                  {tab.count}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {activeTab === 'plans' && renderPlanList(savedBlueprints, 'saved')}
        {activeTab === 'liked' && renderPlanList(likedBlueprints, 'liked')}
        {activeTab === 'places' && (
          favoritePlaces.length === 0 ? (
            <View style={[styles.emptyBox, { backgroundColor: cardBg, borderColor }]}>
              <LucideIcon name="map-pin" size={28} color={textMuted} />
              <Text style={[styles.emptyTitle, { color: textColor }]}>{t('account.noFavoritePlaces')}</Text>
              <Text style={[styles.emptySub, { color: textMuted }]}>
                {language === 'vi'
                  ? 'Chạm vào ảnh địa điểm hoặc mở Khám phá → Địa điểm để lưu nơi yêu thích cho chuyến đi.'
                  : 'Tap any destination photo or use Explore → Locate to favorite spots for your next Plan.'}
              </Text>
            </View>
          ) : (
            favoritePlaces.map((pl, idx) => (
              <TouchableOpacity
                key={pl.placeKey || pl.id || idx}
                activeOpacity={0.85}
                onPress={() =>
                  setSelectedLocation({
                    ...pl,
                    fallbackPhotoUri: pl.imageUrl || pl.image || '',
                  })
                }
                style={[styles.placeRowCard, { backgroundColor: cardBg, borderColor }]}
              >
                <Image source={{ uri: resolveMobileSpotImage(pl) }} style={styles.placeThumb} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: textColor, lineHeight: 20 }]}>
                    {localizePlaceName(pl.name, language)}
                  </Text>
                  <Text style={[styles.itemSub, { color: textMuted }]} numberOfLines={2}>
                    {localizeCityName(pl.city, language) || (language === 'vi' ? 'Toàn cầu' : 'Worldwide')} · {translateLocateCategory(pl.category, t)}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => toggleFavoritePlace?.(pl)}
                  style={[styles.smallBtn, { borderColor }]}
                >
                  <LucideIcon name="heart" size={15} color="#DC2626" />
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          )
        )}
      </ScrollView>

      <LocationDetailModal
        visible={Boolean(selectedLocation)}
        target={selectedLocation}
        onClose={() => setSelectedLocation(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 110,
  },
  header: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  bodyPad: { paddingHorizontal: 16, marginBottom: 10 },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: 24,
    padding: 4,
  },
  segmentTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentText: { fontSize: 12, fontWeight: '800' },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40, gap: 12 },
  emptyBox: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 15.5, fontWeight: '800' },
  emptySub: { fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  itemCard: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  itemHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemTitle: { fontSize: 14.5, fontWeight: '800' },
  itemSub: { fontSize: 12, marginTop: 2 },
  smallBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  usePlanBtn: {
    height: 40,
    borderRadius: 12,
    backgroundColor: '#0E1B2C',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  usePlanBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  placeRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    gap: 12,
  },
  placeThumb: { width: 54, height: 54, borderRadius: 12 },
});
