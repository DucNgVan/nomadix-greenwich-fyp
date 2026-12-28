const weatherService = require('../../services/weather.service');

const RAIN_PATTERN = /rain|shower|storm|thunder|drizzle|mưa/i;
const CLOUD_HUMID_PATTERN = /cloud|overcast|humid|mist|fog|mây|sương/i;

const DAY_LABEL_VI_MAP = {
  today: 'Hôm nay',
  tomorrow: 'Ngày mai',
  sun: 'CN',
  mon: 'T2',
  tue: 'T3',
  wed: 'T4',
  thu: 'T5',
  fri: 'T6',
  sat: 'T7',
};

const CONDITION_VI_MAP = {
  sunny: 'Nắng đẹp',
  'mainly clear': 'Trời quang',
  'partly cloudy': 'Có mây nhẹ',
  overcast: 'Nhiều mây',
  foggy: 'Sương mù',
  'depositing rime fog': 'Sương mù dày',
  'light drizzle': 'Mưa phùn nhẹ',
  'moderate drizzle': 'Mưa phùn vừa',
  'dense drizzle': 'Mưa phùn dày',
  showers: 'Mưa rào',
  'moderate rain': 'Mưa vừa',
  'heavy rain': 'Mưa lớn',
  'slight snow': 'Tuyết nhẹ',
  'moderate snow': 'Tuyết vừa',
  'heavy snow': 'Tuyết dày',
  'rain showers': 'Mưa rào rải rác',
  'moderate showers': 'Mưa rào vừa',
  'violent showers': 'Mưa rào rất to',
  thunderstorm: 'Dông bão',
  'thunderstorm with hail': 'Dông kèm mưa đá',
  'severe thunderstorm': 'Dông bão mạnh',
  pleasant: 'Dễ chịu',
};

function localizeDayLabel(rawDay, dayNumber, isVi) {
  if (!isVi) return rawDay || `Day ${dayNumber}`;
  const clean = String(rawDay || '').trim();
  if (!clean) return `Ngày ${dayNumber}`;
  const mapped = DAY_LABEL_VI_MAP[clean.toLowerCase()];
  if (mapped) return mapped;
  const dayMatch = clean.match(/^Day\s+(\d+)$/i);
  if (dayMatch) return `Ngày ${dayMatch[1]}`;
  return clean;
}

function localizeCondition(rawCondition, isVi) {
  const clean = String(rawCondition || '').trim();
  if (!clean) return isVi ? 'Có mây nhẹ' : 'Partly Cloudy';
  if (!isVi) return clean;
  return CONDITION_VI_MAP[clean.toLowerCase()] || clean;
}

function deriveWeatherGuidance({ condition, tempStr, isRainy, language = 'en' }) {
  const isVi = String(language || 'en').toLowerCase() === 'vi';
  const numTemp = parseFloat(String(tempStr || '27').replace(/[^0-9.-]/g, ''));
  const hot = Number.isFinite(numTemp) && numTemp >= 30;
  const cool = Number.isFinite(numTemp) && numTemp <= 20;

  let rainRiskLevel = 'LOW';
  if (isRainy) rainRiskLevel = 'HIGH';
  else if (CLOUD_HUMID_PATTERN.test(condition)) rainRiskLevel = 'MEDIUM';

  const clothingParts = [];
  if (isRainy) {
    clothingParts.push(
      isVi
        ? 'Mang theo ô gấp gọn, giày chống trượt và áo khoác mỏng nhanh khô.'
        : 'Pack a compact umbrella, waterproof shoes/sandals, and light quick-dry layers.'
    );
  } else if (hot) {
    clothingParts.push(
      isVi
        ? 'Trang phục linen/cotton thoáng mát, mũ rộng vành, kính râm và kem chống nắng SPF 50+.'
        : 'Breathable linen/cotton attire, wide-brim hat, sunglasses, and SPF 50+ sunscreen.'
    );
  } else if (cool) {
    clothingParts.push(
      isVi
        ? 'Áo khoác mỏng hoặc cardigan giữ ấm cho gió lạnh buổi tối.'
        : 'Layered light jacket or cardigan for cooler evening breezes.'
    );
  } else {
    clothingParts.push(
      isVi
        ? 'Giày đi bộ êm ái và trang phục nhẹ thoải mái cả ngày.'
        : 'Comfortable walking sneakers and lightweight daytime clothes.'
    );
  }

  return {
    rainRiskLevel,
    uvAdvisory: isRainy
      ? isVi
        ? 'Tia UV thấp, chú ý đường trơn trượt khi di chuyển.'
        : 'Low UV, slick walkways expected.'
      : hot
      ? isVi
        ? 'Nắng gắt giữa trưa (11:00–14:30) — ưu tiên ăn trưa và tham quan bảo tàng trong nhà.'
        : 'High midday UV (11:00-14:30) — schedule indoor lunch/museums.'
      : isVi
      ? 'Tia UV mức trung bình.'
      : 'Moderate UV.',
    clothingAdvice: clothingParts.join(' '),
    indoorRecommended: isRainy,
  };
}

async function runWeatherAgent(state, { service = weatherService } = {}) {
  const { city, daysCount = 2, language = 'en' } = state.input;
  const isVi = String(language || 'en').toLowerCase() === 'vi';
  let forecast = [];

  try {
    const coords =
      state.cityCenter && Number.isFinite(Number(state.cityCenter.lat)) && Number.isFinite(Number(state.cityCenter.lng))
        ? { lat: Number(state.cityCenter.lat), lng: Number(state.cityCenter.lng) }
        : {};
    const data = await service.getForecast({ city, ...coords, language });
    forecast = Array.isArray(data?.forecast) ? data.forecast : [];
  } catch (_) {
    forecast = [];
  }

  const normalized = [];
  for (let i = 0; i < daysCount; i += 1) {
    const entry = forecast[i] || {};
    const rawCondition = entry.condition || (isVi ? 'Có mây nhẹ' : 'Partly Cloudy');
    const condition = localizeCondition(rawCondition, isVi);
    const temp = entry.temp || '27°C';
    const isRainy = RAIN_PATTERN.test(rawCondition) || RAIN_PATTERN.test(condition);
    const guidance = deriveWeatherGuidance({
      condition: rawCondition,
      tempStr: temp,
      isRainy,
      language,
    });

    normalized.push({
      dayNumber: i + 1,
      dayLabel: localizeDayLabel(entry.day, i + 1, isVi),
      condition,
      temp,
      isRainy,
      ...guidance,
    });
  }

  return normalized;
}

module.exports = {
  runWeatherAgent,
  deriveWeatherGuidance,
};
