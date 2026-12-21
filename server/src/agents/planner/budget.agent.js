function runBudgetAgent(state) {
  const totalBudget = Math.max(0, Number(state.input.budgetPerPerson) || 3000000);
  const daysCount = Math.max(1, Number(state.input.daysCount) || 1);
  const travelersCount = Math.max(1, Number(state.input.travelersCount) || 1);
  const travelMode = state.input.travelMode || (travelersCount > 1 ? 'group' : 'solo');
  const perDayBudget = Math.round(totalBudget / daysCount);

  const diningAndCoffee = Math.round(totalBudget * 0.30);
  const sightseeingAndTickets = Math.round(totalBudget * 0.22);
  const localTransit = Math.round(totalBudget * 0.13);
  const accommodationReserve = Math.round(totalBudget * 0.27);
  const contingencyBuffer = Math.max(
    0,
    totalBudget - diningAndCoffee - sightseeingAndTickets - localTransit - accommodationReserve
  );

  const savingTips = [];
  if (travelMode === 'group' && travelersCount > 1) {
    savingTips.push('Split 4-7 seater rides and shared multi-course local meals across your group.');
  }
  if (perDayBudget <= 850000) {
    savingTips.push('Prioritize public waterfront attractions, local morning markets, and street eats during midday.');
  } else {
    savingTips.push('Book bundled landmark combo tickets online in advance to skip queues and save 10-15%.');
  }
  savingTips.push(`Keep ~${Math.round(contingencyBuffer / 1000).toLocaleString()}k VND reserve as weather/transport buffer.`);

  return {
    totalBudget,
    totalGroupBudget: totalBudget * travelersCount,
    perDayBudget,
    dailyActivityAndFoodCap: Math.round((diningAndCoffee + sightseeingAndTickets) / daysCount),
    accommodationAndTransitReserve: accommodationReserve + localTransit,
    allocation: {
      diningAndCoffee,
      sightseeingAndTickets,
      localTransit,
      accommodationReserve,
      contingencyBuffer,
    },
    savingTips,
    travelMode,
    travelersCount,
    currency: 'VND',
  };
}

module.exports = {
  runBudgetAgent,
};
