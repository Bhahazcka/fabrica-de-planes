const MLM_ENGINE = {
  // Calcula economía ponderada de todo el catálogo (Productos + Kits)
  calculateWeightedCatalog(items, taxPct) {
    let totalMix = 0;
    let weightedPublic = 0;
    let weightedDist = 0;
    let weightedCogs = 0;
    let weightedBV = 0;
    let kitMix = 0;
    let overpricedKits = 0;

    items.forEach((item) => {
      const mix = item.mix / 100;
      totalMix += item.mix;
      weightedPublic += item.publicPrice * mix;
      weightedDist += item.distPrice * mix;
      weightedCogs += item.cogs * mix;
      weightedBV += item.bv * mix;

      if (item.type === "kit") {
        kitMix += item.mix;
        // Alerta WFDSA si el kit cuesta más de 4.5x su costo real o su BV es muy bajo
        if (item.distPrice > item.cogs * 5) overpricedKits++;
      }
    });

    const taxDollars = weightedDist * (taxPct / 100);
    const netRevenueAfterTax = weightedDist - taxDollars;
    const grossProfitBeforeComm = netRevenueAfterTax - weightedCogs;
    const bvFactor = weightedDist > 0 ? (weightedBV / weightedDist) * 100 : 0;

    return {
      totalMix,
      weightedPublic,
      weightedDist,
      weightedCogs,
      weightedBV,
      taxDollars,
      netRevenueAfterTax,
      grossProfitBeforeComm,
      bvFactor,
      kitMix,
      overpricedKits
    };
  },

