# Project Rules - Fábrica y Auditoría de Planes de Compensación MLM

## 1. Identidad del Proyecto
- **Empresa:** TechRep SRL
- **Propósito:** Plataforma SaaS de ingeniería financiera para auditar planes de compensación MLM existentes (cumplimiento WFDSA y sostenibilidad matemática) y diseñar planes profesionales desde cero.
- **Footer Obligatorio:** `Copyright 2027. By TechRep SRL. All rights reserved.`

## 2. Arquitectura y Stack Tecnológico
- **Tipo:** Aplicación Web Estática / Client-Side (100% compatible con Vercel y GitHub Pages sin necesidad de backend complejo).
- **Tecnologías:** HTML5 semántico, CSS3 moderno (Variables CSS, Flexbox/Grid, Mobile-First), JavaScript Vanilla (ES6+).
- **Librerías CDN:**
  - `pdf.js` (Extracción de texto de archivos PDF subidos por el cliente).
  - `tesseract.js` (OCR en el navegador para leer imágenes/capturas de planes).
  - `html2pdf.js` / `jsPDF` (Generación de informes ejecutivos descargables en PDF).

## 3. Reglas de Ingeniería Multinivel (Lógica de Negocio)
- **Variables Obligatorias:**
  - Relación Precio Público / Precio Distribuidor / Costo de Producción (COGS) / Volumen Comisionable (CV/BV).
  - **Caps de Seguridad:** Global Payout Cap (% máximo sobre CV total), Binary Leg Cap, Weekly/Monthly Rank Caps.
  - **Compresiones:** Compresión Dinámica (saltar inactivos en niveles unilevel), Compresión por Rango (Roll-up) y Flush/Carry-over en binarios.
  - **Normativa WFDSA / FTC:** Mínimo 70% de ventas a consumidores finales no participantes (regla anti-piramidal), prohibición de bonos exclusivamente por reclutamiento sin desplazamiento de producto real, límite de autoenvío/recompra mensual razonable.

## 4. Estándares de Diseño y UI/UX
- **Responsividad:** 100% adaptable a iOS, Android, tablets y escritorio. Sin desbordamientos horizontales.
- **Estilo:** Limpio, corporativo, tecnológico, confiable y amigable.
- **Seguridad de Datos:** Procesamiento local en el navegador del cliente (privacidad garantizada para sus planes comerciales).

## 5. Estructura de Archivos
- `/index.html` -> Interfaz principal, formularios y vistas de resultados.
- `/styles.css` -> Estilos responsivos y diseño de impresión/PDF.
- `/engine.js` -> Algoritmos de auditoría WFDSA, simulación de Caps/Compresiones y generador de planes.
- `/app.js` -> Controlador de UI, carga/lectura de archivos (PDF/IMG) y exportación PDF.
- `/project_rules.md` -> Documentación viva del proyecto.
