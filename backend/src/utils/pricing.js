function calculateDiscountedFee(baseFeeInr, settings = {}, now = new Date()) {
  const baseFee = Math.max(0, Math.round(Number(baseFeeInr) || 0));
  const enabled = Boolean(settings.festivalDiscountEnabled);
  const festivalName = String(settings.festivalName || '').trim();
  const discountType = settings.festivalDiscountType === 'flat' ? 'flat' : 'percent';
  const rawVal = Math.max(0, Number(settings.festivalDiscountValue) || 0);
  const discountValue = discountType === 'percent' ? Math.min(99, rawVal) : rawVal;

  const startsAt = settings.festivalStartsAt ? new Date(settings.festivalStartsAt) : null;
  const endsAt = settings.festivalEndsAt ? new Date(settings.festivalEndsAt) : null;
  const hasValidStart = startsAt && !Number.isNaN(startsAt.getTime());
  const hasValidEnd = endsAt && !Number.isNaN(endsAt.getTime());

  const notStarted = hasValidStart && now.getTime() < startsAt.getTime();
  const expired = hasValidEnd && now.getTime() > endsAt.getTime();
  const active = enabled && discountValue > 0 && baseFee > 0 && !notStarted && !expired;

  let discountAmount = 0;
  if (active) {
    if (discountType === 'percent') {
      discountAmount = Math.round((baseFee * discountValue) / 100);
    } else {
      discountAmount = Math.min(baseFee, Math.round(discountValue));
    }
    discountAmount = Math.max(0, Math.min(baseFee, discountAmount));
  }

  const finalFee = Math.max(0, baseFee - discountAmount);
  const label =
    discountValue > 0
      ? discountType === 'percent'
        ? `${discountValue}% OFF`
        : `Rs ${Math.round(discountValue)} OFF`
      : '';

  let status = 'inactive';
  if (enabled && discountValue > 0) {
    if (notStarted) status = 'scheduled';
    else if (expired) status = 'expired';
    else status = 'active';
  }

  return {
    active,
    status,
    festivalName: festivalName || 'Festival Offer',
    discountType,
    discountValue,
    label,
    baseFee,
    discountAmount,
    finalFee,
    startsAt: hasValidStart ? startsAt.toISOString() : null,
    endsAt: hasValidEnd ? endsAt.toISOString() : null,
  };
}

module.exports = { calculateDiscountedFee };
