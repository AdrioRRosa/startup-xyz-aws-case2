// Aplicação Principal: Gerenciador de Abas, Inspector de Nós e Calculadora de Custos

document.addEventListener("DOMContentLoaded", () => {
  // 1. Inicializa o Diagram Engine e o Simulador
  const diagramEngine = new DiagramEngine("diagram-viewport", {
    onNodeClick: (serviceId) => openServiceInspector(serviceId)
  });

  const simulationController = new SimulationController(diagramEngine, {
    onNodeClick: (serviceId) => openServiceInspector(serviceId)
  });

  // 2. Gerenciador de Abas Principais
  const tabButtons = document.querySelectorAll("[data-tab-target]");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-tab-target");

      // Atualiza botões
      tabButtons.forEach(b => {
        b.classList.remove("active-tab", "border-amber-500", "text-amber-400");
        b.classList.add("border-transparent", "text-slate-400");
      });
      btn.classList.add("active-tab", "border-amber-500", "text-amber-400");
      btn.classList.remove("border-transparent", "text-slate-400");

      // Atualiza painéis e visibilidade do cabeçalho global
      const globalHeader = document.getElementById("main-app-header");
      if (globalHeader) {
        if (targetId === "tab-full-architecture") {
          globalHeader.classList.add("hidden");
        } else {
          globalHeader.classList.remove("hidden");
        }
      }

      tabPanels.forEach(panel => {
        if (panel.id === targetId) {
          panel.classList.remove("hidden");
          if (targetId === "tab-costs" && window.updateFinOpsCharts) {
            setTimeout(() => window.updateFinOpsCharts(), 60);
          }
          if (targetId === "tab-full-architecture" && window.fullArchController && window.fullArchController.isStreaming) {
            setTimeout(() => window.fullArchController.spawnNormalUploadFlow(true), 80);
          }
        } else {
          panel.classList.add("hidden");
        }
      });

      // Suporte a Deep Linking para Apresentação (sem rolar por baixo do header sticky)
      if (history.replaceState) {
        history.replaceState(null, null, "#" + targetId);
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  });

  // Ativa tab inicial caso venha na URL (ex: #tab-orchestration)
  const initialHash = window.location.hash ? window.location.hash.replace("#", "") : null;
  if (initialHash) {
    const matchingBtn = document.querySelector(`[data-tab-target="${initialHash}"]`);
    if (matchingBtn) {
      setTimeout(() => {
        matchingBtn.click();
        window.scrollTo({ top: 0, behavior: "instant" });
      }, 50);
    }
  }

  // 3. Seletor de Modo de Arquitetura (Fluxo da Imagem vs Pipeline Enterprise)
  const modeSelector = document.getElementById("architecture-mode-toggle");
  if (modeSelector) {
    modeSelector.addEventListener("change", (e) => {
      const mode = e.target.value;
      diagramEngine.setMode(mode);
      simulationController.reset();

      const subtitle = document.getElementById("diagram-mode-subtitle");
      if (subtitle) {
        if (mode === "case2_image") {
          subtitle.innerHTML = 'Visualizando: <span class="text-amber-400 font-semibold">Caso 2 da Imagem</span> (API Gateway • Lambda • S3 • Lifecycle)';
        } else {
          subtitle.innerHTML = 'Visualizando: <span class="text-rose-400 font-semibold">Pipeline Enterprise com Orquestração</span> (Step Functions • Antivírus • Textract • DynamoDB)';
        }
      }
    });
  }

  // 4. Modal / Drawer do Inspector de Nós
  const inspectorDrawer = document.getElementById("node-inspector-drawer");
  const inspectorOverlay = document.getElementById("node-inspector-overlay");
  const btnCloseInspector = document.getElementById("btn-close-inspector");

  function openServiceInspector(serviceId) {
    const service = AWS_SERVICES_DATA[serviceId];
    if (!service) return;

    // Preenche dados no drawer
    document.getElementById("inspector-title").innerText = service.name;
    document.getElementById("inspector-category").innerText = service.category;
    document.getElementById("inspector-badge").innerText = service.badge;
    document.getElementById("inspector-summary").innerText = service.summary;
    document.getElementById("inspector-description").innerText = service.description;

    // Well-Architected Ratings
    document.getElementById("inspector-wa-security").innerText = service.wellArchitected.security || "Proteção com IAM Least Privilege e TLS 1.3.";
    document.getElementById("inspector-wa-cost").innerText = service.wellArchitected.cost || "Otimizado sem overhead de tráfego computacional.";
    document.getElementById("inspector-wa-perf").innerText = service.wellArchitected.performance || "Throughput de alta performance nativa.";
    document.getElementById("inspector-wa-rel").innerText = service.wellArchitected.reliability || "Alta disponibilidade Multi-AZ nativa da AWS.";

    // Recomendações
    const recList = document.getElementById("inspector-recommendations-list");
    recList.innerHTML = service.recommendations.map(r => `
      <li class="flex items-start space-x-2 text-xs text-slate-300">
        <span class="text-emerald-400 shrink-0 font-bold">✓</span>
        <span>${r}</span>
      </li>
    `).join("");

    // Anti-patterns
    const antiList = document.getElementById("inspector-antipatterns-list");
    antiList.innerHTML = service.antiPatterns.map(a => `
      <li class="flex items-start space-x-2 text-xs text-rose-300">
        <span class="text-rose-400 shrink-0 font-bold">✕</span>
        <span>${a}</span>
      </li>
    `).join("");

    // IAM Policy
    const iamSection = document.getElementById("inspector-iam-section");
    const iamCode = document.getElementById("inspector-iam-code");
    if (service.iamPolicy) {
      iamSection.classList.remove("hidden");
      iamCode.innerText = service.iamPolicy.json;
    } else {
      iamSection.classList.add("hidden");
    }

    // Exibe o drawer com animação
    inspectorDrawer.classList.remove("translate-x-full");
    inspectorOverlay.classList.remove("hidden");
  }

  window.openServiceInspector = openServiceInspector;

  function closeServiceInspector() {
    inspectorDrawer.classList.add("translate-x-full");
    inspectorOverlay.classList.add("hidden");
  }

  if (btnCloseInspector) btnCloseInspector.addEventListener("click", closeServiceInspector);
  if (inspectorOverlay) inspectorOverlay.addEventListener("click", closeServiceInspector);

  // Botão de Copiar Política IAM
  const btnCopyIAM = document.getElementById("btn-copy-iam-code");
  if (btnCopyIAM) {
    btnCopyIAM.addEventListener("click", () => {
      const code = document.getElementById("inspector-iam-code").innerText;
      navigator.clipboard.writeText(code).then(() => {
        btnCopyIAM.innerText = "Copiado!";
        btnCopyIAM.classList.add("bg-emerald-600");
        setTimeout(() => {
          btnCopyIAM.innerText = "Copiar JSON";
          btnCopyIAM.classList.remove("bg-emerald-600");
        }, 2000);
      });
    });
  }

  // 5. Renderização dos Pilares do Well-Architected na Aba 3
  renderWellArchitectedPillars();

  // 6. Painel FinOps & Calculadora Completa de Custos
  if (window.finOpsCalculator) {
    window.finOpsCalculator.init();
  }
});

function renderWellArchitectedPillars() {
  const container = document.getElementById("well-architected-cards-container");
  if (!container) return;

  container.innerHTML = WELL_ARCHITECTED_PILLARS.map(p => `
    <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between hover:border-slate-700 transition">
      <div>
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${p.color}"></span>
            ${p.title}
          </h3>
          <span class="text-xs px-2.5 py-0.5 rounded-full font-medium" style="background-color: ${p.color}20; color: ${p.color}; border: 1px solid ${p.color}40">
            ${p.status}
          </span>
        </div>
        
        <div class="mb-4">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Boas Práticas Adotadas:</div>
          <ul class="space-y-1.5">
            ${p.highlights.map(h => `
              <li class="text-xs text-slate-300 flex items-start gap-1.5">
                <span class="text-emerald-400 font-bold shrink-0">✓</span>
                <span>${h}</span>
              </li>
            `).join("")}
          </ul>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-800/80">
        <div class="text-xs font-semibold uppercase tracking-wider text-rose-400 mb-1.5">Anti-Padrões Evitados:</div>
        <ul class="space-y-1">
          ${p.antiPatterns.map(a => `
            <li class="text-xs text-slate-400 flex items-start gap-1.5">
              <span class="text-rose-400 font-bold shrink-0">✕</span>
              <span>${a}</span>
            </li>
          `).join("")}
        </ul>
      </div>
    </div>
  `).join("");
}


