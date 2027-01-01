if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cloudflare.com";
}

// Inicializar filas de ejemplo al cargar la página
window.addEventListener("DOMContentLoaded", () => {
  addProductRow("auditProductBody", { name: "Producto Estrella", type: "product", pub: 85, dist: 65, cogs: 16, bv: 50, mix: 55 });
  addProductRow("auditProductBody", { name: "Producto Gancho", type: "product", pub: 45, dist: 35, cogs: 12, bv: 25, mix: 25 });
  addProductRow("auditProductBody", { name: "Kit Inicio Líder", type: "kit", pub: 250, dist: 200, cogs: 55, bv: 150, mix: 20 });

  addGenProductRow({ name: "Producto Estrella", type: "product", pub: 90, cogs: 18, mix: 50 });
  addGenProductRow({ name: "Producto Consumo Diario", type: "product", pub: 48, cogs: 11, mix: 30 });
  addGenProductRow({ name: "Kit Profesional", type: "kit", pub: 240, cogs: 52, mix: 20 });
});

function addProductRow(tbodyId, def = { name: "", type: "product", pub: "", dist: "", cogs: "", bv: "", mix: "" }) {
  const tbody = document.getElementById(tbodyId);
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="p-name" value="${def.name}" placeholder="Ej. Proteína / Kit" required></td>
    <td>
      <select class="p-type">
        <option value="product" ${def.type === "product" ? "selected" : ""}>Producto Recompra</option>
        <option value="kit" ${def.type === "kit" ? "selected" : ""}>Kit de Inicio</option>
      </select>
    </td>
    <td><input type="number" class="p-pub" step="0.01" value="${def.pub}" required></td>
    <td><input type="number" class="p-dist" step="0.01" value="${def.dist}" required></td>
    <td><input type="number" class="p-cogs" step="0.01" value="${def.cogs}" required></td>
    <td><input type="number" class="p-bv" step="0.01" value="${def.bv}" required></td>
    <td><input type="number" class="p-mix" step="0.1" value="${def.mix}" required></td>
    <td><button type="button" class="btn-remove" onclick="this.closest('tr').remove()">✕</button></td>
  `;
  tbody.appendChild(tr);
}

function addGenProductRow(def = { name: "", type: "product", pub: "", cogs: "", mix: "" }) {
  const tbody = document.getElementById("genProductBody");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="g-name" value="${def.name}" placeholder="Ej. Línea Salud" required></td>
    <td>
      <select class="g-type">
        <option value="product" ${def.type === "product" ? "selected" : ""}>Producto Recompra</option>
        <option value="kit" ${def.type === "kit" ? "selected" : ""}>Kit de Inicio</option>
      </select>
    </td>
    <td><input type="number" class="g-pub" step="0.01" value="${def.pub}" required></td>
    <td><input type="number" class="g-cogs" step="0.01" value="${def.cogs}" required></td>
    <td><input type="number" class="g-mix" step="0.1" value="${def.mix}" required></td>
    <td><button type="button" class="btn-remove" onclick="this.closest('tr').remove()">✕</button></td>
  `;
  tbody.appendChild(tr);
}

function switchMode(mode) {
  document.getElementById("resultSection").classList.add("hidden");
  const isAudit = mode === "audit";
  document.getElementById("sectionAudit").classList.toggle("hidden", !isAudit);
  document.getElementById("sectionCreate").classList.toggle("hidden", isAudit);
  document.getElementById("btnModeAudit").classList.toggle("active", isAudit);
  document.getElementById("btnModeCreate").classList.toggle("active", !isAudit);
}

document.getElementById("fileInput").addEventListener("change", async function (e) {
  const file = e.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById("fileStatus");
  const textArea = document.getElementById("extractedText");
  statusEl.textContent = `⏳ Procesando "${file.name}"...`;

  try {
    let text = "";
    const lower = file.name.toLowerCase();
    if (file.type === "application/pdf" || lower.endsWith(".pdf")) {
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const content = await (await pdf.getPage(i)).getTextContent();
        text += content.items.map((item) => item.str).join(" ") + "\n";
      }
    } else if (file.type.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/i.test(lower)) {
      statusEl.textContent = `🔍 Escaneando imagen OCR...`;
      text = (await Tesseract.recognize(file, "spa")).data.text;
    } else {
      text = await file.text();
    }
    textArea.value = text.trim() || "PDF escaneado sin texto seleccionable. Súbelo como imagen o pega las reglas.";
    statusEl.textContent = text.trim() ? `✅ Leído: ${file.name}` : `⚠️ Sin texto seleccionable`;
  } catch (err) {
    statusEl.textContent = `⚠️ Error al leer: ${err.message}`;
  }
});

function runAudit(event) {
  event.preventDefault();
  const rows = document.querySelectorAll("#auditProductBody tr");
  const products = Array.from(rows).map((tr) => ({
    name: tr.querySelector(".p-name").value,
    type: tr.querySelector(".p-type").value,
    publicPrice: parseFloat(tr.querySelector(".p-pub").value),
    distPrice: parseFloat(tr.querySelector(".p-dist").value),
    cogs: parseFloat(tr.querySelector(".p-cogs").value),
    bv: parseFloat(tr.querySelector(".p-bv").value),
    mix: parseFloat(tr.querySelector(".p-mix").value)
  }));

  const data = {
    company: document.getElementById("auditCompany").value.trim(),
    taxPct: parseFloat(document.getElementById("auditTaxPct").value),
    retailRatio: parseFloat(document.getElementById("auditRetailRatio").value),
    fastStart: parseFloat(document.getElementById("auditFastStart").value),
    unilevelTotal: parseFloat(document.getElementById("auditUnilevelTotal").value),
    matching: parseFloat(document.getElementById("auditMatching").value),
    leadershipPools: parseFloat(document.getElementById("auditLeadershipPools").value),
    globalCap: parseFloat(document.getElementById("auditGlobalCap").value),
    vmeRule: parseFloat(document.getElementById("auditVmeRule").value),
    compression: document.getElementById("auditCompression").value,
    autoship: parseFloat(document.getElementById("auditAutoship").value),
    products
  };

  const res = MLM_ENGINE.auditPlan(data);
  const resSec = document.getElementById("resultSection");
  if (res.error) {
    document.getElementById("reportContent").innerHTML = `<div class="verdict-banner verdict-fail"><h3>⚠️ ERROR DE CONFIGURACIÓN</h3><p>${res.message}</p></div>`;
    resSec.classList.remove("hidden");
    return;
  }

  document.getElementById("reportContent").innerHTML = `
    <div class="verdict-banner verdict-${res.status}">
      <h3>${res.title}</h3>
      <p><strong>Empresa:</strong> ${res.company} | <strong>Mix Kits:</strong> ${res.cat.kitMix}% | <strong>Venta Retail WFDSA:</strong> ${data.retailRatio}%</p>
      <p>${res.summary}</p>
    </div>
    <div class="kpi-grid">
      <div class="kpi-card"><span>Ticket Prom. Dist.</span><strong>$${res.cat.weightedDist.toFixed(2)}</strong></div>
      <div class="kpi-card"><span>BV Prom. Ponderado</span><strong>${res.cat.weightedBV.toFixed(2)} pts (${res.cat.bvFactor.toFixed(0)}%)</strong></div>
      <div class="kpi-card"><span>Payout Teórico / Cap</span><strong>${res.theoreticalPayoutBV.toFixed(1)}% / ${res.effectivePayoutBV.toFixed(1)}%</strong></div>
      <div class="kpi-card"><span>Utilidad Neta Empresa</span><strong>$${res.netCompanyProfit.toFixed(2)} (${res.netCompanyMarginPct.toFixed(1)}%)</strong></div>
    </div>
    <h3>Pruebas de Estrés Financiero (Simulación 1,000 Transacciones/Mes)</h3>
    <table class="report-table">
      <thead><tr><th>Escenario de Estrés</th><th>Facturación Bruta</th><th>Payout Efectivo BV</th><th>Utilidad Neta Caja</th></tr></thead>
      <tbody>
        ${res.stressTest.map((s) => `<tr><td><strong>${s.scenario}</strong></td><td>$${s.revenue.toLocaleString()}</td><td>${s.payoutPct.toFixed(1)}%</td><td><strong>$${s.netProfit.toLocaleString("en-US", { maximumFractionDigits: 0 })}</strong></td></tr>`).join("")}
      </tbody>
    </table>
    <h3>Justificación Técnica, Fiscal y Normativa WFDSA</h3>
    <ul class="justification-list">${res.justifications.map((j) => `<li>${j}</li>`).join("")}</ul>
  `;
  resSec.classList.remove("hidden");
  resSec.scrollIntoView({ behavior: "smooth" });
}

function runGenerator(event) {
  event.preventDefault();
  const rows = document.querySelectorAll("#genProductBody tr");
  const products = Array.from(rows).map((tr) => ({
    name: tr.querySelector(".g-name").value,
    type: tr.querySelector(".g-type").value,
    publicPrice: parseFloat(tr.querySelector(".g-pub").value),
    cogs: parseFloat(tr.querySelector(".g-cogs").value),
    mix: parseFloat(tr.querySelector(".g-mix").value)
  }));

  const input = {
    genCompany: document.getElementById("genCompany").value.trim(),
    genTaxPct: parseFloat(document.getElementById("genTaxPct").value),
    genTargetMargin: parseFloat(document.getElementById("genTargetMargin").value),
    genModelType: document.getElementById("genModelType").value,
    genCapStrategy: document.getElementById("genCapStrategy").value,
    genVmeRule: document.getElementById("genVmeRule").value,
    genCompressionType: document.getElementById("genCompressionType").value,
    genRetailDiscount: parseFloat(document.getElementById("genRetailDiscount").value),
    products
  };

  const plan = MLM_ENGINE.generatePlan(input);
  const resSec = document.getElementById("resultSection");
  if (plan.error) {
    document.getElementById("reportContent").innerHTML = `<div class="verdict-banner verdict-fail"><h3>⚠️ ECONOMÍA INVIABLE</h3><p>${plan.message}</p></div>`;
    resSec.classList.remove("hidden");
    return;
  }

  document.getElementById("reportContent").innerHTML = `
    <div class="verdict-banner verdict-pass">
      <h3>✅ PLAN CORPORATIVO DISEÑADO: ${plan.company.toUpperCase()}</h3>
      <p>Blindado con <strong>Global CAP ${plan.globalCapPct}% BV</strong>, <strong>Regla VME ${plan.vme}% máx/pierna</strong>, impuestos LATAM (${plan.taxPct}%) y utilidad neta garantizada del <strong>${plan.targetMargin}%</strong>.</p>
    </div>
    <div class="kpi-grid">
      <div class="kpi-card"><span>Ticket Dist. Ponderado</span><strong>$${plan.weightedDist.toFixed(2)}</strong></div>
      <div class="kpi-card"><span>BV Ponderado Calibrado</span><strong>${plan.weightedBV.toFixed(2)} pts</strong></div>
      <div class="kpi-card"><span>Presupuesto Máx. Red</span><strong>$${plan.maxCommDollars.toFixed(2)} / und</strong></div>
      <div class="kpi-card"><span>Utilidad Neta Blindada</span><strong>$${plan.targetProfitDollars.toFixed(2)} (${plan.targetMargin}%)</strong></div>
    </div>
    <h3>1. Catálogo Calibrado (Precios y BV Exactos)</h3>
    <table class="report-table">
      <thead><tr><th>Línea / Kit</th><th>P. Público</th><th>P. Dist.</th><th>Costo</th><th>BV Asignado</th><th>Mix</th></tr></thead>
      <tbody>
        ${plan.calibratedCatalog.map((c) => `<tr><td><strong>${c.name}</strong></td><td>$${c.publicPrice.toFixed(2)}</td><td>$${c.distPrice.toFixed(2)}</td><td>$${c.cogs.toFixed(2)}</td><td><strong>${c.bv.toFixed(2)} BV</strong></td><td>${c.mix}%</td></tr>`).join("")}
      </tbody>
    </table>
    <h3>2. Estructura de Bonos y Candados</h3>
    <table class="report-table">
      <thead><tr><th>Bono / Fondo</th><th>Asignación</th><th>Regla de Control y Cumplimiento WFDSA</th></tr></thead>
      <tbody>
        ${plan.bonuses.map((b) => `<tr><td><strong>${b.name}</strong></td><td>${b.pct}</td><td>${b.rule}</td></tr>`).join("")}
      </tbody>
    </table>
    <h3>3. Escalera Corporativa de 7 Rangos (Con Candado VME ${plan.vme}%)</h3>
    <table class="report-table">
      <thead><tr><th>Rango</th><th>PV Mín.</th><th>Clientes WFDSA</th><th>GV Requerido</th><th>Líneas</th><th>Máx 1 Pierna (VME)</th><th>Cap Semanal</th></tr></thead>
      <tbody>
        ${plan.ranks.map((r) => `<tr><td><span class="badge-rank">${r.rank}</span></td><td>${r.pv} PV</td><td>${r.clients}</td><td><strong>${r.gv} GV</strong></td><td>${r.legs}</td><td>${r.vmeMax}</td><td>${r.capWeekly}</td></tr>`).join("")}
      </tbody>
    </table>
  `;
  resSec.classList.remove("hidden");
  resSec.scrollIntoView({ behavior: "smooth" });
}

function exportToPDF() {
  const opt = {
    margin: 10,
    filename: "Arquitectura_Corporativa_MLM_TechRep.pdf",
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: "mm", format: "a4", orientation: "landscape" }
  };
  html2pdf().set(opt).from(document.getElementById("reportContent")).save();
}



