import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeStore } from '../../stores/theme.store';
import { usePlacesStore, resolveMobileSpotImage } from '../../stores/places.store';
import { useT, translateLocateCategory, localizePlaceName, localizeCityName } from '../../stores/language.store';
import LucideIcon from '../common/LucideIcon';

function normalizeKey(name, city) {
  const norm = (v) =>
    String(v || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  return `${norm(city || 'global') || 'global'}::${norm(name)}`;
}

export default function LocationDetailModal({
  visible = false,
  target = null,
  onClose,
}) {
  const { t, language } = useT();
  const { mode, colors: themeColors } = useThemeStore();
  const isDark = mode === 'dark';
  const favoritePlaces = usePlacesStore((s) => s.favoritePlaces) || [];
  const toggleFavoritePlace = usePlacesStore((s) => s.toggleFavoritePlace);
  const resolveLocationCard = usePlacesStore((s) => s.resolveLocationCard);

  const [resolved, setResolved] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !target) {
      setResolved(null);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    Promise.resolve(
      resolveLocationCard?.({
        name: target.name || target.locationName || target.title || '',
        city: target.city || '',
        lat: target.lat ?? null,
        lng: target.lng ?? null,
        fallbackPhotoUri: target.fallbackPhotoUri || target.image || target.photoUri || '',
      })
    )
      .then((res) => {
        if (!cancelled) setResolved(res || null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, target?.name, target?.locationName, target?.city, target?.fallbackPhotoUri, target?.image]);

  if (!visible || !target) return null;

  const place = resolved?.place || {
    id: target.id || normalizeKey(target.name || target.locationName, target.city),
    placeKey: normalizeKey(target.name || target.locationName, target.city),
    name: target.name || target.locationName || target.title || t('home.locationFallback'),
    city: target.city || '',
    category: target.category || 'Sights',
    address: target.address || target.city || '',
    lat: target.lat ?? null,
    lng: target.lng ?? null,
    rating: target.rating || 4.7,
    description: target.description || '',
    signatureDishes: target.signatureDishes || [],
    checkInCount: target.checkInCount || 0,
    image: target.image || target.fallbackPhotoUri || target.photoUri || null,
  };

  const fallbackImg = resolveMobileSpotImage(place);
  const photos =
    Array.isArray(resolved?.photos) && resolved.photos.length > 0
      ? resolved.photos
      : [
          {
            url: target.image || target.fallbackPhotoUri || target.photoUri || fallbackImg,
            source: 'LOCATE',
            provider: t('locateModal.travelerRef'),
          },
        ];

  const placeKey = place.placeKey || normalizeKey(place.name, place.city);
  const isFavorited = favoritePlaces.some(
    (f) => f.placeKey === placeKey || (place.id && f.id === place.id)
  );

  const bg = isDark ? '#121316' : '#F5F6F2';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const textColor = isDark ? '#FFFFFF' : themeColors?.text || '#0E1B2C';
  const textMuted = isDark ? '#94A3B8' : themeColors?.textMuted || '#5B6776';
  const borderColor = isDark ? '#2A2D35' : '#E3E6E0';

  const handleToggleFav = () => {
    toggleFavoritePlace?.({
      ...place,
      placeKey,
      imageUrl: photos[0]?.url || place.image || null,
      source: photos[0]?.source || 'LOCATE',
    });
  };

  return (
    <Modal visible={true} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView testID="location-detail-modal" style={[styles.root, { backgroundColor: bg }]}>
        {/* Top Bar */}
        <View style={[styles.header, { borderBottomColor: borderColor, backgroundColor: cardBg }]}>
          <TouchableOpacity
            testID="location-detail-close"
            onPress={onClose}
            style={[styles.iconBtn, { borderColor, backgroundColor: isDark ? '#24262C' : '#F8FAFC' }]}
          >
            <LucideIcon name="arrow-left" size={18} color={textColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: textColor }]} numberOfLines={1}>
            {t('locateModal.detailsTitle')}
          </Text>
          <TouchableOpacity
            testID="location-favorite-btn"
            accessibilityRole="button"
            accessibilityLabel={isFavorited ? t('locateModal.removeFavAria') : t('locateModal.saveFavAria')}
            onPress={handleToggleFav}
            style={[
              styles.iconBtn,
              {
                borderColor: isFavorited ? '#DC2626' : borderColor,
                backgroundColor: isFavorited ? '#FEF2F2' : isDark ? '#24262C' : '#F8FAFC',
              },
            ]}
          >
            <LucideIcon
              name="heart"
              size={18}
              color={isFavorited ? '#DC2626' : textMuted}
            />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
          {/* Photo Gallery (Community Contributed prioritized, fallback to Locate Search Photos) */}
          {loading ? (
            <View style={[styles.loadingBox, { backgroundColor: cardBg, borderColor }]}>
              <ActivityIndicator size="small" color="#0B7A75" />
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: textMuted }}>
                {t('locateModal.loadingPhotos')}
              </Text>
            </View>
          ) : photos.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {photos.map((ph, idx) => {
                const isCommunity = ph.source === 'USER_CONTRIBUTED';
                return (
                  <View
                    key={`${ph.url}-${idx}`}
                    style={[
                      styles.photoSlide,
                      {
                        width: photos.length === 1 ? 330 : 280,
                        backgroundColor: isDark ? '#1C1D21' : '#E2E8F0',
                      },
                    ]}
                  >
                    <Image source={{ uri: ph.url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <View
                      testID={idx === 0 ? 'location-photo-badge' : `location-photo-badge-${idx}`}
                      style={[
                        styles.originBadge,
                        { backgroundColor: isCommunity ? '#0B7A75' : 'rgba(14,27,44,0.78)' },
                      ]}
                    >
                      <LucideIcon name={isCommunity ? 'camera' : 'compass'} size={11} color="#FFFFFF" />
                      <Text style={styles.originBadgeText}>
                        {isCommunity ? t('locateModal.communityPhoto') : t('locateModal.locatePhoto')}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            <View style={[styles.loadingBox, { backgroundColor: cardBg, borderColor }]}>
              <LucideIcon name="map-pin" size={26} color={textMuted} />
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: textMuted }}>
                {t('locateModal.noPhotos')}
              </Text>
            </View>
          )}

          {/* Details Card */}
          <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
            <View style={styles.pillRow}>
              <View style={styles.catPill}>
                <Text style={styles.catPillText}>{translateLocateCategory(place.category, t).toUpperCase()}</Text>
              </View>
              <View style={styles.ratingPill}>
                <LucideIcon name="star" size={12} color="#F59E0B" />
                <Text style={styles.ratingText}>{Number(place.rating || 4.7).toFixed(1)}</Text>
              </View>
              {Number(place.checkInCount || 0) > 0 && (
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#0B7A75' }}>
                  {place.checkInCount} {t('locateModal.checkInsLabel')}
                </Text>
              )}
            </View>

            <Text style={[styles.placeName, { color: textColor }]}>{localizePlaceName(place.name, language)}</Text>

            <View style={styles.metaRow}>
              <LucideIcon name="map-pin" size={14} color="#0B7A75" />
              <Text style={[styles.addressText, { color: textMuted }]}>
                {place.address || localizeCityName(place.city, language) || t('locateModal.worldwideLocation')}
              </Text>
            </View>

            {place.description ? (
              <Text style={[styles.descText, { color: textColor }]}>{place.description}</Text>
            ) : (
              <Text style={[styles.descText, { color: textMuted }]}>
                {t('locateModal.defaultDesc')}
              </Text>
            )}

            {Array.isArray(place.signatureDishes) && place.signatureDishes.length > 0 && (
              <View style={styles.dishesWrap}>
                <Text style={[styles.dishesTitle, { color: textMuted }]}>{t('locateModal.localHighlights')}</Text>
                <View style={styles.dishesRow}>
                  {place.signatureDishes.map((dish) => (
                    <View
                      key={dish}
                      style={[
                        styles.dishChip,
                        { backgroundColor: isDark ? '#24262C' : '#F1F5F9', borderColor },
                      ]}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: textColor }}>{dish}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <TouchableOpacity
              onPress={handleToggleFav}
              activeOpacity={0.85}
              style={[
                styles.primaryCta,
                {
                  backgroundColor: isFavorited ? '#DC2626' : '#0E1B2C',
                },
              ]}
            >
              <LucideIcon name="heart" size={16} color="#FFFFFF" />
              <Text style={styles.primaryCtaText}>
                {isFavorited ? t('locateModal.saved') : t('locateModal.favorite')}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '800', flex: 1, textAlign: 'center' },
  scrollBody: { padding: 16, gap: 14 },
  loadingBox: {
    height: 210,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  photoSlide: {
    height: 230,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  originBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  originBadgeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 10,
  },
  pillRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  catPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#0E1B2C',
  },
  catPillText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.4 },
  ratingPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 12, fontWeight: '800', color: '#D97706' },
  placeName: { fontSize: 20, fontWeight: '900', letterSpacing: -0.4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  addressText: { fontSize: 12.5, fontWeight: '600', flex: 1 },
  descText: { fontSize: 13.5, lineHeight: 20 },
  dishesWrap: { marginTop: 4, gap: 6 },
  dishesTitle: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7 },
  dishesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dishChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, borderWidth: 1 },
  primaryCta: {
    marginTop: 8,
    height: 48,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryCtaText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
