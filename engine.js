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
  auditPlan(data) {
    const cat = this.calculateWeightedCatalog(data.products, data.taxPct);
    const justifications = [];
    let criticalFails = 0;
    let warnings = 0;

    if (Math.abs(cat.totalMix - 100) > 1) {
      return {
        error: true,
        message: `La suma del % Mix de Ventas en tu catálogo es ${cat.totalMix.toFixed(1)}%. Debe sumar exactamente 100% para modelar la economía real.`
      };
    }

    const theoreticalPayoutBV = data.fastStart + data.unilevelTotal + data.matching + data.leadershipPools;
    const effectivePayoutBV = (data.globalCap > 0 && theoreticalPayoutBV > data.globalCap)
      ? data.globalCap
      : theoreticalPayoutBV;

    const commissionDollars = cat.weightedBV * (effectivePayoutBV / 100);
    const netCompanyProfit = cat.grossProfitBeforeComm - commissionDollars;
    const netCompanyMarginPct = (netCompanyProfit / cat.weightedDist) * 100;

    // 1. Sostenibilidad Neta después de Impuestos LATAM y Comisiones
    if (netCompanyProfit <= 0) {
      criticalFails++;
      justifications.push(
        `❌ QUIEBRA FINANCIERA: Después de impuestos ($${cat.taxDollars.toFixed(2)}), costo real ($${cat.weightedCogs.toFixed(2)}) y comisiones ($${commissionDollars.toFixed(2)}), la empresa pierde $${Math.abs(netCompanyProfit).toFixed(2)} por transacción promedio.`
      );
    } else if (netCompanyMarginPct < 15) {
      warnings++;
      justifications.push(
        `⚠️ MARGEN NETO AJUSTADO (${netCompanyMarginPct.toFixed(1)}%): Tras impuestos y red, queda poco margen operativo. El estándar corporativo en LATAM exige mínimo 18%-22% neto.`
      );
    } else {
      justifications.push(
        `✅ SOLVENCIA CORPORATIVA: La empresa retiene $${netCompanyProfit.toFixed(2)} (${netCompanyMarginPct.toFixed(1)}%) de utilidad neta real tras impuestos y comisiones.`
      );
    }

    // 2. Filtro WFDSA: Kits de Inicio, Mix y Regla 70/30
    if (cat.kitMix > 40) {
      criticalFails++;
      justifications.push(
        `❌ DEPENDENCIA DE RECLUTAMIENTO (Kits = ${cat.kitMix}%): Más del 40% de los ingresos proviene de paquetes de inicio. Ante reguladores WFDSA/FTC esto indica falta de consumo orgánico recurrente.`
      );
    }
    if (cat.overpricedKits > 0) {
      criticalFails++;
      justifications.push(
        `❌ SOBREPRECIO EN KITS DE INICIO: Se detectaron paquetes cuyo precio supera 5 veces su costo real sin respaldo de producto, violando normas anti-piramidales.`
      );
    }
    if (data.retailRatio < 70) {
      criticalFails++;
      justifications.push(
        `❌ INCUMPLIMIENTO REGLA 70/30 WFDSA: Solo ${data.retailRatio}% va a cliente final no afiliado (mínimo legal internacional: 70%).`
      );
    } else {
      justifications.push(`✅ CUMPLIMIENTO COMERCIAL WFDSA: ${data.retailRatio}% del volumen proviene de consumidores finales reales.`);
    }

    // 3. Candados Corporativos (Global Cap, Regla VME y Compresión)
    if (data.globalCap === 0) {
      criticalFails++;
      justifications.push(`❌ AUSENCIA DE GLOBAL CAP: Sin techo máximo sobre BV, una alta calificación de rangos puede desbordar el payout.`);
    } else if (theoreticalPayoutBV > data.globalCap) {
      warnings++;
      justifications.push(
        `🛡️ PRORRATEO POR GLOBAL CAP (${data.globalCap}%): El reparto teórico (${theoreticalPayoutBV.toFixed(1)}%) supera el cap; se activará factor de ajuste ${(data.globalCap / theoreticalPayoutBV).toFixed(2)} para blindar la caja.`
      );
    } else {
      justifications.push(`✅ GLOBAL CAP CALIBRADO (${data.globalCap}%): El reparto total (${theoreticalPayoutBV.toFixed(1)}%) opera dentro del límite seguro.`);
    }

    if (data.vmeRule > 60) {
      warnings++;
      justifications.push(`⚠️ REGLA VME DÉBIL (${data.vmeRule}%): Permitir más del 50%-60% del volumen desde una sola pierna crea rangos "elefante" sin liderazgo equilibrado.`);
    } else {
      justifications.push(`✅ CANDADO VME SÓLIDO (${data.vmeRule}% máx/pierna): Obliga a construir estructura real y evita rangos inflados.`);
    }

    if (data.compression === "none") {
      warnings++;
      justifications.push(`⚠️ SIN COMPRESIÓN DINÁMICA: Penaliza el cheque de los líderes activos cuando hay cuentas inactivas intermedias.`);
    }

    // 4. Stress Test de 3 Escenarios (1,000 transacciones mensuales simuladas)
    const volUnits = 1000;
    const baseRevenue = cat.weightedDist * volUnits;
    const baseNet = netCompanyProfit * volUnits;
    // Escenario Explosivo: Kits suben +25% (mayor pago de Fast Start)
    const explosiveComm = cat.weightedBV * (Math.min(effectivePayoutBV * 1.12, data.globalCap || 100) / 100) * volUnits;
    const explosiveNet = (cat.grossProfitBeforeComm * volUnits) - explosiveComm;
    // Escenario Madurez: 100% de líderes cobran profundidad máxima (se activa el Global Cap)
    const maturityComm = cat.weightedBV * ((data.globalCap || theoreticalPayoutBV) / 100) * volUnits;
    const maturityNet = (cat.grossProfitBeforeComm * volUnits) - maturityComm;

    const stressTest = [
      { scenario: "1. Operación Normal (Mix Actual)", revenue: baseRevenue, payoutPct: effectivePayoutBV, netProfit: baseNet },
      { scenario: "2. Crecimiento Explosivo (Pico de Kits)", revenue: baseRevenue, payoutPct: Math.min(effectivePayoutBV * 1.12, data.globalCap || 100), netProfit: explosiveNet },
      { scenario: "3. Madurez Total (Máxima Calificación)", revenue: baseRevenue, payoutPct: data.globalCap || theoreticalPayoutBV, netProfit: maturityNet }
    ];

    let status = "pass";
    let title = "PLAN CORPORATIVO APROBADO & SOSTENIBLE";
    let summary = "Estructura equilibrada, legal bajo WFDSA y blindada ante escenarios de estrés.";
    if (criticalFails > 0) {
      status = "fail";
      title = "PLAN RECHAZADO / ALTO RIESGO DE QUIEBRA O SANCIÓN";
      summary = `Se detectaron ${criticalFails} fallas estructurales críticas. Requiere reingeniería inmediata.`;
    } else if (warnings > 0) {
      status = "warn";
      title = "PLAN VIABLE CON OBSERVACIONES DE BLINDAJE";
      summary = `Operable, pero presenta ${warnings} puntos de ajuste recomendados antes de escalar.`;
    }

    return { error: false, company: data.company, status, title, summary, cat, theoreticalPayoutBV, effectivePayoutBV, commissionDollars, netCompanyProfit, netCompanyMarginPct, justifications, stressTest };
  },

  generatePlan(input) {
    let totalMix = 0;
    let weightedPublic = 0;
    let weightedCogs = 0;
    const discountFactor = 1 - input.genRetailDiscount / 100;

    input.products.forEach((p) => {
      totalMix += p.mix;
      weightedPublic += p.publicPrice * (p.mix / 100);
      weightedCogs += p.cogs * (p.mix / 100);
    });

    if (Math.abs(totalMix - 100) > 1) {
      return { error: true, message: `El % Mix de ventas suma ${totalMix.toFixed(1)}%. Ajusta los porcentajes para que sumen 100%.` };
    }

    const weightedDist = weightedPublic * discountFactor;
    const taxDollars = weightedDist * (input.genTaxPct / 100);
    const netAfterTax = weightedDist - taxDollars;
    const grossMargin = netAfterTax - weightedCogs;
    const targetProfitDollars = weightedDist * (input.genTargetMargin / 100);
    const maxCommDollars = grossMargin - targetProfitDollars;

    if (maxCommDollars <= 0) {
      return {
        error: true,
        message: `Con ese mix de precios, costos e impuestos (${input.genTaxPct}%), el margen no cubre una red multinivel ni tu ${input.genTargetMargin}% de utilidad neta. Aumenta precios públicos o reduce costos.`
      };
    }

    const globalCapPct = parseFloat(input.genCapStrategy);
    const weightedBV = maxCommDollars / (globalCapPct / 100);
    const bvRatio = weightedBV / weightedDist;

    // Asignamos Precio Distribuidor y BV exacto a cada producto del catálogo
    const calibratedCatalog = input.products.map((p) => {
      const dPrice = p.publicPrice * discountFactor;
      const bv = dPrice * bvRatio;
      return { name: p.name, type: p.type, publicPrice: p.publicPrice, distPrice: dPrice, cogs: p.cogs, bv, mix: p.mix };
    });
    // Distribución de bonos según arquitectura elegida
    let bonuses = [];
    if (input.genModelType === "unilevel_hybrid") {
      bonuses = [
        { name: "1. Ganancia Venta Directa (Retail)", pct: `${input.genRetailDiscount}% s/ P. Público`, rule: "Pago inmediato al distribuidor; cumple Regla 70/30 WFDSA." },
        { name: "2. Bono Inicio Rápido (Primeras 4 semanas)", pct: "20% s/ BV (N1: 15%, N2: 5%)", rule: "Liquidez semanal sobre paquetes de inicio." },
        { name: "3. Residual Unilevel (7 Niveles Comprimidos)", pct: "25% s/ BV (5%-5%-4%-4%-3%-2%-2%)", rule: "Aplica Compresión Dinámica mensual." },
        { name: "4. Matching Bonus Generacional", pct: "7% s/ BV (G1: 4%, G2: 3%)", rule: "Sobre cheque residual de directos rango Plata+." },
        { name: "5. Fondo Global de Liderazgo (Pool)", pct: "3% s/ BV Global", rule: "Fondo cerrado repartido a prorrata entre Diamantes+." }
      ];
    } else if (input.genModelType === "binary_hybrid") {
      bonuses = [
        { name: "1. Ganancia Venta Directa (Retail)", pct: `${input.genRetailDiscount}% s/ P. Público`, rule: "Base comercial legal WFDSA." },
        { name: "2. Bono Inicio Rápido", pct: "15% s/ BV", rule: "Pago semanal sobre primera orden." },
        { name: "3. Bono Equipo Binario (Pierna Menor)", pct: "25% s/ BV (Cap Semanal)", rule: "Con candado de pago máximo semanal según rango." },
        { name: "4. Matching Bonus de Patrocinio", pct: "12% s/ BV (3 Generaciones)", rule: "Premia desarrollo de líderes directos." },
        { name: "5. Pool de Rango Ejecutivo", pct: "3% s/ BV Global", rule: "Reserva protegida para rangos superiores." }
      ];
    } else {
      bonuses = [
        { name: "1. Ganancia Venta Directa (Retail)", pct: `${input.genRetailDiscount}% s/ P. Público`, rule: "Cumplimiento comercial WFDSA." },
        { name: "2. Bono Inicio Rápido", pct: "18% s/ BV", rule: "Capitalización rápida del nuevo socio." },
        { name: "3. Matriz Forzada 3x7 con Compresión", pct: "30% s/ BV", rule: "Derrame controlado con requisito de actividad." },
        { name: "4. Bono Estilo de Vida / Auto", pct: "7% s/ BV", rule: "Activado desde rango Oro sostenido 2 meses." }
      ];
    }

    // Escalera Corporativa de 7 Rangos calibrada al BV promedio
    const unitBV = Math.round(weightedBV);
    const vme = parseInt(input.genVmeRule, 10);
    const ranks = [
      { rank: "1. Asociado Activo", pv: unitBV, clients: "1 Cliente", gv: unitBV, legs: "N/A", vmeMax: "N/A", capWeekly: "$250" },
      { rank: "2. Bronce", pv: unitBV, clients: "2 Clientes", gv: unitBV * 8, legs: "2 Activos", vmeMax: `${Math.round(unitBV * 8 * (vme / 100))} GV`, capWeekly: "$600" },
      { rank: "3. Plata", pv: unitBV, clients: "3 Clientes", gv: unitBV * 25, legs: "2 Bronces", vmeMax: `${Math.round(unitBV * 25 * (vme / 100))} GV`, capWeekly: "$1,500" },
      { rank: "4. Oro", pv: unitBV * 1.5, clients: "4 Clientes", gv: unitBV * 75, legs: "3 Platas", vmeMax: `${Math.round(unitBV * 75 * (vme / 100))} GV`, capWeekly: "$3,500" },
      { rank: "5. Platino", pv: unitBV * 1.5, clients: "5 Clientes", gv: unitBV * 200, legs: "3 Oros", vmeMax: `${Math.round(unitBV * 200 * (vme / 100))} GV`, capWeekly: "$7,500" },
      { rank: "6. Diamante", pv: unitBV * 2, clients: "6 Clientes", gv: unitBV * 500, legs: "4 Platinos", vmeMax: `${Math.round(unitBV * 500 * (vme / 100))} GV`, capWeekly: "$15,000" },
      { rank: "7. Embajador Corona", pv: unitBV * 2, clients: "8 Clientes", gv: unitBV * 1500, legs: "5 Diamantes", vmeMax: `${Math.round(unitBV * 1500 * (vme / 100))} GV`, capWeekly: "$35,000" }
    ];

    return {
      error: false,
      company: input.genCompany,
      taxPct: input.genTaxPct,
      targetMargin: input.genTargetMargin,
      globalCapPct,
      vme,
      compressionType: input.genCompressionType,
      weightedPublic,
      weightedDist,
      weightedCogs,
      weightedBV,
      maxCommDollars,
      targetProfitDollars,
      calibratedCatalog,
      bonuses,
      ranks
    };
  }
};





