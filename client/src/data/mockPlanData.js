/**
 * Mock Plan Data for Destinations, Categories & Spots
 * Provides rich offline fallback data for realistic trip planning & execution
 */

export const MOCK_COUNTRIES = [
  { id: 'all', code: 'ALL', name: 'All Destinations', flag: '🌍' },
  { id: 'VN', code: 'VN', name: 'Việt Nam', flag: '🇻🇳' },
  { id: 'LA', code: 'LA', name: 'Lào', flag: '🇱🇦', aliases: ['Laos', 'Lao'] },
  { id: 'TH', code: 'TH', name: 'Thái Lan', flag: '🇹🇭', aliases: ['Thailand'] },
  { id: 'KH', code: 'KH', name: 'Campuchia', flag: '🇰🇭', aliases: ['Cambodia'] },
  { id: 'SG', code: 'SG', name: 'Singapore', flag: '🇸🇬' },
  { id: 'MY', code: 'MY', name: 'Malaysia', flag: '🇲🇾' },
  { id: 'ID', code: 'ID', name: 'Indonesia', flag: '🇮🇩' },
  { id: 'PH', code: 'PH', name: 'Philippines', flag: '🇵🇭' },
  { id: 'JP', code: 'JP', name: 'Nhật Bản', flag: '🇯🇵', aliases: ['Japan'] },
  { id: 'KR', code: 'KR', name: 'Hàn Quốc', flag: '🇰🇷', aliases: ['South Korea', 'Korea'] },
  { id: 'CN', code: 'CN', name: 'Trung Quốc', flag: '🇨🇳', aliases: ['China'] },
  { id: 'TW', code: 'TW', name: 'Đài Loan', flag: '🇹🇼', aliases: ['Taiwan'] },
  { id: 'HK', code: 'HK', name: 'Hồng Kông', flag: '🇭🇰', aliases: ['Hong Kong'] },
  { id: 'IN', code: 'IN', name: 'Ấn Độ', flag: '🇮🇳', aliases: ['India'] },
  { id: 'AE', code: 'AE', name: 'UAE (Dubai)', flag: '🇦🇪', aliases: ['United Arab Emirates'] },
  { id: 'FR', code: 'FR', name: 'Pháp', flag: '🇫🇷', aliases: ['France'] },
  { id: 'IT', code: 'IT', name: 'Ý', flag: '🇮🇹', aliases: ['Italy'] },
  { id: 'GB', code: 'GB', name: 'Vương quốc Anh', flag: '🇬🇧', aliases: ['United Kingdom', 'UK'] },
  { id: 'DE', code: 'DE', name: 'Đức', flag: '🇩🇪', aliases: ['Germany'] },
  { id: 'ES', code: 'ES', name: 'Tây Ban Nha', flag: '🇪🇸', aliases: ['Spain'] },
  { id: 'CH', code: 'CH', name: 'Thụy Sĩ', flag: '🇨🇭', aliases: ['Switzerland'] },
  { id: 'NL', code: 'NL', name: 'Hà Lan', flag: '🇳🇱', aliases: ['Netherlands'] },
  { id: 'PT', code: 'PT', name: 'Bồ Đào Nha', flag: '🇵🇹', aliases: ['Portugal'] },
  { id: 'CZ', code: 'CZ', name: 'Séc', flag: '🇨🇿', aliases: ['Czechia', 'Czech Republic'] },
  { id: 'IS', code: 'IS', name: 'Iceland', flag: '🇮🇸' },
  { id: 'TR', code: 'TR', name: 'Thổ Nhĩ Kỳ', flag: '🇹🇷', aliases: ['Turkey'] },
  { id: 'US', code: 'US', name: 'Hoa Kỳ', flag: '🇺🇸', aliases: ['United States', 'USA'] },
  { id: 'CA', code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { id: 'AU', code: 'AU', name: 'Úc', flag: '🇦🇺', aliases: ['Australia'] },
  { id: 'NZ', code: 'NZ', name: 'New Zealand', flag: '🇳🇿' },
  { id: 'BR', code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { id: 'PE', code: 'PE', name: 'Peru', flag: '🇵🇪' },
  { id: 'EG', code: 'EG', name: 'Ai Cập', flag: '🇪🇬', aliases: ['Egypt'] },
  { id: 'ZA', code: 'ZA', name: 'Nam Phi', flag: '🇿🇦', aliases: ['South Africa'] },
];

export const MOCK_CITIES = [
  // Việt Nam
  { id: 'danang', name: 'Đà Nẵng', country: 'Việt Nam', code: 'VN', lat: 16.0544, lng: 108.2022, isTrending: true, spotsCount: 7 },
  { id: 'hanoi', name: 'Hà Nội', country: 'Việt Nam', code: 'VN', lat: 21.0285, lng: 105.8542, isTrending: true, spotsCount: 10 },
  { id: 'hoian', name: 'Hội An', country: 'Việt Nam', code: 'VN', lat: 15.8801, lng: 108.338, isTrending: true, spotsCount: 5 },
  { id: 'hcmc', name: 'TP. Hồ Chí Minh', country: 'Việt Nam', code: 'VN', lat: 10.7769, lng: 106.7009, isTrending: true, spotsCount: 6 },
  { id: 'dalat', name: 'Đà Lạt', country: 'Việt Nam', code: 'VN', lat: 11.9404, lng: 108.4583, isTrending: true, spotsCount: 5 },
  { id: 'nhatrang', name: 'Nha Trang', country: 'Việt Nam', code: 'VN', lat: 12.2388, lng: 109.1967, isTrending: false, spotsCount: 4 },
  { id: 'phuquoc', name: 'Phú Quốc', country: 'Việt Nam', code: 'VN', lat: 10.2899, lng: 103.984, isTrending: false, spotsCount: 4 },
  { id: 'sapa', name: 'Sa Pa', country: 'Việt Nam', code: 'VN', lat: 22.3364, lng: 103.8438, isTrending: false, spotsCount: 4 },

  // Lào & Campuchia
  { id: 'vientiane', name: 'Vientiane', country: 'Lào', code: 'LA', lat: 17.9667, lng: 102.6, isTrending: true, spotsCount: 6, aliases: ['Viêng Chăn', 'Vieng Chan', 'Viengchan'] },
  { id: 'luangprabang', name: 'Luang Prabang', country: 'Lào', code: 'LA', lat: 19.8856, lng: 102.1347, isTrending: true, spotsCount: 5, aliases: ['Luông Pha Băng'] },
  { id: 'vangvieng', name: 'Vang Vieng', country: 'Lào', code: 'LA', lat: 18.9235, lng: 102.4478, isTrending: false, spotsCount: 4 },
  { id: 'phnompenh', name: 'Phnom Penh', country: 'Campuchia', code: 'KH', lat: 11.5564, lng: 104.9282, isTrending: false, spotsCount: 5, aliases: ['Phnôm Pênh'] },
  { id: 'siemreap', name: 'Siem Reap', country: 'Campuchia', code: 'KH', lat: 13.3633, lng: 103.8564, isTrending: true, spotsCount: 6, aliases: ['Xiêm Riệp'] },

  // Nhật Bản
  { id: 'tokyo', name: 'Tokyo', country: 'Nhật Bản', code: 'JP', lat: 35.6762, lng: 139.6503, isTrending: true, spotsCount: 5 },
  { id: 'kyoto', name: 'Kyoto', country: 'Nhật Bản', code: 'JP', lat: 35.0116, lng: 135.7681, isTrending: true, spotsCount: 5 },
  { id: 'osaka', name: 'Osaka', country: 'Nhật Bản', code: 'JP', lat: 34.6937, lng: 135.5023, isTrending: false, spotsCount: 4 },
  { id: 'sapporo', name: 'Sapporo', country: 'Nhật Bản', code: 'JP', lat: 43.0618, lng: 141.3545, isTrending: false, spotsCount: 4 },

  // Pháp
  { id: 'paris', name: 'Paris', country: 'Pháp', code: 'FR', lat: 48.8566, lng: 2.3522, isTrending: true, spotsCount: 4 },
  { id: 'nice', name: 'Nice', country: 'Pháp', code: 'FR', lat: 43.7102, lng: 7.262, isTrending: false, spotsCount: 4 },
  { id: 'lyon', name: 'Lyon', country: 'Pháp', code: 'FR', lat: 45.764, lng: 4.8357, isTrending: false, spotsCount: 3 },

  // Ý
  { id: 'rome', name: 'Rome', country: 'Ý', code: 'IT', lat: 41.9028, lng: 12.4964, isTrending: true, spotsCount: 4 },
  { id: 'venice', name: 'Venice', country: 'Ý', code: 'IT', lat: 45.4408, lng: 12.3155, isTrending: false, spotsCount: 4 },
  { id: 'florence', name: 'Florence', country: 'Ý', code: 'IT', lat: 43.7696, lng: 11.2558, isTrending: false, spotsCount: 4 },
  { id: 'milan', name: 'Milan', country: 'Ý', code: 'IT', lat: 45.4642, lng: 9.19, isTrending: false, spotsCount: 4 },

  // Hoa Kỳ & Canada
  { id: 'newyork', name: 'New York', country: 'Hoa Kỳ', code: 'US', lat: 40.7128, lng: -74.006, isTrending: true, spotsCount: 6 },
  { id: 'sanfrancisco', name: 'San Francisco', country: 'Hoa Kỳ', code: 'US', lat: 37.7749, lng: -122.4194, isTrending: true, spotsCount: 5 },
  { id: 'losangeles', name: 'Los Angeles', country: 'Hoa Kỳ', code: 'US', lat: 34.0522, lng: -118.2437, isTrending: false, spotsCount: 5 },
  { id: 'chicago', name: 'Chicago', country: 'Hoa Kỳ', code: 'US', lat: 41.8781, lng: -87.6298, isTrending: false, spotsCount: 4 },
  { id: 'miami', name: 'Miami', country: 'Hoa Kỳ', code: 'US', lat: 25.7617, lng: -80.1918, isTrending: false, spotsCount: 4 },
  { id: 'vancouver', name: 'Vancouver', country: 'Canada', code: 'CA', lat: 49.2827, lng: -123.1207, isTrending: false, spotsCount: 4 },

  // Vương quốc Anh
  { id: 'london', name: 'London', country: 'Vương quốc Anh', code: 'GB', lat: 51.5074, lng: -0.1278, isTrending: true, spotsCount: 6 },
  { id: 'edinburgh', name: 'Edinburgh', country: 'Vương quốc Anh', code: 'GB', lat: 55.9533, lng: -3.1883, isTrending: false, spotsCount: 4 },
  { id: 'manchester', name: 'Manchester', country: 'Vương quốc Anh', code: 'GB', lat: 53.4808, lng: -2.2426, isTrending: false, spotsCount: 3 },

  // Thái Lan & Đông Nam Á / Châu Á khác
  { id: 'bangkok', name: 'Bangkok', country: 'Thái Lan', code: 'TH', lat: 13.7563, lng: 100.5018, isTrending: true, spotsCount: 6 },
  { id: 'chiangmai', name: 'Chiang Mai', country: 'Thái Lan', code: 'TH', lat: 18.7883, lng: 98.9853, isTrending: false, spotsCount: 4 },
  { id: 'phuket', name: 'Phuket', country: 'Thái Lan', code: 'TH', lat: 7.8804, lng: 98.3923, isTrending: false, spotsCount: 4 },
  { id: 'singapore', name: 'Singapore', country: 'Singapore', code: 'SG', lat: 1.3521, lng: 103.8198, isTrending: true, spotsCount: 5 },
  { id: 'kualalumpur', name: 'Kuala Lumpur', country: 'Malaysia', code: 'MY', lat: 3.139, lng: 101.6869, isTrending: false, spotsCount: 5 },
  { id: 'bali', name: 'Denpasar (Bali)', country: 'Indonesia', code: 'ID', lat: -8.65, lng: 115.2167, isTrending: true, spotsCount: 6, aliases: ['Bali', 'Ubud'] },
  { id: 'manila', name: 'Manila', country: 'Philippines', code: 'PH', lat: 14.5995, lng: 120.9842, isTrending: false, spotsCount: 4 },
  { id: 'beijing', name: 'Beijing', country: 'Trung Quốc', code: 'CN', lat: 39.9042, lng: 116.4074, isTrending: false, spotsCount: 6, aliases: ['Bắc Kinh'] },
  { id: 'shanghai', name: 'Shanghai', country: 'Trung Quốc', code: 'CN', lat: 31.2304, lng: 121.4737, isTrending: false, spotsCount: 6, aliases: ['Thượng Hải'] },
  { id: 'taipei', name: 'Taipei', country: 'Đài Loan', code: 'TW', lat: 25.033, lng: 121.5654, isTrending: true, spotsCount: 5, aliases: ['Đài Bắc'] },
  { id: 'hongkong', name: 'Hong Kong', country: 'Hồng Kông', code: 'HK', lat: 22.3193, lng: 114.1694, isTrending: true, spotsCount: 5, aliases: ['Hồng Kông'] },
  { id: 'seoul', name: 'Seoul', country: 'Hàn Quốc', code: 'KR', lat: 37.5665, lng: 126.978, isTrending: true, spotsCount: 6 },
  { id: 'busan', name: 'Busan', country: 'Hàn Quốc', code: 'KR', lat: 35.1796, lng: 129.0756, isTrending: false, spotsCount: 4 },
  { id: 'jeju', name: 'Jeju', country: 'Hàn Quốc', code: 'KR', lat: 33.4996, lng: 126.5312, isTrending: false, spotsCount: 4 },
  { id: 'newdelhi', name: 'New Delhi', country: 'Ấn Độ', code: 'IN', lat: 28.6139, lng: 77.209, isTrending: false, spotsCount: 5 },
  { id: 'dubai', name: 'Dubai', country: 'UAE (Dubai)', code: 'AE', lat: 25.2048, lng: 55.2708, isTrending: true, spotsCount: 6 },

  // Úc, New Zealand & Châu Âu / Mỹ Latinh / Châu Phi
  { id: 'sydney', name: 'Sydney', country: 'Úc', code: 'AU', lat: -33.8688, lng: 151.2093, isTrending: true, spotsCount: 5 },
  { id: 'melbourne', name: 'Melbourne', country: 'Úc', code: 'AU', lat: -37.8136, lng: 144.9631, isTrending: false, spotsCount: 4 },
  { id: 'auckland', name: 'Auckland', country: 'New Zealand', code: 'NZ', lat: -36.8485, lng: 174.7633, isTrending: false, spotsCount: 4 },
  { id: 'berlin', name: 'Berlin', country: 'Đức', code: 'DE', lat: 52.52, lng: 13.405, isTrending: false, spotsCount: 4 },
  { id: 'munich', name: 'Munich', country: 'Đức', code: 'DE', lat: 48.1351, lng: 11.582, isTrending: false, spotsCount: 4 },
  { id: 'barcelona', name: 'Barcelona', country: 'Tây Ban Nha', code: 'ES', lat: 41.3874, lng: 2.1686, isTrending: true, spotsCount: 5 },
  { id: 'madrid', name: 'Madrid', country: 'Tây Ban Nha', code: 'ES', lat: 40.4168, lng: -3.7038, isTrending: false, spotsCount: 4 },
  { id: 'zurich', name: 'Zurich', country: 'Thụy Sĩ', code: 'CH', lat: 47.3769, lng: 8.5417, isTrending: false, spotsCount: 4 },
  { id: 'geneva', name: 'Geneva', country: 'Thụy Sĩ', code: 'CH', lat: 46.2044, lng: 6.1432, isTrending: false, spotsCount: 3 },
  { id: 'amsterdam', name: 'Amsterdam', country: 'Hà Lan', code: 'NL', lat: 52.3676, lng: 4.9041, isTrending: true, spotsCount: 5 },
  { id: 'lisbon', name: 'Lisbon', country: 'Bồ Đào Nha', code: 'PT', lat: 38.7223, lng: -9.1393, isTrending: false, spotsCount: 5 },
  { id: 'prague', name: 'Prague', country: 'Séc', code: 'CZ', lat: 50.0755, lng: 14.4378, isTrending: false, spotsCount: 5 },
  { id: 'reykjavik', name: 'Reykjavik', country: 'Iceland', code: 'IS', lat: 64.1466, lng: -21.9426, isTrending: false, spotsCount: 4 },
  { id: 'istanbul', name: 'Istanbul', country: 'Thổ Nhĩ Kỳ', code: 'TR', lat: 41.0082, lng: 28.9784, isTrending: true, spotsCount: 5 },
  { id: 'rio', name: 'Rio de Janeiro', country: 'Brazil', code: 'BR', lat: -22.9068, lng: -43.1729, isTrending: false, spotsCount: 5 },
  { id: 'cusco', name: 'Cusco', country: 'Peru', code: 'PE', lat: -13.5319, lng: -71.9675, isTrending: false, spotsCount: 5 },
  { id: 'cairo', name: 'Cairo', country: 'Ai Cập', code: 'EG', lat: 30.0444, lng: 31.2357, isTrending: false, spotsCount: 5 },
  { id: 'capetown', name: 'Cape Town', country: 'Nam Phi', code: 'ZA', lat: -33.9249, lng: 18.4241, isTrending: false, spotsCount: 5 },
];

export const MOCK_SPOTS_BY_CITY = {
  'Đà Nẵng': {
    stay: {
      name: 'Khai Tri Boutique Hotel',
      address: 'Bạch Đằng, Hải Châu, Đà Nẵng',
      rating: 4.9,
      reviewsCount: 820,
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=400&auto=format&fit=crop',
    },
    suggestedHotels: [
      { id: 'dn-h1', name: 'Khai Tri Boutique Hotel', address: 'Bạch Đằng, Hải Châu, Đà Nẵng', rating: 4.9 },
      { id: 'dn-h2', name: 'Novotel Danang Premier', address: '36 Bạch Đằng, Hải Châu, Đà Nẵng', rating: 4.8 },
      { id: 'dn-h3', name: 'Haian Beach Hotel & Spa', address: '278 Võ Nguyên Giáp, Ngũ Hành Sơn, Đà Nẵng', rating: 4.8 },
      { id: 'dn-h4', name: 'Vinpearl Resort & Spa', address: 'Trường Sa, Hoà Hải, Ngũ Hành Sơn, Đà Nẵng', rating: 4.9 },
    ],
    categories: [
      {
        id: 'beaches',
        name: 'Beaches & Nature',
        count: 2,
        stackThumbnails: [
          'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?q=80&w=200&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=200&auto=format&fit=crop',
        ],
        spots: [
          {
            id: 'spot-my-khe',
            testId: 'spot-card-my-khe',
            name: 'My Khe Beach',
            subtitle: 'Sơn Trà • Free Entry',
            rating: 4.8,
            duration: 2.0,
            lat: 16.059,
            lng: 108.243,
            address: 'Võ Nguyên Giáp, Phước Mỹ, Sơn Trà, Đà Nẵng',
            description: "My Khe Beach is one of Asia's most celebrated coastlines, featuring 10km of fine white sands, mild waves, and coconut palm promenades with views of Son Tra Peninsula.",
            rate: 3,
            kinds: 'natural,beaches,urban_environment',
            image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-son-tra',
            testId: 'spot-card-son-tra',
            name: 'Son Tra Peninsula (Lady Buddha)',
            subtitle: 'Linh Ung Pagoda • View',
            rating: 4.9,
            duration: 2.5,
            lat: 16.102,
            lng: 108.277,
            address: 'Hoàng Sa, Thọ Quang, Sơn Trà, Đà Nẵng',
            description: 'Son Tra Peninsula features the iconic 67-meter white marble Lady Buddha statue at Linh Ung Pagoda, sacred Buddhist shrines, and breathtaking 360° views across Da Nang Bay.',
            rate: 3,
            kinds: 'religion,buddhist_temples,historic,monuments,natural',
            image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Chua_Linh_Ung_Da_Nang.jpg/640px-Chua_Linh_Ung_Da_Nang.jpg?landmark=linh-ung-pagoda',
          },
          {
            id: 'spot-marble-mountains',
            testId: 'spot-card-marble-mountains',
            name: 'Marble Mountains (Ngũ Hành Sơn)',
            subtitle: 'Hòa Hải • Caves & Pagodas',
            rating: 4.9,
            duration: 3.0,
            lat: 16.004,
            lng: 108.263,
            address: 'Huyền Trân Công Chúa, Hòa Hải, Ngũ Hành Sơn, Đà Nẵng',
            description: 'Cluster of 5 limestone hills named after the five elements (Metal, Wood, Water, Fire, Earth), housing sacred caves, Huyen Khong sanctuary, and ancient pagodas.',
            rate: 3,
            kinds: 'natural,mountain_peaks,geological_formations,religion',
            image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Ngu_hanh_son_toan_canh.jpg/640px-Ngu_hanh_son_toan_canh.jpg?landmark=marble-mountains',
          },
          {
            id: 'spot-non-nuoc',
            testId: 'spot-card-non-nuoc',
            name: 'Non Nuoc Beach',
            subtitle: 'Ngũ Hành Sơn • Pure Sands',
            rating: 4.8,
            duration: 2.0,
            lat: 16.012,
            lng: 108.271,
            address: 'Trường Sa, Hòa Hải, Ngũ Hành Sơn, Đà Nẵng',
            description: 'Pristine beach with turquoise gentle waters stretching along the foot of the Marble Mountains, ideal for surfing and tranquil seaside strolls.',
            rate: 2,
            kinds: 'natural,beaches',
            image: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
      {
        id: 'landmarks',
        name: 'Landmarks & History',
        count: 7,
        stackThumbnails: [
          'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/C%E1%BA%A7u_R%E1%BB%93ng.jpg/640px-C%E1%BA%A7u_R%E1%BB%93ng.jpg?landmark=dragon-bridge',
        ],
        spots: [
          {
            id: 'spot-dragon-bridge',
            testId: 'spot-card-dragon-bridge',
            name: 'Dragon Bridge (Cầu Rồng)',
            subtitle: 'Hải Châu • Fire Show',
            rating: 4.9,
            duration: 1.5,
            lat: 16.061,
            lng: 108.227,
            address: 'Cầu Rồng, Phước Ninh, Hải Châu, Đà Nẵng',
            description: 'The Dragon Bridge (Vietnamese: Cầu Rồng) spans 666 meters across the Han River. Inspired by the Ly Dynasty dragon, it breathes dramatic plumes of fire and water every weekend at 21:00.',
            rate: 3,
            kinds: 'bridges,architecture,cultural,interesting_places',
            image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/C%E1%BA%A7u_R%E1%BB%93ng.jpg/640px-C%E1%BA%A7u_R%E1%BB%93ng.jpg?landmark=dragon-bridge',
          },
          {
            id: 'spot-cham-museum',
            testId: 'spot-card-cham-museum',
            name: 'Museum of Cham Sculpture',
            subtitle: 'Bình Hiên, Hải Châu • Cham Relics',
            rating: 4.8,
            duration: 1.5,
            lat: 16.0601,
            lng: 108.2231,
            address: 'Số 2 đường 2 Tháng 9, Bình Hiên, Hải Châu, Đà Nẵng',
            description: 'Founded by the French École française d\'Extrême-Orient in 1915, this museum houses the world\'s largest collection of Cham stone sculpture dating from the 7th to 15th centuries.',
            rate: 3,
            kinds: 'cultural,museums,historic,interesting_places',
            image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/Da_Nang_Museum_of_Cham_Sculpture.JPG/640px-Da_Nang_Museum_of_Cham_Sculpture.JPG?landmark=cham-sculpture',
          },
          {
            id: 'spot-ba-na',
            testId: 'spot-card-ba-na',
            name: 'Ba Na Hills (Golden Bridge)',
            subtitle: 'Hòa Vang • Cable car',
            rating: 4.9,
            duration: 4.0,
            lat: 15.998,
            lng: 108.016,
            address: 'Tuyến cáp treo Bà Nà Hills, Hòa Phú, Hòa Vang, Đà Nẵng',
            description: 'Ba Na Hills mountain resort perched at 1,487m elevation, world-famous for the Golden Bridge (Cầu Vàng) cradled by giant stone hands, French Village, and scenic cable car network.',
            rate: 3,
            kinds: 'architecture,cultural,view_points,interesting_places',
            image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Linh_Ung_Pagoda.jpg/640px-Linh_Ung_Pagoda.jpg?landmark=bana-hills-golden-bridge',
          },
          {
            id: 'spot-trung-vuong',
            testId: 'spot-card-trung-vuong',
            name: 'Nhà hát Trưng Vương (Theatre)',
            subtitle: 'Hải Châu • Performing Arts',
            rating: 4.6,
            duration: 1.5,
            lat: 16.0688,
            lng: 108.2207,
            address: '84 Hùng Vương, Hải Châu 1, Hải Châu, Đà Nẵng',
            description: 'Historic cultural theatre of Da Nang hosting national performing arts, musicals, and symphony concerts.',
            rate: 2,
            kinds: 'cultural,theatres,interesting_places',
            image: 'https://images.unsplash.com/photo-1514306191717-452ec28c7814?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-thuan-phuoc',
            testId: 'spot-card-thuan-phuoc',
            name: 'Cầu Thuận Phước (Suspension Bridge)',
            subtitle: 'Hải Châu - Sơn Trà • Sea View',
            rating: 4.8,
            duration: 1.0,
            lat: 16.0919,
            lng: 108.222,
            address: 'Cầu Thuận Phước, Thuận Phước, Hải Châu, Đà Nẵng',
            description: 'Vietnam\'s longest suspension bridge bridging the Han river estuary where it meets Da Nang Bay, offering stunning sunset views.',
            rate: 3,
            kinds: 'bridges,architecture,interesting_places',
            image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Thuan_Phuoc_Bridge.jpg/640px-Thuan_Phuoc_Bridge.jpg?landmark=thuan-phuoc-bridge',
          },
          {
            id: 'spot-song-han',
            testId: 'spot-card-song-han',
            name: 'Cầu Sông Hàn (Swing Bridge)',
            subtitle: 'Hải Châu • Night Skyline',
            rating: 4.8,
            duration: 1.0,
            lat: 16.0722,
            lng: 108.2255,
            address: 'Cầu Sông Hàn, An Hải Bắc, Sơn Trà, Đà Nẵng',
            description: 'Vietnam\'s first swing bridge built entirely by Vietnamese engineers and citizens, rotating 90 degrees at midnight on weekends for river traffic.',
            rate: 3,
            kinds: 'bridges,architecture,cultural',
            image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Song_Han_bridge_at_night.jpg/640px-Song_Han_bridge_at_night.jpg?landmark=song-han-bridge',
          },
          {
            id: 'spot-da-nang-cathedral',
            testId: 'spot-card-da-nang-cathedral',
            name: 'Nhà thờ Chính tòa (Con Gà Pink Church)',
            subtitle: 'Hải Châu • Gothic Architecture',
            rating: 4.7,
            duration: 1.0,
            lat: 16.0667,
            lng: 108.2231,
            address: '156 Trần Phú, Hải Châu 1, Hải Châu, Đà Nẵng',
            description: 'Built by French priest Louis Vallet in 1923, this distinctive pastel pink Gothic cathedral features a rooster weather vane atop its 70m bell tower.',
            rate: 3,
            kinds: 'religion,cathedrals,architecture,historic',
            image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Nha_Tho_Con_Ga_Da_Nang.JPG/640px-Nha_Tho_Con_Ga_Da_Nang.JPG?landmark=pink-church',
          },
        ],
      },
      {
        id: 'dining',
        name: 'Local Food & Dining',
        count: 4,
        stackThumbnails: [
          'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=200&auto=format&fit=crop',
        ],
        spots: [
          {
            id: 'spot-madame-lan',
            testId: 'spot-card-madame-lan',
            name: 'Madame Lan Restaurant',
            subtitle: 'Mì Quảng • Bánh Xèo',
            rating: 4.8,
            duration: 1.0,
            lat: 16.082,
            lng: 108.221,
            address: '04 Bạch Đằng, Thạch Thang, Hải Châu, Đà Nẵng',
            description: 'Authentic Central Vietnamese culinary haven housed in ancient Hoi An-style tiled roofs, serving legendary Mì Quảng noodles, crispy Bánh Xèo, and fresh seafood specialties.',
            rate: 2,
            kinds: 'food,restaurants,cultural',
            image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=400&auto=format&fit=crop',
            isMeal: true,
          },
          {
            id: 'spot-son-tra-market',
            testId: 'spot-card-son-tra-market',
            name: 'Chợ Đêm Sơn Trà',
            subtitle: 'Hải sản • Quà lưu niệm',
            rating: 4.7,
            duration: 1.5,
            lat: 16.063,
            lng: 108.232,
            address: 'Mai Hắc Đế, An Hải Trung, Sơn Trà, Đà Nẵng',
            description: 'Bustling night market located right by the Dragon Bridge tail, packed with sizzling street food stalls, fresh seafood BBQ, handicrafts, and live acoustic music.',
            rate: 2,
            kinds: 'food,markets,cultural,nightlife',
            image: 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-con-market',
            testId: 'spot-card-con-market',
            name: 'Chợ Cồn (Con Market Food Court)',
            subtitle: 'Hải Châu • Street Food Paradise',
            rating: 4.8,
            duration: 1.5,
            lat: 16.0683,
            lng: 108.2142,
            address: 'Góc Hùng Vương - Ông Ích Khiêm, Hải Châu, Đà Nẵng',
            description: 'The ultimate foodie epicenter of Da Nang, featuring over 100 food vendors serving Bún mắm nêm, bánh bột lọc, ốc hút, and chè sầu riêng.',
            rate: 3,
            kinds: 'food,markets,cultural',
            image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=400&auto=format&fit=crop',
            isMeal: true,
          },
          {
            id: 'spot-ba-duong',
            testId: 'spot-card-ba-duong',
            name: 'Bánh xèo Bà Dưỡng',
            subtitle: 'Hoàng Diệu • Nem lụi & Bánh xèo',
            rating: 4.7,
            duration: 1.0,
            lat: 16.0592,
            lng: 108.214,
            address: 'K280/23 Hoàng Diệu, Bình Hiên, Hải Châu, Đà Nẵng',
            description: 'Legendary 40-year-old culinary institution tucked inside an alley, famous across Vietnam for crispy yellow rice pancakes and secret rich liver-peanut dipping sauce.',
            rate: 3,
            kinds: 'food,restaurants',
            image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=400&auto=format&fit=crop',
            isMeal: true,
          },
        ],
      },
    ],
  },
  'Hà Nội': {
    stay: {
      name: 'Sofitel Legend Metropole Hanoi',
      address: '15 Ngô Quyền, Hoàn Kiếm, Hà Nội',
      rating: 4.9,
      reviewsCount: 1650,
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=400&auto=format&fit=crop',
    },
    suggestedHotels: [
      { id: 'hn-h1', name: 'Sofitel Legend Metropole Hanoi', address: '15 Ngô Quyền, Hoàn Kiếm, Hà Nội', rating: 4.9 },
      { id: 'hn-h2', name: 'Melia Hanoi', address: '44 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội', rating: 4.8 },
      { id: 'hn-h3', name: 'Hotel de l\'Opera Hanoi', address: '29 Tràng Tiền, Hoàn Kiếm, Hà Nội', rating: 4.8 },
    ],
    categories: [
      {
        id: 'landmarks',
        name: 'Landmarks & Heritage',
        count: 4,
        stackThumbnails: [
          'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Hanoi_Temple_of_Literature_%28cropped%29.jpg/640px-Hanoi_Temple_of_Literature_%28cropped%29.jpg?landmark=van-mieu',
        ],
        spots: [
          {
            id: 'spot-temple-literature',
            testId: 'spot-card-temple-literature',
            name: 'Temple of Literature (Văn Miếu)',
            subtitle: 'Đống Đa • Imperial Academy',
            rating: 4.9,
            duration: 2.0,
            lat: 21.0289,
            lng: 105.8358,
            address: '58 Quốc Tử Giám, Văn Miếu, Đống Đa, Hà Nội',
            description: 'Built in 1070 during the Ly dynasty, the Temple of Literature is dedicated to Confucius and hosted Vietnam\'s first national university (Quốc Tử Giám).',
            rate: 3,
            kinds: 'cultural,historic,religion,gardens_and_parks',
            image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Hanoi_Temple_of_Literature_%28cropped%29.jpg/640px-Hanoi_Temple_of_Literature_%28cropped%29.jpg?landmark=van-mieu',
          },
          {
            id: 'spot-hoa-lo-prison',
            testId: 'spot-card-hoa-lo-prison',
            name: 'Hoa Lo Prison (Nhà tù Hỏa Lò)',
            subtitle: 'Hoàn Kiếm • Historical Museum',
            rating: 4.8,
            duration: 1.5,
            lat: 21.0254,
            lng: 105.8465,
            address: '1 Phố Hoả Lò, Trần Hưng Đạo, Hoàn Kiếm, Hà Nội',
            description: 'Historic prison built by French colonists in the late 19th century, later used during the Vietnam War, featuring moving artifacts and historical exhibitions.',
            rate: 3,
            kinds: 'cultural,museums,historic',
            image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Hoa_Lo_prison_gate.jpg/640px-Hoa_Lo_prison_gate.jpg?landmark=hoa-lo-prison',
          },
          {
            id: 'spot-turtle-tower',
            testId: 'spot-card-turtle-tower',
            name: 'Turtle Tower & Hoan Kiem Lake',
            subtitle: 'Hoàn Kiếm • Heart of Hanoi',
            rating: 4.9,
            duration: 1.5,
            lat: 21.0278,
            lng: 105.8523,
            address: 'Hồ Hoàn Kiếm, Hàng Trống, Hoàn Kiếm, Hà Nội',
            description: 'The iconic 19th-century pagoda standing on a tiny islet in Hoan Kiem Lake, central to the sacred legend of Emperor Le Loi returning the magical sword to the Golden Turtle.',
            rate: 3,
            kinds: 'architecture,towers,historic,urban_environment',
            image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Turtle_Tower_in_Hoan_Kiem_Lake.jpg/640px-Turtle_Tower_in_Hoan_Kiem_Lake.jpg?landmark=thap-rua-hoan-kiem',
          },
        ],
      },
      {
        id: 'dining',
        name: 'Dining & Street Food',
        count: 3,
        stackThumbnails: [
          'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=200&auto=format&fit=crop',
        ],
        spots: [
          {
            id: 'spot-pho-bat-dan',
            testId: 'spot-card-pho-bat-dan',
            name: 'Phở Gia Truyền Bát Đàn',
            subtitle: 'Hoàn Kiếm • Traditional Beef Pho',
            rating: 4.9,
            duration: 1.0,
            lat: 21.0336,
            lng: 105.8471,
            address: '49 Bát Đàn, Cửa Đông, Hoàn Kiếm, Hà Nội',
            description: 'Legendary Hanoi pho joint serving rich bone broth, hand-cut beef slices, and fresh herbs since the 1960s.',
            rate: 3,
            kinds: 'foods,restaurants,interesting_places',
            image: 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-bun-cha-huong-lien',
            testId: 'spot-card-bun-cha-huong-lien',
            name: 'Bún Chả Hương Liên (Obama Bun Cha)',
            subtitle: 'Hai Bà Trưng • Charcoal Grilled Pork',
            rating: 4.8,
            duration: 1.0,
            lat: 21.0175,
            lng: 105.8542,
            address: '24 Lê Văn Hưu, Phan Chu Trinh, Hai Bà Trưng, Hà Nội',
            description: 'World-famous bun cha restaurant where President Barack Obama and Anthony Bourdain famously dined together in 2016.',
            rate: 3,
            kinds: 'foods,restaurants,interesting_places',
            image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-giang-cafe',
            testId: 'spot-card-giang-cafe',
            name: 'Giảng Cafe (Original Egg Coffee)',
            subtitle: 'Hoàn Kiếm • Cà phê trứng',
            rating: 4.9,
            duration: 1.0,
            lat: 21.0352,
            lng: 105.8531,
            address: '39 Nguyễn Hữu Huân, Lý Thái Tổ, Hoàn Kiếm, Hà Nội',
            description: 'Birthplace of Hanoi egg coffee (Cà phê trứng), invented by Mr. Nguyen Van Giang in 1946 with whipped egg yolk and Robusta coffee.',
            rate: 3,
            kinds: 'foods,cafes,interesting_places',
            image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
      {
        id: 'nature',
        name: 'Parks & Nature',
        count: 2,
        stackThumbnails: [
          'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=200&auto=format&fit=crop',
        ],
        spots: [
          {
            id: 'spot-west-lake',
            testId: 'spot-card-west-lake',
            name: 'West Lake (Hồ Tây) & Tran Quoc Pagoda',
            subtitle: 'Tây Hồ • Sunset & Historic Pagoda',
            rating: 4.8,
            duration: 2.0,
            lat: 21.0478,
            lng: 105.8368,
            address: 'Đường Thanh Niên, Yên Phụ, Tây Hồ, Hà Nội',
            description: 'Hanoi\'s largest freshwater lake surrounded by ancient temples, floating restaurants, and the 6th-century Tran Quoc Pagoda.',
            rate: 3,
            kinds: 'natural,lakes,historic,religion',
            image: 'https://images.unsplash.com/photo-1528127269322-539801943592?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-botanical-garden',
            testId: 'spot-card-botanical-garden',
            name: 'Hanoi Botanical Garden (Vườn Bách Thảo)',
            subtitle: 'Ba Đình • Green Oasis',
            rating: 4.7,
            duration: 1.5,
            lat: 21.0389,
            lng: 105.8289,
            address: '3 Hoàng Hoa Thám, Ngọc Hồ, Ba Đình, Hà Nội',
            description: 'Peaceful garden established by the French in 1890, housing century-old trees and peaceful winding walking paths.',
            rate: 3,
            kinds: 'natural,gardens_and_parks,interesting_places',
            image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
    ],
  },
  'Tokyo': {
    stay: {
      name: 'Shinjuku Prince Hotel',
      address: 'Kabukicho, Shinjuku City, Tokyo',
      rating: 4.8,
      reviewsCount: 1420,
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=400&auto=format&fit=crop',
    },
    suggestedHotels: [
      { id: 'tokyo-h1', name: 'Shinjuku Prince Hotel', address: '1-30-1 Kabukicho, Shinjuku, Tokyo', rating: 4.8 },
      { id: 'tokyo-h2', name: 'Keio Plaza Hotel Tokyo', address: '2-2-1 Nishi-Shinjuku, Shinjuku, Tokyo', rating: 4.9 },
      { id: 'tokyo-h3', name: 'Hotel Gracery Shinjuku', address: '1-19-1 Kabukicho, Shinjuku, Tokyo', rating: 4.7 },
      { id: 'tokyo-h4', name: 'Park Hyatt Tokyo', address: '3-7-1-2 Nishi-Shinjuku, Shinjuku, Tokyo', rating: 5.0 },
    ],
    categories: [
      {
        id: 'landmarks',
        name: 'Landmarks & Culture',
        count: 3,
        stackThumbnails: [
          'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=200&auto=format&fit=crop',
        ],
        spots: [
          {
            id: 'spot-senso-ji',
            testId: 'spot-card-senso-ji',
            name: 'Senso-ji Temple',
            subtitle: 'Asakusa • Historic Temple',
            rating: 4.8,
            duration: 2.0,
            lat: 35.7148,
            lng: 139.7967,
            image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Sensoji_2023.jpg/640px-Sensoji_2023.jpg?landmark=senso-ji',
          },
          {
            id: 'spot-shibuya-sky',
            testId: 'spot-card-shibuya-sky',
            name: 'Shibuya Sky Deck',
            subtitle: 'Shibuya • Panoramic View',
            rating: 4.9,
            duration: 2.0,
            lat: 35.6585,
            lng: 139.7013,
            image: 'https://images.unsplash.com/photo-1542051841857-5f90071e7989?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-tokyo-tower',
            testId: 'spot-card-tokyo-tower',
            name: 'Tokyo Tower',
            subtitle: 'Minato • Iconic Observation Tower',
            rating: 4.8,
            duration: 2.0,
            lat: 35.6586,
            lng: 139.7454,
            image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Tokyo_Tower_2023.jpg/640px-Tokyo_Tower_2023.jpg?landmark=tokyo-tower',
          },
        ],
      },
      {
        id: 'dining',
        name: 'Dining & Street Food',
        count: 3,
        stackThumbnails: [
          'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=200&auto=format&fit=crop',
        ],
        spots: [
          {
            id: 'spot-tsukiji-market',
            testId: 'spot-card-tsukiji-market',
            name: 'Tsukiji Outer Market',
            subtitle: 'Chuo City • Fresh Sushi & Seafood',
            rating: 4.9,
            duration: 2.0,
            lat: 35.6655,
            lng: 139.7708,
            image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-omoide-yokocho',
            testId: 'spot-card-omoide-yokocho',
            name: 'Omoide Yokocho (Memory Lane)',
            subtitle: 'Shinjuku • Yakitori Alley',
            rating: 4.8,
            duration: 1.5,
            lat: 35.6932,
            lng: 139.6998,
            image: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-ichiran-shibuya',
            testId: 'spot-card-ichiran-shibuya',
            name: 'Ichiran Ramen Shibuya',
            subtitle: 'Shibuya • Tonkotsu Broth',
            rating: 4.8,
            duration: 1.0,
            lat: 35.6618,
            lng: 139.7006,
            image: 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
      {
        id: 'nature',
        name: 'Parks & Nature',
        count: 3,
        stackThumbnails: [
          'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=200&auto=format&fit=crop',
        ],
        spots: [
          {
            id: 'spot-shinjuku-gyoen',
            testId: 'spot-card-shinjuku-gyoen',
            name: 'Shinjuku Gyoen National Garden',
            subtitle: 'Shinjuku • Japanese Gardens',
            rating: 4.9,
            duration: 2.5,
            lat: 35.6852,
            lng: 139.7101,
            image: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-ueno-park',
            testId: 'spot-card-ueno-park',
            name: 'Ueno Park & Shinobazu Pond',
            subtitle: 'Taito • Cherry Blossoms & Museums',
            rating: 4.8,
            duration: 2.0,
            lat: 35.7140,
            lng: 139.7741,
            image: 'https://images.unsplash.com/photo-1528127269322-539801943592?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-meiji-shrine-forest',
            testId: 'spot-card-meiji-shrine-forest',
            name: 'Meiji Jingu Sacred Forest',
            subtitle: 'Shibuya • Peaceful Woodland',
            rating: 4.9,
            duration: 1.5,
            lat: 35.6764,
            lng: 139.6993,
            image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
    ],
  },
  'Paris': {
    stay: {
      name: 'Pullman Paris Tour Eiffel',
      address: '18 Avenue De Suffren, Paris',
      rating: 4.8,
      reviewsCount: 1120,
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=400&auto=format&fit=crop',
    },
    suggestedHotels: [
      { id: 'paris-h1', name: 'Pullman Paris Tour Eiffel', address: '18 Avenue De Suffren, Paris', rating: 4.8 },
      { id: 'paris-h2', name: 'Hotel Regina Louvre', address: '2 Place des Pyramides, Paris', rating: 4.9 },
    ],
    categories: [
      {
        id: 'landmarks',
        name: 'Landmarks & Culture',
        count: 3,
        stackThumbnails: ['https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=200&auto=format&fit=crop'],
        spots: [
          {
            id: 'spot-eiffel-tower',
            testId: 'spot-card-eiffel-tower',
            name: 'Eiffel Tower (Tour Eiffel)',
            subtitle: 'Champ de Mars • Architectural Marvel',
            rating: 4.9,
            duration: 2.5,
            lat: 48.8584,
            lng: 2.2945,
            image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-louvre-museum',
            testId: 'spot-card-louvre-museum',
            name: 'Louvre Museum',
            subtitle: '1st Arrondissement • Mona Lisa & Masterpieces',
            rating: 4.9,
            duration: 3.5,
            lat: 48.8606,
            lng: 2.3376,
            image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
      {
        id: 'dining',
        name: 'Dining & Street Food',
        count: 2,
        stackThumbnails: ['https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=200&auto=format&fit=crop'],
        spots: [
          {
            id: 'spot-cafe-de-flore',
            testId: 'spot-card-cafe-de-flore',
            name: 'Café de Flore',
            subtitle: 'Saint-Germain • Historic Parisian Bistro',
            rating: 4.8,
            duration: 1.5,
            lat: 48.8542,
            lng: 2.3325,
            image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-angelina-paris',
            testId: 'spot-card-angelina-paris',
            name: 'Angelina Paris (Hot Chocolate & Pastries)',
            subtitle: 'Rue de Rivoli • Belle Époque Tearoom',
            rating: 4.9,
            duration: 1.0,
            lat: 48.8653,
            lng: 2.3298,
            image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
    ],
  },
  'Rome': {
    stay: {
      name: 'Hotel Artemide Rome',
      address: 'Via Nazionale 22, Rome',
      rating: 4.9,
      reviewsCount: 980,
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=400&auto=format&fit=crop',
    },
    suggestedHotels: [
      { id: 'rome-h1', name: 'Hotel Artemide Rome', address: 'Via Nazionale 22, Rome', rating: 4.9 },
      { id: 'rome-h2', name: 'The Westin Excelsior', address: 'Via Vittorio Veneto 125, Rome', rating: 4.8 },
    ],
    categories: [
      {
        id: 'landmarks',
        name: 'Landmarks & Culture',
        count: 2,
        stackThumbnails: ['https://images.unsplash.com/photo-1552832230-c0197dd311b5?q=80&w=200&auto=format&fit=crop'],
        spots: [
          {
            id: 'spot-colosseum',
            testId: 'spot-card-colosseum',
            name: 'Colosseum (Colosseo)',
            subtitle: 'Piazza del Colosseo • Ancient Amphitheatre',
            rating: 4.9,
            duration: 2.5,
            lat: 41.8902,
            lng: 12.4922,
            image: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-pantheon',
            testId: 'spot-card-pantheon',
            name: 'Pantheon',
            subtitle: 'Piazza della Rotonda • Dome & Historic Temple',
            rating: 4.9,
            duration: 1.5,
            lat: 41.8986,
            lng: 12.4769,
            image: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
      {
        id: 'dining',
        name: 'Dining & Street Food',
        count: 2,
        stackThumbnails: ['https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=200&auto=format&fit=crop'],
        spots: [
          {
            id: 'spot-trastevere-cacio',
            testId: 'spot-card-trastevere-cacio',
            name: 'Trastevere Trattoria (Cacio e Pepe)',
            subtitle: 'Trastevere • Authentic Roman Pasta',
            rating: 4.9,
            duration: 1.5,
            lat: 41.8890,
            lng: 12.4700,
            image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: 'spot-giolitti-gelato',
            testId: 'spot-card-giolitti-gelato',
            name: 'Giolitti Gelato',
            subtitle: 'Via Uffici del Vicario • Historic Gelateria',
            rating: 4.9,
            duration: 0.5,
            lat: 41.9008,
            lng: 12.4775,
            image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
    ],
  },
};

function normalizeMockLookupKey(val = '') {
  return String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function getCitySpotsCatalog(cityName, countryName = '', cityCoords = null) {
  if (!cityName) return MOCK_SPOTS_BY_CITY['Đà Nẵng'];
  if (MOCK_SPOTS_BY_CITY[cityName]) {
    return MOCK_SPOTS_BY_CITY[cityName];
  }

  // Normalize lookup against curated catalog & Vietnamese exonyms
  const cleanName = cityName.trim();
  const normQuery = normalizeMockLookupKey(cleanName);
  const foundKey = Object.keys(MOCK_SPOTS_BY_CITY).find(
    (k) => normalizeMockLookupKey(k) === normQuery
  );
  if (foundKey) return MOCK_SPOTS_BY_CITY[foundKey];

  // Look up real GPS coordinates from input cityCoords or expanded MOCK_CITIES index (including aliases)
  const matchedMockCity = MOCK_CITIES.find((c) => {
    const names = [c.name, ...(Array.isArray(c.aliases) ? c.aliases : [])];
    return names.some((n) => normalizeMockLookupKey(n) === normQuery);
  });

  const resolvedLat =
    cityCoords && Number.isFinite(Number(cityCoords.lat))
      ? Number(cityCoords.lat)
      : matchedMockCity && Number.isFinite(Number(matchedMockCity.lat))
      ? Number(matchedMockCity.lat)
      : null;
  const resolvedLng =
    cityCoords && Number.isFinite(Number(cityCoords.lng))
      ? Number(cityCoords.lng)
      : matchedMockCity && Number.isFinite(Number(matchedMockCity.lng))
      ? Number(matchedMockCity.lng)
      : null;

  const hasValidCenter =
    Number.isFinite(resolvedLat) &&
    Number.isFinite(resolvedLng) &&
    !(resolvedLat === 0 && resolvedLng === 0);

  const offsetCoord = (dLat, dLng) =>
    hasValidCenter
      ? {
          lat: Number((resolvedLat + dLat).toFixed(4)),
          lng: Number((resolvedLng + dLng).toFixed(4)),
        }
      : { lat: undefined, lng: undefined };

  // Dynamic curated fallback generator for ANY city worldwide — anchored to true cityCoords, NEVER Manhattan 40.71xx
  const slug = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'city';
  return {
    stay: {
      name: `${cleanName} Grand Boutique Hotel`,
      address: `Central Promenade, ${cleanName}`,
      rating: 4.9,
      reviewsCount: 750,
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=400&auto=format&fit=crop',
    },
    suggestedHotels: [
      { id: `${slug}-h1`, name: `${cleanName} Grand Boutique Hotel`, address: `Downtown ${cleanName}`, rating: 4.9 },
      { id: `${slug}-h2`, name: `The Central Residence ${cleanName}`, address: `Central Avenue, ${cleanName}`, rating: 4.8 },
      { id: `${slug}-h3`, name: `Heritage House ${cleanName}`, address: `Historic Quarter, ${cleanName}`, rating: 4.7 },
      { id: `${slug}-h4`, name: `${cleanName} Riverside Stay`, address: `Market Street, ${cleanName}`, rating: 4.6 },
    ],
    categories: [
      {
        id: `${slug}-landmarks`,
        name: 'Landmarks & Culture',
        count: 2,
        stackThumbnails: ['https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?q=80&w=200&auto=format&fit=crop'],
        spots: [
          {
            id: `spot-${slug}-landmark-1`,
            testId: `spot-card-${slug}-landmark-1`,
            name: `${cleanName} Historic Old Town & Plaza`,
            subtitle: `Central ${cleanName} • Historic Heritage`,
            rating: 4.9,
            duration: 2.0,
            ...offsetCoord(0, 0),
            image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: `spot-${slug}-landmark-2`,
            testId: `spot-card-${slug}-landmark-2`,
            name: `${cleanName} Cultural Museum & Arts Pavilion`,
            subtitle: `Museum District • Arts & History`,
            rating: 4.8,
            duration: 2.5,
            ...offsetCoord(0.004, -0.005),
            image: 'https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
      {
        id: `${slug}-dining`,
        name: 'Dining & Street Food',
        count: 2,
        stackThumbnails: ['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=200&auto=format&fit=crop'],
        spots: [
          {
            id: `spot-${slug}-dining-1`,
            testId: `spot-card-${slug}-dining-1`,
            name: `${cleanName} Gourmet Market & Bistro`,
            subtitle: `Food Hall • Local Culinary Specialties`,
            rating: 4.9,
            duration: 1.5,
            ...offsetCoord(-0.003, 0.004),
            image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: `spot-${slug}-dining-2`,
            testId: `spot-card-${slug}-dining-2`,
            name: `${cleanName} Heritage Cafe & Roastery`,
            subtitle: `Promenade • Specialty Coffee & Pastries`,
            rating: 4.8,
            duration: 1.0,
            ...offsetCoord(0.002, 0.005),
            image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
      {
        id: `${slug}-parks`,
        name: 'Parks & Nature',
        count: 2,
        stackThumbnails: ['https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=200&auto=format&fit=crop'],
        spots: [
          {
            id: `spot-${slug}-nature-1`,
            testId: `spot-card-${slug}-nature-1`,
            name: `${cleanName} Botanical Garden & Waterfront`,
            subtitle: `Green Sanctuary • Scenic Views`,
            rating: 4.8,
            duration: 2.0,
            ...offsetCoord(-0.005, -0.003),
            image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: `spot-${slug}-nature-2`,
            testId: `spot-card-${slug}-nature-2`,
            name: `${cleanName} Sunset Lookout Point`,
            subtitle: `Observatory • Panoramic Skyline`,
            rating: 4.9,
            duration: 1.5,
            ...offsetCoord(0.006, 0.003),
            image: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
      {
        id: `${slug}-shopping`,
        name: 'Shopping & Modern',
        count: 2,
        stackThumbnails: ['https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=200&auto=format&fit=crop'],
        spots: [
          {
            id: `spot-${slug}-shop-1`,
            testId: `spot-card-${slug}-shop-1`,
            name: `${cleanName} Central Walk & Night Market`,
            subtitle: `Downtown • Evening Stroll & Souvenirs`,
            rating: 4.8,
            duration: 2.0,
            ...offsetCoord(-0.004, 0.006),
            image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=400&auto=format&fit=crop',
          },
          {
            id: `spot-${slug}-shop-2`,
            testId: `spot-card-${slug}-shop-2`,
            name: `${cleanName} Craft & Heritage Market`,
            subtitle: `Old Quarter • Local Crafts`,
            rating: 4.7,
            duration: 1.5,
            ...offsetCoord(0.003, -0.006),
            image: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?q=80&w=400&auto=format&fit=crop',
          },
        ],
      },
    ],
  };
}

export function getSpotGalleryImages(spot) {
  if (!spot) return [];
  if (Array.isArray(spot.images) && spot.images.length >= 2) {
    return spot.images;
  }
  const primary = spot.image || 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&q=80';

  const curatedGalleries = {
    'spot-dragon-bridge': [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/C%E1%BA%A7u_R%E1%BB%93ng.jpg/640px-C%E1%BA%A7u_R%E1%BB%93ng.jpg?landmark=dragon-bridge',
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&q=80',
      'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&q=80',
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=80',
    ],
    'spot-bana-hills': [
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&q=80',
      'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&q=80',
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
      'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&q=80',
    ],
    'spot-son-tra': [
      'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&q=80',
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&q=80',
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
      'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&q=80',
    ],
    'spot-cham-museum': [
      'https://images.unsplash.com/photo-1568084680786-a84f91d1153c?w=800&q=80',
      'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&q=80',
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&q=80',
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=80',
    ],
    'spot-eiffel-tower': [
      'https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?w=800&q=80',
      'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=80',
      'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=800&q=80',
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=80',
    ],
    'spot-tokyo-tower': [
      'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&q=80',
      'https://images.unsplash.com/photo-1536098561742-ca998e48cbcc?w=800&q=80',
      'https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=800&q=80',
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=80',
    ],
  };

  if (curatedGalleries[spot.id]) {
    return curatedGalleries[spot.id];
  }

  return [
    primary,
    'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&q=80',
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
    'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&q=80',
  ];
}
