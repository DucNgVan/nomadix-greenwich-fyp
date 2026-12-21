const weatherService = require('../../services/weather.service');

const RAIN_PATTERN = /rain|shower|storm|thunder|drizzle|mưa/i;
const CLOUD_HUMID_PATTERN = /cloud|overcast|humid|mist|fog|mây/i;

function deriveWeatherGuidance({ condition, tempStr, isRainy }) {
  const numTemp = parseFloat(String(tempStr || '27').replace(/[^0-9.-]/g, ''));
  const hot = Number.isFinite(numTemp) && numTemp >= 30;
  const cool = Number.isFinite(numTemp) && numTemp <= 20;

  let rainRiskLevel = 'LOW';
  if (isRainy) rainRiskLevel = 'HIGH';
  else if (CLOUD_HUMID_PATTERN.test(condition)) rainRiskLevel = 'MEDIUM';

  const clothingParts = [];
  if (isRainy) {
    clothingParts.push('Pack a compact umbrella, waterproof shoes/sandals, and light quick-dry layers.');
  } else if (hot) {
    clothingParts.push('Breathable linen/cotton attire, wide-brim hat, sunglasses, and SPF 50+ sunscreen.');
  } else if (cool) {
    clothingParts.push('Layered light jacket or cardigan for cooler evening breezes.');
  } else {
    clothingParts.push('Comfortable walking sneakers and lightweight daytime clothes.');
  }

  return {
    rainRiskLevel,
    uvAdvisory: isRainy ? 'Low UV, slick walkways expected.' : hot ? 'High midday UV (11:00-14:30) — schedule indoor lunch/museums.' : 'Moderate UV.',
    clothingAdvice: clothingParts.join(' '),
    indoorRecommended: isRainy,
  };
}

async function runWeatherAgent(state, { service = weatherService } = {}) {
  const { city, daysCount = 2 } = state.input;
  let forecast = [];

  try {
    const data = await service.getForecast({ city });
    forecast = Array.isArray(data?.forecast) ? data.forecast : [];
  } catch (_) {
    forecast = [];
  }

  const normalized = [];
  for (let i = 0; i < daysCount; i += 1) {
    const entry = forecast[i] || {};
    const condition = entry.condition || 'Partly Cloudy';
    const temp = entry.temp || '27°C';
    const isRainy = RAIN_PATTERN.test(condition);
    const guidance = deriveWeatherGuidance({ condition, tempStr: temp, isRainy });

    normalized.push({
      dayNumber: i + 1,
      dayLabel: entry.day || `Day ${i + 1}`,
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
