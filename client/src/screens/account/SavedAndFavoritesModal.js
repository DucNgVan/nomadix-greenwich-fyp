import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image, StyleSheet } from 'react-native';
import { useThemeStore } from '../../stores/theme.store';
import { useBlueprintStore } from '../../stores/blueprint.store';
import { usePlacesStore } from '../../stores/places.store';
import LucideIcon from '../../components/common/LucideIcon';
import LocationDetailModal from '../../components/explore/LocationDetailModal';

export default function SavedAndFavoritesModal({ visible, onClose, onUsePlan }) {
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
            {modeType === 'liked' ? 'No Liked Plans Yet' : 'No Saved Plans Yet'}
          </Text>
          <Text style={[styles.emptySub, { color: textMuted }]}>
            {modeType === 'liked'
              ? 'Tap the heart on verified travel blueprints in Explore.'
              : 'Bookmark routes in Explore to access them cleanly here.'}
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
              {bp.destinationCity} · {bp.totalDays || 1}D · {bp.stopCount || 0} stops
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
          <Text style={styles.usePlanBtnText}>Use This Plan</Text>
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
        <Text style={[styles.headerTitle, { color: textColor }]}>Saved &amp; Favorites</Text>
        <View style={{ width: 42 }} />
      </View>

      <View style={styles.bodyPad}>
        <View style={[styles.segmentBar, { backgroundColor: isDark ? '#1C1D21' : '#E2E8F0' }]}>
          {[
            { id: 'plans', label: `Saved Plans (${savedBlueprints.length})` },
            { id: 'liked', label: `Liked Plans (${likedBlueprints.length})` },
            { id: 'places', label: `Saved Places (${favoritePlaces.length})` },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                testID={`saved-tab-${tab.id}`}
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
              <Text style={[styles.emptyTitle, { color: textColor }]}>No Favorite Places Yet</Text>
              <Text style={[styles.emptySub, { color: textMuted }]}>
                Tap any destination photo or use Explore → Locate to favorite spots for your next Plan.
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
                {pl.imageUrl || pl.image ? (
                  <Image source={{ uri: pl.imageUrl || pl.image }} style={styles.placeThumb} />
                ) : (
                  <View
                    style={[
                      styles.placeThumb,
                      {
                        backgroundColor: isDark ? '#24262C' : '#F1F5F9',
                        alignItems: 'center',
                        justifyContent: 'center',
                      },
                    ]}
                  >
                    <LucideIcon name="map-pin" size={18} color="#0B7A75" />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: textColor }]} numberOfLines={1}>
                    {pl.name}
                  </Text>
                  <Text style={[styles.itemSub, { color: textMuted }]} numberOfLines={1}>
                    {pl.city || 'Worldwide'} · {pl.category || 'Sights'}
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
    paddingVertical: 9,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentText: { fontSize: 11.5, fontWeight: '800' },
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
