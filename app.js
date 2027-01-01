// Configuración exacta de worker para PDF.js
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cloudflare.com";
}

function switchMode(mode) {
  const secAudit = document.getElementById("sectionAudit");
  const secCreate = document.getElementById("sectionCreate");
  const btnAudit = document.getElementById("btnModeAudit");
  const btnCreate = document.getElementById("btnModeCreate");
  const resSec = document.getElementById("resultSection");

  resSec.classList.add("hidden");

  if (mode === "audit") {
    secAudit.classList.remove("hidden");
    secCreate.classList.add("hidden");
    btnAudit.classList.add("active");
    btnCreate.classList.remove("active");
  } else {
    secCreate.classList.remove("hidden");
    secAudit.classList.add("hidden");
    btnCreate.classList.add("active");
    btnAudit.classList.remove("active");
  }
}

// Manejo de subida de PDF, Imagen o Texto
document.getElementById("fileInput").addEventListener("change", async function (e) {
  const file = e.target.files[0];
  if (!file) return;

  const statusEl = document.getElementById("fileStatus");
  const textArea = document.getElementById("extractedText");
  statusEl.textContent = `⏳ Procesando "${file.name}"...`;

  try {
    let text = "";
    const fileNameLower = file.name.toLowerCase();

    if (file.type === "application/pdf" || fileNameLower.endsWith(".pdf")) {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        text += content.items.map((item) => item.str).join(" ") + "\n";
      }
    } else if (file.type.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/i.test(fileNameLower)) {
      statusEl.textContent = `🔍 Escaneando imagen con OCR "${file.name}" (puede tardar unos segundos)...`;
      const result = await Tesseract.recognize(file, "spa");
      text = result.data.text;
    } else {
      text = await file.text();
    }

    const cleanText = text.trim();
    if (!cleanText) {
      textArea.value = "";
      statusEl.textContent = `⚠️ El PDF parece ser una imagen escaneada sin texto seleccionable. Súbelo como captura de pantalla (JPG/PNG) o pega el texto aquí.`;
      return;
    }

    textArea.value = cleanText;
    statusEl.textContent = `✅ Archivo leído correctamente: ${file.name}`;
    autoParseDocument(cleanText);
  } catch (err) {
    console.error("Error leyendo archivo:", err);
    statusEl.textContent = `⚠️ No se pudo procesar (${err.message || "formato protegido"}). Pega el texto abajo.`;
  }
});

// Detección inteligente de porcentajes en el texto subido
function autoParseDocument(text) {
  const capMatch = text.match(/cap[^\d]{0,15}(\d{1,2})\s*%/i);
  if (capMatch && !document.getElementById("auditGlobalCap").value) {
    document.getElementById("auditGlobalCap").value = capMatch[1];
  }
  const fastMatch = text.match(/(inicio\s*r[aá]pido|fast\s*start|patrocinio)[^\d]{0,15}(\d{1,2})\s*%/i);
  if (fastMatch && !document.getElementById("auditFastStart").value) {
    document.getElementById("auditFastStart").value = fastMatch[2];
  }
}


function runAudit(event) {
  event.preventDefault();

  const data = {
    company: document.getElementById("auditCompany").value.trim(),
    publicPrice: parseFloat(document.getElementById("auditPublicPrice").value),
    distPrice: parseFloat(document.getElementById("auditDistPrice").value),
    cogs: parseFloat(document.getElementById("auditCogs").value),
    bv: parseFloat(document.getElementById("auditBV").value),
    retailRatio: parseFloat(document.getElementById("auditRetailRatio").value),
    fastStart: parseFloat(document.getElementById("auditFastStart").value),
    unilevelTotal: parseFloat(document.getElementById("auditUnilevelTotal").value),
    leadershipPools: parseFloat(document.getElementById("auditLeadershipPools").value),
    globalCap: parseFloat(document.getElementById("auditGlobalCap").value),
    compression: document.getElementById("auditCompression").value,
    autoship: parseFloat(document.getElementById("auditAutoship").value)
  };

  const result = MLM_ENGINE.auditPlan(data);
  const bannerClass = `verdict-${result.status}`;

  const html = `
    <div class="verdict-banner ${bannerClass}">
      <h3>${result.title}</h3>
      <p><strong>Empresa Evaluada:</strong> ${result.company}</p>
      <p>${result.summary}</p>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <span>Margen Bruto s/ Dist.</span>
        <strong>$${result.metrics.grossMarginDist.toFixed(2)} (${result.metrics.grossMarginPct.toFixed(1)}%)</strong>
      </div>
      <div class="kpi-card">
        <span>Payout Teórico vs CAP</span>
        <strong>${result.metrics.theoreticalPayoutBV.toFixed(1)}% / ${result.metrics.effectivePayoutBV.toFixed(1)}%</strong>
      </div>
      <div class="kpi-card">
        <span>Comisión Pagada (USD)</span>
        <strong>$${result.metrics.commissionDollars.toFixed(2)} / und</strong>
      </div>
      <div class="kpi-card">
        <span>Utilidad Neta Empresa</span>
        <strong>$${result.metrics.netCompanyProfit.toFixed(2)} (${result.metrics.netCompanyMarginPct.toFixed(1)}%)</strong>
      </div>
    </div>

    <h3>Justificación Técnica, Matemática y Legal (WFDSA)</h3>
    <ul class="justification-list">
      ${result.justifications.map((item) => `<li>${item}</li>`).join("")}
    </ul>
  `;

  const resSection = document.getElementById("resultSection");
  document.getElementById("reportContent").innerHTML = html;
  resSection.classList.remove("hidden");
  resSection.scrollIntoView({ behavior: "smooth" });
}

function runGenerator(event) {
  event.preventDefault();

  const input = {
    genCompany: document.getElementById("genCompany").value.trim(),
    genCategory: document.getElementById("genCategory").value,
    genCogs: parseFloat(document.getElementById("genCogs").value),
    genPublicPrice: parseFloat(document.getElementById("genPublicPrice").value),
    genTargetMargin: parseFloat(document.getElementById("genTargetMargin").value),
    genModelType: document.getElementById("genModelType").value,
    genCapStrategy: document.getElementById("genCapStrategy").value,
    genCompressionType: document.getElementById("genCompressionType").value
  };

  const plan = MLM_ENGINE.generatePlan(input);
  const resSection = document.getElementById("resultSection");

  if (plan.error) {
    document.getElementById("reportContent").innerHTML = `
      <div class="verdict-banner verdict-fail">
        <h3>⚠️ ECONOMÍA DE PRODUCTO INVIABLE</h3>
        <p>${plan.message}</p>
      </div>
    `;
    resSection.classList.remove("hidden");
    return;
  }

  const html = `
    <div class="verdict-banner verdict-pass">
      <h3>✅ ARQUITECTURA DE COMPENSACIÓN DISEÑADA: ${plan.company.toUpperCase()}</h3>
      <p>Estructura blindada matemáticamente con Global CAP del <strong>${plan.economics.globalCapPct}% sobre BV</strong> y 100% alineada a directrices WFDSA.</p>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <span>Precio Público / Dist.</span>
        <strong>$${plan.economics.publicPrice.toFixed(2)} / $${plan.economics.distPrice.toFixed(2)}</strong>
      </div>
      <div class="kpi-card">
        <span>Volumen Comisionable (BV)</span>
        <strong>${plan.economics.bv.toFixed(2)} pts (${plan.economics.bvFactor.toFixed(0)}%)</strong>
      </div>
      <div class="kpi-card">
        <span>Presupuesto Máx. Red</span>
        <strong>$${plan.economics.maxCommissionBudget.toFixed(2)} / und</strong>
      </div>
      <div class="kpi-card">
        <span>Utilidad Neta Blindada</span>
        <strong>$${plan.economics.targetProfitDollars.toFixed(2)} (${plan.economics.targetMargin}%)</strong>
      </div>
    </div>

    <h3>Tabla de Distribución de Bonos y Porcentajes</h3>
    <table class="report-table">
      <thead>
        <tr>
          <th>Concepto / Bono</th>
          <th>Asignación</th>
          <th>Justificación Estratégica & Legal</th>
        </tr>
      </thead>
      <tbody>
        ${plan.distribution
          .map(
            (row) => `
          <tr>
            <td><strong>${row.bono}</strong></td>
            <td>${row.pct}</td>
            <td>${row.base}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>

    <h3>Mecanismos de Blindaje y Compresión</h3>
    <ul class="justification-list">
      <li>🛡️ <strong>Global Payout Cap (${plan.economics.globalCapPct}% BV):</strong> Si el cálculo bruto de comisiones supera el ${plan.economics.globalCapPct}% del BV total en un ciclo, se activa ajuste proporcional automático para garantizar el ${plan.economics.targetMargin}% de utilidad neta de ${plan.company}.</li>
      <li>⚙️ <strong>Regla de Compresión:</strong> ${plan.compressionText}</li>
      <li>⚖️ <strong>Blindaje Legal WFDSA:</strong> Se exige que al menos el 70% del volumen total provenga de ventas a clientes finales registrados (Retail / Clientes Preferentes) antes de liberar bonos de liderazgo.</li>
    </ul>
  `;

  document.getElementById("reportContent").innerHTML = html;
  resSection.classList.remove("hidden");
  resSection.scrollIntoView({ behavior: "smooth" });
}

function exportToPDF() {
  const element = document.getElementById("reportContent");
  const opt = {
    margin: 12,
    filename: "Dictamen_Plan_Compensacion_TechRep.pdf",
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
  };
  html2pdf().set(opt).from(element).save();
}

