export interface TrendingDestination {
  id: string;
  name: string;
  displayLabel: string;
  country: string;
  countryCode: string;
  flag: string;
  lat: number;
  lng: number;
  tagline: string;
  coverImage: string;
}

export interface WebCuratedSpot {
  id: string;
  name: string;
  city: string;
  country?: string;
  category: string;
  rating: number;
  address: string;
  lat?: number;
  lng?: number;
  image: string;
  gallery: string[];
  description?: string;
}

export interface CuratedHotelOption {
  id: string;
  name: string;
  area: string;
  tier: string;
  rating: number;
  pricePerNightVnd: number;
}

export const TRENDING_DESTINATIONS: TrendingDestination[] = [
  {
    id: 'trend-danang',
    name: 'Da Nang',
    displayLabel: 'Da Nang · Coastal & Bridges',
    country: 'Vietnam',
    countryCode: 'VN',
    flag: '🇻🇳',
    lat: 16.0544,
    lng: 108.2022,
    tagline: 'My Khe coast, Marble Mountains & street food',
    coverImage: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=1200&q=80',
  },
  {
    id: 'trend-vientiane',
    name: 'Vientiane',
    displayLabel: 'Vientiane (Viêng Chăn) · Mekong Calm',
    country: 'Laos',
    countryCode: 'LA',
    flag: '🇱🇦',
    lat: 17.9757,
    lng: 102.6331,
    tagline: 'Pha That Luang, Patuxai & Mekong sunsets',
    coverImage: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=1200&q=80',
  },
  {
    id: 'trend-hanoi',
    name: 'Hanoi',
    displayLabel: 'Hanoi · Heritage Old Quarter',
    country: 'Vietnam',
    countryCode: 'VN',
    flag: '🇻🇳',
    lat: 21.0285,
    lng: 105.8542,
    tagline: 'Hoan Kiem Lake, egg coffee & temples',
    coverImage: 'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?w=1200&q=80',
  },
  {
    id: 'trend-tokyo',
    name: 'Tokyo',
    displayLabel: 'Tokyo · Neon & Shrines',
    country: 'Japan',
    countryCode: 'JP',
    flag: '🇯🇵',
    lat: 35.6762,
    lng: 139.6503,
    tagline: 'Asakusa, Shibuya & Tsukiji food lanes',
    coverImage: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200&q=80',
  },
  {
    id: 'trend-seoul',
    name: 'Seoul',
    displayLabel: 'Seoul · Palaces & Cafes',
    country: 'South Korea',
    countryCode: 'KR',
    flag: '🇰🇷',
    lat: 37.5665,
    lng: 126.978,
    tagline: 'Gyeongbokgung, Bukchon & Hongdae',
    coverImage: 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?w=1200&q=80',
  },
  {
    id: 'trend-paris',
    name: 'Paris',
    displayLabel: 'Paris · Art & Boulevards',
    country: 'France',
    countryCode: 'FR',
    flag: '🇫🇷',
    lat: 48.8566,
    lng: 2.3522,
    tagline: 'Louvre, Seine walks & Montmartre',
    coverImage: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&q=80',
  },
  {
    id: 'trend-bali',
    name: 'Bali',
    displayLabel: 'Bali · Cliffs & Rice Terraces',
    country: 'Indonesia',
    countryCode: 'ID',
    flag: '🇮🇩',
    lat: -8.4095,
    lng: 115.1889,
    tagline: 'Ubud canopy, Uluwatu & coastal cafes',
    coverImage: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&q=80',
  },
];

const CITY_COVER_MAP: Array<[string, string]> = [
  ['da nang', 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=1200&q=80'],
  ['vientiane', 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=1200&q=80'],
  ['vieng chan', 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=1200&q=80'],
  ['viengkham', 'https://images.unsplash.com/photo-1528181304800-259b08848526?w=1200&q=80'],
  ['luang prabang', 'https://images.unsplash.com/photo-1563492065599-3520f775eeed?w=1200&q=80'],
  ['ha noi', 'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?w=1200&q=80'],
  ['hanoi', 'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?w=1200&q=80'],
  ['tokyo', 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200&q=80'],
  ['kyoto', 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&q=80'],
  ['seoul', 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?w=1200&q=80'],
  ['paris', 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&q=80'],
  ['bali', 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&q=80'],
  ['reykjavik', 'https://images.unsplash.com/photo-1476610182048-b716b8518aae?w=1200&q=80'],
  ['london', 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1200&q=80'],
];

const GENERIC_GALLERY = [
  'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&q=80',
  'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=600&q=80',
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80',
  'https://images.unsplash.com/photo-1528181304800-259b08848526?w=600&q=80',
  'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?w=600&q=80',
];

export function getCoverImageForCity(city: string): string {
  const norm = String(city || '').toLowerCase();
  for (const [key, url] of CITY_COVER_MAP) {
    if (norm.includes(key)) return url;
  }
  return 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1200&q=80';
}

export function getCityHotelsCatalog(city: string): CuratedHotelOption[] {
  const clean = String(city || 'Destination').trim() || 'Destination';
  const norm = clean.toLowerCase();

  if (norm.includes('vientiane') || norm.includes('vieng') || norm.includes('viengkham')) {
    return [
      { id: 'ht-vte-1', name: 'Settha Palace Hotel Vientiane', area: 'Chanthabuly Center', tier: 'Heritage 5★', rating: 4.8, pricePerNightVnd: 3200000 },
      { id: 'ht-vte-2', name: 'Crowne Plaza Vientiane Mekong', area: 'Samsenthai Riverside', tier: 'Luxury', rating: 4.7, pricePerNightVnd: 2650000 },
      { id: 'ht-vte-3', name: 'Lao Orchid Boutique Hotel', area: 'Mekong Night Market', tier: 'Boutique 4★', rating: 4.6, pricePerNightVnd: 1150000 },
      { id: 'ht-vte-4', name: 'Barn1920s Mekong Hostel & Lofts', area: 'Chao Anouvong Quarter', tier: 'Airbnb / Loft', rating: 4.5, pricePerNightVnd: 680000 },
    ];
  }

  if (norm.includes('da nang') || norm.includes('danang')) {
    return [
      { id: 'ht-dn-1', name: 'InterContinental Danang Sun Peninsula', area: 'Son Tra Peninsula', tier: 'Luxury 5★', rating: 4.9, pricePerNightVnd: 7500000 },
      { id: 'ht-dn-2', name: 'TIA Wellness & Spa My Khe', area: 'My Khe Beachfront', tier: 'Resort 5★', rating: 4.8, pricePerNightVnd: 4200000 },
      { id: 'ht-dn-3', name: 'Haian Beach Hotel & Sky Pool', area: 'Vo Nguyen Giap Ave', tier: 'Boutique 4★', rating: 4.7, pricePerNightVnd: 1450000 },
      { id: 'ht-dn-4', name: 'Han River Studio Loft & Kitchen', area: 'Hai Chau Center', tier: 'Airbnb / Loft', rating: 4.6, pricePerNightVnd: 820000 },
    ];
  }

  return [
    { id: `ht-${norm}-1`, name: `Grand ${clean} Central Hotel`, area: `${clean} Downtown`, tier: 'Boutique 4★', rating: 4.7, pricePerNightVnd: 1850000 },
    { id: `ht-${norm}-2`, name: `The ${clean} Heritage Suites`, area: `${clean} Old Quarter`, tier: 'Luxury 5★', rating: 4.8, pricePerNightVnd: 3100000 },
    { id: `ht-${norm}-3`, name: `${clean} Skyline Loft & Residence`, area: 'Cultural District', tier: 'Airbnb / Loft', rating: 4.6, pricePerNightVnd: 1200000 },
    { id: `ht-${norm}-4`, name: `Riverside House ${clean}`, area: 'Central Waterfront', tier: 'Boutique Stay', rating: 4.5, pricePerNightVnd: 950000 },
  ];
}

function makeGallery(mainUrl: string, seedIdx: number): string[] {
  return [
    mainUrl,
    GENERIC_GALLERY[(seedIdx + 1) % GENERIC_GALLERY.length],
    GENERIC_GALLERY[(seedIdx + 3) % GENERIC_GALLERY.length],
    GENERIC_GALLERY[(seedIdx + 5) % GENERIC_GALLERY.length],
  ];
}

export function getWebCitySpotsCatalog(
  city: string,
  country = 'Worldwide',
  coords?: { lat: number; lng: number } | null
): WebCuratedSpot[] {
  const clean = String(city || 'Destination').trim() || 'Destination';
  const norm = clean.toLowerCase();

  if (norm.includes('vientiane') || norm.includes('vieng')) {
    const raw: Array<Omit<WebCuratedSpot, 'city' | 'country' | 'gallery'>> = [
      { id: 'vte-sp-1', name: 'Pha That Luang Stupa', category: 'Sights', rating: 4.8, address: 'That Luang Rd, Vientiane', lat: 17.9765, lng: 102.6365, image: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=600&q=80' },
      { id: 'vte-sp-2', name: 'Patuxai Victory Monument', category: 'Sights', rating: 4.7, address: 'Lane Xang Ave, Vientiane', lat: 17.9708, lng: 102.6186, image: 'https://images.unsplash.com/photo-1563492065599-3520f775eeed?w=600&q=80' },
      { id: 'vte-sp-3', name: 'Wat Si Saket Monastery', category: 'Culture', rating: 4.7, address: 'Setthathirath Rd, Vientiane', lat: 17.9622, lng: 102.6113, image: 'https://images.unsplash.com/photo-1528181304800-259b08848526?w=600&q=80' },
      { id: 'vte-sp-4', name: 'COPE Visitor Centre', category: 'Culture', rating: 4.9, address: 'Khou Vieng Rd, Vientiane', lat: 17.9598, lng: 102.6202, image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&q=80' },
      { id: 'vte-sp-5', name: 'Mekong Riverside Night Market', category: 'Food', rating: 4.6, address: 'Quai Fa Ngum, Vientiane', lat: 17.9619, lng: 102.6024, image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=80' },
      { id: 'vte-sp-6', name: 'Kualao Heritage Restaurant', category: 'Food', rating: 4.7, address: '134 Samsenthai Rd, Vientiane', lat: 17.9672, lng: 102.6088, image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80' },
      { id: 'vte-sp-7', name: 'That Dam Cafe Quarter', category: 'Cafes', rating: 4.5, address: 'Chanthaburi Rd, Vientiane', lat: 17.9652, lng: 102.6095, image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80' },
      { id: 'vte-sp-8', name: 'Buddha Park Xieng Khuan', category: 'Nature', rating: 4.7, address: 'Tha Deua Rd, Vientiane', lat: 17.9125, lng: 102.7652, image: 'https://images.unsplash.com/photo-1540611025311-01df3cef54b5?w=600&q=80' },
    ];
    return raw.map((item, idx) => ({ ...item, city: clean, country: 'Laos', gallery: makeGallery(item.image, idx) }));
  }

  if (norm.includes('da nang') || norm.includes('danang')) {
    const raw: Array<Omit<WebCuratedSpot, 'city' | 'country' | 'gallery'>> = [
      { id: 'dn-sp-1', name: 'Dragon Bridge & Han Riverfront', category: 'Sights', rating: 4.8, address: 'Nguyen Van Linh, Da Nang', lat: 16.0611, lng: 108.2278, image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=600&q=80' },
      { id: 'dn-sp-2', name: 'My Khe Beach Promenade', category: 'Nature', rating: 4.8, address: 'Vo Nguyen Giap, Da Nang', lat: 16.0598, lng: 108.2468, image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80' },
      { id: 'dn-sp-3', name: 'Marble Mountains Sanctuary', category: 'Culture', rating: 4.7, address: '81 Huyen Tran Cong Chua, Da Nang', lat: 16.0033, lng: 108.2636, image: 'https://images.unsplash.com/photo-1528127269322-539801943592?w=600&q=80' },
      { id: 'dn-sp-4', name: 'Lady Buddha (Linh Ung Pagoda)', category: 'Culture', rating: 4.8, address: 'Son Tra Peninsula, Da Nang', lat: 16.1003, lng: 108.2779, image: 'https://images.unsplash.com/photo-1528181304800-259b08848526?w=600&q=80' },
      { id: 'dn-sp-5', name: 'Museum of Cham Sculpture', category: 'Culture', rating: 4.6, address: '2 2 Thang 9 St, Da Nang', lat: 16.0606, lng: 108.2236, image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&q=80' },
      { id: 'dn-sp-6', name: 'Madame Lan Riverside Kitchen', category: 'Food', rating: 4.7, address: '4 Bach Dang, Da Nang', lat: 16.0772, lng: 108.2244, image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80' },
      { id: 'dn-sp-7', name: '43 Factory Specialty Coffee', category: 'Cafes', rating: 4.7, address: '422 Ngo Thi Si, Da Nang', lat: 16.0462, lng: 108.2463, image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80' },
      { id: 'dn-sp-8', name: 'Helio Night Food Market', category: 'Food', rating: 4.5, address: '2 Thang 9 St, Da Nang', lat: 16.0389, lng: 108.2249, image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=80' },
    ];
    return raw.map((item, idx) => ({ ...item, city: 'Da Nang', country: 'Vietnam', gallery: makeGallery(item.image, idx) }));
  }

  const baseLat = coords && Number.isFinite(coords.lat) ? coords.lat : 16.0544;
  const baseLng = coords && Number.isFinite(coords.lng) ? coords.lng : 108.2022;
  const templates = [
    { suffix: 'Old Town Quarter & Square', category: 'Sights', rating: 4.7 },
    { suffix: 'Central Morning Market', category: 'Food', rating: 4.6 },
    { suffix: 'Heritage Culture Museum', category: 'Culture', rating: 4.6 },
    { suffix: 'Riverside Sunset Promenade', category: 'Nature', rating: 4.7 },
    { suffix: 'Specialty Coffee & Roastery', category: 'Cafes', rating: 4.6 },
    { suffix: 'Night Street Food Courtyard', category: 'Food', rating: 4.7 },
    { suffix: 'Historic Sanctuary & Park', category: 'Culture', rating: 4.5 },
    { suffix: 'Panoramic Hilltop Lookouts', category: 'Sights', rating: 4.8 },
  ];

  return templates.map((tpl, idx) => {
    const angle = (idx * Math.PI) / 4;
    const radius = 0.008 + (idx % 3) * 0.004;
    const img = GENERIC_GALLERY[idx % GENERIC_GALLERY.length];
    return {
      id: `cur-${norm.replace(/[^a-z0-9]+/g, '-')}-${idx + 1}`,
      name: `${clean} ${tpl.suffix}`,
      city: clean,
      country,
      category: tpl.category,
      rating: tpl.rating,
      address: `${clean} City Center`,
      lat: Number((baseLat + Math.sin(angle) * radius).toFixed(5)),
      lng: Number((baseLng + Math.cos(angle) * radius).toFixed(5)),
      image: img,
      gallery: makeGallery(img, idx),
    };
  });
}
