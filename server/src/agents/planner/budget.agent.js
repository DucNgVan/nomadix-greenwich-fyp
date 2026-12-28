function runBudgetAgent(state) {
  const totalBudget = Math.max(0, Number(state.input.budgetPerPerson) || 3000000);
  const daysCount = Math.max(1, Number(state.input.daysCount) || 1);
  const travelersCount = Math.max(1, Number(state.input.travelersCount) || 1);
  const travelMode = state.input.travelMode || (travelersCount > 1 ? 'group' : 'solo');
  const isVi = String(state?.input?.language || 'en').toLowerCase() === 'vi';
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
    savingTips.push(
      isVi
        ? 'Chia đều tiền xe 4–7 chỗ và các bữa ăn nhóm nhiều món để tối ưu chi phí.'
        : 'Split 4-7 seater rides and shared multi-course local meals across your group.'
    );
  }
  if (perDayBudget <= 850000) {
    savingTips.push(
      isVi
        ? 'Ưu tiên các điểm tham quan ven sông/biển miễn phí, chợ sáng địa phương và ẩm thực đường phố buổi trưa.'
        : 'Prioritize public waterfront attractions, local morning markets, and street eats during midday.'
    );
  } else {
    savingTips.push(
      isVi
        ? 'Đặt trước vé combo tham quan trực tuyến để tránh xếp hàng và tiết kiệm 10–15%.'
        : 'Book bundled landmark combo tickets online in advance to skip queues and save 10-15%.'
    );
  }
  savingTips.push(
    isVi
      ? `Giữ khoảng ~${Math.round(contingencyBuffer / 1000).toLocaleString()}k VND dự phòng thời tiết và di chuyển.`
      : `Keep ~${Math.round(contingencyBuffer / 1000).toLocaleString()}k VND reserve as weather/transport buffer.`
  );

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
