const MLM_ENGINE = {
  auditPlan(data) {
    const grossMarginDist = data.distPrice - data.cogs;
    const grossMarginPct = (grossMarginDist / data.distPrice) * 100;
    const bvRatio = (data.bv / data.distPrice) * 100;

    // Suma teórica de comisiones ofrecidas sobre BV
    const theoreticalPayoutBV = data.fastStart + data.unilevelTotal + data.leadershipPools;
    
    // Payout efectivo aplicando el CAP de seguridad si existe
    const effectivePayoutBV = (data.globalCap > 0 && theoreticalPayoutBV > data.globalCap)
      ? data.globalCap
      : theoreticalPayoutBV;

    // Dólares reales que salen de la empresa por cada venta a distribuidor
    const commissionDollars = data.bv * (effectivePayoutBV / 100);
    const netCompanyProfit = grossMarginDist - commissionDollars;
    const netCompanyMarginPct = (netCompanyProfit / data.distPrice) * 100;

    const justifications = [];
    let criticalFails = 0;
    let warnings = 0;

    // 1. Verificación de Sostenibilidad Financiera
    if (netCompanyProfit <= 0) {
      criticalFails++;
      justifications.push(
        `❌ QUIEBRA MATEMÁTICA: El costo del producto ($${data.cogs}) más las comisiones ($${commissionDollars.toFixed(2)}) superan el precio distribuidor ($${data.distPrice}). La empresa pierde $${Math.abs(netCompanyProfit).toFixed(2)} por transacción.`
      );
    } else if (netCompanyMarginPct < 15) {
      warnings++;
      justifications.push(
        `⚠️ MARGEN CRÍTICO (${netCompanyMarginPct.toFixed(1)}%): Tras pagar comisiones, a la empresa le queda muy poco oxígeno para impuestos, software, soporte y expansión. Se recomienda un mínimo de 20%-25% neto.`
      );
    } else {
      justifications.push(
        `✅ SALUD FINANCIERA: La empresa retiene un margen neto sano de $${netCompanyProfit.toFixed(2)} (${netCompanyMarginPct.toFixed(1)}%) por unidad vendida tras liquidar comisiones.`
      );
    }

    // 2. Verificación de CAP de Seguridad
    if (data.globalCap === 0) {
      criticalFails++;
      justifications.push(
        `❌ SIN CAP DE SEGURIDAD: El plan ofrece un ${theoreticalPayoutBV.toFixed(1)}% teórico sobre BV sin techo máximo (Global Cap). En meses de alta compresión o calificación masiva de rangos, el payout puede desbordarse y descapitalizar la compañía.`
      );
    } else if (theoreticalPayoutBV > data.globalCap) {
      warnings++;
      justifications.push(
        `🛡️ CAP DE SEGURIDAD ACTIVO (${data.globalCap}%): La suma teórica de bonos (${theoreticalPayoutBV.toFixed(1)}%) excede el techo. El sistema aplicará prorrateo dinámico (factor ${(data.globalCap / theoreticalPayoutBV).toFixed(2)}) para blindar la caja de la empresa.`
      );
    } else {
      justifications.push(
        `✅ CAP BIEN CALIBRADO: El reparto total (${theoreticalPayoutBV.toFixed(1)}%) opera dentro del techo máximo permitido (${data.globalCap}% del BV).`
      );
    }
    // 3. Verificación Normativa WFDSA / FTC (Regla del 70% y Reclutamiento)
    if (data.retailRatio < 70) {
      criticalFails++;
      justifications.push(
        `❌ INCUMPLIMIENTO WFDSA / FTC (Regla 70/30): Reportas solo un ${data.retailRatio}% de venta a consumidor final no afiliado. Las directrices internacionales exigen que al menos el 70% del volumen provenga de clientes reales fuera de la red para no ser clasificado como esquema piramidal.`
      );
    } else {
      justifications.push(
        `✅ CUMPLIMIENTO COMERCIAL WFDSA: El ${data.retailRatio}% de volumen proviene de consumidores finales reales, cumpliendo el estándar internacional anti-piramidal.`
      );
    }

    if (data.fastStart > 40) {
      warnings++;
      justifications.push(
        `⚠️ ALERTA DE ENFOQUE EN RECLUTAMIENTO: Un Bono de Inicio Rápido del ${data.fastStart}% incentiva el reclutamiento agresivo sobre la retención y recompra orgánica. Los reguladores vigilan bonos iniciales superiores al 35%-40%.`
      );
    }

    // 4. Evaluación de Compresión y Autoconsumo
    if (data.compression === "none") {
      warnings++;
      justifications.push(
        `⚠️ SIN COMPRESIÓN DINÁMICA: Al no comprimir niveles inactivos, los líderes pierden profundidad de cobro cuando hay distribuidores inactivos en su línea, generando frustración y fuga de liderazgo.`
      );
    } else {
      justifications.push(
        `✅ COMPRESIÓN ACTIVA (${data.compression.toUpperCase()}): Optimiza el pago hacia los constructores activos, manteniendo la justicia en el reparto sin inflar el payout global.`
      );
    }

    if (data.autoship > data.distPrice * 1.5) {
      warnings++;
      justifications.push(
        `⚠️ AUTOCONSUMO ELEVADO ($${data.autoship}/mes): Exigir recompras mensuales altas (inventory loading) viola el código de ética de la WFDSA. La calificación debe basarse en volumen personal + clientes preferentes.`
      );
    }

    // Veredicto Final
    let status = "pass";
    let title = "PLAN VIABLE, SOSTENIBLE Y ALINEADO A WFDSA";
    let summary = "La estructura matemática protege el margen de la empresa y cumple con los estándares internacionales de venta directa.";

    if (criticalFails > 0) {
      status = "fail";
      title = "PLAN NO VIABLE / ALTO RIESGO LEGAL Y FINANCIERO";
      summary = `Se detectaron ${criticalFails} fallas críticas que ponen en riesgo la solvencia de la empresa o violan normativas WFDSA. No debe lanzarse sin reingeniería.`;
    } else if (warnings > 0) {
      status = "warn";
      title = "PLAN FUNCIONAL PERO REQUIERE AJUSTES DE BLINDAJE";
      summary = `El plan es operable, pero presenta ${warnings} vulnerabilidades financieras u operativas que deben corregirse antes de escalar.`;
    }

    return {
      company: data.company,
      status,
      title,
      summary,
      metrics: {
        grossMarginDist,
        grossMarginPct,
        bvRatio,
        theoreticalPayoutBV,
        effectivePayoutBV,
        commissionDollars,
        netCompanyProfit,
        netCompanyMarginPct
      },
      justifications
    };
  },
  generatePlan(input) {
    const capMap = { conservative: 50, balanced: 55, aggressive: 60 };
    const globalCapPct = capMap[input.genCapStrategy] || 55;

    // Cálculo inverso desde el precio público para asegurar margen y atractivo
    const retailMarginPct = 25; // 25% ganancia directa por venta al público
    const distPrice = input.genPublicPrice * (1 - retailMarginPct / 100);
    const grossAvailable = distPrice - input.genCogs;

    // Reservamos el margen neto deseado por la empresa
    const targetProfitDollars = distPrice * (input.genTargetMargin / 100);
    const maxCommissionBudget = grossAvailable - targetProfitDollars;

    if (maxCommissionBudget <= 0) {
      return {
        error: true,
        message: `Con un costo de $${input.genCogs} y precio público de $${input.genPublicPrice}, el margen bruto es insuficiente para sostener un plan multinivel y dejar ${input.genTargetMargin}% de utilidad. Sugerencia: ajusta el precio público mínimo a $${(input.genCogs * 4.2).toFixed(2)}.`
      };
    }

    // Calibramos el BV (Volumen Comisionable) para que el Global Cap coincida con el presupuesto seguro
    const bv = maxCommissionBudget / (globalCapPct / 100);
    const bvFactor = (bv / distPrice) * 100;

    // Distribución justa según arquitectura elegida
    let distribution = [];
    if (input.genModelType === "unilevel_hybrid") {
      distribution = [
        { bono: "Ganancia Venta Directa (Cliente Final)", pct: "25% sobre Precio Público", base: "Incentiva la regla 70% WFDSA desde el día 1" },
        { bono: "Bono Inicio Rápido (Primer Pedido)", pct: "20% sobre BV (N1: 15%, N2: 5%)", base: "Liquidez inmediata sin fomentar reclutamiento vacío" },
        { bono: "Residual Unilevel (7 Niveles con Compresión)", pct: "27% sobre BV (5%-5%-4%-4%-3%-3%-3%)", base: "Premia construcción sólida y retención de clientes" },
        { bono: "Fondo de Liderazgo & Rango (Pools)", pct: "8% sobre BV (Diamante y superiores)", base: "Fideliza líderes top sin inflar niveles bajos" }
      ];
    } else if (input.genModelType === "binary_hybrid") {
      distribution = [
        { bono: "Ganancia Venta Directa (Cliente Final)", pct: "25% sobre Precio Público", base: "Cumplimiento estricto WFDSA" },
        { bono: "Bono Inicio Rápido", pct: "15% sobre BV", base: "Arranque rápido para nuevos socios" },
        { bono: "Bono Equipo Binario (Pierna Menor)", pct: "25% sobre BV (Con Cap Semanal por Rango)", base: "Impulsa trabajo en equipo y apalancamiento" },
        { bono: "Matching Bonus Generacional", pct: "15% sobre BV (Hasta 3 generaciones)", base: "Garantiza que el líder gane si su equipo gana" }
      ];
    } else {
      distribution = [
        { bono: "Ganancia Venta Directa (Cliente Final)", pct: "25% sobre Precio Público", base: "Base comercial legal y sostenible" },
        { bono: "Bono Inicio Rápido", pct: "20% sobre BV", base: "Capitalización inicial del distribuidor" },
        { bono: "Matriz Forzada 3x7 con Compresión", pct: "30% sobre BV", base: "Derrame controlado y retención mensual" },
        { bono: "Bono Estilo de Vida / Rango", pct: "5% sobre BV", base: "Reconocimiento por volumen grupal sostenido" }
      ];
    }

    const compressionText = {
      dynamic_monthly: "Compresión Dinámica Mensual: Si un distribuidor en el nivel 2 no realiza su volumen mínimo activo, el sistema sube automáticamente al nivel 3 para que el patrocinador no pierda comisión.",
      dynamic_weekly: "Compresión Dinámica Semanal + Roll-Up: Liquidación rápida que salta cuentas inactivas cada semana y consolida rangos activos.",
      flush_carry: "Arrastre (Carry-Over) 60 días: El volumen de la pierna fuerte se conserva hasta 60 días siempre que el socio mantenga actividad personal y de clientes."
    }[input.genCompressionType];

    return {
      error: false,
      company: input.genCompany,
      category: input.genCategory,
      economics: {
        publicPrice: input.genPublicPrice,
        distPrice,
        cogs: input.genCogs,
        bv,
        bvFactor,
        globalCapPct,
        maxCommissionBudget,
        targetProfitDollars,
        targetMargin: input.genTargetMargin
      },
      distribution,
      compressionText
    };
  }
};
