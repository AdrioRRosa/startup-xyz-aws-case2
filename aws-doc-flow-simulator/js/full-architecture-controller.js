// Controlador Interativo em Tempo Real da Arquitetura Completa (Aba 5)
// Gerencia o stream contínuo de pacotes, camada opcional de IA ([I]),
// simulações de incidentes de segurança ([1]-[5]) e atalhos de teclado.

class FullArchitectureController {
  constructor() {
    this.isStreaming = true;
    this.aiVisible = false; // IA começa recolhida como módulo opcional; tecla [I] revela
    this.finopsOpen = false; // Overlay FinOps Case 2; tecla [C] / [T] abre sem sair da tela
    this.introOpen = false;
    this.p2WidgetOpen = null; // null | "zerotrust" ([K]) | "observability" ([L])
    this.activePresenter = 0; // 0 = Visão Geral, 1..4 = Apresentadores Isolados (5 = FinOps)
    this.presenterViewMode = "micro"; // "micro" (slide isolado por pessoa) | "macro" (destaque na arquitetura)
    this.finopsConfig = {
      fullMode: true,
      sizeMB: 1.0,
      growthRate: 0,
      aiPct: 40,
      activeView: "timeline",
      timelineMetric: "storage",
      chartMetric: "annual"
    };
    this.finopsCharts = {};
    this.autoMixMode = false; // [A] alterna ataques ocasionais automaticamente durante stream
    this.shortcutsBarVisible = false; // [H] alterna visibilidade das barras/HUD (ocultas para foco limpo no diagrama)
    this.speedMultiplier = 1;
    this.lastFrameTime = null;
    this.spawnAccumulator = 1450;
    this.spawnIntervalMs = 1750;
    this.mixAccumulator = 0;

    this.activePackets = [];
    this.metrics = {
      requests: 0,
      uploads: 0,
      blockedWaf: 0,
      blockedLeak: 0,
      blockedJwt: 0,
      quarantined: 0,
      restores: 0,
      aiProcessed: 0
    };

    this.docCatalog = [
      { file: "contrato_social.pdf", user: "usuario-123", size: "2.4 MB" },
      { file: "laudo_tecnico_09.pdf", user: "usuario-456", size: "1.8 MB" },
      { file: "balanco_fiscal.pdf", user: "usuario-789", size: "4.1 MB" },
      { file: "comprovante_renda.pdf", user: "usuario-204", size: "890 KB" },
      { file: "peticao_inicial.pdf", user: "usuario-512", size: "3.2 MB" }
    ];

    this.flashTimers = new Map();
    this.init();
  }

  init() {
    this.tabEl = document.getElementById("tab-full-architecture");
    this.svg = document.getElementById("full-arch-svg");
    this.packetsLayer = document.getElementById("fa-packets-layer");
    this.alertsLayer = document.getElementById("fa-alerts-layer");
    this.aiCollapsedGroup = document.getElementById("layer-ai-collapsed");
    this.aiExpandedGroup = document.getElementById("layer-ai-expanded");
    this.tickerContainer = document.getElementById("fa-live-ticker");
    this.bannerScenario = document.getElementById("fa-scenario-banner");
    this.introStage = document.getElementById("intro-slides-stage");
    this.introIframe = document.getElementById("intro-slides-iframe");

    if (!this.tabEl || !this.svg) return;

    const hash = window.location.hash || "";
    const skipSlides = window.location.search.includes("skipSlides=1") || hash.startsWith("#tab-");
    this.introOpen = !!(this.introStage && !skipSlides);
    if (skipSlides && this.introStage) {
      this.closeIntroSlidesAndStartDiagram(true);
    } else if (this.introIframe) {
      this.introIframe.addEventListener("load", () => {
        if (this.isIntroSlidesOpen()) {
          try { this.introIframe.contentWindow.focus(); } catch (_) {}
        }
      });
    }

    window.addEventListener("message", (e) => {
      if (e.data && e.data.type === "START_AWS_DIAGRAM") {
        this.closeIntroSlidesAndStartDiagram(false);
      } else if (e.data && e.data.type === "P2_WIDGET_KEY" && e.data.key) {
        this._handleShortcutKey(e.data.key.toLowerCase(), null);
      }
    });

    this.bindControls();
    this.bindKeyboard();
    this.bindNodeClicks();
    this.syncAiVisibility();
    this.updateMetricsDOM();

    this.p2ZtIframe = document.getElementById("fa-p2-iframe-zerotrust");
    this.p2ObsIframe = document.getElementById("fa-p2-iframe-obs");
    if (this.p2ZtIframe) {
      this.p2ZtIframe.addEventListener("load", () => {
        if (this.p2WidgetOpen === "zerotrust" && this.p2ZtIframe.contentWindow) {
          this.p2ZtIframe.contentWindow.postMessage({ type: "P2_AUTO_START" }, "*");
          try { this.p2ZtIframe.contentWindow.focus(); } catch (_) {}
        }
      });
    }
    if (this.p2ObsIframe) {
      this.p2ObsIframe.addEventListener("load", () => {
        if (this.p2WidgetOpen === "observability" && this.p2ObsIframe.contentWindow) {
          this.p2ObsIframe.contentWindow.postMessage({ type: "P2_AUTO_START" }, "*");
          try { this.p2ObsIframe.contentWindow.focus(); } catch (_) {}
        }
      });
    }

    if (!skipSlides && this.introStage) {
      this.presenterViewMode = "micro";
      this.setPresenterMode(1);
    }

    // Dispara 1 pacote inicial logo ao abrir a aba para já haver movimento imediato
    this.animationLoop = requestAnimationFrame((ts) => this.tick(ts));
  }

  isIntroSlidesOpen() {
    return !!(this.introOpen && this.introStage && !this.introStage.classList.contains("hidden"));
  }

  closeIntroSlidesAndStartDiagram(instant = false) {
    this.introOpen = false;
    if (!this.introStage) return;
    this.introStage.classList.add("hidden", "opacity-0", "pointer-events-none");
    if (this.introIframe && typeof this.introIframe.blur === "function") {
      try { this.introIframe.blur(); } catch (_) {}
    }
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      try { document.activeElement.blur(); } catch (_) {}
    }
    try { window.focus(); } catch (_) {}

    if (!instant) {
      // Após finalizar a introdução, entra diretamente na Pessoa 1 em Visão Micro
      // (sem revelar o restante do diagrama até as 5 pessoas terminarem).
      this.presenterViewMode = "micro";
      this.setPresenterMode(1);
      this.logTicker("PESSOA_1", "Introdução concluída — Iniciando Parte 1 (WAF, API Gateway & Cognito)!", "text-sky-400");
    }
  }

  openIntroSlides(resetFirst = false) {
    if (this.p2WidgetOpen) this.closePessoa2Widget();
    if (this.finopsOpen) this.toggleFinOpsOverlay(false);
    if (!this.introStage) return;
    this.introOpen = true;
    this.introStage.classList.remove("hidden", "pointer-events-none", "opacity-0");
    if (this.introIframe && this.introIframe.contentWindow) {
      this.introIframe.contentWindow.postMessage({ type: resetFirst ? "RESET_SLIDES" : "GO_LAST_SLIDE" }, "*");
    }
    requestAnimationFrame(() => {
      if (this.introIframe && this.introIframe.contentWindow) {
        this.introIframe.contentWindow.postMessage({ type: "RESIZE_SLIDES" }, "*");
        try { this.introIframe.contentWindow.focus(); } catch (_) {}
      }
    });
  }

  isActiveTab() {
    if (this.isIntroSlidesOpen()) return false;
    return this.tabEl && !this.tabEl.classList.contains("hidden");
  }

  bindControls() {
    const bindBtn = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", fn);
    };

    bindBtn("fa-btn-stream-normal", () => this.triggerNormalBurst());
    bindBtn("fa-btn-attack-sqli", () => this.triggerSqlInjection());
    bindBtn("fa-btn-attack-leak", () => this.triggerPresignedLeak());
    bindBtn("fa-btn-attack-malware", () => this.triggerMalwareQuarantine());
    bindBtn("fa-btn-attack-jwt", () => this.triggerInvalidJwt());
    bindBtn("fa-btn-glacier-restore", () => this.triggerGlacierRestore());
    bindBtn("fa-btn-open-slides", () => this.openIntroSlides(false));
    bindBtn("fa-btn-toggle-finops", () => this.toggleFinOpsOverlay());
    bindBtn("fa-btn-close-finops", () => this.revealFullArchitectureFinale());
    bindBtn("fa-btn-finops-finish-diagram", () => this.revealFullArchitectureFinale());
    bindBtn("fa-btn-p2-tab-zerotrust", () => {
      if (this.p2WidgetOpen !== "zerotrust") this.openPessoa2Widget("zerotrust");
    });
    bindBtn("fa-btn-p2-tab-obs", () => {
      if (this.p2WidgetOpen !== "observability") this.openPessoa2Widget("observability");
    });
    bindBtn("fa-btn-p2-back-slide", () => this.closePessoa2Widget());
    bindBtn("fa-btn-p2-next-presenter", () => {
      this.closePessoa2Widget();
      this.stepPresenter(1);
    });
    const p2Overlay = document.getElementById("fa-p2-widget-overlay");
    if (p2Overlay) {
      p2Overlay.addEventListener("click", (e) => {
        if (e.target === p2Overlay) this.closePessoa2Widget();
      });
    }
    bindBtn("fa-btn-toggle-ai", () => this.toggleAI());

    // Barra de Apresentação Isolada (5 Pessoas)
    bindBtn("fa-btn-presenter-1", () => this.setPresenterMode(this.activePresenter === 1 ? 0 : 1));
    bindBtn("fa-btn-presenter-2", () => this.setPresenterMode(this.activePresenter === 2 ? 0 : 2));
    bindBtn("fa-btn-presenter-3", () => this.setPresenterMode(this.activePresenter === 3 ? 0 : 3));
    bindBtn("fa-btn-presenter-4", () => this.setPresenterMode(this.activePresenter === 4 ? 0 : 4));
    bindBtn("fa-btn-presenter-5", () => this.toggleFinOpsOverlay());
    bindBtn("fa-btn-presenter-overview", () => this.setPresenterMode(0));
    bindBtn("fa-btn-presenter-viewmode", () => this.togglePresenterViewMode());
    bindBtn("fa-btn-presenter-prev", () => this.stepPresenter(-1));
    bindBtn("fa-btn-presenter-next", () => this.stepPresenter(1));
    bindBtn("fa-btn-finops-prev-presenter", () => {
      this.toggleFinOpsOverlay(false);
      this.setPresenterMode(4);
    });

    // Controles dentro do modal FinOps
    bindBtn("fa-finops-mode-base", () => {
      this.finopsConfig.fullMode = false;
      this.renderFinOpsOverlay();
    });
    bindBtn("fa-finops-mode-full", () => {
      this.finopsConfig.fullMode = true;
      this.renderFinOpsOverlay();
    });

    const finSizeSel = document.getElementById("fa-finops-size-select");
    if (finSizeSel) {
      finSizeSel.addEventListener("change", (e) => {
        this.finopsConfig.sizeMB = parseFloat(e.target.value) || 1.0;
        this.renderFinOpsOverlay();
      });
    }
    const finGrowthSel = document.getElementById("fa-finops-growth-select");
    if (finGrowthSel) {
      finGrowthSel.addEventListener("change", (e) => {
        this.finopsConfig.growthRate = parseFloat(e.target.value) || 0;
        this.renderFinOpsOverlay();
      });
    }
    const finAiPctSel = document.getElementById("fa-finops-ai-pct-select");
    if (finAiPctSel) {
      finAiPctSel.addEventListener("change", (e) => {
        this.finopsConfig.aiPct = parseFloat(e.target.value) || 40;
        this.finopsConfig.fullMode = true;
        this.renderFinOpsOverlay();
      });
    }
    const finModalCard = document.getElementById("fa-finops-modal-card");
    if (finModalCard) {
      finModalCard.addEventListener("click", (e) => {
        const tabBtn = e.target.closest(".fa-finops-tab-btn");
        if (tabBtn) {
          this.finopsConfig.activeView = tabBtn.getAttribute("data-finops-view") || "overview";
          this.renderFinOpsOverlay();
        }
      });
    }

    const finOverlay = document.getElementById("fa-finops-overlay");
    if (finOverlay) {
      finOverlay.addEventListener("click", (e) => {
        if (e.target === finOverlay) this.revealFullArchitectureFinale();
      });
    }
    bindBtn("layer-ai-collapsed", () => this.toggleAI(true));
    bindBtn("fa-btn-collapse-ai", () => this.toggleAI(false));
    bindBtn("fa-btn-toggle-pause", () => this.toggleStreaming());
    bindBtn("fa-btn-toggle-mix", () => this.toggleAutoMix());
    bindBtn("fa-btn-toggle-hud", () => this.toggleShortcutsBar());
    bindBtn("fa-btn-fullscreen", () => this.toggleFullscreen());

    const speedSel = document.getElementById("fa-speed-select");
    if (speedSel) {
      speedSel.addEventListener("change", (e) => {
        this.speedMultiplier = parseFloat(e.target.value) || 1;
      });
    }
  }

  bindKeyboard() {
    window.addEventListener("keydown", (e) => {
      if (this.isIntroSlidesOpen()) {
        if (["ArrowRight", "ArrowLeft", "Enter"].includes(e.key)) {
          e.preventDefault();
          if (this.introIframe && this.introIframe.contentWindow) {
            this.introIframe.contentWindow.postMessage({ type: "SLIDES_KEY", key: e.key }, "*");
          }
        } else if (e.key === "Escape") {
          e.preventDefault();
          this.closeIntroSlidesAndStartDiagram(false);
        }
        return;
      }

      if (!this.isActiveTab()) return;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toLowerCase();
      this._handleShortcutKey(key, e);
    });
  }

  _handleShortcutKey(key, e = null) {
    const prevent = () => { if (e && typeof e.preventDefault === "function") e.preventDefault(); };

    if (this.finopsOpen && ["1", "2", "3", "4"].includes(key)) {
      prevent();
      const viewMap = { "1": "timeline", "2": "overview", "3": "sectors", "4": "governance" };
      this.finopsConfig.activeView = viewMap[key];
      this.renderFinOpsOverlay();
      return;
    }

    if (key === "1") {
      prevent();
      this.triggerNormalBurst();
    } else if (key === "2") {
      prevent();
      this.triggerSqlInjection();
    } else if (key === "3") {
      prevent();
      this.triggerPresignedLeak();
    } else if (key === "4") {
      prevent();
      this.triggerMalwareQuarantine();
    } else if (key === "5") {
      prevent();
      this.triggerInvalidJwt();
    } else if (key === "6") {
      prevent();
      this.triggerGlacierRestore();
    } else if (key === "k") {
      prevent();
      this.openPessoa2Widget("zerotrust");
    } else if (key === "l") {
      prevent();
      this.openPessoa2Widget("observability");
    } else if (key === "q") {
      prevent();
      this.setPresenterMode(this.activePresenter === 1 ? 0 : 1);
    } else if (key === "w") {
      prevent();
      this.setPresenterMode(this.activePresenter === 2 ? 0 : 2);
    } else if (key === "e") {
      prevent();
      this.setPresenterMode(this.activePresenter === 3 ? 0 : 3);
    } else if (key === "r") {
      prevent();
      this.setPresenterMode(this.activePresenter === 4 ? 0 : 4);
    } else if (key === "t" || key === "c") {
      prevent();
      this.toggleFinOpsOverlay();
    } else if (key === "v") {
      prevent();
      this.togglePresenterViewMode();
    } else if (key === "0") {
      prevent();
      this.setPresenterMode(0);
    } else if (key === "arrowright") {
      prevent();
      this.stepPresenter(1);
    } else if (key === "arrowleft") {
      prevent();
      this.stepPresenter(-1);
    } else if (key === "i") {
      prevent();
      this.toggleAI();
    } else if (key === "s" && !this.finopsOpen) {
      prevent();
      this.openIntroSlides(false);
    } else if (key === "escape" && (this.p2WidgetOpen || this.finopsOpen || this.activePresenter > 0)) {
      prevent();
      if (e && typeof e.stopPropagation === "function") e.stopPropagation();
      if (this.p2WidgetOpen) {
        this.closePessoa2Widget();
      } else if (this.finopsOpen) {
        this.revealFullArchitectureFinale();
      } else {
        this.setPresenterMode(0);
      }
    } else if (key === "p") {
      prevent();
      this.toggleStreaming();
    } else if (key === "a") {
      prevent();
      this.toggleAutoMix();
    } else if (key === "h") {
      prevent();
      this.toggleShortcutsBar();
    } else if (key === "f") {
      prevent();
      this.toggleFullscreen();
    } else if (key === "m") {
      prevent();
      const hdr = document.getElementById("main-app-header");
      if (hdr) hdr.classList.toggle("hidden");
    }
  }

  openPessoa2Widget(mode = "zerotrust") {
    const overlay = document.getElementById("fa-p2-widget-overlay");
    const ifrZt = document.getElementById("fa-p2-iframe-zerotrust");
    const ifrObs = document.getElementById("fa-p2-iframe-obs");
    const tabZt = document.getElementById("fa-btn-p2-tab-zerotrust");
    const tabObs = document.getElementById("fa-btn-p2-tab-obs");
    if (!overlay || !ifrZt || !ifrObs) return;

    if (this.p2WidgetOpen === mode) {
      this.closePessoa2Widget();
      return;
    }

    if (this.finopsOpen) {
      this.toggleFinOpsOverlay(false);
    }
    if (this.activePresenter !== 2) {
      this.setPresenterMode(2);
    }

    this.p2WidgetOpen = mode;
    overlay.classList.remove("hidden");

    const isZt = mode === "zerotrust";
    ifrZt.classList.toggle("hidden", !isZt);
    ifrObs.classList.toggle("hidden", isZt);

    if (tabZt) {
      tabZt.className = `px-2.5 py-1 rounded-md font-bold transition flex items-center gap-1.5 ${
        isZt
          ? "bg-cyan-600/35 border border-cyan-400 text-white shadow shadow-cyan-500/20"
          : "text-slate-300 hover:text-white border border-transparent"
      }`;
    }
    if (tabObs) {
      tabObs.className = `px-2.5 py-1 rounded-md font-bold transition flex items-center gap-1.5 ${
        !isZt
          ? "bg-pink-600/35 border border-pink-400 text-white shadow shadow-pink-500/20"
          : "text-slate-300 hover:text-white border border-transparent"
      }`;
    }

    const activeIfr = isZt ? ifrZt : ifrObs;
    const inactiveIfr = isZt ? ifrObs : ifrZt;
    if (inactiveIfr && inactiveIfr.contentWindow) {
      inactiveIfr.contentWindow.postMessage({ type: "P2_AUTO_STOP" }, "*");
    }
    if (activeIfr && activeIfr.contentWindow) {
      activeIfr.contentWindow.postMessage({ type: "P2_AUTO_START" }, "*");
    }
    try { activeIfr.contentWindow.focus(); } catch (_) {}

    this.logTicker(
      "PESSOA_2",
      isZt
        ? "Analogia Zero-Trust (IAM Role + STS) aberta em execução automática."
        : "Observabilidade (CloudWatch Logs & AWS X-Ray) aberta em execução automática.",
      isZt ? "text-cyan-400" : "text-pink-400"
    );
  }

  closePessoa2Widget() {
    const overlay = document.getElementById("fa-p2-widget-overlay");
    const ifrZt = document.getElementById("fa-p2-iframe-zerotrust");
    const ifrObs = document.getElementById("fa-p2-iframe-obs");
    if (ifrZt && ifrZt.contentWindow) ifrZt.contentWindow.postMessage({ type: "P2_AUTO_STOP" }, "*");
    if (ifrObs && ifrObs.contentWindow) ifrObs.contentWindow.postMessage({ type: "P2_AUTO_STOP" }, "*");
    if (!this.p2WidgetOpen && (!overlay || overlay.classList.contains("hidden"))) return;
    this.p2WidgetOpen = null;
    if (overlay) overlay.classList.add("hidden");
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      try { document.activeElement.blur(); } catch (_) {}
    }
    try { window.focus(); } catch (_) {}
  }

  bindNodeClicks() {
    const cards = this.svg.querySelectorAll("[data-fa-service]");
    cards.forEach((card) => {
      card.addEventListener("click", (e) => {
        e.stopPropagation();
        const serviceKey = card.getAttribute("data-fa-service");
        if (window.openServiceInspector && typeof AWS_SERVICES_DATA !== "undefined" && AWS_SERVICES_DATA[serviceKey]) {
          window.openServiceInspector(serviceKey);
        }
      });
    });
  }

  toggleAI(forceState = null) {
    this.aiVisible = forceState !== null ? forceState : !this.aiVisible;
    this.finopsConfig.fullMode = this.aiVisible;
    this.syncAiVisibility();
    if (this.finopsOpen) {
      this.renderFinOpsOverlay();
    }
    if (this.aiVisible) {
      this.setBanner(
        "indigo",
        "Módulo Opcional de IA Ativado [Atalho: I]",
        "Pipeline assíncrona revelada: S3 dispara EventBridge ➔ Step Functions (Antivírus GuardDuty → Textract OCR → Bedrock Embeddings → DynamoDB → SNS)."
      );
      this.logTicker("IA_MODULE", "Camada opcional de IA expandida — EventBridge & Step Functions online.", "text-purple-400");
    } else {
      this.setBanner(
        "sky",
        "Arquitetura Base Enxuta [Atalho: I para revelar IA]",
        "Modo sem IA ativo: foco em Borda (WAF), Auth (Cognito), URL Pré-Assinada (Lambda + IAM) e Storage Inteligente (S3 Standard → Glacier)."
      );
      this.logTicker("IA_MODULE", "Camada opcional de IA recolhida (Caso Base enxuto).", "text-slate-400");
    }
  }

  syncAiVisibility() {
    if (!this.aiCollapsedGroup || !this.aiExpandedGroup) return;
    if (this.aiVisible) {
      this.aiCollapsedGroup.style.display = "none";
      this.aiExpandedGroup.style.display = "block";
    } else {
      this.aiCollapsedGroup.style.display = "block";
      this.aiExpandedGroup.style.display = "none";
    }

    const btn = document.getElementById("fa-btn-toggle-ai");
    if (btn) {
      if (this.aiVisible) {
        btn.classList.remove("bg-slate-800", "text-purple-300", "border-purple-500/40");
        btn.classList.add("bg-purple-600", "text-white", "border-purple-400", "shadow-lg", "shadow-purple-500/25");
        const statusSpan = document.getElementById("fa-ai-toggle-label");
        if (statusSpan) statusSpan.innerText = "IA Opcional: VISÍVEL";
      } else {
        btn.classList.add("bg-slate-800", "text-purple-300", "border-purple-500/40");
        btn.classList.remove("bg-purple-600", "text-white", "border-purple-400", "shadow-lg", "shadow-purple-500/25");
        const statusSpan = document.getElementById("fa-ai-toggle-label");
        if (statusSpan) statusSpan.innerText = "Mostrar IA";
      }
    }
  }

  toggleStreaming() {
    this.isStreaming = !this.isStreaming;
    const label = document.getElementById("fa-pause-label");
    const badge = document.getElementById("fa-live-status-badge");
    if (label) label.innerText = this.isStreaming ? "Pausar" : "Retomar";
    if (badge) {
      if (this.isStreaming) {
        badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span><span class="font-bold text-emerald-400">TEMPO REAL ATIVO</span>`;
        badge.className = "flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-xs";
      } else {
        badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-400"></span><span class="font-bold text-amber-400">PAUSADO</span>`;
        badge.className = "flex items-center gap-2 px-3 py-1 rounded-full bg-amber-950/70 border border-amber-500/40 text-xs";
      }
    }
  }

  toggleAutoMix() {
    this.autoMixMode = !this.autoMixMode;
    const btn = document.getElementById("fa-btn-toggle-mix");
    if (btn) {
      btn.classList.toggle("bg-rose-600/80", this.autoMixMode);
      btn.classList.toggle("text-white", this.autoMixMode);
      btn.classList.toggle("bg-slate-800", !this.autoMixMode);
      btn.classList.toggle("text-slate-300", !this.autoMixMode);
    }
    this.logTicker("DEMO_AUTO", this.autoMixMode ? "Modo Mix Automático ativado (simula ataques aleatórios no stream)." : "Modo Mix Automático desativado.", "text-amber-400");
  }

  toggleShortcutsBar() {
    this.shortcutsBarVisible = !this.shortcutsBarVisible;
    document.querySelectorAll(".fa-chrome-ui").forEach((el) => {
      el.classList.toggle("hidden", !this.shortcutsBarVisible);
    });
  }

  toggleFullscreen() {
    const wrapper = document.getElementById("fa-canvas-wrapper");
    if (!wrapper) return;
    if (!document.fullscreenElement) {
      wrapper.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  // ═══════════════════════════════════════════════════
  // LOOP DE ANIMAÇÃO 60FPS & FLUXO CONTÍNUO
  // ═══════════════════════════════════════════════════
  tick(timestamp) {
    if (this.lastFrameTime === null) this.lastFrameTime = timestamp;
    const dt = Math.min(timestamp - this.lastFrameTime, 100);
    this.lastFrameTime = timestamp;

    if (this.isActiveTab()) {
      if (this.isStreaming) {
        this.spawnAccumulator += dt * this.speedMultiplier;
        if (this.spawnAccumulator >= this.spawnIntervalMs) {
          this.spawnAccumulator = 0;
          if (this.presenterViewMode === "micro" && this.activePresenter >= 1 && this.activePresenter <= 4 && !this.finopsOpen) {
            this.spawnMicroSlideFlow(this.activePresenter, false);
          } else {
            this.spawnNormalUploadFlow();
          }
        }

        if (this.autoMixMode) {
          this.mixAccumulator += dt * this.speedMultiplier;
          if (this.mixAccumulator >= 5500) {
            this.mixAccumulator = 0;
            const rand = Math.random();
            if (rand < 0.34) this.triggerSqlInjection(true);
            else if (rand < 0.67) this.triggerPresignedLeak(true);
            else this.triggerInvalidJwt(true);
          }
        }
      }

      this.updatePackets(dt * this.speedMultiplier);
    }

    this.animationLoop = requestAnimationFrame((ts) => this.tick(ts));
  }

  _getPointInLayer(pathEl, layerEl, dist) {
    const pt = pathEl.getPointAtLength(dist);
    try {
      const pathCTM = pathEl.getCTM && pathEl.getCTM();
      const layerCTM = layerEl && layerEl.getCTM && layerEl.getCTM();
      if (pathCTM && layerCTM) {
        const m = layerCTM.inverse().multiply(pathCTM);
        return {
          x: m.a * pt.x + m.c * pt.y + m.e,
          y: m.b * pt.x + m.d * pt.y + m.f
        };
      }
    } catch (err) {}
    return { x: pt.x, y: pt.y };
  }

  updatePackets(dt) {
    const remaining = [];
    for (let i = 0; i < this.activePackets.length; i++) {
      const p = this.activePackets[i];
      if (!p.pathEl || !p.pathEl.isConnected) {
        if (p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el);
        continue;
      }
      p.elapsed += dt;
      const progress = Math.min(p.elapsed / p.duration, 1);

      const pt = this._getPointInLayer(p.pathEl, p.layerEl, progress * p.totalLen);
      p.el.setAttribute("transform", `translate(${pt.x}, ${pt.y})`);

      if (progress >= 1) {
        if (p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el);
        if (typeof p.onComplete === "function") p.onComplete();
      } else {
        remaining.push(p);
      }
    }
    this.activePackets = remaining;
  }

  spawnPacket(pathId, options = {}) {
    const pathEl = document.getElementById(pathId);
    const layer = options.layerEl || this.packetsLayer;
    if (!pathEl || !layer) return;

    const totalLen = pathEl.getTotalLength();
    const color = options.color || "#10B981";
    const radius = options.radius || 5.5;
    const isAttack = !!options.isAttack;
    const badge = options.badge || "";

    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const startPt = this._getPointInLayer(pathEl, layer, 0);
    g.setAttribute("transform", `translate(${startPt.x}, ${startPt.y})`);

    // Halo externo
    const halo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    halo.setAttribute("r", radius + 5);
    halo.setAttribute("fill", color);
    halo.setAttribute("opacity", isAttack ? "0.45" : "0.28");
    g.appendChild(halo);

    // Núcleo sólido
    const core = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    core.setAttribute("r", radius);
    core.setAttribute("fill", isAttack ? "#FCA5A5" : "#FFFFFF");
    core.setAttribute("stroke", color);
    core.setAttribute("stroke-width", "2.5");
    g.appendChild(core);

    if (badge) {
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      const textW = Math.max(58, badge.length * 6.2 + 12);
      rect.setAttribute("x", -textW / 2);
      rect.setAttribute("y", -26);
      rect.setAttribute("width", textW);
      rect.setAttribute("height", 16);
      rect.setAttribute("rx", 4);
      rect.setAttribute("fill", isAttack ? "#7F1D1D" : "#0F172A");
      rect.setAttribute("stroke", color);
      rect.setAttribute("stroke-width", "1");
      g.appendChild(rect);

      const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
      txt.setAttribute("x", 0);
      txt.setAttribute("y", -15);
      txt.setAttribute("text-anchor", "middle");
      txt.setAttribute("fill", "#FFFFFF");
      txt.setAttribute("font-size", "8.5");
      txt.setAttribute("font-weight", "700");
      txt.setAttribute("font-family", "ui-monospace, monospace");
      txt.textContent = badge;
      g.appendChild(txt);
    }

    layer.appendChild(g);

    this.activePackets.push({
      el: g,
      pathEl,
      layerEl: layer,
      totalLen,
      elapsed: 0,
      duration: options.duration || 650,
      onComplete: options.onComplete
    });
  }

  flashNode(nodeId, variant = "green", durationMs = 550) {
    const el = document.getElementById(nodeId);
    if (!el) return;
    const cls = `fa-node-flash-${variant}`;
    el.classList.remove("fa-node-flash-green", "fa-node-flash-red", "fa-node-flash-amber", "fa-node-flash-purple", "fa-node-flash-cyan");
    el.classList.add(cls);

    if (this.flashTimers.has(nodeId)) clearTimeout(this.flashTimers.get(nodeId));
    this.flashTimers.set(nodeId, setTimeout(() => {
      el.classList.remove(cls);
    }, durationMs));
  }

  showImpactAlert(x, y, title, subtitle, color = "#EF4444", targetLayer = null) {
    const layer = targetLayer || this.alertsLayer;
    if (!layer) return;

    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");

    // Onda de choque
    const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    ring.setAttribute("cx", x);
    ring.setAttribute("cy", y);
    ring.setAttribute("r", 14);
    ring.setAttribute("fill", "none");
    ring.setAttribute("stroke", color);
    ring.setAttribute("class", "fa-shockwave-ring");
    group.appendChild(ring);

    // Caixa do Alerta Flutuante
    const boxG = document.createElementNS("http://www.w3.org/2000/svg", "g");
    boxG.setAttribute("class", "fa-popup-badge");
    const w = Math.max(195, Math.max(title.length, subtitle.length) * 6.4 + 24);
    const maxBound = targetLayer ? 1065 : 1585;
    const bx = Math.max(15, Math.min(maxBound - w, x - w / 2));
    const by = Math.max(12, y - 74);

    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", bx);
    rect.setAttribute("y", by);
    rect.setAttribute("width", w);
    rect.setAttribute("height", 44);
    rect.setAttribute("rx", 8);
    rect.setAttribute("fill", "#0F172A");
    rect.setAttribute("stroke", color);
    rect.setAttribute("stroke-width", "2");
    boxG.appendChild(rect);

    const t1 = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t1.setAttribute("x", bx + w / 2);
    t1.setAttribute("y", by + 18);
    t1.setAttribute("text-anchor", "middle");
    t1.setAttribute("fill", color === "#F59E0B" ? "#FBBF24" : "#FCA5A5");
    t1.setAttribute("font-size", "10.5");
    t1.setAttribute("font-weight", "800");
    t1.textContent = title;
    boxG.appendChild(t1);

    const t2 = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t2.setAttribute("x", bx + w / 2);
    t2.setAttribute("y", by + 34);
    t2.setAttribute("text-anchor", "middle");
    t2.setAttribute("fill", "#E2E8F0");
    t2.setAttribute("font-size", "8.5");
    t2.setAttribute("font-family", "ui-monospace, monospace");
    t2.textContent = subtitle;
    boxG.appendChild(t2);

    group.appendChild(boxG);
    layer.appendChild(group);

    setTimeout(() => {
      if (group.parentNode) group.parentNode.removeChild(group);
    }, 2850);
  }

  // ═══════════════════════════════════════════════════
  // CENÁRIO 1: FLUXO NORMAL EM TEMPO REAL ([1])
  // ═══════════════════════════════════════════════════
  triggerNormalBurst() {
    this.setBanner(
      "emerald",
      "🟢 [1] Fluxo Normal em Tempo Real Ativo",
      "Clientes autenticados passam pelo WAF & Cognito, recebem Presigned URL da Lambda e fazem upload direto no S3 com criptografia KMS."
    );
    if (this.presenterViewMode === "micro" && this.activePresenter >= 1 && this.activePresenter <= 4) {
      this.spawnMicroSlideFlow(this.activePresenter, true);
    }
    this.spawnNormalUploadFlow(true);
    setTimeout(() => this.spawnNormalUploadFlow(false), 380);
  }

  spawnNormalUploadFlow(showBadge = false) {
    const doc = this.docCatalog[Math.floor(Math.random() * this.docCatalog.length)];
    this.metrics.requests++;
    this.updateMetricsDOM();

    this.flashNode("fa-node-client", "green", 380);
    // Step 1: Cliente -> WAF
    this.spawnPacket("fa-path-req-waf", {
      color: "#38BDF8",
      duration: 380,
      badge: showBadge ? "POST /docs" : "",
      onComplete: () => {
        this.flashNode("fa-node-waf", "green", 380);
        // Step 2: WAF -> API GW
        this.spawnPacket("fa-path-waf-apigw", {
          color: "#D946EF",
          duration: 300,
          onComplete: () => {
            this.flashNode("fa-node-apigw", "purple", 420);
            this.flashNode("fa-node-cognito", "amber", 480);
            // Step 3: API GW -> Lambda
            this.spawnPacket("fa-path-apigw-lambda", {
              color: "#F59E0B",
              duration: 340,
              onComplete: () => {
                this.flashNode("fa-node-lambda", "amber", 460);
                this.flashNode("fa-node-iam", "amber", 480);
                // Step 4: Lambda devolve Presigned URL pelo corredor superior
                this.spawnPacket("fa-path-url-return", {
                  color: "#10B981",
                  duration: 620,
                  badge: showBadge ? "URL 5min" : "",
                  onComplete: () => {
                    this.flashNode("fa-node-client", "amber", 380);
                    // Step 5: Upload direto do Cliente -> S3 Standard
                    this.spawnPacket("fa-path-direct-s3", {
                      color: "#F59E0B",
                      radius: 6.5,
                      duration: 780,
                      badge: showBadge ? `${doc.size} PUT` : "",
                      onComplete: () => {
                        this.metrics.uploads++;
                        this.updateMetricsDOM();
                        this.flashNode("fa-node-s3-standard", "green", 550);
                        this.flashNode("fa-node-kms", "purple", 550);
                        this.flashNode("fa-node-cloudwatch", "cyan", 450);

                        if (this.metrics.uploads % 3 === 0) {
                          // Pulso sutil de transição Lifecycle para Glacier Deep Archive
                          this.spawnPacket("fa-path-s3-glacier", {
                            color: "#06B6D4",
                            radius: 4.5,
                            duration: 720,
                            onComplete: () => this.flashNode("fa-node-glacier", "cyan", 500)
                          });
                        }

                        this.logTicker("UPLOAD_OK", `${doc.user}/${doc.file} (${doc.size}) gravado no S3 com SSE-KMS.`, "text-emerald-400");

                        // Se a camada opcional de IA estiver ativa, continua na pipeline assíncrona!
                        if (this.aiVisible) {
                          this.spawnAiPipelineFlow(doc, showBadge);
                        }
                      }
                    });
                  }
                });
              }
            });
          }
        });
      }
    });
  }

  spawnAiPipelineFlow(doc, showBadge = false) {
    this.spawnPacket("fa-path-s3-eventbridge", {
      color: "#10B981",
      duration: 680,
      badge: showBadge ? "ObjectCreated" : "",
      onComplete: () => {
        this.flashNode("fa-node-eventbridge", "green", 450);
        this.spawnPacket("fa-path-eb-antivirus", {
          color: "#A855F7",
          duration: 320,
          onComplete: () => {
            this.flashNode("fa-node-antivirus", "green", 480);
            this.spawnPacket("fa-path-av-textract", {
              color: "#10B981",
              duration: 280,
              onComplete: () => {
                this.flashNode("fa-node-textract", "purple", 500);
                this.spawnPacket("fa-path-textract-bedrock", {
                  color: "#A855F7",
                  duration: 280,
                  onComplete: () => {
                    this.flashNode("fa-node-bedrock", "purple", 500);
                    this.spawnPacket("fa-path-bedrock-dynamo", {
                      color: "#F59E0B",
                      duration: 280,
                      onComplete: () => {
                        this.flashNode("fa-node-dynamodb", "amber", 480);
                        this.spawnPacket("fa-path-dynamo-sns", {
                          color: "#EC4899",
                          duration: 280,
                          onComplete: () => {
                            this.flashNode("fa-node-sns", "purple", 480);
                            this.spawnPacket("fa-path-sns-success", {
                              color: "#10B981",
                              duration: 260,
                              onComplete: () => {
                                this.metrics.aiProcessed++;
                                this.updateMetricsDOM();
                                this.flashNode("fa-node-succeeded", "green", 650);
                                this.logTicker("AI_RAG_OK", `${doc.file} vetorizado (1536-dim) no Bedrock e auditado no DynamoDB.`, "text-purple-400");
                              }
                            });
                          }
                        });
                      }
                    });
                  }
                });
              }
            });
          }
        });
      }
    });
  }

  // ═══════════════════════════════════════════════════
  // CENÁRIO 2: TENTATIVA DE SQL INJECTION ([2])
  // ═══════════════════════════════════════════════════
  triggerSqlInjection(isAuto = false) {
    this.metrics.requests++;
    this.updateMetricsDOM();

    if (!isAuto) {
      this.setBanner(
        "rose",
        "🛡️ [2] Simulação: Tentativa de SQL Injection (' OR 1=1 --)",
        "Ataque L7 interceptado instantaneamente pelo AWS WAF na borda (HTTP 403). Zero custo de Lambda e zero acesso ao backend!"
      );
      if (this.presenterViewMode === "micro" && this.activePresenter >= 1 && this.activePresenter <= 4) {
        this.triggerMicroScenarioEffect("sqli");
      }
    }

    this.flashNode("fa-node-client", "red", 500);
    this.spawnPacket("fa-path-req-waf", {
      color: "#EF4444",
      radius: 7.5,
      isAttack: true,
      badge: "' OR 1=1 --",
      duration: 620,
      onComplete: () => {
        this.metrics.blockedWaf++;
        this.updateMetricsDOM();
        this.flashNode("fa-node-waf", "red", 1800);
        this.flashNode("fa-node-cloudwatch", "amber", 1000);
        this.showImpactAlert(337, 245, "BLOQUEADO NO AWS WAF (HTTP 403)", "Regra OWASP SQLi • Lambda poupada ($0.00)", "#EF4444");
        this.logTicker("WAF_BLOCK", "SQL Injection detectado no payload (' OR 1=1). IP 189.42.x bloqueado na borda!", "text-rose-400");
      }
    });
  }

  // ═══════════════════════════════════════════════════
  // CENÁRIO 3: VAZAMENTO DE URL PRÉ-ASSINADA ([3])
  // ═══════════════════════════════════════════════════
  triggerPresignedLeak(isAuto = false) {
    this.metrics.requests++;
    this.updateMetricsDOM();

    if (!isAuto) {
      this.setBanner(
        "amber",
        "[3] Simulação: Vazamento / Adulteração de URL Assinada",
        "Terceiro externo intercepta URL vazada e tenta DELETE ou uso após TTL expirar. O S3 valida SigV4 e rejeita com HTTP 403 Forbidden!"
      );
      if (this.presenterViewMode === "micro" && this.activePresenter >= 1 && this.activePresenter <= 4) {
        this.triggerMicroScenarioEffect("leak");
      }
    }

    this.flashNode("fa-node-client", "amber", 500);
    this.spawnPacket("fa-path-direct-s3", {
      color: "#F97316",
      radius: 7.5,
      isAttack: true,
      badge: "Terceiro (URL Vazada / DELETE)",
      duration: 1050,
      onComplete: () => {
        this.metrics.blockedLeak++;
        this.updateMetricsDOM();
        this.flashNode("fa-node-s3-standard", "red", 1800);
        this.flashNode("fa-node-cloudwatch", "amber", 1100);
        this.showImpactAlert(1100, 225, "S3 ACCESS DENIED (HTTP 403)", "SignatureDoesNotMatch / TTL Expirado", "#F59E0B");
        this.logTicker("S3_DENIED", "Terceiro tentou DELETE / alterar chave via URL vazada. S3 rejeitou assinatura SigV4!", "text-amber-400");
      }
    });
  }

  // ═══════════════════════════════════════════════════
  // CENÁRIO 4: ARQUIVO INFECTADO ➔ QUARENTENA ([4])
  // ═══════════════════════════════════════════════════
  triggerMalwareQuarantine() {
    // Garante que a pipeline de IA / Quarentena esteja visível para o apresentador ver o desvio!
    if (!this.aiVisible) {
      this.toggleAI(true);
    }

    this.setBanner(
      "rose",
      "[4] Simulação: Arquivo Infectado (Trojan) ➔ Quarentena",
      "Upload disfarçado de PDF cai no S3, é interceptado pela Lambda Antivírus (Magic Bytes %MZ), isolado em docs-quarantine e dispara alerta SecOps!"
    );
    if (this.presenterViewMode === "micro" && this.activePresenter >= 1 && this.activePresenter <= 4) {
      this.triggerMicroScenarioEffect("quarantine");
    }

    this.flashNode("fa-node-client", "amber", 450);
    this.spawnPacket("fa-path-direct-s3", {
      color: "#F43F5E",
      radius: 7.5,
      isAttack: true,
      badge: "trojan.exe.pdf",
      duration: 580,
      onComplete: () => {
        this.flashNode("fa-node-s3-standard", "amber", 450);
        this.spawnPacket("fa-path-s3-eventbridge", {
          color: "#F43F5E",
          radius: 7,
          isAttack: true,
          badge: "s3:ObjectCreated",
          duration: 520,
          onComplete: () => {
            this.flashNode("fa-node-eventbridge", "amber", 420);
            this.spawnPacket("fa-path-eb-antivirus", {
              color: "#EF4444",
              radius: 7,
              isAttack: true,
              duration: 280,
              onComplete: () => {
                this.metrics.quarantined++;
                this.updateMetricsDOM();
                this.flashNode("fa-node-antivirus", "red", 1800);
                this.showImpactAlert(561, 632, "MALWARE DETECTADO (QUARENTENA)", "Magic Bytes %MZ != %PDF • Rota Catch", "#EF4444");
                // Desvia PARA BAIXO para Quarentena!
                this.spawnPacket("fa-path-av-quarantine", {
                  color: "#EF4444",
                  radius: 7,
                  isAttack: true,
                  duration: 320,
                  onComplete: () => {
                    this.flashNode("fa-node-quarantine", "red", 1200);
                    this.spawnPacket("fa-path-quarantine-bucket", {
                      color: "#EF4444",
                      radius: 7,
                      isAttack: true,
                      badge: "Isolando",
                      duration: 340,
                      onComplete: () => {
                        this.flashNode("fa-node-quarantine-bucket", "red", 1500);
                        this.spawnPacket("fa-path-bucket-fail", {
                          color: "#EF4444",
                          radius: 6.5,
                          isAttack: true,
                          duration: 260,
                          onComplete: () => {
                            this.flashNode("fa-node-failed", "red", 2000);
                            this.flashNode("fa-node-cloudwatch", "red", 1200);
                            // Alerta SecOps sobe para o SNS
                            this.spawnPacket("fa-path-quarantine-sns", {
                              color: "#EC4899",
                              radius: 6.5,
                              isAttack: true,
                              badge: "SecOps Alert",
                              duration: 420,
                              onComplete: () => {
                                this.flashNode("fa-node-sns", "red", 1500);
                                this.showImpactAlert(1309, 632, "ALERTA SECOPS DISPARADO (SNS)", "Arquivo isolado em s3://docs-quarantine", "#EC4899");
                                this.logTicker("QUARENTENA", "Trojan bloqueado na Lambda Antivírus! Movido para docs-quarantine e alerta enviado via SNS.", "text-rose-400");
                              }
                            });
                          }
                        });
                      }
                    });
                  }
                });
              }
            });
          }
        });
      }
    });
  }

  // ═══════════════════════════════════════════════════
  // CENÁRIO 5: ISOLAMENTO / TOKEN JWT ADULTERADO ([5])
  // ═══════════════════════════════════════════════════
  triggerInvalidJwt(isAuto = false) {
    this.metrics.requests++;
    this.updateMetricsDOM();

    if (!isAuto) {
      this.setBanner(
        "amber",
        "[5] Isolamento Multi-Tenant: usuario-123 tentou acessar usuario-456/nota.pdf",
        "Cognito JWT Authorizer + Lambda/IAM barram tentativa de acesso cruzado (IDOR) com HTTP 401/403 antes de tocar no S3!"
      );
      if (this.presenterViewMode === "micro" && this.activePresenter >= 1 && this.activePresenter <= 4) {
        this.triggerMicroScenarioEffect("jwt");
      }
    }

    this.flashNode("fa-node-client", "amber", 400);
    this.spawnPacket("fa-path-req-waf", {
      color: "#F59E0B",
      radius: 6.5,
      isAttack: true,
      badge: "GET usuario-456/",
      duration: 420,
      onComplete: () => {
        this.flashNode("fa-node-waf", "amber", 350);
        this.spawnPacket("fa-path-waf-apigw", {
          color: "#F59E0B",
          radius: 7,
          isAttack: true,
          duration: 380,
          onComplete: () => {
            this.metrics.blockedJwt++;
            this.updateMetricsDOM();
            this.flashNode("fa-node-apigw", "red", 1500);
            this.flashNode("fa-node-cognito", "red", 1600);
            this.flashNode("fa-node-iam", "red", 1200);
            this.flashNode("fa-node-cloudwatch", "amber", 1000);
            this.showImpactAlert(562, 240, "ACESSO CRUZADO BLOQUEADO (401/403)", "JWT sub=123 != prefixo usuario-456", "#F59E0B");
            this.logTicker("IDOR_BLOCKED", "usuario-123 tentou ler usuario-456/nota.pdf. Isolamento Cognito + IAM barrou antes do S3!", "text-amber-400");
          }
        });
      }
    });
  }

  // ═══════════════════════════════════════════════════
  // CENÁRIO 6: CONSULTA ARQUIVO ANTIGO (>12 MESES GLACIER)
  // ═══════════════════════════════════════════════════
  triggerGlacierRestore() {
    this.metrics.requests++;
    this.updateMetricsDOM();

    this.setBanner(
      "sky",
      "[6] Consulta a Arquivo Antigo (>12 meses no Glacier Deep Archive)",
      "Cliente vê na tela: 'Objeto em restauração no cofre histórico (~12h) — você receberá aviso quando liberar!' (HTTP 202 Accepted)."
    );
    if (this.presenterViewMode === "micro" && this.activePresenter >= 1 && this.activePresenter <= 4) {
      this.triggerMicroScenarioEffect("glacier");
    }

    this.flashNode("fa-node-client", "cyan", 450);
    this.spawnPacket("fa-path-req-waf", {
      color: "#06B6D4",
      radius: 6.5,
      badge: "GET doc-2024.pdf",
      duration: 380,
      onComplete: () => {
        this.flashNode("fa-node-waf", "cyan", 350);
        this.spawnPacket("fa-path-waf-apigw", {
          color: "#06B6D4",
          radius: 6,
          duration: 300,
          onComplete: () => {
            this.flashNode("fa-node-apigw", "cyan", 400);
            this.flashNode("fa-node-cognito", "amber", 400);
            this.spawnPacket("fa-path-apigw-lambda", {
              color: "#06B6D4",
              radius: 6,
              duration: 340,
              onComplete: () => {
                this.flashNode("fa-node-lambda", "cyan", 650);
                this.spawnPacket("fa-path-lambda-s3", {
                  color: "#06B6D4",
                  radius: 6,
                  badge: "HeadObject",
                  duration: 360,
                  onComplete: () => {
                    this.flashNode("fa-node-s3-standard", "amber", 450);
                    this.spawnPacket("fa-path-s3-glacier", {
                      color: "#38BDF8",
                      radius: 7,
                      badge: "DEEP_ARCHIVE",
                      duration: 480,
                      onComplete: () => {
                        this.metrics.restores++;
                        this.updateMetricsDOM();
                        this.flashNode("fa-node-glacier", "cyan", 1800);
                        this.flashNode("fa-node-cloudwatch", "cyan", 1000);
                        this.showImpactAlert(1438, 195, "ARQUIVO CONGELADO (>12 MESES)", "RestoreObject iniciado • Janela 12h", "#06B6D4");
                        // Devolve HTTP 202 ao cliente explicando o que ele vê na tela
                        this.spawnPacket("fa-path-url-return", {
                          color: "#38BDF8",
                          radius: 7,
                          badge: "HTTP 202: Disponível 12h",
                          duration: 720,
                          onComplete: () => {
                            this.flashNode("fa-node-client", "cyan", 1400);
                            this.showImpactAlert(102, 195, "TELA DO CLIENTE (HTTP 202)", "Restaurando do cofre (12h) • Aviso SNS", "#38BDF8");
                            this.logTicker("GLACIER_RESTORE", "Arquivo >12m no Deep Archive. Lambda disparou s3:RestoreObject (12h) e retornou HTTP 202.", "text-cyan-400");
                          }
                        });
                      }
                    });
                  }
                });
              }
            });
          }
        });
      }
    });
  }

  setBanner(color, title, desc) {
    if (!this.bannerScenario) return;
    const styles = {
      emerald: "bg-emerald-950/50 border-emerald-500/40 text-emerald-300",
      rose: "bg-rose-950/60 border-rose-500/50 text-rose-300",
      amber: "bg-amber-950/50 border-amber-500/40 text-amber-300",
      indigo: "bg-purple-950/50 border-purple-500/40 text-purple-300",
      sky: "bg-sky-950/50 border-sky-500/40 text-sky-300"
    };
    this.bannerScenario.className = `fa-chrome-ui ${this.shortcutsBarVisible ? "" : "hidden"} rounded-xl border px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all ${styles[color] || styles.sky}`;
    this.bannerScenario.innerHTML = `
      <div class="flex items-center gap-2.5">
        <span class="font-bold text-xs sm:text-sm">${title}</span>
      </div>
      <span class="text-xs text-slate-300">${desc}</span>
    `;
  }

  logTicker(tag, msg, colorClass = "text-emerald-400") {
    if (!this.tickerContainer) return;
    const now = new Date().toLocaleTimeString("pt-BR");
    const entry = document.createElement("div");
    entry.className = "flex items-center gap-2 text-[11px] font-mono animate-pulse";
    entry.style.animationIterationCount = "1";
    entry.innerHTML = `<span class="text-slate-500">[${now}]</span> <span class="font-bold ${colorClass}">[${tag}]</span> <span class="text-slate-200 truncate">${msg}</span>`;

    this.tickerContainer.prepend(entry);
    while (this.tickerContainer.children.length > 3) {
      this.tickerContainer.removeChild(this.tickerContainer.lastChild);
    }
  }

  updateMetricsDOM() {
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.innerText = val;
    };
    set("fa-stat-requests", this.metrics.requests);
    set("fa-stat-uploads", this.metrics.uploads);
    set("fa-stat-waf", this.metrics.blockedWaf);
    set("fa-stat-leak", this.metrics.blockedLeak + this.metrics.blockedJwt);
    set("fa-stat-quarantine", this.metrics.quarantined);
    set("fa-stat-restore", this.metrics.restores);
    set("fa-stat-ai", this.metrics.aiProcessed);
  }

  // ═══════════════════════════════════════════════════
  // OVERLAY FINOPS DO CASE 2 — PESSOA 5 (ATALHOS [T]/[C])
  // ═══════════════════════════════════════════════════
  toggleFinOpsOverlay(forceState = null) {
    const overlay = document.getElementById("fa-finops-overlay");
    if (!overlay) return;

    this.finopsOpen = forceState !== null ? forceState : !this.finopsOpen;
    if (this.finopsOpen) {
      if (this.p2WidgetOpen) this.closePessoa2Widget();
      this.clearPresenterSpotlightOnly();
      overlay.classList.remove("hidden");
      this.renderFinOpsOverlay();
      this.logTicker("PESSOA_5", "Apresentação isolada: Pessoa 5 — Cockpit FinOps Plurianual.", "text-teal-400");
    } else {
      this.destroyFinOpsCharts();
      overlay.classList.add("hidden");
    }

    const btn = document.getElementById("fa-btn-toggle-finops");
    if (btn) {
      btn.classList.toggle("bg-emerald-600", this.finopsOpen);
      btn.classList.toggle("text-white", this.finopsOpen);
      btn.classList.toggle("bg-emerald-950/60", !this.finopsOpen);
      btn.classList.toggle("text-emerald-300", !this.finopsOpen);
    }
    this.syncPresenterDockButtons();
  }

  destroyFinOpsCharts() {
    if (!this.finopsCharts) return;
    Object.values(this.finopsCharts).forEach((ch) => {
      if (ch && typeof ch.destroy === "function") ch.destroy();
    });
    this.finopsCharts = {};
  }

  renderFinOpsOverlay() {
    const body = document.getElementById("fa-finops-body");
    if (!body || !window.finOpsCalculator) return;

    this.destroyFinOpsCharts();

    const cfg = this.finopsConfig;

    // Atualiza estado visual dos botões de modo e seletores
    const btnBase = document.getElementById("fa-finops-mode-base");
    const btnFull = document.getElementById("fa-finops-mode-full");
    if (btnBase && btnFull) {
      btnBase.className = !cfg.fullMode
        ? "px-2.5 py-1 rounded font-bold bg-cyan-600 text-white transition"
        : "px-2.5 py-1 rounded font-semibold text-slate-300 hover:text-white transition";
      btnFull.className = cfg.fullMode
        ? "px-2.5 py-1 rounded font-bold bg-purple-600 text-white transition"
        : "px-2.5 py-1 rounded font-semibold text-slate-300 hover:text-white transition";
    }

    const aiSel = document.getElementById("fa-finops-ai-pct-select");
    if (aiSel) {
      aiSel.value = String(cfg.aiPct);
      aiSel.classList.toggle("opacity-55", !cfg.fullMode);
    }

    const activeTabStyles = {
      timeline: "bg-indigo-600/25 border-indigo-400 text-white shadow shadow-indigo-500/15",
      overview: "bg-emerald-600/25 border-emerald-400 text-white shadow shadow-emerald-500/15",
      sectors: "bg-cyan-600/25 border-cyan-400 text-white shadow shadow-cyan-500/15",
      governance: "bg-amber-600/25 border-amber-400 text-white shadow shadow-amber-500/15"
    };
    document.querySelectorAll(".fa-finops-tab-btn").forEach((btn) => {
      const v = btn.getAttribute("data-finops-view");
      btn.className = `fa-finops-tab-btn px-3 py-1.5 rounded-lg text-xs font-bold border transition flex items-center gap-1.5 ${
        v === cfg.activeView ? activeTabStyles[v] : "bg-slate-950/90 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
      }`;
    });

    const exec = window.finOpsCalculator.calculateMultiYearExecutiveSummary({
      monthlyDocs: 50000,
      docAvgSizeMB: cfg.sizeMB,
      annualGrowthRate: cfg.growthRate,
      cognitoMAU: 5000,
      aiProcessingPct: cfg.aiPct
    });

    const fmtUSD = (v) => `$ ${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const fmtDocs = (n) => n >= 1000000 ? `${(n / 1000000).toFixed(2).replace(/\.00$/, "")}M` : n === 0 ? "0" : `${Math.round(n / 1000)}k`;

    if (cfg.activeView === "overview") {
      body.innerHTML = this._buildFinOpsOverviewHTML(exec, cfg, fmtUSD, fmtDocs);
    } else if (cfg.activeView === "sectors") {
      body.innerHTML = this._buildFinOpsSectorsHTML(exec, cfg, fmtUSD, fmtDocs);
    } else if (cfg.activeView === "governance") {
      body.innerHTML = this._buildFinOpsGovernanceHTML(exec, cfg, fmtUSD);
    } else {
      body.innerHTML = this._buildFinOpsTimelineHTML(exec, cfg, fmtUSD, fmtDocs);
    }
    body.scrollTop = 0;

    const bindMetricBtn = (id, key, val) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("click", () => {
          this.finopsConfig[key] = val;
          this.renderFinOpsOverlay();
        });
      }
    };
    bindMetricBtn("fa-finops-tl-storage", "timelineMetric", "storage");
    bindMetricBtn("fa-finops-tl-monthly", "timelineMetric", "monthly");
    bindMetricBtn("fa-finops-tl-cum", "timelineMetric", "cumulative");
    bindMetricBtn("fa-finops-metric-annual", "chartMetric", "annual");
    bindMetricBtn("fa-finops-metric-cum", "chartMetric", "cumulative");

    this._mountFinOpsCharts(exec, cfg, fmtUSD);
  }

  _buildFinOpsTimelineHTML(exec, cfg, fmtUSD, fmtDocs) {
    const mk = cfg.fullMode ? "full" : "base";
    const ms = exec.milestones; // 0 ano, 1 ano, 2 anos, 3 anos
    const m1 = ms[1], m2 = ms[2], m3 = ms[3];
    const m1D = m1[mk], m2D = m2[mk], m3D = m3[mk];

    const savingsPctM3 = m3D.storageWithoutColdMonthly > 0
      ? ((m3D.storageWithoutColdMonthly - m3D.storageWithColdMonthly) / m3D.storageWithoutColdMonthly) * 100
      : 0;
    const stdCapGB = m1D.standardGB;
    const stdCapCost = m1D.standardGB * 0.023;
    const extraGlacierPerYearCost = m1D.standardGB * 0.00099;
    const transitionMonthly = (cfg.monthlyDocs / 1000) * 0.05;

    return `
      <!-- SEÇÃO 1 (IMAGEM 1): LINHA DO TEMPO DOS ARQUIVOS + PREÇOS NOS MARCOS + ONDE ESTÃO -->
      <div class="bg-slate-950 border border-indigo-500/35 rounded-2xl p-4 sm:p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 class="text-sm sm:text-base font-extrabold text-white tracking-tight">Linha do tempo dos arquivos (0 a 3 anos)</h4>
            <p class="text-[11px] text-slate-400">Onde estão os dados e qual o preço mensal de Storage em cada marco: <strong class="text-emerald-300">Com Camada Fria</strong> vs <strong class="text-rose-400">Sem Camada Fria</strong></p>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-[10.5px] font-mono">
            <span class="px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/40 text-indigo-300 font-bold">50 mil arqs/mês • Sem deleção</span>
            <span class="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 font-bold">Transição Glacier Deep após 12 meses</span>
          </div>
        </div>

        <div class="relative bg-[#060c1a] border border-slate-800 rounded-xl p-4 overflow-x-auto">
          <div class="min-w-[760px]">
            <div class="text-center text-[11px] font-extrabold text-indigo-300 mb-1">
              entram 50 mil arquivos novos por mês, sem deleção ➔
            </div>
            <div class="relative h-1.5 bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 rounded-full mb-4 opacity-80"></div>

            <div class="grid grid-cols-4 gap-3 relative">
              ${ms.map((item, idx) => {
                const d = item[mk];
                const isTransition = item.year === 1;
                const diffStorage = d.storageWithoutColdMonthly - d.storageWithColdMonthly;
                const pctDrop = d.storageWithoutColdMonthly > 0 ? (diffStorage / d.storageWithoutColdMonthly) * 100 : 0;
                return `
                  <div class="flex flex-col items-center relative ${isTransition ? "border-l-2 border-dashed border-cyan-400/60 pl-2" : ""}">
                    ${isTransition ? `<div class="text-[9.5px] font-bold text-cyan-300 bg-cyan-950/90 border border-cyan-500/40 rounded px-2 py-0.5 mb-1.5 text-center">12m: transição prevista</div>` : `<div class="h-[22px] mb-1.5"></div>`}

                    <div class="w-full bg-slate-900/95 border border-slate-700/80 rounded-lg p-2 text-center space-y-1 mb-2.5 shadow">
                      <div class="flex items-center justify-between text-[10px] font-mono">
                        <span class="text-emerald-300 font-bold">COM Fria:</span>
                        <span class="text-emerald-300 font-black">${fmtUSD(d.storageWithColdMonthly)}/mês</span>
                      </div>
                      <div class="flex items-center justify-between text-[10px] font-mono">
                        <span class="text-rose-400 font-bold">SEM Fria:</span>
                        <span class="text-rose-400 font-bold">${fmtUSD(d.storageWithoutColdMonthly)}/mês</span>
                      </div>
                      <div class="pt-1 border-t border-slate-800 flex items-center justify-between text-[9.5px] font-mono">
                        <span class="text-slate-400">Fatura c/ Fria:</span>
                        <span class="text-white font-bold">${fmtUSD(d.totalWithColdMonthly)}/mês</span>
                      </div>
                      ${diffStorage > 0.01 ? `<div class="text-[9.5px] font-bold text-cyan-300 bg-cyan-500/15 rounded py-0.5">Poupa ${fmtUSD(diffStorage)}/mês (-${pctDrop.toFixed(0)}%)</div>` : `<div class="text-[9.5px] text-slate-400 py-0.5">${item.year === 0 ? "Início (0 dados)" : "100% ainda ativo"}</div>`}
                    </div>

                    <div class="flex items-center w-full justify-center relative my-1">
                      <div class="w-full h-0.5 ${idx === 0 ? "bg-slate-700" : "bg-indigo-500/60"}"></div>
                      <div class="w-4 h-4 rounded-full bg-indigo-500 border-2 border-white shrink-0 shadow-[0_0_12px_rgba(99,102,241,0.85)]"></div>
                      <div class="w-full h-0.5 ${idx === 3 ? "bg-slate-700" : "bg-indigo-500/60"}"></div>
                    </div>
                    <div class="text-xs font-extrabold text-white mt-1">${item.label} <span class="text-slate-400 font-mono font-normal">(${item.monthLabel})</span></div>
                  </div>
                `;
              }).join("")}
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
              <div class="bg-emerald-950/20 border border-emerald-500/35 rounded-xl p-3">
                <div class="flex items-center justify-between mb-1">
                  <span class="px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 text-[10px] font-bold">0 ➔ 1 ano (mês 0 a 12)</span>
                  <span class="text-[10px] font-mono text-emerald-300 font-bold">${fmtDocs(m1D.totalDocs)} arqs (${m1D.totalGB.toFixed(0)} GB)</span>
                </div>
                <div class="text-xs font-bold text-white">Onde estão? 100% no S3 Standard</div>
                <p class="text-[10.5px] text-slate-300 mt-1">
                  Todos os <strong>${fmtDocs(m1D.standardDocs)}</strong> arquivos ainda têm menos de 365 dias: ficam em acesso imediato ($0.023/GB). Glacier Deep ainda em <strong>0</strong>.
                </p>
              </div>

              <div class="bg-cyan-950/20 border border-cyan-500/40 rounded-xl p-3">
                <div class="flex items-center justify-between mb-1">
                  <span class="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-[10px] font-bold">1 ➔ 2 anos (mês 12 a 24)</span>
                  <span class="text-[10px] font-mono text-cyan-300 font-bold">${fmtDocs(m2D.totalDocs)} arqs (${m2D.totalGB.toFixed(0)} GB)</span>
                </div>
                <div class="text-xs font-bold text-white">Onde estão? 50% Standard • 50% Glacier Deep</div>
                <p class="text-[10.5px] text-slate-300 mt-1">
                  S3 Standard trava nos últimos 12m (<strong>${m2D.standardGB.toFixed(0)} GB</strong>) enquanto <strong>${fmtDocs(m2D.glacierDocs)}</strong> antigos migram para Glacier ($0.00099/GB).
                </p>
              </div>

              <div class="bg-purple-950/20 border border-purple-500/40 rounded-xl p-3">
                <div class="flex items-center justify-between mb-1">
                  <span class="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-300 text-[10px] font-bold">2 ➔ 3 anos (mês 24 a 36)</span>
                  <span class="text-[10px] font-mono text-purple-300 font-bold">${fmtDocs(m3D.totalDocs)} arqs (${m3D.totalGB.toFixed(0)} GB)</span>
                </div>
                <div class="text-xs font-bold text-white">Onde estão? 33% Standard • 67% Glacier Deep</div>
                <p class="text-[10.5px] text-slate-300 mt-1">
                  <strong>${fmtDocs(m3D.glacierDocs)}</strong> no cofre frio (<strong>${m3D.glacierGB.toFixed(0)} GB</strong>) e só <strong>${m3D.standardGB.toFixed(0)} GB</strong> no Standard. Storage cai <strong>${savingsPctM3.toFixed(1)}%</strong>!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- SEÇÃO 2: GRÁFICO COMPARATIVO COM VS SEM CAMADA FRIA (0 ANO, 1 ANO, 2 ANOS, 3 ANOS) COM PREÇOS EM CIMA -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2 border-b border-slate-800">
            <div>
              <h4 class="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">Comparação: Usar Camada Fria vs Sem Camada Fria (0 ➔ 3 Anos)</h4>
              <p class="text-[10.5px] text-slate-400">Valores exibidos em cima de cada ponto no intervalo 0 ano, 1 ano, 2 anos e 3 anos</p>
            </div>
            <div class="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-700 text-[10.5px]">
              <button id="fa-finops-tl-storage" class="px-2 py-1 rounded font-bold transition ${cfg.timelineMetric === "storage" ? "bg-emerald-600 text-white" : "text-slate-300 hover:text-white"}">Storage ($/mês)</button>
              <button id="fa-finops-tl-monthly" class="px-2 py-1 rounded font-bold transition ${cfg.timelineMetric === "monthly" ? "bg-cyan-600 text-white" : "text-slate-300 hover:text-white"}">Fatura Total ($/mês)</button>
              <button id="fa-finops-tl-cum" class="px-2 py-1 rounded font-bold transition ${cfg.timelineMetric === "cumulative" ? "bg-purple-600 text-white" : "text-slate-300 hover:text-white"}">Acumulado 0–3a ($)</button>
            </div>
          </div>
          <div class="relative w-full h-64">
            <canvas id="fa-chart-cold-compare"></canvas>
          </div>
        </div>

        <div class="lg:col-span-4 flex flex-col justify-between gap-3">
          <div class="bg-slate-950 border border-emerald-500/40 rounded-xl p-3.5">
            <div class="text-[10px] font-bold uppercase text-emerald-400">Storage no Mês 36 (COM Camada Fria)</div>
            <div class="text-2xl font-black text-emerald-300 font-mono mt-1">${fmtUSD(m3D.storageWithColdMonthly)}<span class="text-xs text-slate-400 font-normal">/mês</span></div>
            <div class="text-[10.5px] text-slate-300 mt-1">
              S3 Standard (${m3D.standardGB.toFixed(0)} GB) + Glacier Deep (${m3D.glacierGB.toFixed(0)} GB) + transição Lifecycle.
            </div>
          </div>

          <div class="bg-slate-950 border border-rose-500/45 rounded-xl p-3.5">
            <div class="text-[10px] font-bold uppercase text-rose-400">Storage no Mês 36 (SEM Camada Fria)</div>
            <div class="text-2xl font-black text-rose-400 font-mono mt-1">${fmtUSD(m3D.storageWithoutColdMonthly)}<span class="text-xs text-slate-400 font-normal">/mês</span></div>
            <div class="text-[10.5px] text-slate-300 mt-1">
              Se tudo (${m3D.totalGB.toFixed(0)} GB) ficasse no S3 Standard ($0.023/GB), a conta não para de subir.
            </div>
          </div>

          <div class="bg-slate-950 border border-cyan-500/45 rounded-xl p-3.5">
            <div class="text-[10px] font-bold uppercase text-cyan-400">Economia Líquida em 3 Anos (0 ➔ 36m)</div>
            <div class="text-2xl font-black text-cyan-300 font-mono mt-1">${fmtUSD(m3D.cumSavings)}</div>
            <div class="text-[10px] text-cyan-200 mt-1">
              Acumulado COM Fria: <strong>${fmtUSD(m3D.cumWithCold)}</strong> vs SEM Fria: <strong class="text-rose-400">${fmtUSD(m3D.cumWithoutCold)}</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- SEÇÃO 3: ALÉM DOS 36 MESES & PREMISSAS EXPLÍCITAS (SLIDES 22 & 23) -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div class="bg-slate-950 border border-amber-500/35 rounded-xl p-3.5 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <h4 class="text-xs font-bold uppercase tracking-wider text-amber-300">Além dos 36 meses — Comportamento Pós-3º Ano • Slide 22</h4>
            <span class="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[9.5px] font-mono font-bold text-amber-300">Standard Congelado</span>
          </div>
          <p class="text-[11px] text-slate-300 leading-relaxed">
            Após o Mês 36, o <strong class="text-emerald-300">S3 Standard congela para sempre nos últimos 12 meses</strong> (<strong class="text-white">${fmtDocs(m1D.standardDocs)}</strong> arqs / <strong class="text-white">${stdCapGB.toFixed(0)} GB</strong> = <strong class="text-emerald-300">${fmtUSD(stdCapCost)}/mês</strong>), pois a cada mês entram ${fmtDocs(cfg.monthlyDocs)} novos e saem ${fmtDocs(cfg.monthlyDocs)} antigos para o Glacier. Só o <strong class="text-cyan-300">Glacier Deep Archive</strong> continua crescendo a <code class="text-cyan-300">$0.00099/GB</code>, somando apenas <strong class="text-cyan-300">+${fmtUSD(extraGlacierPerYearCost)}/mês</strong> por cada novo ano inteiro acumulado (contra <strong class="text-rose-400">+${fmtUSD(stdCapCost)}/mês</strong> sem camada fria).
          </p>
        </div>

        <div class="bg-slate-950 border border-indigo-500/35 rounded-xl p-3.5 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <h4 class="text-xs font-bold uppercase tracking-wider text-indigo-300">Premissas Explícitas da Conta &amp; Fonte Oficial • Slides 22 &amp; 23</h4>
            <span class="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-[9.5px] font-mono font-bold text-indigo-300">aws.amazon.com/s3/pricing</span>
          </div>
          <p class="text-[11px] text-slate-300 leading-relaxed">
            <strong class="text-white">Volume:</strong> ${fmtDocs(cfg.monthlyDocs)} arqs/mês (0% deleção, cresc. ${cfg.growthRate}% a.a.) • <strong class="text-white">Tamanho:</strong> ${cfg.sizeMB.toFixed(1)} MB/arq (1 GiB = 1.024 MB) • <strong class="text-white">TTL Presigned URL:</strong> 5 min • <strong class="text-white">Leituras &gt;12m:</strong> &lt;1%.<br>
            <strong class="text-white">Preços AWS <code class="text-indigo-300">us-east-1</code> On-Demand:</strong> S3 Standard <code class="text-emerald-300">$0.023/GB</code>, Glacier Deep <code class="text-cyan-300">$0.00099/GB</code>, Lifecycle Transition <code class="text-amber-300">$0.05/1k</code> (${fmtUSD(transitionMonthly)}/mês a partir do M13) e PUT <code class="text-slate-200">$0.005/1k</code>. Fonte oficial: <code class="text-indigo-300">aws.amazon.com/s3/pricing</code> &amp; AWS Pricing Calculator.
          </p>
        </div>
      </div>
    `;
  }

  _buildFinOpsOverviewHTML(exec, cfg, fmtUSD, fmtDocs) {
    const modeKey = cfg.fullMode ? "full" : "base";
    const y3 = exec.years[2];
    const activeY3 = y3[modeKey];
    const fullY3 = y3.full;
    const fixedPctY3 = activeY3.annualWithCold > 0 ? (activeY3.fixedAnnual / activeY3.annualWithCold) * 100 : 0;
    const varPctY3 = Math.max(0, 100 - fixedPctY3);
    const deltaPerDoc = (y3.deltaWafAiAnnual / Math.max(1, fullY3.docsIngestedInYear));
    const unit1k = cfg.fullMode ? exec.unitEconomics.unitCostPer1kDocsFull3Y : exec.unitEconomics.unitCostPer1kDocsBase3Y;

    return `
      <!-- KPI CARDS EXECUTIVOS (IMAGEM 2 — HORIZONTE 0 A 3 ANOS) -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="bg-slate-950 border ${cfg.fullMode ? "border-purple-500/45" : "border-emerald-500/45"} rounded-xl p-3.5">
          <div class="text-[10px] font-bold uppercase ${cfg.fullMode ? "text-purple-300" : "text-emerald-400"}">
            Investimento 3 Anos (${cfg.fullMode ? "Completo +WAF & IA" : "Case 2 Base"})
          </div>
          <div class="text-2xl font-black text-white font-mono mt-1">${fmtUSD(activeY3.cumWithCold)}</div>
          <div class="text-[11px] text-slate-300 mt-1">
            ${cfg.fullMode ? `Base s/ IA: <strong class="text-emerald-300">${fmtUSD(y3.base.cumWithCold)}</strong>` : `c/ +WAF & IA (${cfg.aiPct}%): <strong class="text-purple-300">${fmtUSD(y3.full.cumWithCold)}</strong>`}
          </div>
          <div class="text-[10px] text-slate-400 mt-0.5 font-mono">Unitário médio (0–3a): ${fmtUSD(unit1k)} / 1k docs</div>
        </div>

        <div class="bg-slate-950 border border-cyan-500/45 rounded-xl p-3.5">
          <div class="text-[10px] font-bold uppercase text-cyan-400">Economia Líquida Camada Fria (3 Anos)</div>
          <div class="text-2xl font-black text-cyan-300 font-mono mt-1">${fmtUSD(activeY3.cumSavings)}</div>
          <div class="text-[11px] text-cyan-200 mt-1">
            Sem Fria (3 Anos): <strong class="text-rose-400">${fmtUSD(activeY3.cumWithoutCold)}</strong>
          </div>
          <div class="text-[10px] text-slate-400 mt-0.5">No 3º ano poupa <strong>${fmtUSD(activeY3.annualSavings)}/ano</strong></div>
        </div>

        <div class="bg-slate-950 border border-rose-500/40 rounded-xl p-3.5">
          <div class="text-[10px] font-bold uppercase text-rose-300">Fixo Anual vs Variável Anual (3º Ano)</div>
          <div class="text-lg font-black text-white font-mono mt-1">
            <span class="text-rose-300">${fmtUSD(activeY3.fixedAnnual)}</span>
            <span class="text-slate-500 text-xs mx-1">+</span>
            <span class="text-emerald-300">${fmtUSD(activeY3.varAnnualTotal)}</span>
          </div>
          <div class="text-[11px] text-slate-300 mt-1">
            Fixo: <strong class="text-rose-300">${fixedPctY3.toFixed(1)}%</strong> • Variável: <strong class="text-emerald-300">${varPctY3.toFixed(1)}%</strong>
          </div>
          <div class="text-[10px] text-slate-400 mt-0.5">${cfg.fullMode ? "Fixo = WAF ACL ($84) + KMS ($12) + PITR ($6)" : "Case Base tem $0.00 de custo fixo ocioso!"}</div>
        </div>

        <div class="bg-slate-950 border border-amber-500/40 rounded-xl p-3.5">
          <div class="text-[10px] font-bold uppercase text-amber-400">Incremento Anual (+WAF &amp; ${cfg.aiPct}% IA)</div>
          <div class="text-2xl font-black text-amber-300 font-mono mt-1">+${fmtUSD(y3.deltaWafAiAnnual)}<span class="text-xs text-slate-400 font-normal">/ano</span></div>
          <div class="text-[11px] text-slate-300 mt-1">
            Fixo +${fmtUSD(fullY3.fixedAnnual)} • Variável +${fmtUSD(y3.deltaWafAiAnnual - fullY3.fixedAnnual)}
          </div>
          <div class="text-[10px] text-slate-400 mt-0.5 font-mono">Custo adicional: ~$ ${deltaPerDoc.toFixed(4)} / doc</div>
        </div>
      </div>

      <!-- GRÁFICOS NO INTERVALO 0 ANO, 1 ANO, 2 ANOS, 3 ANOS -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2 border-b border-slate-800">
            <div>
              <h4 class="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">Evolução do Investimento (0 ano ➔ 1 ano ➔ 2 anos ➔ 3 anos)</h4>
              <p class="text-[10.5px] text-slate-400">Comparando Case 2 Base vs Completo (+WAF &amp; IA) com e sem Glacier Deep Archive</p>
            </div>
            <div class="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-700 text-[11px]">
              <button id="fa-finops-metric-annual" class="px-2.5 py-1 rounded font-bold transition ${cfg.chartMetric === "annual" ? "bg-emerald-600 text-white" : "text-slate-300 hover:text-white"}">Por Ano ($/ano)</button>
              <button id="fa-finops-metric-cum" class="px-2.5 py-1 rounded font-bold transition ${cfg.chartMetric === "cumulative" ? "bg-cyan-600 text-white" : "text-slate-300 hover:text-white"}">Acumulado 0–3a ($)</button>
            </div>
          </div>
          <div class="relative w-full h-60">
            <canvas id="fa-chart-multiyear"></canvas>
          </div>
        </div>

        <div class="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col">
          <div class="pb-2.5 mb-2 border-b border-slate-800">
            <div class="flex items-center justify-between gap-2">
              <h4 class="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">Fixo vs Variável (0 a 3 anos)</h4>
              <span class="px-2 py-0.5 text-[10px] font-bold rounded ${cfg.fullMode ? "bg-purple-500/20 text-purple-300 border border-purple-500/40" : "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"}">${cfg.fullMode ? "Completo (+WAF & IA)" : "Case 2 Base"}</span>
            </div>
            <p class="text-[10.5px] text-slate-400 mt-0.5">Fatia fixa ($102/ano no Completo vs $0 no Base) frente ao variável</p>
          </div>
          <div class="relative w-full h-60">
            <canvas id="fa-chart-fixed-var"></canvas>
          </div>
        </div>
      </div>

      <!-- TABELA COMPARATIVA ATÉ 3 ANOS (IMAGEM 3) -->
      <div class="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
        <div class="px-4 py-2.5 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-xs font-bold uppercase tracking-wider text-emerald-400">Tabela Comparativa (0 a 3 Anos) — Investimento Anual &amp; Decomposição Fixo/Variável</h4>
          <span class="text-[10.5px] font-mono text-slate-400">50k/mês • ${cfg.sizeMB.toFixed(1)} MB • ${cfg.growthRate}% a.a. • IA ${cfg.aiPct}%</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-[11px]">
            <thead class="text-[10px] uppercase text-slate-400 border-b border-slate-800 bg-slate-900/50">
              <tr>
                <th class="py-2 px-3">Período</th>
                <th class="py-2 px-3">Volume Fim do Período</th>
                <th class="py-2 px-3 text-right text-emerald-300">Base c/ Fria ($/ano)</th>
                <th class="py-2 px-3 text-right text-purple-300">Completo c/ Fria ($/ano)</th>
                <th class="py-2 px-3 text-right text-rose-300">Fixo Anual (Compl.)</th>
                <th class="py-2 px-3 text-right text-sky-300">Variável Anual (Compl.)</th>
                <th class="py-2 px-3 text-right text-rose-400">Compl. SEM Fria ($/ano)</th>
                <th class="py-2 px-3 text-right text-cyan-300">Economia Fria</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/60 font-mono text-slate-200">
              ${exec.yearsWithZero.map((yr) => `
                <tr class="hover:bg-slate-900/50 ${yr.year === 0 ? "text-slate-400 bg-slate-900/20" : ""}">
                  <td class="py-2 px-3 font-sans font-bold ${yr.year === 0 ? "text-slate-300" : "text-white"}">${yr.label} <span class="text-[10px] text-slate-500 font-normal">(${yr.periodLabel})</span></td>
                  <td class="py-2 px-3 text-amber-300">${fmtDocs(yr.full.endDocs)} <span class="text-slate-400">(${yr.full.endTotalGB.toFixed(0)} GB)</span></td>
                  <td class="py-2 px-3 text-right font-bold text-emerald-400">${fmtUSD(yr.base.annualWithCold)}</td>
                  <td class="py-2 px-3 text-right font-bold text-purple-300">${fmtUSD(yr.full.annualWithCold)}</td>
                  <td class="py-2 px-3 text-right text-rose-300">${fmtUSD(yr.full.fixedAnnual)}</td>
                  <td class="py-2 px-3 text-right text-sky-300">${fmtUSD(yr.full.varAnnualTotal)}</td>
                  <td class="py-2 px-3 text-right text-rose-400">${fmtUSD(yr.full.annualWithoutCold)}</td>
                  <td class="py-2 px-3 text-right font-bold text-cyan-300">${fmtUSD(yr.full.annualSavings)}</td>
                </tr>
              `).join("")}
            </tbody>
            <tfoot class="border-t-2 border-slate-700 bg-slate-900/70 font-mono text-[11px] font-bold">
              <tr>
                <td class="py-2 px-3 font-sans text-emerald-300">Total 0–3 Anos (36m)</td>
                <td class="py-2 px-3 text-amber-300">${fmtDocs(y3.full.endDocs)} <span class="text-slate-400">(${y3.full.endTotalGB.toFixed(0)} GB)</span></td>
                <td class="py-2 px-3 text-right text-emerald-300">${fmtUSD(y3.base.cumWithCold)}</td>
                <td class="py-2 px-3 text-right text-purple-300">${fmtUSD(y3.full.cumWithCold)}</td>
                <td class="py-2 px-3 text-right text-rose-300">${fmtUSD(y3.full.cumFixed)}</td>
                <td class="py-2 px-3 text-right text-sky-300">${fmtUSD(y3.full.cumVar)}</td>
                <td class="py-2 px-3 text-right text-rose-400">${fmtUSD(y3.full.cumWithoutCold)}</td>
                <td class="py-2 px-3 text-right text-cyan-300">${fmtUSD(y3.full.cumSavings)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;
  }

  _buildFinOpsSectorsHTML(exec, cfg, fmtUSD, fmtDocs) {
    const modeKey = cfg.fullMode ? "full" : "base";
    const timelineRef = cfg.fullMode ? exec.fullTimeline : exec.baseTimeline;
    const m36Full = exec.fullTimeline[35];
    const m36Ref = timelineRef[35];
    const y3Active = exec.years[2][modeKey];
    const ue = exec.unitEconomics;

    const svc3Y = { s3_standard: 0, s3_glacier: 0, api_gateway: 0, lambda: 0, waf: 0, kms: 0, cognito: 0, textract: 0, bedrock: 0, step_functions: 0, eventbridge: 0, dynamodb: 0, cloudwatch: 0, sns: 0 };
    exec.years.forEach((yr) => {
      const s = yr[modeKey].serviceAnnualTotals;
      Object.keys(svc3Y).forEach((k) => { svc3Y[k] += (s[k] || 0); });
    });

    const mapM36 = Object.fromEntries(m36Ref.items.map((it) => [it.id, it.cost]));
    const svcY3 = y3Active.serviceAnnualTotals;
    const totalM36 = Math.max(0.01, m36Ref.ourMonthlyCost);

    const sectorsUI = [
      {
        title: "1. Armazenamento (S3 Standard + Glacier Deep)",
        icon: "assets/aws-icons/s3.svg",
        barClass: "bg-emerald-500",
        services: "0–12m S3 Standard + >12m Glacier Deep Archive + Transição $0.05/1k",
        costM36: (mapM36.s3_standard || 0) + (mapM36.s3_glacier || 0),
        costY3: (svcY3.s3_standard || 0) + (svcY3.s3_glacier || 0),
        cost3Y: svc3Y.s3_standard + svc3Y.s3_glacier,
        note: `Sem camada fria no M36 custaria ${fmtUSD(m36Full.storageTotalGB * 0.023)}/mês só de storage!`
      },
      {
        title: "2. Computação Serverless (API GW + Lambda)",
        icon: "assets/aws-icons/lambda.svg",
        barClass: "bg-amber-500",
        services: "Amazon API Gateway + AWS Lambda Presigned URL",
        costM36: (mapM36.api_gateway || 0) + (mapM36.lambda || 0),
        costY3: (svcY3.api_gateway || 0) + (svcY3.lambda || 0),
        cost3Y: svc3Y.api_gateway + svc3Y.lambda,
        note: "Centavos/mês — PDF vai direto ao S3 sem passar pela Lambda."
      },
      {
        title: "3. Segurança & Controle de Acesso",
        icon: "assets/aws-icons/waf.svg",
        barClass: "bg-rose-500",
        services: cfg.fullMode ? "AWS WAF ($84/ano fixo + req) + KMS ($12/ano) + Cognito ($0)" : "Cognito (50k Free) + IAM ($0) + SSE-S3 AES-256 ($0)",
        costM36: (mapM36.waf || 0) + (mapM36.kms || 0) + (mapM36.cognito || 0),
        costY3: (svcY3.waf || 0) + (svcY3.kms || 0) + (svcY3.cognito || 0),
        cost3Y: svc3Y.waf + svc3Y.kms + svc3Y.cognito,
        note: cfg.fullMode ? "Inclui Web ACL OWASP + chave CMK dedicada no KMS." : "Custo $0.00 no Case Base usando cotas nativas gratuitas."
      },
      {
        title: "4. Inteligência Artificial & Orquestração",
        icon: "assets/aws-icons/bedrock.svg",
        barClass: "bg-purple-500",
        services: cfg.fullMode ? `Textract (${cfg.aiPct}%) + Bedrock Titan + Step Functions + EventBridge` : "Módulo Opcional IA desligado (ative [Completo] acima)",
        costM36: (mapM36.textract || 0) + (mapM36.bedrock || 0) + (mapM36.step_functions || 0) + (mapM36.eventbridge || 0),
        costY3: y3Active.varAIAnnual,
        cost3Y: svc3Y.textract + svc3Y.bedrock + svc3Y.step_functions + svc3Y.eventbridge,
        note: cfg.fullMode ? "Textract OCR ($1.50/1k pág.) é o principal driver de IA." : "Arquitetura funciona 100% sem custo de IA quando desativada."
      },
      {
        title: "5. Auditoria, Logs & Notificações",
        icon: "assets/aws-icons/cloudwatch.svg",
        barClass: "bg-sky-500",
        services: cfg.fullMode ? "DynamoDB Audit/PITR + CloudWatch (5GB Free) + SNS (1M Free)" : "CloudWatch Logs Básicos (dentro dos 5 GB/mês Free)",
        costM36: (mapM36.dynamodb || 0) + (mapM36.cloudwatch || 0) + (mapM36.sns || 0),
        costY3: (svcY3.dynamodb || 0) + (svcY3.cloudwatch || 0) + (svcY3.sns || 0),
        cost3Y: svc3Y.dynamodb + svc3Y.cloudwatch + svc3Y.sns,
        note: `Logs estimados: ${(m36Ref.logGB * 1024).toFixed(0)} MB/mês (abaixo dos 5 GB gratuitos).`
      }
    ];

    const unit1k = cfg.fullMode ? ue.unitCostPer1kDocsFull3Y : ue.unitCostPer1kDocsBase3Y;
    const coldGB = exec.years[2].full.endGlacierGB;
    const costDeep = coldGB * 0.00099;
    const costFlex = coldGB * 0.0036;
    const costInstant = coldGB * 0.004;
    const costStd = coldGB * 0.023;

    return `
      <!-- CUSTOS PELOS 5 SETORES DA ARQUITETURA (IMAGEM 4 EM DESTAQUE NO TOPO) -->
      <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-cyan-300">Distribuição do Custo pelos 5 Setores da Arquitetura (Mês 36 • 3º Ano • Acumulado 0–3 Anos)</h4>
          <span class="text-[11px] font-mono text-slate-300">Fatura M36: <strong class="text-emerald-300">${fmtUSD(m36Ref.ourMonthlyCost)}/mês</strong> • Total 3 Anos: <strong class="text-white">${fmtUSD(y3Active.cumWithCold)}</strong></span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${sectorsUI.map((sec) => {
            const pctM36 = (sec.costM36 / totalM36) * 100;
            return `
              <div class="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2.5">
                    <img src="${sec.icon}" alt="" class="w-8 h-8 rounded-md shrink-0">
                    <div>
                      <div class="font-bold text-white text-xs">${sec.title}</div>
                      <div class="text-[10px] text-slate-400 leading-tight">${sec.services}</div>
                    </div>
                  </div>
                  <div class="text-right shrink-0 font-mono">
                    <div class="text-sm font-black text-emerald-400">${fmtUSD(sec.costM36)}<span class="text-[10px] text-slate-400 font-normal">/mês (M36)</span></div>
                    <div class="text-[10px] text-cyan-300">3º Ano: <strong>${fmtUSD(sec.costY3)}</strong> • 0–3a: <strong>${fmtUSD(sec.cost3Y)}</strong></div>
                  </div>
                </div>
                <div class="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                  <div class="${sec.barClass} h-full rounded-full" style="width: ${Math.max(pctM36, 1.5).toFixed(1)}%"></div>
                </div>
                <div class="flex items-center justify-between text-[10px] text-slate-400">
                  <span>${sec.note}</span>
                  <span class="font-mono font-bold text-white shrink-0 ml-2">${pctM36.toFixed(1)}%</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <!-- UNIT ECONOMICS (HORIZONTE 0 A 3 ANOS) -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="bg-slate-950 border border-emerald-500/40 rounded-xl p-3">
          <div class="text-[10px] font-bold uppercase text-emerald-400">Unit Cost (0–3 Anos)</div>
          <div class="text-xl font-black text-white font-mono mt-0.5">${fmtUSD(unit1k)} <span class="text-[10px] text-slate-400 font-normal">/ 1k docs</span></div>
          <div class="text-[10px] text-slate-400 mt-0.5">Base em ${fmtDocs(ue.totalDocs3Y)} docs em 36 meses</div>
        </div>
        <div class="bg-slate-950 border border-cyan-500/40 rounded-xl p-3">
          <div class="text-[10px] font-bold uppercase text-cyan-400">Blended Storage (Ano 1 ➔ Ano 3)</div>
          <div class="text-xl font-black text-cyan-300 font-mono mt-0.5">$ ${ue.blendedPerGBYear3.toFixed(4)}<span class="text-[10px] text-slate-400 font-normal">/GB</span></div>
          <div class="text-[10px] text-slate-400 mt-0.5">Cai de $ ${ue.blendedPerGBYear1.toFixed(4)}/GB no Ano 1 (-${((1 - ue.blendedPerGBYear3 / ue.blendedPerGBYear1) * 100).toFixed(1)}%)</div>
        </div>
        <div class="bg-slate-950 border border-amber-500/40 rounded-xl p-3">
          <div class="text-[10px] font-bold uppercase text-amber-400">Payback Taxa Lifecycle ($0.05/1k)</div>
          <div class="text-xl font-black text-amber-300 font-mono mt-0.5">${ue.transitionPaybackDays < 60 ? `${ue.transitionPaybackDays.toFixed(0)} dias` : `${ue.transitionPaybackMonths.toFixed(1)} meses`}</div>
          <div class="text-[10px] text-slate-400 mt-0.5">Economia de 95.7% paga a transição em ${ue.transitionPaybackMonths.toFixed(2)}m</div>
        </div>
        <div class="bg-slate-950 border border-sky-500/40 rounded-xl p-3">
          <div class="text-[10px] font-bold uppercase text-sky-400">Massa no Glacier Deep (3º Ano)</div>
          <div class="text-xl font-black text-sky-300 font-mono mt-0.5">${ue.glacierSharePctYear3.toFixed(1)}%</div>
          <div class="text-[10px] text-slate-400 mt-0.5">${exec.years[2].full.endGlacierGB.toFixed(0)} GB frios vs ${exec.years[2].full.endStandardGB.toFixed(0)} GB ativos</div>
        </div>
      </div>

      <!-- 2 GRÁFICOS COMPLEMENTARES: PARTICIPAÇÃO POR SETOR + SENSIBILIDADE % IA -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-4">
          <div class="pb-2 mb-2 border-b border-slate-800">
            <h4 class="text-xs font-bold text-white uppercase tracking-wider">Participação dos 5 Setores (Mês 36)</h4>
          </div>
          <div class="relative w-full h-52">
            <canvas id="fa-chart-sectors-donut"></canvas>
          </div>
        </div>
        <div class="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-xl p-4">
          <div class="pb-2 mb-2 border-b border-slate-800">
            <h4 class="text-xs font-bold text-white uppercase tracking-wider">Sensibilidade no 3º Ano: Impacto da % de Docs na IA</h4>
          </div>
          <div class="relative w-full h-52">
            <canvas id="fa-chart-ai-sensitivity"></canvas>
          </div>
        </div>
      </div>

      <!-- COMPARATIVO CAMADA FRIA, DESVANTAGEM ACEITA, >12M & ESCOPO (SLIDES 23, 25, 26 & 39) -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div class="bg-slate-950 border border-cyan-500/35 rounded-xl p-3.5 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <h4 class="text-xs font-bold uppercase tracking-wider text-cyan-300">Escolha da Camada Fria vs Alternativas Descartadas • Slides 23 &amp; 39</h4>
            <span class="text-[10px] font-mono text-slate-400">Massa fria M36: ${coldGB.toFixed(0)} GB</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono">
            <div class="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/45">
              <div class="text-emerald-300 font-bold">Glacier Deep ✓</div>
              <div class="text-white font-black text-xs mt-0.5">${fmtUSD(costDeep)}/mês</div>
              <div class="text-emerald-200 text-[9px]">$0.00099/GB (-95.7%)</div>
            </div>
            <div class="p-2 rounded-lg bg-slate-900 border border-slate-700/80">
              <div class="text-slate-300 font-bold">Glacier Flexible</div>
              <div class="text-slate-200 font-bold text-xs mt-0.5">${fmtUSD(costFlex)}/mês</div>
              <div class="text-slate-400 text-[9px]">$0.0036/GB (3.6x)</div>
            </div>
            <div class="p-2 rounded-lg bg-slate-900 border border-slate-700/80">
              <div class="text-slate-300 font-bold">Glacier Instant</div>
              <div class="text-slate-200 font-bold text-xs mt-0.5">${fmtUSD(costInstant)}/mês</div>
              <div class="text-slate-400 text-[9px]">$0.0040/GB (4.0x)</div>
            </div>
            <div class="p-2 rounded-lg bg-rose-950/30 border border-rose-500/35">
              <div class="text-rose-300 font-bold">S3 Standard</div>
              <div class="text-rose-300 font-bold text-xs mt-0.5">${fmtUSD(costStd)}/mês</div>
              <div class="text-rose-200 text-[9px]">$0.0230/GB (23.2x)</div>
            </div>
          </div>
          <p class="text-[10.5px] text-slate-300 leading-relaxed">
            <strong class="text-white">Descartadas na arquitetura:</strong> enviar binário por API GW/Lambda (limites rígidos de 10 MB / 6 MB); criar 1 bucket por cliente (limite de conta AWS de 100–1k buckets, vs prefixos infinitos <code class="text-amber-300">usuario-{id}/</code>); e EC2 24x7 (servidores ociosos).
          </p>
        </div>

        <div class="bg-slate-950 border border-amber-500/35 rounded-xl p-3.5 space-y-2">
          <h4 class="text-xs font-bold uppercase tracking-wider text-amber-300">Desvantagem Aceita, Arquivo Antigo (&gt;12m) &amp; Escopo • Slides 25, 26 &amp; 39</h4>
          <ul class="space-y-1.5 text-[11px] text-slate-300 leading-relaxed">
            <li>• <strong class="text-amber-300">Desvantagem Aceita (Glacier Deep Archive):</strong> restauração assíncrona de <strong>12h a 48h</strong> (Bulk), cobrança de retenção mínima de <strong>180 dias</strong> e taxa única de transição Lifecycle de <strong>$0.05/1k arqs</strong> (paga em ${ue.transitionPaybackDays.toFixed(0)} dias pela economia).</li>
            <li>• <strong class="text-cyan-300">O que o cliente vê ao pedir arquivo &gt;12m:</strong> resposta imediata <code class="text-cyan-300">HTTP 202 Accepted</code> disparando <code class="text-cyan-300">s3:RestoreObject</code> (~12h) e aviso push automático via Amazon SNS assim que a Presigned URL ficar pronta.</li>
            <li>• <strong class="text-purple-300">O que ficou fora do escopo base:</strong> WAF &amp; Pipeline de IA são opcionais no seletor <code>[Case 2 Base]</code> vs <code>[Completo]</code> acima; Replicação Cross-Region (CRR) e CloudFront/CDN ficaram fora do MVP para não duplicar o custo histórico.</li>
          </ul>
        </div>
      </div>
    `;
  }

  _buildFinOpsGovernanceHTML(exec, cfg, fmtUSD) {
    const y3 = exec.years[2];
    const tcoLegacy = y3.legacy.cumCost;
    const tcoStdNoLife = y3.full.cumWithoutCold;
    const tcoFull = y3.full.cumWithCold;
    const tcoBase = y3.base.cumWithCold;
    const savingsVsLegacy = Math.max(0, tcoLegacy - tcoFull);
    const pctVsLegacy = tcoLegacy > 0 ? (savingsVsLegacy / tcoLegacy) * 100 : 0;

    return `
      <!-- KPI TCO LEGADO VS SERVERLESS (IMAGEM 5 — 0 A 3 ANOS) -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="bg-slate-950 border border-rose-500/40 rounded-xl p-4">
          <div class="text-[10px] font-bold uppercase text-rose-400">TCO 3 Anos: Arquitetura Legada (EC2 + Licenças)</div>
          <div class="text-2xl font-black text-rose-300 font-mono mt-1">${fmtUSD(tcoLegacy)}</div>
          <div class="text-[10.5px] text-slate-400 mt-1">~98% de custo fixo ocioso 24x7 (2x EC2, ALB, NAT GW, EBS, Licenças OCR)</div>
        </div>

        <div class="bg-slate-950 border border-emerald-500/40 rounded-xl p-4">
          <div class="text-[10px] font-bold uppercase text-emerald-400">Nossa Arquitetura Completa (0–3 Anos • +WAF &amp; ${cfg.aiPct}% IA)</div>
          <div class="text-2xl font-black text-emerald-300 font-mono mt-1">${fmtUSD(tcoFull)}</div>
          <div class="text-[10.5px] text-slate-400 mt-1">Case 2 Base enxuto em 3 anos: <strong class="text-cyan-300">${fmtUSD(tcoBase)}</strong></div>
        </div>

        <div class="bg-slate-950 border border-cyan-500/40 rounded-xl p-4">
          <div class="text-[10px] font-bold uppercase text-cyan-400">Economia Total vs Legado em 3 Anos</div>
          <div class="text-2xl font-black text-cyan-300 font-mono mt-1">${fmtUSD(savingsVsLegacy)}</div>
          <div class="text-[10.5px] text-cyan-200 mt-1">Redução de <strong>${pctVsLegacy.toFixed(1)}%</strong> eliminando servidores 24x7 e licenças fixas</div>
        </div>
      </div>

      <!-- 2 GRÁFICOS LADO A LADO: BARRAS TCO 3 ANOS + CURVA 0 ANO -> 3 ANOS -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-xl p-4">
          <div class="pb-2.5 mb-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 class="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">TCO Acumulado em 3 Anos (0–36m): Fixo vs Variável</h4>
              <p class="text-[10.5px] text-slate-400">Compara infraestrutura fixa 24x7 vs consumo elástico real</p>
            </div>
            <span class="text-[10.5px] font-mono text-slate-400">Sem Fria: <strong class="text-amber-300">${fmtUSD(tcoStdNoLife)}</strong></span>
          </div>
          <div class="relative w-full h-60">
            <canvas id="fa-chart-legacy-vs-cloud"></canvas>
          </div>
        </div>

        <div class="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-4">
          <div class="pb-2.5 mb-2 border-b border-slate-800">
            <h4 class="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">Curva TCO Serverless (0 ano ➔ 3 anos)</h4>
            <p class="text-[10.5px] text-slate-400">Acúmulo em 0 ano, 1 ano, 2 anos e 3 anos com rótulos</p>
          </div>
          <div class="relative w-full h-60">
            <canvas id="fa-chart-tco-timeline"></canvas>
          </div>
        </div>
      </div>

      <!-- 4 PILARES DE GOVERNANÇA FINOPS / CFM (IMAGEM 5) -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div class="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
          <div class="text-xs font-bold text-emerald-400">1. AWS Budgets &amp; Cost Anomaly Detection</div>
          <p class="text-[11px] text-slate-300 mt-1 leading-relaxed">
            Alertas automáticos de orçamento mensal (80% e 100%) com disparo no SNS se houver pico anormal de invocações no Textract, upload malicioso em massa ou abuso antes do rate limit do WAF.
          </p>
        </div>

        <div class="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
          <div class="text-xs font-bold text-cyan-400">2. Cost Allocation Tags &amp; Showback por Tenant</div>
          <p class="text-[11px] text-slate-300 mt-1 leading-relaxed">
            Padronização de tags (<code class="text-cyan-300">Project=Case2</code>, <code class="text-cyan-300">CostCenter=IA</code>, prefixo <code class="text-cyan-300">usuario-{id}</code>) para ratear exatamente quanto cada setor consome de S3 e Bedrock.
          </p>
        </div>

        <div class="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
          <div class="text-xs font-bold text-purple-400">3. Maximização de Free Tiers Permanentes</div>
          <p class="text-[11px] text-slate-300 mt-1 leading-relaxed">
            Cognito grátis até 50.000 MAU, CloudWatch Logs grátis até 5 GB/mês, AWS X-Ray grátis até 100k traces e SNS grátis até 1M pushes — zerando o custo de observabilidade e auth na escala inicial.
          </p>
        </div>

        <div class="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
          <div class="text-xs font-bold text-amber-400">4. Arquitetura Zero-Waste (Shift-Left FinOps)</div>
          <p class="text-[11px] text-slate-300 mt-1 leading-relaxed">
            Presigned URL elimina custo de tráfego na Lambda/API GW; WAF bloqueia SQLi na borda antes de invocar código; e Antivírus roda no Passo 1 do Step Functions para não gastar Textract/Bedrock em malware.
          </p>
        </div>
      </div>
    `;
  }

  _buildFinOpsValueLabelPlugin(fmtUSD) {
    return {
      id: "finopsValueLabels",
      afterDatasetsDraw(chart) {
        const ctx = chart.ctx;
        const type = chart.config.type;
        const isHorizontal = chart.options?.indexAxis === "y";
        ctx.save();
        ctx.font = "700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace";

        if (type === "line") {
          const placed = [];
          chart.data.datasets.forEach((ds, dsIdx) => {
            if (!chart.isDatasetVisible(dsIdx)) return;
            const meta = chart.getDatasetMeta(dsIdx);
            meta.data.forEach((pt, idx) => {
              const val = Number(ds.data[idx] || 0);
              const label = `$${val >= 1000 ? val.toLocaleString("en-US", { maximumFractionDigits: 0 }) : val.toFixed(2)}`;
              const px = pt.x;
              let py = pt.y - 10;
              const dup = placed.some((p) => Math.abs(p.x - px) < 28 && Math.abs(p.y - py) < 13 && p.val === label);
              if (dup) return;
              if (placed.some((p) => Math.abs(p.x - px) < 38 && Math.abs(p.y - py) < 14)) {
                py = pt.y + 16;
              }
              placed.push({ x: px, y: py, val: label });
              ctx.textAlign = idx === 0 ? "left" : idx === meta.data.length - 1 ? "right" : "center";
              ctx.lineWidth = 3.5;
              ctx.strokeStyle = "rgba(2, 6, 23, 0.92)";
              ctx.strokeText(label, px, py);
              ctx.fillStyle = ds.borderColor || "#F8FAFC";
              ctx.fillText(label, px, py);
            });
          });
        } else if (type === "bar" && !isHorizontal) {
          const count = chart.data.labels.length;
          for (let i = 0; i < count; i++) {
            let sum = 0;
            let topY = null;
            let barX = null;
            chart.data.datasets.forEach((ds, dsIdx) => {
              if (!chart.isDatasetVisible(dsIdx)) return;
              sum += Number(ds.data[i] || 0);
              const pt = chart.getDatasetMeta(dsIdx).data[i];
              if (pt) {
                barX = pt.x;
                if (topY === null || pt.y < topY) topY = pt.y;
              }
            });
            if (barX !== null && topY !== null) {
              const label = sum >= 1000 ? `$${sum.toLocaleString("en-US", { maximumFractionDigits: 0 })}` : `$${sum.toFixed(2)}`;
              ctx.textAlign = "center";
              ctx.fillStyle = "#F8FAFC";
              ctx.fillText(label, barX, Math.max(12, topY - 6));
            }
          }
        } else if (type === "bar" && isHorizontal) {
          const count = chart.data.labels.length;
          for (let i = 0; i < count; i++) {
            let sum = 0;
            let maxRightX = 0;
            let barY = null;
            chart.data.datasets.forEach((ds, dsIdx) => {
              if (!chart.isDatasetVisible(dsIdx)) return;
              sum += Number(ds.data[i] || 0);
              const pt = chart.getDatasetMeta(dsIdx).data[i];
              if (pt) {
                barY = pt.y;
                if (pt.x > maxRightX) maxRightX = pt.x;
              }
            });
            if (barY !== null) {
              ctx.textAlign = "left";
              ctx.textBaseline = "middle";
              ctx.fillStyle = "#F8FAFC";
              ctx.fillText(fmtUSD(sum), maxRightX + 6, barY);
            }
          }
        }
        ctx.restore();
      }
    };
  }

  _mountFinOpsCharts(exec, cfg, fmtUSD) {
    if (typeof Chart === "undefined") {
      this._mountFinOpsSvgFallback(exec, cfg, fmtUSD);
      return;
    }

    const gridColor = "rgba(51, 65, 85, 0.35)";
    const tickColor = "#94A3B8";
    const labels03 = exec.milestones.map((m) => m.label);
    const valPlugin = this._buildFinOpsValueLabelPlugin(fmtUSD);
    const tooltipBase = {
      backgroundColor: "rgba(15, 23, 42, 0.96)",
      titleColor: "#F8FAFC",
      bodyColor: "#CBD5E1",
      borderColor: "#334155",
      borderWidth: 1,
      padding: 10
    };

    if (cfg.activeView === "timeline") {
      const ctxCold = document.getElementById("fa-chart-cold-compare")?.getContext("2d");
      if (ctxCold) {
        const mk = cfg.fullMode ? "full" : "base";
        const metricKey = cfg.timelineMetric || "storage";
        const getPair = (ms) => {
          const d = ms[mk];
          if (metricKey === "monthly") return [d.totalWithColdMonthly, d.totalWithoutColdMonthly];
          if (metricKey === "cumulative") return [d.cumWithCold, d.cumWithoutCold];
          return [d.storageWithColdMonthly, d.storageWithoutColdMonthly];
        };
        this.finopsCharts.coldCompare = new Chart(ctxCold, {
          type: "line",
          plugins: [valPlugin],
          data: {
            labels: labels03,
            datasets: [
              {
                label: "SEM Camada Fria (100% S3 Standard)",
                data: exec.milestones.map((m) => Number(getPair(m)[1].toFixed(2))),
                borderColor: "#FB7185",
                backgroundColor: "rgba(251, 113, 133, 0.10)",
                borderDash: [6, 4],
                borderWidth: 2.5,
                tension: 0.2,
                pointRadius: 5
              },
              {
                label: "COM Camada Fria (S3 Standard + Glacier Deep)",
                data: exec.milestones.map((m) => Number(getPair(m)[0].toFixed(2))),
                borderColor: "#10B981",
                backgroundColor: "rgba(16, 185, 129, 0.16)",
                borderWidth: 3,
                fill: true,
                tension: 0.2,
                pointRadius: 5.5
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 24, right: 18, left: 6 } },
            interaction: { mode: "index", intersect: false },
            plugins: {
              legend: { labels: { color: "#E2E8F0", boxWidth: 12, font: { size: 11 } } },
              tooltip: { ...tooltipBase, callbacks: { label: (ctx) => `${ctx.dataset.label}: ${fmtUSD(ctx.parsed.y)}` } }
            },
            scales: {
              x: { grid: { color: gridColor }, ticks: { color: "#E2E8F0", font: { size: 11.5, weight: "bold" } } },
              y: { beginAtZero: true, grace: "15%", grid: { color: gridColor }, ticks: { color: tickColor, font: { size: 10.5 }, callback: (v) => `$${v}` } }
            }
          }
        });
      }
    } else if (cfg.activeView === "overview") {
      const ctxMulti = document.getElementById("fa-chart-multiyear")?.getContext("2d");
      if (ctxMulti) {
        const isCum = cfg.chartMetric === "cumulative";
        this.finopsCharts.multiyear = new Chart(ctxMulti, {
          type: "line",
          plugins: [valPlugin],
          data: {
            labels: labels03,
            datasets: [
              {
                label: "Completo (+WAF & IA) SEM Fria",
                data: exec.yearsWithZero.map((y) => Number((isCum ? y.full.cumWithoutCold : y.full.annualWithoutCold).toFixed(2))),
                borderColor: "#FB7185",
                backgroundColor: "rgba(251, 113, 133, 0.08)",
                borderDash: [6, 4],
                borderWidth: 2,
                tension: 0.22,
                pointRadius: 4.5
              },
              {
                label: "Completo (+WAF & IA) COM Glacier Deep",
                data: exec.yearsWithZero.map((y) => Number((isCum ? y.full.cumWithCold : y.full.annualWithCold).toFixed(2))),
                borderColor: "#A855F7",
                backgroundColor: "rgba(168, 85, 247, 0.14)",
                borderWidth: 3,
                fill: true,
                tension: 0.22,
                pointRadius: 5
              },
              {
                label: "Case 2 Base COM Glacier Deep",
                data: exec.yearsWithZero.map((y) => Number((isCum ? y.base.cumWithCold : y.base.annualWithCold).toFixed(2))),
                borderColor: "#10B981",
                backgroundColor: "rgba(16, 185, 129, 0.14)",
                borderWidth: 3,
                fill: true,
                tension: 0.22,
                pointRadius: 5
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 24, right: 16, left: 6 } },
            interaction: { mode: "index", intersect: false },
            plugins: {
              legend: { labels: { color: "#E2E8F0", boxWidth: 12, font: { size: 10.5 } } },
              tooltip: { ...tooltipBase, callbacks: { label: (ctx) => `${ctx.dataset.label}: ${fmtUSD(ctx.parsed.y)}` } }
            },
            scales: {
              x: { grid: { color: gridColor }, ticks: { color: "#E2E8F0", font: { size: 11, weight: "bold" } } },
              y: { beginAtZero: true, grace: "15%", grid: { color: gridColor }, ticks: { color: tickColor, font: { size: 10.5 }, callback: (v) => `$${v}` } }
            }
          }
        });
      }

      const ctxFV = document.getElementById("fa-chart-fixed-var")?.getContext("2d");
      if (ctxFV) {
        const mk = cfg.fullMode ? "full" : "base";
        this.finopsCharts.fixedVar = new Chart(ctxFV, {
          type: "bar",
          plugins: [valPlugin],
          data: {
            labels: labels03,
            datasets: [
              { label: "Fixo Anual (WAF + KMS + PITR)", data: exec.yearsWithZero.map((y) => Number(y[mk].fixedAnnual.toFixed(2))), backgroundColor: "#F43F5E", borderRadius: 4 },
              { label: "Var. Storage (S3 + Glacier)", data: exec.yearsWithZero.map((y) => Number(y[mk].varStorageAnnual.toFixed(2))), backgroundColor: "#10B981", borderRadius: 4 },
              { label: "Var. IA & Eventos", data: exec.yearsWithZero.map((y) => Number(y[mk].varAIAnnual.toFixed(2))), backgroundColor: "#A855F7", borderRadius: 4 },
              { label: "Var. Compute & Req. Borda", data: exec.yearsWithZero.map((y) => Number((y[mk].varWafKmsAnnual + y[mk].varComputeAuditAnnual).toFixed(2))), backgroundColor: "#38BDF8", borderRadius: 4 }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 22 } },
            plugins: {
              legend: { labels: { color: "#E2E8F0", boxWidth: 11, font: { size: 10 } } },
              tooltip: { ...tooltipBase, callbacks: { label: (ctx) => `${ctx.dataset.label}: ${fmtUSD(ctx.parsed.y)}` } }
            },
            scales: {
              x: { stacked: true, grid: { display: false }, ticks: { color: "#E2E8F0", font: { size: 11, weight: "bold" } } },
              y: { stacked: true, beginAtZero: true, grace: "15%", grid: { color: gridColor }, ticks: { color: tickColor, font: { size: 10.5 }, callback: (v) => `$${v}` } }
            }
          }
        });
      }
    } else if (cfg.activeView === "sectors") {
      const m36Ref = (cfg.fullMode ? exec.fullTimeline : exec.baseTimeline)[35];
      const mapM36 = Object.fromEntries(m36Ref.items.map((it) => [it.id, it.cost]));
      const ctxDonut = document.getElementById("fa-chart-sectors-donut")?.getContext("2d");
      if (ctxDonut) {
        this.finopsCharts.sectorsDonut = new Chart(ctxDonut, {
          type: "doughnut",
          data: {
            labels: ["1. Armazenamento", "2. Compute (API GW + Lambda)", "3. Segurança (WAF + KMS)", "4. IA & Orquestração", "5. Auditoria & Logs"],
            datasets: [{
              data: [
                Number(((mapM36.s3_standard || 0) + (mapM36.s3_glacier || 0)).toFixed(2)),
                Number(((mapM36.api_gateway || 0) + (mapM36.lambda || 0)).toFixed(2)),
                Number(((mapM36.waf || 0) + (mapM36.kms || 0) + (mapM36.cognito || 0)).toFixed(2)),
                Number(((mapM36.textract || 0) + (mapM36.bedrock || 0) + (mapM36.step_functions || 0) + (mapM36.eventbridge || 0)).toFixed(2)),
                Number(((mapM36.dynamodb || 0) + (mapM36.cloudwatch || 0) + (mapM36.sns || 0)).toFixed(2))
              ],
              backgroundColor: ["#10B981", "#F59E0B", "#F43F5E", "#A855F7", "#38BDF8"],
              borderColor: "#020617",
              borderWidth: 2
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "58%",
            plugins: {
              legend: { position: "bottom", labels: { color: "#E2E8F0", boxWidth: 11, font: { size: 10 } } },
              tooltip: { ...tooltipBase, callbacks: { label: (ctx) => `${ctx.label}: ${fmtUSD(ctx.parsed)}/mês` } }
            }
          }
        });
      }

      const ctxSens = document.getElementById("fa-chart-ai-sensitivity")?.getContext("2d");
      if (ctxSens) {
        this.finopsCharts.aiSensitivity = new Chart(ctxSens, {
          type: "bar",
          plugins: [valPlugin],
          data: {
            labels: exec.aiSensitivity.map((s) => s.label),
            datasets: [
              { label: "Fixo Anual", data: exec.aiSensitivity.map((s) => Number(s.fixedAnnual.toFixed(2))), backgroundColor: "#F43F5E", borderRadius: 4 },
              { label: "Var. Storage & Compute", data: exec.aiSensitivity.map((s) => Number(s.varStorageComputeAnnual.toFixed(2))), backgroundColor: "#10B981", borderRadius: 4 },
              { label: "Var. IA (Textract + Bedrock)", data: exec.aiSensitivity.map((s) => Number(s.varAIAnnual.toFixed(2))), backgroundColor: "#A855F7", borderRadius: 4 }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 22 } },
            plugins: {
              legend: { labels: { color: "#E2E8F0", boxWidth: 11, font: { size: 10.5 } } },
              tooltip: { ...tooltipBase, callbacks: { label: (ctx) => `${ctx.dataset.label}: ${fmtUSD(ctx.parsed.y)}/ano` } }
            },
            scales: {
              x: { stacked: true, grid: { display: false }, ticks: { color: tickColor, font: { size: 11 } } },
              y: { stacked: true, beginAtZero: true, grace: "15%", grid: { color: gridColor }, ticks: { color: tickColor, font: { size: 10.5 }, callback: (v) => `$${v}` } }
            }
          }
        });
      }
    } else if (cfg.activeView === "governance") {
      const y3 = exec.years[2];
      const legacyFixed3Y = exec.years.reduce((s, y) => s + y.legacy.fixedAnnual, 0);
      const legacyVar3Y = Math.max(0, y3.legacy.cumCost - legacyFixed3Y);
      const fullNoLifeVar3Y = Math.max(0, y3.full.cumWithoutCold - y3.full.cumFixed);

      const ctxGov = document.getElementById("fa-chart-legacy-vs-cloud")?.getContext("2d");
      if (ctxGov) {
        this.finopsCharts.legacyVsCloud = new Chart(ctxGov, {
          type: "bar",
          plugins: [valPlugin],
          data: {
            labels: [
              "Legado (EC2 + ALB + Licenças)",
              "Serverless SEM Fria (100% Std)",
              "Nossa Arq. Completa (+Fria)",
              "Case 2 Base (+Glacier Deep)"
            ],
            datasets: [
              { label: "Custo Fixo (0–3 Anos)", data: [Number(legacyFixed3Y.toFixed(2)), Number(y3.full.cumFixed.toFixed(2)), Number(y3.full.cumFixed.toFixed(2)), Number(y3.base.cumFixed.toFixed(2))], backgroundColor: "#F43F5E", borderRadius: 4 },
              { label: "Custo Variável (0–3 Anos)", data: [Number(legacyVar3Y.toFixed(2)), Number(fullNoLifeVar3Y.toFixed(2)), Number(y3.full.cumVar.toFixed(2)), Number(y3.base.cumVar.toFixed(2))], backgroundColor: "#10B981", borderRadius: 4 }
            ]
          },
          options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { right: 68 } },
            plugins: {
              legend: { labels: { color: "#E2E8F0", boxWidth: 12, font: { size: 10.5 } } },
              tooltip: { ...tooltipBase, callbacks: { label: (ctx) => `${ctx.dataset.label}: ${fmtUSD(ctx.parsed.x)}` } }
            },
            scales: {
              x: { stacked: true, grace: "18%", grid: { color: gridColor }, ticks: { color: tickColor, font: { size: 10.5 }, callback: (v) => `$${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}` } },
              y: { stacked: true, grid: { display: false }, ticks: { color: "#F8FAFC", font: { size: 10.5 } } }
            }
          }
        });
      }

      const ctxTcoCurve = document.getElementById("fa-chart-tco-timeline")?.getContext("2d");
      if (ctxTcoCurve) {
        this.finopsCharts.tcoTimeline = new Chart(ctxTcoCurve, {
          type: "line",
          plugins: [valPlugin],
          data: {
            labels: labels03,
            datasets: [
              { label: "Completo SEM Fria", data: exec.yearsWithZero.map((y) => Number(y.full.cumWithoutCold.toFixed(2))), borderColor: "#FB7185", borderDash: [5, 4], borderWidth: 2, tension: 0.2, pointRadius: 4.5 },
              { label: "Completo COM Fria", data: exec.yearsWithZero.map((y) => Number(y.full.cumWithCold.toFixed(2))), borderColor: "#A855F7", borderWidth: 3, tension: 0.2, pointRadius: 5 },
              { label: "Case 2 Base (+Fria)", data: exec.yearsWithZero.map((y) => Number(y.base.cumWithCold.toFixed(2))), borderColor: "#10B981", borderWidth: 3, tension: 0.2, pointRadius: 5 }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 24, right: 16, left: 6 } },
            interaction: { mode: "index", intersect: false },
            plugins: {
              legend: { labels: { color: "#E2E8F0", boxWidth: 11, font: { size: 10 } } },
              tooltip: { ...tooltipBase, callbacks: { label: (ctx) => `${ctx.dataset.label}: ${fmtUSD(ctx.parsed.y)}` } }
            },
            scales: {
              x: { grid: { color: gridColor }, ticks: { color: "#E2E8F0", font: { size: 11, weight: "bold" } } },
              y: { beginAtZero: true, grace: "15%", grid: { color: gridColor }, ticks: { color: tickColor, font: { size: 10.5 }, callback: (v) => `$${v}` } }
            }
          }
        });
      }
    }
  }

  _mountFinOpsSvgFallback(exec, cfg, fmtUSD) {
    const drawSvgLines = (canvasId, seriesList, labels) => {
      const canvas = document.getElementById(canvasId);
      if (!canvas || !canvas.parentElement) return;
      const w = 540, h = 210, padL = 52, padR = 24, padT = 24, padB = 30;
      const pw = w - padL - padR, ph = h - padT - padB;
      const maxVal = Math.max(1, ...seriesList.flatMap((s) => s.values));
      const xPos = (idx) => padL + (idx / Math.max(1, labels.length - 1)) * pw;
      const yPos = (val) => padT + ph - (val / maxVal) * ph;

      const svgHtml = `
        <svg viewBox="0 0 ${w} ${h}" class="w-full h-full">
          ${[0, 0.5, 1].map((t) => {
            const y = padT + ph * (1 - t);
            return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#334155" stroke-dasharray="3 3"/><text x="${padL - 6}" y="${y + 3}" fill="#94A3B8" font-size="9" text-anchor="end">$${Math.round(maxVal * t)}</text>`;
          }).join("")}
          ${seriesList.map((s) => {
            const pts = s.values.map((v, i) => `${xPos(i).toFixed(1)},${yPos(v).toFixed(1)}`).join(" ");
            return `<polyline fill="none" stroke="${s.color}" stroke-width="2.4" ${s.dashed ? 'stroke-dasharray="5 4"' : ""} points="${pts}"/>
              ${s.values.map((v, i) => `<circle cx="${xPos(i).toFixed(1)}" cy="${yPos(v).toFixed(1)}" r="3.5" fill="${s.color}"/><text x="${xPos(i).toFixed(1)}" y="${(yPos(v) - 7).toFixed(1)}" fill="${s.color}" font-size="8.5" font-weight="700" text-anchor="middle">${fmtUSD(v)}</text>`).join("")}`;
          }).join("")}
          ${labels.map((lb, i) => `<text x="${xPos(i).toFixed(1)}" y="${h - 8}" fill="#E2E8F0" font-size="9.5" font-weight="700" text-anchor="middle">${lb}</text>`).join("")}
        </svg>`;
      canvas.parentElement.innerHTML = svgHtml;
    };

    const drawSvgStackedBars = (canvasId, labels, stacks) => {
      const canvas = document.getElementById(canvasId);
      if (!canvas || !canvas.parentElement) return;
      const w = 520, h = 210, padL = 52, padR = 14, padT = 22, padB = 30;
      const pw = w - padL - padR, ph = h - padT - padB;
      const totals = labels.map((_, i) => stacks.reduce((s, st) => s + (st.values[i] || 0), 0));
      const maxVal = Math.max(1, ...totals);
      const colW = (pw / Math.max(1, labels.length)) * 0.54;
      const gap = pw / Math.max(1, labels.length);

      let bars = "";
      labels.forEach((lb, i) => {
        let accY = padT + ph;
        const bx = padL + i * gap + (gap - colW) / 2;
        stacks.forEach((st) => {
          const val = st.values[i] || 0;
          const bh = (val / maxVal) * ph;
          accY -= bh;
          bars += `<rect x="${bx.toFixed(1)}" y="${accY.toFixed(1)}" width="${colW.toFixed(1)}" height="${Math.max(0, bh).toFixed(1)}" fill="${st.color}" rx="2"/>`;
        });
        bars += `<text x="${(bx + colW / 2).toFixed(1)}" y="${h - 8}" fill="#E2E8F0" font-size="9.5" font-weight="700" text-anchor="middle">${lb}</text>`;
        bars += `<text x="${(bx + colW / 2).toFixed(1)}" y="${Math.max(12, accY - 5).toFixed(1)}" fill="#F8FAFC" font-size="8.5" font-weight="700" text-anchor="middle">${fmtUSD(totals[i])}</text>`;
      });

      canvas.parentElement.innerHTML = `<svg viewBox="0 0 ${w} ${h}" class="w-full h-full">${bars}</svg>`;
    };

    const labels = exec.milestones.map((m) => m.label);
    const isCum = cfg.chartMetric === "cumulative";
    const mk = cfg.fullMode ? "full" : "base";

    if (cfg.activeView === "timeline") {
      const mKey = cfg.timelineMetric || "storage";
      const val = (ms, withCold) => {
        const d = ms[mk];
        if (mKey === "monthly") return withCold ? d.totalWithColdMonthly : d.totalWithoutColdMonthly;
        if (mKey === "cumulative") return withCold ? d.cumWithCold : d.cumWithoutCold;
        return withCold ? d.storageWithColdMonthly : d.storageWithoutColdMonthly;
      };
      drawSvgLines("fa-chart-cold-compare", [
        { color: "#FB7185", dashed: true, values: exec.milestones.map((m) => val(m, false)) },
        { color: "#10B981", values: exec.milestones.map((m) => val(m, true)) }
      ], labels);
    } else if (cfg.activeView === "overview") {
      drawSvgLines("fa-chart-multiyear", [
        { color: "#FB7185", dashed: true, values: exec.yearsWithZero.map((y) => isCum ? y.full.cumWithoutCold : y.full.annualWithoutCold) },
        { color: "#A855F7", values: exec.yearsWithZero.map((y) => isCum ? y.full.cumWithCold : y.full.annualWithCold) },
        { color: "#10B981", values: exec.yearsWithZero.map((y) => isCum ? y.base.cumWithCold : y.base.annualWithCold) }
      ], labels);

      drawSvgStackedBars("fa-chart-fixed-var", labels, [
        { color: "#F43F5E", values: exec.yearsWithZero.map((y) => y[mk].fixedAnnual) },
        { color: "#10B981", values: exec.yearsWithZero.map((y) => y[mk].varStorageAnnual) },
        { color: "#A855F7", values: exec.yearsWithZero.map((y) => y[mk].varAIAnnual) },
        { color: "#38BDF8", values: exec.yearsWithZero.map((y) => y[mk].varWafKmsAnnual + y[mk].varComputeAuditAnnual) }
      ]);
    } else if (cfg.activeView === "sectors") {
      const m36 = (cfg.fullMode ? exec.fullTimeline : exec.baseTimeline)[35];
      const mp = Object.fromEntries(m36.items.map((it) => [it.id, it.cost]));
      drawSvgStackedBars("fa-chart-sectors-donut", ["Storage", "Compute", "Segurança", "IA", "Audit"], [
        { color: "#10B981", values: [(mp.s3_standard || 0) + (mp.s3_glacier || 0), (mp.api_gateway || 0) + (mp.lambda || 0), (mp.waf || 0) + (mp.kms || 0), (mp.textract || 0) + (mp.bedrock || 0) + (mp.step_functions || 0) + (mp.eventbridge || 0), (mp.dynamodb || 0) + (mp.cloudwatch || 0) + (mp.sns || 0)] }
      ]);
      drawSvgStackedBars("fa-chart-ai-sensitivity", exec.aiSensitivity.map((s) => s.label), [
        { color: "#F43F5E", values: exec.aiSensitivity.map((s) => s.fixedAnnual) },
        { color: "#10B981", values: exec.aiSensitivity.map((s) => s.varStorageComputeAnnual) },
        { color: "#A855F7", values: exec.aiSensitivity.map((s) => s.varAIAnnual) }
      ]);
    } else if (cfg.activeView === "governance") {
      const y3 = exec.years[2];
      const legFix = exec.years.reduce((s, y) => s + y.legacy.fixedAnnual, 0);
      drawSvgStackedBars("fa-chart-legacy-vs-cloud", ["Legado", "Sem Fria", "Completo", "Base"], [
        { color: "#F43F5E", values: [legFix, y3.full.cumFixed, y3.full.cumFixed, y3.base.cumFixed] },
        { color: "#10B981", values: [Math.max(0, y3.legacy.cumCost - legFix), Math.max(0, y3.full.cumWithoutCold - y3.full.cumFixed), y3.full.cumVar, y3.base.cumVar] }
      ]);
      drawSvgLines("fa-chart-tco-timeline", [
        { color: "#FB7185", dashed: true, values: exec.yearsWithZero.map((y) => y.full.cumWithoutCold) },
        { color: "#A855F7", values: exec.yearsWithZero.map((y) => y.full.cumWithCold) },
        { color: "#10B981", values: exec.yearsWithZero.map((y) => y.base.cumWithCold) }
      ], labels);
    }
  }
  // ═══════════════════════════════════════════════════
  // MODO APRESENTAÇÃO ISOLADA PARA 5 PESSOAS (Q / W / E / R / T)
  // ═══════════════════════════════════════════════════
  getPresenterDefinitions() {
    return {
      1: {
        id: 1,
        key: "Q",
        badge: "PESSOA 1 DE 5",
        title: "Entrada Segura, WAF, API Gateway & Cognito",
        subtitle: "Da requisição do Cliente até a autenticação de identidade na borda",
        themeColor: "sky",
        bannerColor: "sky",
        litIds: [
          "fa-node-client",
          "fa-conn-req-waf",
          "fa-node-waf",
          "fa-conn-waf-apigw",
          "fa-node-apigw",
          "fa-conn-cognito",
          "fa-node-cognito"
        ],
        flowSteps: [
          { from: "Cliente", to: "AWS WAF", label: "1. POST / GET + Token JWT (TLS 1.3)" },
          { from: "AWS WAF", to: "API Gateway", label: "OK se passar nas regras anti-SQLi / Rate Limit" },
          { from: "API Gateway", to: "Amazon Cognito", label: "Valida assinatura do JWT e extrai 'sub' (usuario-{id})" }
        ],
        services: [
          {
            name: "Cliente (App / Browser)",
            roleBadge: "Origem Zero-Trust",
            icon: "assets/aws-icons/user.svg",
            func: "Envia apenas metadados JSON (ex.: nome/tipo do documento) + JWT no cabeçalho sobre HTTPS/TLS 1.3. Nunca trafega o PDF bruto por dentro da API."
          },
          {
            name: "AWS WAF",
            roleBadge: "Firewall L7 de Borda",
            icon: "assets/aws-icons/waf.svg",
            func: "Primeira linha de defesa antes do Gateway: bloqueia SQL Injection, XSS, bots automatizados e picos de requisições (Rate Limit) na borda com HTTP 403."
          },
          {
            name: "Amazon API Gateway",
            roleBadge: "REST Gateway & Contrato",
            icon: "assets/aws-icons/api-gateway.svg",
            func: "Expõe o endpoint POST /documentos e GET /documentos/{id}, aplica CORS, throttling por cliente e valida o JSON Schema do pedido."
          },
          {
            name: "Amazon Cognito",
            roleBadge: "Authorizer JWT (Anti-IDOR)",
            icon: "assets/aws-icons/cognito.svg",
            func: "Valida o token JWT antes de invocar a Lambda. Garante a identidade via claim 'sub' (usuario-{id}) e bloqueia invasão entre usuários (IDOR / 401)."
          }
        ],
        professorTip: "Se perguntarem 'por que validar no Cognito antes da Lambda?': porque requisições inválidas ou tentativas de IDOR (usuário A tentando ler pasta B) são barradas no Gateway antes mesmo de gerar execução e custo na Lambda.",
        actions: [
          { label: "Fluxo Entrada Limpo", kbd: "1", cls: "bg-emerald-950/70 hover:bg-emerald-700/60 border-emerald-500/40 text-emerald-200", fn: () => this.triggerNormalBurst() },
          { label: "Ataque SQLi (WAF)", kbd: "2", cls: "bg-rose-950/70 hover:bg-rose-700/60 border-rose-500/40 text-rose-200", fn: () => this.triggerSqlInjection() },
          { label: "IDOR / Token Falso", kbd: "5", cls: "bg-orange-950/70 hover:bg-orange-700/60 border-orange-500/40 text-orange-200", fn: () => this.triggerInvalidJwt() }
        ]
      },
      2: {
        id: 2,
        key: "W",
        badge: "PESSOA 2 DE 5",
        title: "Lambda Presigned URL, IAM Role & Auditoria",
        subtitle: "Geração segura da URL temporária sem trafegar o arquivo pelo compute",
        themeColor: "amber",
        bannerColor: "amber",
        litIds: [
          "fa-conn-apigw-lambda",
          "fa-node-lambda",
          "fa-conn-iam",
          "fa-node-iam",
          "fa-conn-lambda-s3",
          "fa-conn-url-return",
          "fa-node-iam-bar",
          "fa-node-cloudwatch",
          "fa-node-xray"
        ],
        flowSteps: [
          { from: "API Gateway", to: "AWS Lambda", label: "2. Invoca apenas após JWT validado no Cognito" },
          { from: "Lambda", to: "IAM Role (+ STS)", label: "Assume credencial efêmera com Put/Get Only (sem Delete)" },
          { from: "Lambda", to: "S3 (Assinatura SigV4)", label: "3. Gera chave docs-ia/usuario-{id}/uuid e assina TTL ~5 min" },
          { from: "Lambda", to: "Cliente", label: "4. Devolve Presigned URL curta (~5 min) pronta para upload" }
        ],
        services: [
          {
            name: "AWS Lambda",
            roleBadge: "Gerador Presigned URL",
            icon: "assets/aws-icons/lambda.svg",
            func: "Roda ~50 ms sob demanda: valida extensão/tamanho, cria UUID único para evitar sobrescrita, amarra o prefixo usuario-{id}/* e assina a URL com HMAC-SHA256 (SigV4) válida por ~5 min."
          },
          {
            name: "AWS IAM Role (+ AWS STS)",
            roleBadge: "Menor Privilégio Zero-Trust",
            icon: "assets/aws-icons/iam.svg",
            func: "A Presigned URL herda estritamente o escopo desta Role via STS: permite apenas s3:PutObject e s3:GetObject. Não possui s3:DeleteObject nem s3:ListBucket global."
          },
          {
            name: "Amazon CloudWatch & X-Ray",
            roleBadge: "Auditoria & Tracing desta Etapa",
            icon: "assets/aws-icons/cloudwatch.svg",
            func: "CloudWatch registra quem solicitou cada URL (usuário, IP, UUID) na cota gratuita de 5 GB/mês; X-Ray mede a latência entre API Gateway e Lambda."
          }
        ],
        professorTip: "Por que gerar Presigned URL em vez de mandar o arquivo para a Lambda? Porque Lambda tem limite de 6 MB de payload no API Gateway/Lambda e cobraria caro em GB-segundo esperando upload lento de 5 GB.",
        actions: [
          { label: "Analogia Zero-Trust", kbd: "K", cls: "bg-cyan-950/80 hover:bg-cyan-700/60 border-cyan-400/50 text-cyan-200", fn: () => this.openPessoa2Widget("zerotrust") },
          { label: "Observabilidade", kbd: "L", cls: "bg-pink-950/80 hover:bg-pink-700/60 border-pink-400/50 text-pink-200", fn: () => this.openPessoa2Widget("observability") },
          { label: "Emitir URL Segura", kbd: "1", cls: "bg-emerald-950/70 hover:bg-emerald-700/60 border-emerald-500/40 text-emerald-200", fn: () => this.triggerNormalBurst() },
          { label: "Simular URL Vazada", kbd: "3", cls: "bg-amber-950/70 hover:bg-amber-700/60 border-amber-500/40 text-amber-200", fn: () => this.triggerPresignedLeak() }
        ]
      },
      3: {
        id: 3,
        key: "E",
        badge: "PESSOA 3 DE 5",
        title: "Upload TLS 1.3, KMS, S3 Standard & Glacier Deep",
        subtitle: "Gravação direta criptografada e transição automática aos 365 dias",
        themeColor: "emerald",
        bannerColor: "emerald",
        litIds: [
          "fa-node-client",
          "fa-conn-direct-s3",
          "fa-s3-container",
          "fa-conn-s3-glacier",
          "fa-node-kms",
          "fa-node-lifecycle"
        ],
        flowSteps: [
          { from: "Cliente", to: "Amazon S3", label: "5. PUT / GET direto na Presigned URL (TLS 1.3 • até 5 GB)" },
          { from: "Amazon S3", to: "AWS KMS", label: "Cifra automaticamente em repouso (SSE-KMS AES-256)" },
          { from: "S3 Standard", to: "Lifecycle Rule", label: "Mantém 0–12 meses em acesso rápido (ms) por $0.023/GB" },
          { from: "Lifecycle Rule", to: "Glacier Deep Archive", label: "Aos 365 dias move sem deletar (-95.7% custo • $0.00099/GB)" }
        ],
        services: [
          {
            name: "Upload Direto em TLS 1.3",
            roleBadge: "Criptografia em Trânsito",
            icon: "assets/aws-icons/user.svg",
            func: "O app envia os bytes direto do navegador ao S3 via PUT autenticado pela assinatura SigV4 em TLS 1.3 — zero gargalo no backend."
          },
          {
            name: "AWS KMS (SSE-KMS)",
            roleBadge: "Criptografia em Repouso",
            icon: "assets/aws-icons/kms.svg",
            func: "Protege cada objeto gravado no bucket privado docs-ia (Block Public Access: ON + Versionamento) com chave AES-256 controlada e auditada no KMS."
          },
          {
            name: "Amazon S3 Standard (0–12m)",
            roleBadge: "Camada Quente ($0.023/GB)",
            icon: "assets/aws-icons/s3-standard.svg",
            func: "Armazena documentos dos últimos 12 meses com prefixo docs-ia/usuario-{id}/uuid-contrato.pdf e entrega leitura imediata em milissegundos."
          },
          {
            name: "Lifecycle ➔ Glacier Deep (>12m)",
            roleBadge: "Cofre Frio ($0.00099/GB)",
            icon: "assets/aws-icons/glacier-deep.svg",
            func: "Após 365 dias, a Lifecycle Rule migra automaticamente para Glacier Deep Archive sem apagar nenhum arquivo. Leituras >12m usam s3:RestoreObject (12–48h)."
          }
        ],
        professorTip: "Lembre de destacar as duas camadas de criptografia: TLS 1.3 protege o caminho na rede (em trânsito) e SSE-KMS protege o dado salvo no disco (em repouso), enquanto Block Public Access impede qualquer exposição pública.",
        actions: [
          { label: "Upload TLS 1.3 -> S3", kbd: "1", cls: "bg-emerald-950/70 hover:bg-emerald-700/60 border-emerald-500/40 text-emerald-200", fn: () => this.triggerNormalBurst() },
          { label: "Restore Glacier (>12m)", kbd: "6", cls: "bg-cyan-950/70 hover:bg-cyan-700/60 border-cyan-500/40 text-cyan-200", fn: () => this.triggerGlacierRestore() }
        ]
      },
      4: {
        id: 4,
        key: "R",
        badge: "PESSOA 4 DE 5",
        title: "Orquestração, Antivírus, Pipeline de IA & Auditoria",
        subtitle: "Fluxo 100% assíncrono do evento S3 até Textract, Bedrock, DynamoDB e SNS",
        themeColor: "purple",
        bannerColor: "indigo",
        litIds: ["layer-ai-expanded"],
        flowSteps: [
          { from: "S3 ObjectCreated", to: "EventBridge", label: "Dispara assíncrono sem travar a tela do Cliente" },
          { from: "EventBridge", to: "Step Functions", label: "Inicia Express Workflow ValidateAndProcessDoc" },
          { from: "1. Antivírus", to: "Quarentena ou IA", label: "Malware -> s3://docs-quarantine (FAILED); Limpo -> Textract" },
          { from: "2. Textract ➔ 3. Bedrock", to: "4. DynamoDB ➔ 5. SNS", label: "OCR -> Embeddings 1536d -> Hash SHA-256/PITR -> Notifica" }
        ],
        services: [
          {
            name: "EventBridge & Step Functions",
            roleBadge: "Orquestração Orientada a Eventos",
            icon: "assets/aws-icons/step-functions.svg",
            func: "EventBridge captura s3:ObjectCreated e aciona a máquina de estados no Step Functions, garantindo retries automáticos e desvio estruturado de erro (Catch)."
          },
          {
            name: "1. Antivírus GuardDuty & Quarentena",
            roleBadge: "Porteiro Anti-Malware (Zero IA)",
            icon: "assets/aws-icons/guardduty.svg",
            func: "Analisa Magic Bytes e vírus ANTES da IA. Se detectar malware, move para o cofre s3://docs-quarantine, aborta (FAILED) e dispara Alerta SecOps."
          },
          {
            name: "2. Textract + 3. Bedrock IA",
            roleBadge: "OCR & Vetores RAG 1536d",
            icon: "assets/aws-icons/bedrock.svg",
            func: "Textract extrai texto e tabelas de PDFs/imagens; Bedrock Titan Embeddings gera vetores semânticos 1536d prontos para busca inteligente e RAG."
          },
          {
            name: "4. DynamoDB + 5. Amazon SNS",
            roleBadge: "Hash SHA-256, PITR & Alertas",
            icon: "assets/aws-icons/dynamodb.svg",
            func: "DynamoDB salva auditoria imutável (Hash SHA-256 + dono + PITR) e o SNS notifica o WebSocket do cliente (SUCCEEDED) ou o SecOps em quarentena."
          }
        ],
        professorTip: "Ponto alto para a banca: o antivírus roda como Passo 1 antes de Textract e Bedrock. Assim, nunca desperdiçamos dólar de IA processando arquivo infectado ou corrompido, e o módulo inteiro é opcional/desacoplado.",
        actions: [
          { label: "Pipeline IA Completa", kbd: "1", cls: "bg-purple-950/70 hover:bg-purple-700/60 border-purple-500/40 text-purple-200", fn: () => this.triggerNormalBurst() },
          { label: "Malware -> Quarentena", kbd: "4", cls: "bg-red-950/70 hover:bg-red-700/60 border-red-500/40 text-red-200", fn: () => this.triggerMalwareQuarantine() }
        ]
      }
    };
  }

  revealFullArchitectureFinale() {
    if (this.finopsOpen) {
      this.toggleFinOpsOverlay(false);
    }
    this.aiVisible = true;
    this.finopsConfig.fullMode = true;
    this.syncAiVisibility();
    this.setPresenterMode(0);
    this.setBanner(
      "emerald",
      "🚀 Arquitetura Completa Integrada ao Vivo — Todas as 5 Etapas Conectadas",
      "Apresentações concluídas! Use 1–6 para simular tráfego/ataques ao vivo, Q–T para revisitar qualquer integrante ou [S] para Slides."
    );
    this.logTicker("ARQ_COMPLETA", "Todas as 5 partes apresentadas — Diagrama Completo AWS liberado ao vivo!", "text-emerald-400");
    this.spawnNormalUploadFlow(true);
  }

  stepPresenter(delta) {
    if (this.p2WidgetOpen === "zerotrust") {
      if (delta > 0) {
        this.openPessoa2Widget("observability");
      } else {
        this.closePessoa2Widget();
      }
      return;
    }

    if (this.p2WidgetOpen === "observability") {
      if (delta > 0) {
        this.closePessoa2Widget();
        this.setPresenterMode(3);
      } else {
        this.openPessoa2Widget("zerotrust");
      }
      return;
    }

    if (this.finopsOpen) {
      const views = ["timeline", "overview", "sectors", "governance"];
      const idx = Math.max(0, views.indexOf(this.finopsConfig.activeView));
      if (delta > 0) {
        if (idx < views.length - 1) {
          this.finopsConfig.activeView = views[idx + 1];
          this.renderFinOpsOverlay();
        } else {
          this.revealFullArchitectureFinale();
        }
      } else {
        if (idx > 0) {
          this.finopsConfig.activeView = views[idx - 1];
          this.renderFinOpsOverlay();
        } else {
          this.toggleFinOpsOverlay(false);
          this.setPresenterMode(4);
        }
      }
      return;
    }

    if (this.activePresenter === 1 && delta < 0) {
      this.openIntroSlides(false);
      return;
    }

    if (this.activePresenter === 2 && delta > 0) {
      this.openPessoa2Widget("zerotrust");
      return;
    }

    if (this.activePresenter === 3 && delta < 0) {
      this.openPessoa2Widget("observability");
      return;
    }

    const nextId = this.activePresenter === 0
      ? (delta > 0 ? 1 : 5)
      : this.activePresenter + delta;

    if (nextId <= 0 || nextId > 5) {
      this.setPresenterMode(0);
    } else if (nextId === 5) {
      this.finopsConfig.activeView = delta < 0 ? "governance" : "timeline";
      this.toggleFinOpsOverlay(true);
    } else {
      this.setPresenterMode(nextId);
    }
  }

  clearPresenterSpotlightOnly() {
    this.activePresenter = 0;
    if (this.svg) {
      this.svg.classList.remove("fa-spotlight-mode", "hidden");
      this.svg.querySelectorAll(".fa-lit").forEach((el) => el.classList.remove("fa-lit"));
    }
    const microWrap = document.getElementById("fa-micro-slide-wrap");
    if (microWrap) microWrap.classList.add("hidden");

    const stage = document.getElementById("fa-stage-layout");
    const svgCol = document.getElementById("fa-svg-col");
    const panel = document.getElementById("fa-presenter-panel");
    if (stage) {
      stage.classList.remove("lg:grid-cols-12", "items-stretch");
      stage.classList.add("items-start");
    }
    if (svgCol) svgCol.classList.remove("lg:col-span-8");
    if (panel) {
      panel.classList.add("hidden");
      panel.classList.remove("lg:col-span-4");
    }
  }

  togglePresenterViewMode(forceMode = null) {
    if (this.finopsOpen) {
      this.toggleFinOpsOverlay(false);
    }
    this.presenterViewMode = forceMode || (this.presenterViewMode === "micro" ? "macro" : "micro");

    // Se ativar Slide Micro na Visão Geral, entra direto na Pessoa 1
    if (this.presenterViewMode === "micro" && this.activePresenter === 0) {
      this.setPresenterMode(1);
      return;
    }

    this.syncStageCanvasMode();
    this.syncPresenterDockButtons();

    if (this.activePresenter >= 1 && this.activePresenter <= 4) {
      const cfg = this.getPresenterDefinitions()[this.activePresenter];
      if (cfg) {
        const modeTag = this.presenterViewMode === "micro" ? "🖥️ SLIDE MICRO" : "🗺️ FOCO MACRO";
        this.setBanner(
          cfg.bannerColor,
          `${modeTag} • [${cfg.key}] ${cfg.badge} — ${cfg.title}`,
          `${cfg.subtitle} • Pressione [V] para alternar Macro/Micro ou [0 / Esc] para Visão Geral.`
        );
        this.logTicker("VIEW_MODE", `Pessoa ${cfg.id} em ${this.presenterViewMode === "micro" ? "Visão Micro (Slide Isolado)" : "Visão Macro c/ Destaque"}.`, "text-indigo-300");
        if (this.presenterViewMode === "micro") {
          this.spawnMicroSlideFlow(this.activePresenter, true);
        } else if (this.activePresenter === 4) {
          this.spawnAiPipelineFlow({ file: "contrato_rag.pdf", user: "usuario-123", size: "2.4 MB" }, true);
        } else {
          this.spawnNormalUploadFlow(true);
        }
      }
    }
  }

  syncStageCanvasMode() {
    const microWrap = document.getElementById("fa-micro-slide-wrap");
    if (!this.svg || !microWrap) return;

    const showMicro = this.presenterViewMode === "micro" && this.activePresenter >= 1 && this.activePresenter <= 4 && !this.finopsOpen;
    if (showMicro) {
      this.svg.classList.add("hidden");
      microWrap.classList.remove("hidden");
      this.renderMicroSlide(this.activePresenter);
    } else {
      this.svg.classList.remove("hidden");
      microWrap.classList.add("hidden");
    }
  }

  setPresenterMode(presenterId) {
    if (this.p2WidgetOpen && presenterId !== 2) {
      this.closePessoa2Widget();
    }
    if (presenterId === 5) {
      this.toggleFinOpsOverlay(true);
      return;
    }

    if (this.finopsOpen) {
      this.toggleFinOpsOverlay(false);
    }

    if (!presenterId || presenterId === 0) {
      this.clearPresenterSpotlightOnly();
      this.syncPresenterDockButtons();
      this.setBanner(
        "sky",
        "Visão Geral — Arquitetura Completa ao Vivo",
        "Atalhos Q · W · E · R · T isolam cada apresentador • [V] abre Visão Micro (Slide) • Setas ← → navegam • 1–6 cenários."
      );
      return;
    }

    const defs = this.getPresenterDefinitions();
    const cfg = defs[presenterId];
    if (!cfg || !this.svg) return;

    this.activePresenter = presenterId;

    // Pessoa 4 precisa do módulo de IA expandido automaticamente na arquitetura completa
    if (presenterId === 4 && !this.aiVisible) {
      this.aiVisible = true;
      this.finopsConfig.fullMode = true;
      this.syncAiVisibility();
    }

    // Ativa Spotlight no SVG Completo
    this.svg.classList.add("fa-spotlight-mode");
    this.svg.querySelectorAll(".fa-lit").forEach((el) => el.classList.remove("fa-lit"));
    cfg.litIds.forEach((id) => {
      const target = document.getElementById(id);
      if (target) target.classList.add("fa-lit");
    });

    // Alterna entre Macro SVG e Slide Micro SVG conforme presenterViewMode
    this.syncStageCanvasMode();

    // Modo limpo para apresentação: exibe somente o diagrama em largura total sem painel lateral de texto
    const stage = document.getElementById("fa-stage-layout");
    const svgCol = document.getElementById("fa-svg-col");
    const panel = document.getElementById("fa-presenter-panel");
    if (stage) {
      stage.classList.remove("lg:grid-cols-12", "items-stretch");
      stage.classList.add("items-start");
    }
    if (svgCol) svgCol.classList.remove("lg:col-span-8");
    if (panel) {
      panel.classList.add("hidden");
      panel.classList.remove("lg:col-span-4");
    }

    this.syncPresenterDockButtons();
    const modeTag = this.presenterViewMode === "micro" ? "🖥️ SLIDE MICRO" : "🎤 FOCO";
    this.setBanner(
      cfg.bannerColor,
      `${modeTag} • [${cfg.key}] ${cfg.badge} — ${cfg.title}`,
      `${cfg.subtitle} • Pressione [V] para alternar Micro/Macro ou [0 / Esc] para Visão Geral.`
    );
    this.logTicker(`PESSOA_${cfg.id}`, `${this.presenterViewMode === "micro" ? "Slide Micro" : "Foco isolado"} [${cfg.key}]: ${cfg.title}.`, "text-indigo-300");

    // Pulso visual imediato no modo ativo
    if (this.presenterViewMode === "micro") {
      this.spawnMicroSlideFlow(presenterId, true);
    } else if (presenterId === 4) {
      this.spawnAiPipelineFlow({ file: "contrato_rag.pdf", user: "usuario-123", size: "2.4 MB" }, true);
    } else {
      this.spawnNormalUploadFlow(true);
    }
  }

  syncPresenterDockButtons() {
    const activeId = this.finopsOpen ? 5 : this.activePresenter;
    const colorMap = {
      0: "bg-indigo-600/40 border-indigo-400 text-white",
      1: "bg-sky-600/35 border-sky-400 text-white shadow shadow-sky-500/20",
      2: "bg-amber-600/35 border-amber-400 text-white shadow shadow-amber-500/20",
      3: "bg-emerald-600/35 border-emerald-400 text-white shadow shadow-emerald-500/20",
      4: "bg-purple-600/35 border-purple-400 text-white shadow shadow-purple-500/20",
      5: "bg-teal-600/40 border-teal-400 text-white shadow shadow-teal-500/20"
    };
    const defaultBtnClass = "bg-slate-950/90 hover:bg-slate-800 border-slate-700 text-slate-200";

    document.querySelectorAll(".fa-presenter-btn").forEach((btn) => {
      const pid = parseInt(btn.getAttribute("data-presenter") || "0", 10);
      btn.className = `fa-presenter-btn px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition flex items-center gap-1.5 ${
        pid === activeId ? colorMap[pid] : defaultBtnClass
      }`;
    });

    const vmBtn = document.getElementById("fa-btn-presenter-viewmode");
    const vmLbl = document.getElementById("fa-viewmode-label");
    const isMicro = this.presenterViewMode === "micro";
    if (vmBtn && vmLbl) {
      vmBtn.className = `px-2.5 py-1 rounded-lg border text-[11px] font-bold transition flex items-center gap-1.5 ${
        isMicro
          ? "bg-indigo-600 border-indigo-400 text-white shadow shadow-indigo-500/30"
          : "bg-slate-950 hover:bg-indigo-900/50 border-indigo-500/40 text-indigo-200"
      }`;
      vmLbl.innerText = isMicro ? "Slide Micro: ON" : "Slide Micro";
    }
  }

  renderPresenterPanel(cfg) {
    const panel = document.getElementById("fa-presenter-panel");
    if (!panel) return;

    const accentBorder = {
      sky: "border-sky-500/50",
      amber: "border-amber-500/50",
      emerald: "border-emerald-500/50",
      purple: "border-purple-500/50"
    }[cfg.themeColor] || "border-indigo-500/50";

    const accentText = {
      sky: "text-sky-300",
      amber: "text-amber-300",
      emerald: "text-emerald-300",
      purple: "text-purple-300"
    }[cfg.themeColor] || "text-indigo-300";

    const maxH = this.presenterViewMode === "micro" ? "lg:max-h-[600px]" : "lg:max-h-[675px]";
    panel.className = `lg:col-span-4 bg-slate-900/95 border ${accentBorder} rounded-2xl shadow-2xl overflow-hidden flex flex-col ${maxH}`;

    const isMicro = this.presenterViewMode === "micro";
    panel.innerHTML = `
      <div class="px-3.5 py-2.5 bg-slate-950 border-b border-slate-800 flex items-start justify-between gap-2 shrink-0">
        <div>
          <div class="flex items-center gap-1.5">
            <span class="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded bg-slate-800 ${accentText} border border-slate-700">${isMicro ? "🖥️ SLIDE" : "🎤"} ${cfg.badge}</span>
            <kbd class="kbd-key bg-slate-900 ${accentText} border border-slate-600">${cfg.key}</kbd>
          </div>
          <h3 class="text-sm font-extrabold text-white mt-1 leading-snug">${cfg.title}</h3>
          <p class="text-[10.5px] text-slate-400 mt-0.5 leading-tight">${cfg.subtitle}</p>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button id="fa-panel-viewmode-btn" class="px-2 py-1 rounded-lg ${isMicro ? "bg-indigo-600 text-white border-indigo-400" : "bg-slate-800 hover:bg-indigo-900/60 text-indigo-200 border-indigo-500/40"} text-[10px] font-bold border transition" title="Alternar Slide Micro / Arquitetura Completa [V]">${isMicro ? "🗺️ Macro [V]" : "🖥️ Micro [V]"}</button>
          <button id="fa-panel-close-btn" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold border border-slate-700" title="Sair para Visão Geral [0 / Esc]">✕</button>
        </div>
      </div>

      <div id="fa-presenter-panel-body" class="p-3 overflow-y-auto space-y-2.5 flex-1">
        <!-- Fluxo e Relacionamento -->
        <div class="bg-slate-950/90 border border-slate-800 rounded-xl p-2.5">
          <div class="text-[10px] font-extrabold uppercase tracking-wider ${accentText} mb-1.5">1. Relacionamento Passo a Passo</div>
          <div class="space-y-1">
            ${cfg.flowSteps.map((step, idx) => `
              <div class="flex items-start gap-1.5 text-[10.5px] leading-tight">
                <span class="w-4 h-4 rounded-full bg-slate-800 border border-slate-700 text-[9px] font-bold text-slate-200 flex items-center justify-center shrink-0">${idx + 1}</span>
                <div>
                  <span class="font-bold text-white">${step.from}</span>
                  <span class="text-slate-500 mx-0.5">➔</span>
                  <span class="font-bold ${accentText}">${step.to}:</span>
                  <span class="text-slate-300"> ${step.label}</span>
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- Serviços e Suas Funções -->
        <div>
          <div class="text-[10px] font-extrabold uppercase tracking-wider ${accentText} mb-1.5">2. Serviços desta Parte &amp; Funções</div>
          <div class="space-y-1.5">
            ${cfg.services.map((svc) => `
              <div class="bg-slate-950/85 border border-slate-800 rounded-xl p-2 flex items-start gap-2">
                <img src="${svc.icon}" alt="${svc.name}" class="w-7 h-7 rounded-md shrink-0 mt-0.5">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-[11.5px] font-bold text-white">${svc.name}</span>
                    <span class="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">${svc.roleBadge}</span>
                  </div>
                  <p class="text-[10.5px] text-slate-300 mt-0.5 leading-snug">${svc.func}</p>
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- Dica para Perguntas -->
        <div class="bg-amber-950/30 border border-amber-500/35 rounded-xl p-2.5">
          <div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 mb-0.5">💡 O que responder à banca / professor</div>
          <p class="text-[10.5px] text-slate-200 leading-snug">${cfg.professorTip}</p>
        </div>
      </div>

      <!-- Rodapé: Simular ao Vivo & Navegar -->
      <div class="px-3.5 py-2.5 bg-slate-950 border-t border-slate-800 space-y-2 shrink-0">
        <div class="flex flex-wrap gap-1.5">
          ${cfg.actions.map((act, idx) => `
            <button data-fa-panel-action="${idx}" class="flex-1 min-w-[130px] px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition flex items-center justify-center gap-1.5 ${act.cls}">
              <kbd class="kbd-key bg-slate-950 text-white border border-slate-600">${act.kbd}</kbd>
              <span>${act.label}</span>
            </button>
          `).join("")}
        </div>
        <div class="flex items-center justify-between gap-2 pt-1">
          <button id="fa-panel-prev-btn" class="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold transition">${cfg.id === 1 ? "← Slides Iniciais" : `← Pessoa ${cfg.id - 1}`}</button>
          <span class="text-[10px] font-mono text-slate-500">Use Q·W·E·R·T ou ← →</span>
          <button id="fa-panel-next-btn" class="px-2.5 py-1 rounded-lg bg-indigo-600/80 hover:bg-indigo-500 border border-indigo-400 text-white text-[11px] font-bold transition">${cfg.id === 4 ? "Pessoa 5 (FinOps) →" : `Pessoa ${cfg.id + 1} →`}</button>
        </div>
      </div>
    `;

    const viewModeBtn = document.getElementById("fa-panel-viewmode-btn");
    if (viewModeBtn) viewModeBtn.addEventListener("click", () => this.togglePresenterViewMode());

    const closeBtn = document.getElementById("fa-panel-close-btn");
    if (closeBtn) closeBtn.addEventListener("click", () => this.setPresenterMode(0));

    const prevBtn = document.getElementById("fa-panel-prev-btn");
    if (prevBtn) prevBtn.addEventListener("click", () => this.stepPresenter(-1));

    const nextBtn = document.getElementById("fa-panel-next-btn");
    if (nextBtn) nextBtn.addEventListener("click", () => this.stepPresenter(1));

    panel.querySelectorAll("[data-fa-panel-action]").forEach((btn) => {
      const idx = parseInt(btn.getAttribute("data-fa-panel-action"), 10);
      const act = cfg.actions[idx];
      if (act && typeof act.fn === "function") {
        btn.addEventListener("click", act.fn);
      }
    });
  }

  // ═══════════════════════════════════════════════════
  // SLIDE MICRO ISOLADO (SOMENTE SERVIÇOS DE CADA PESSOA • [V])
  // ═══════════════════════════════════════════════════
  _microCard({ id, service, x, y, w, h, stroke, icon, title, subtitle, subColor, lines = [], badge = "", badgeBg = "#0F172A", badgeColor = "#93C5FD" }) {
    const cx = w / 2;
    const iconY = 16;
    const titleY = iconY + 68;
    const subY = titleY + 18;
    return `
      <g id="${id}" data-fa-service="${service}" class="fa-node-card" transform="translate(${x}, ${y})">
        <rect width="${w}" height="${h}" rx="14" fill="#1E293B" stroke="${stroke}" stroke-width="2.2" filter="url(#faMicroShadow)"/>
        <image href="${icon}" x="${cx - 26}" y="${iconY}" width="52" height="52" clip-path="url(#faMicroIconClip)"/>
        <text x="${cx}" y="${titleY}" fill="#F8FAFC" font-size="14" font-weight="800" text-anchor="middle">${title}</text>
        <text x="${cx}" y="${subY}" fill="${subColor}" font-size="11" font-weight="700" text-anchor="middle">${subtitle}</text>
        ${lines.map((ln, idx) => `<text x="${cx}" y="${subY + 19 + idx * 16}" fill="#CBD5E1" font-size="10" text-anchor="middle">${ln}</text>`).join("")}
        ${badge ? `
          <rect x="16" y="${h - 32}" width="${w - 32}" height="21" rx="6" fill="${badgeBg}"/>
          <text x="${cx}" y="${h - 18}" fill="${badgeColor}" font-size="9.5" font-weight="700" text-anchor="middle">${badge}</text>
        ` : ""}
      </g>
    `;
  }

  _microHCard({ id, service, x, y, w, h, stroke, icon, title, subtitle, subColor, lines = [] }) {
    return `
      <g id="${id}" data-fa-service="${service}" class="fa-node-card" transform="translate(${x}, ${y})">
        <rect width="${w}" height="${h}" rx="13" fill="#1E293B" stroke="${stroke}" stroke-width="2.2" filter="url(#faMicroShadow)"/>
        <image href="${icon}" x="16" y="${(h - 48) / 2}" width="48" height="48" clip-path="url(#faMicroIconClip)"/>
        <text x="76" y="31" fill="#F8FAFC" font-size="13" font-weight="800">${title}</text>
        <text x="76" y="48" fill="${subColor}" font-size="10.5" font-weight="700">${subtitle}</text>
        ${lines.map((ln, idx) => `<text x="76" y="${66 + idx * 15}" fill="#CBD5E1" font-size="9.5">${ln}</text>`).join("")}
      </g>
    `;
  }

  _microArrow({ id = "", d, color, marker, dashed = false, animated = false, label = "", lx = 0, ly = 0, lw = 0 }) {
    const pillW = lw || Math.max(44, label.length * 6.4 + 18);
    return `
      <path ${id ? `id="${id}"` : ""} d="${d}" fill="none" stroke="${color}" stroke-width="2.6" ${dashed ? 'stroke-dasharray="7 4"' : ""} ${animated ? 'class="fa-dash-animated"' : ""} marker-end="url(#${marker})"/>
      ${label ? `
        <rect x="${lx - pillW / 2}" y="${ly - 12}" width="${pillW}" height="20" rx="5" fill="#0F172A" stroke="${color}" stroke-width="1"/>
        <text x="${lx}" y="${ly + 2}" fill="#F8FAFC" font-size="10" font-weight="700" text-anchor="middle">${label}</text>
      ` : ""}
    `;
  }

  _microStub({ x, y, w, h, title, sub, stroke = "#64748B", textColor = "#CBD5E1" }) {
    return `
      <g transform="translate(${x}, ${y})">
        <rect width="${w}" height="${h}" rx="11" fill="#0B1325" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="6 4"/>
        <text x="${w / 2}" y="${h / 2 - 4}" fill="${textColor}" font-size="10.5" font-weight="800" text-anchor="middle">${title}</text>
        <text x="${w / 2}" y="${h / 2 + 13}" fill="#94A3B8" font-size="9.5" text-anchor="middle">${sub}</text>
      </g>
    `;
  }

  renderMicroSlide(presenterId) {
    const microSvg = document.getElementById("fa-micro-svg");
    if (!microSvg) return;

    const cfg = this.getPresenterDefinitions()[presenterId];
    if (!cfg) return;

    const accentHex = { sky: "#38BDF8", amber: "#F59E0B", emerald: "#10B981", purple: "#A855F7" }[cfg.themeColor] || "#818CF8";
    let bodySvg = "";
    let takeaway = "";

    if (presenterId === 1) {
      takeaway = "Resumo Slide 1: Cliente manda metadados + JWT via TLS 1.3; AWS WAF barra SQLi/XSS na borda e Amazon Cognito garante identidade (anti-IDOR 401/403) antes de qualquer Lambda rodar.";
      bodySvg = `
        ${this._microArrow({ id: "fa-mpath-1", d: "M 235 225 L 312 225", color: "#38BDF8", marker: "fa-m-arrow-blue", label: "1. POST + JWT", lx: 273, ly: 198, lw: 92 })}
        ${this._microArrow({ id: "fa-mpath-2", d: "M 512 225 L 580 225", color: "#FB7185", marker: "fa-m-arrow-rose", label: "OK", lx: 546, ly: 198, lw: 40 })}
        ${this._microArrow({ id: "fa-mpath-next", d: "M 800 225 L 872 225", color: "#A855F7", marker: "fa-m-arrow-purple", dashed: true, label: "2. Invoca", lx: 836, ly: 198, lw: 62 })}
        ${this._microArrow({ id: "fa-mpath-3", d: "M 690 322 L 690 385", color: "#EC4899", marker: "fa-m-arrow-pink", dashed: true, animated: true, label: "Valida JWT", lx: 690, ly: 353, lw: 84 })}

        ${this._microCard({
          id: "fa-mnode-client", service: "client", x: 50, y: 128, w: 185, h: 194, stroke: "#3B82F6",
          icon: "assets/aws-icons/user.svg", title: "Cliente", subtitle: "(App / Web Browser)", subColor: "#93C5FD",
          lines: ["• Envia JSON metadados", "• Sem PDF na API REST"],
          badge: "JWT Auth • TLS 1.3", badgeBg: "#1E3A8A", badgeColor: "#93C5FD"
        })}
        ${this._microCard({
          id: "fa-mnode-waf", service: "waf", x: 312, y: 128, w: 200, h: 194, stroke: "#E11D48",
          icon: "assets/aws-icons/waf.svg", title: "AWS WAF", subtitle: "Firewall L7 de Borda", subColor: "#FDA4AF",
          lines: ["• Anti-SQLi / XSS", "• Rate Limit & Bots"],
          badge: "HTTP 403 se bloqueado", badgeBg: "#4C0519", badgeColor: "#FDA4AF"
        })}
        ${this._microCard({
          id: "fa-mnode-apigw", service: "apigateway", x: 580, y: 128, w: 220, h: 194, stroke: "#D946EF",
          icon: "assets/aws-icons/api-gateway.svg", title: "Amazon API Gateway", subtitle: "REST Gateway", subColor: "#F0ABFC",
          lines: ["• POST /documentos", "• JSON Schema & CORS"],
          badge: "Throttling Gerenciado", badgeBg: "#4A044E", badgeColor: "#F5D0FE"
        })}
        ${this._microStub({
          x: 872, y: 188, w: 165, h: 74, stroke: "#A855F7", textColor: "#E9D5FF",
          title: "Próxima Etapa ➔", sub: "Pessoa 2: Lambda [W]"
        })}
        ${this._microHCard({
          id: "fa-mnode-cognito", service: "cognito", x: 525, y: 385, w: 330, h: 112, stroke: "#EC4899",
          icon: "assets/aws-icons/cognito.svg", title: "Amazon Cognito", subtitle: "Authorizer JWT (Identidade)", subColor: "#F472B6",
          lines: ["• Valida assinatura e claim 'sub' (usuario-{id})", "• Bloqueia acesso cruzado / IDOR (HTTP 401/403)"]
        })}
      `;
    } else if (presenterId === 2) {
      takeaway = "";
      bodySvg = `
        ${this._microStub({
          x: 42, y: 195, w: 165, h: 74, stroke: "#D946EF", textColor: "#F0ABFC",
          title: "⬅ Da Pessoa 1", sub: "API GW (JWT OK)"
        })}
        ${this._microArrow({ id: "fa-mpath-1", d: "M 207 232 L 278 232", color: "#A855F7", marker: "fa-m-arrow-purple", label: "2. Invoca", lx: 242, ly: 205, lw: 68 })}
        ${this._microArrow({ id: "fa-mpath-2", d: "M 518 232 L 625 232", color: "#F59E0B", marker: "fa-m-arrow-amber", dashed: true, label: "3. Assina SigV4", lx: 571, ly: 205, lw: 98 })}
        ${this._microStub({
          x: 625, y: 195, w: 185, h: 74, stroke: "#10B981", textColor: "#6EE7B7",
          title: "URL Pronta (SigV4)", sub: "Pessoa 3 envia p/ S3 [E]"
        })}

        ${this._microArrow({
          id: "fa-mpath-3",
          d: "M 398 140 L 398 100 Q 398 92 390 92 L 132 92 Q 124 92 124 100 L 124 195",
          color: "#10B981", marker: "fa-m-arrow-green", dashed: true, animated: true,
          label: "4. Lambda devolve Presigned URL ao Cliente (TTL ~5 min)", lx: 270, ly: 92, lw: 345
        })}
        ${this._microArrow({ id: "fa-mpath-iam", d: "M 398 334 L 398 394", color: "#EF4444", marker: "fa-m-arrow-red", dashed: true, label: "STS • Put / Get Only", lx: 398, ly: 364, lw: 132 })}
        ${this._microArrow({ id: "fa-mpath-obs1", d: "M 518 275 L 555 275 Q 565 275 565 285 L 565 348 Q 565 358 575 358 L 605 358", color: "#EC4899", marker: "fa-m-arrow-pink", dashed: true, label: "Audit", lx: 565, ly: 318, lw: 46 })}
        ${this._microArrow({ id: "fa-mpath-obs2", d: "M 565 358 L 565 456 Q 565 466 575 466 L 605 466", color: "#6366F1", marker: "fa-m-arrow-blue", dashed: true })}

        ${this._microCard({
          id: "fa-mnode-lambda", service: "lambda", x: 278, y: 140, w: 240, h: 194, stroke: "#F59E0B",
          icon: "assets/aws-icons/lambda.svg", title: "AWS Lambda", subtitle: "Gerador Presigned URL", subColor: "#FBBF24",
          lines: ["• Isola usuario-{id}/uuid", "• Assina PUT/GET (5 min)"],
          badge: "Zero bytes de PDF passam aqui", badgeBg: "#451A03", badgeColor: "#FDE68A"
        })}
        ${this._microHCard({
          id: "fa-mnode-iam", service: "iam_lambda", x: 248, y: 394, w: 300, h: 112, stroke: "#EF4444",
          icon: "assets/aws-icons/iam.svg", title: "AWS IAM Role (+ STS)", subtitle: "Menor Privilégio Zero-Trust", subColor: "#FCA5A5",
          lines: ["• Só s3:PutObject / GetObject no prefixo", "• Proíbe s3:DeleteObject e ListBucket"]
        })}
        ${this._microHCard({
          id: "fa-mnode-cloudwatch", service: "cloudwatch", x: 605, y: 306, w: 432, h: 95, stroke: "#EC4899",
          icon: "assets/aws-icons/cloudwatch.svg", title: "Amazon CloudWatch Logs", subtitle: "Auditoria de Emissão (5 GB Free)", subColor: "#F472B6",
          lines: ["• Grava quem pediu cada URL (usuario-{id}, UUID, TTL, IP)"]
        })}
        ${this._microHCard({
          id: "fa-mnode-xray", service: "xray", x: 605, y: 414, w: 432, h: 95, stroke: "#6366F1",
          icon: "assets/aws-icons/xray.svg", title: "AWS X-Ray Tracing", subtitle: "Diagnóstico de Latência (100k traces Free)", subColor: "#A5B4FC",
          lines: ["• Mede execução API Gateway ➔ Lambda (~50ms) e STS"]
        })}
      `;
    } else if (presenterId === 3) {
      takeaway = "Resumo Slide 3: Cliente envia direto ao S3 em TLS 1.3; KMS cifra os dados em repouso (SSE-KMS); S3 Standard atende 0–12m (ms) e Lifecycle migra aos 365 dias p/ Glacier Deep Archive (-95,7%).";
      bodySvg = `
        ${this._microArrow({
          id: "fa-mpath-1",
          d: "M 132 180 L 132 104 Q 132 95 142 95 L 394 95 Q 404 95 404 104 L 404 176",
          color: "#F59E0B", marker: "fa-m-arrow-amber", dashed: true, animated: true,
          label: "5. PUT / GET direto no S3 (TLS 1.3 • até 5 GB • Sem Lambda!)", lx: 295, ly: 95, lw: 380
        })}

        ${this._microCard({
          id: "fa-mnode-client", service: "client", x: 45, y: 180, w: 175, h: 184, stroke: "#3B82F6",
          icon: "assets/aws-icons/user.svg", title: "Cliente", subtitle: "(Presigned URL ativa)", subColor: "#93C5FD",
          lines: ["• Envia arquivo em TLS 1.3", "• Sem passar pelo API GW"],
          badge: "PUT / GET • TTL 5 min", badgeBg: "#1E3A8A", badgeColor: "#93C5FD"
        })}

        <!-- Container S3 Bucket -->
        <g transform="translate(275, 130)">
          <rect width="765" height="270" rx="15" fill="url(#faMicroS3Grad)" stroke="#10B981" stroke-width="2.2"/>
          <image href="assets/aws-icons/s3.svg" x="18" y="11" width="26" height="26" clip-path="url(#faMicroIconClip)"/>
          <text x="52" y="29" fill="#F8FAFC" font-size="14.5" font-weight="800">Amazon S3 — bucket <tspan fill="#34D399">docs-ia</tspan></text>
          <text x="745" y="29" fill="#CBD5E1" font-size="11" font-weight="600" text-anchor="end">Block Public Access: <tspan fill="#34D399" font-weight="800">ON</tspan> • SSE-KMS • Versionamento</text>

          ${this._microCard({
            id: "fa-mnode-s3", service: "s3_standard", x: 24, y: 48, w: 210, h: 182, stroke: "#22C55E",
            icon: "assets/aws-icons/s3-standard.svg", title: "S3 Standard", subtitle: "Dia 0 a 12 meses", subColor: "#86EFAC",
            lines: ["Acesso Imediato (ms)"],
            badge: "$0.023 / GB-mês", badgeBg: "#065F46", badgeColor: "#34D399"
          })}

          <g data-fa-service="s3_lifecycle" class="fa-node-card" transform="translate(310, 62)">
            <rect width="130" height="68" rx="10" fill="#0F172A" stroke="#06B6D4" stroke-width="1.5"/>
            <image href="assets/aws-icons/s3-lifecycle.svg" x="45" y="6" width="40" height="40"/>
            <text x="65" y="59" fill="#38BDF8" font-size="10.5" font-weight="800" text-anchor="middle">Lifecycle Rule</text>
            <text x="65" y="106" fill="#E2E8F0" font-size="10.5" font-weight="700" text-anchor="middle">Após 365 dias</text>
            <text x="65" y="122" fill="#34D399" font-size="10" font-weight="800" text-anchor="middle">Economiza 95.7%</text>
          </g>

          ${this._microCard({
            id: "fa-mnode-glacier", service: "s3_glacier", x: 515, y: 48, w: 225, h: 182, stroke: "#0284C7",
            icon: "assets/aws-icons/glacier-deep.svg", title: "Glacier Deep Archive", subtitle: "Acima de 12 meses", subColor: "#38BDF8",
            lines: ["Restore sob demanda 12–48h"],
            badge: "$0.00099 / GB-mês", badgeBg: "#0C4A6E", badgeColor: "#38BDF8"
          })}

          <text x="745" y="254" fill="#A7F3D0" font-size="10.5" font-family="monospace" text-anchor="end">Prefixos: docs-ia/usuario-{id}/uuid-contrato.pdf</text>
        </g>

        ${this._microArrow({ id: "fa-mpath-2", d: "M 509 269 L 790 269", color: "#06B6D4", marker: "fa-m-arrow-cyan", dashed: true, animated: true })}

        ${this._microHCard({
          id: "fa-mnode-tls", service: "client", x: 275, y: 416, w: 365, h: 98, stroke: "#38BDF8",
          icon: "assets/aws-icons/user.svg", title: "Criptografia em Trânsito (TLS 1.3)", subtitle: "Canal Ponto a Ponto Cliente ➔ S3", subColor: "#7DD3FC",
          lines: ["• Protege bytes na rede contra interceptação", "• Assinatura SigV4 valida método PUT e tamanho"]
        })}
        ${this._microHCard({
          id: "fa-mnode-kms", service: "kms", x: 660, y: 416, w: 380, h: 98, stroke: "#A855F7",
          icon: "assets/aws-icons/kms.svg", title: "AWS KMS (SSE-KMS AES-256)", subtitle: "Criptografia em Repouso Obrigatória", subColor: "#C084FC",
          lines: ["• Cifra objeto ao gravar no S3 Standard/Glacier", "• Trilha auditada de chave + Block Public Access"]
        })}
      `;
    } else if (presenterId === 4) {
      takeaway = "Resumo Slide 4: s3:ObjectCreated aciona EventBridge ➔ Step Functions: Antivírus barra malware (Zero IA) ➔ Textract ➔ Bedrock (RAG) ➔ DynamoDB (SHA-256) ➔ SNS.";
      bodySvg = `
        ${this._microStub({
          x: 28, y: 108, w: 136, h: 52, stroke: "#10B981", textColor: "#6EE7B7",
          title: "S3 ObjectCreated", sub: "100% Assíncrono"
        })}
        ${this._microArrow({ id: "fa-mpath-0", d: "M 96 160 L 96 205", color: "#10B981", marker: "fa-m-arrow-green", dashed: true, animated: true })}

        ${this._microCard({
          id: "fa-mnode-eb", service: "eventbridge", x: 28, y: 205, w: 136, h: 158, stroke: "#10B981",
          icon: "assets/aws-icons/eventbridge.svg", title: "EventBridge", subtitle: "Default Bus", subColor: "#34D399",
          lines: ["Roteia upload p/ IA"]
        })}

        ${this._microArrow({ id: "fa-mpath-1", d: "M 164 284 L 228 284", color: "#A855F7", marker: "fa-m-arrow-purple", label: "Start", lx: 192, ly: 258, lw: 42 })}

        <!-- Container Step Functions -->
        <rect x="214" y="102" width="838" height="414" rx="16" fill="#0B0F1E" fill-opacity="0.78" stroke="#A855F7" stroke-width="2" stroke-dasharray="9 5"/>
        <g transform="translate(230, 114)">
          <image href="assets/aws-icons/step-functions.svg" x="0" y="0" width="24" height="24" clip-path="url(#faMicroIconClip)"/>
          <text x="32" y="17" fill="#C084FC" font-size="13" font-weight="800">AWS Step Functions</text>
          <text x="175" y="17" fill="#E2E8F0" font-size="11.5" font-weight="600">ValidateAndProcessDoc (Express Workflow)</text>
        </g>

        ${this._microArrow({ id: "fa-mpath-2", d: "M 353 230 L 375 230", color: "#10B981", marker: "fa-m-arrow-green" })}
        ${this._microArrow({ id: "fa-mpath-3", d: "M 500 230 L 522 230", color: "#A855F7", marker: "fa-m-arrow-purple" })}
        ${this._microArrow({ id: "fa-mpath-4", d: "M 647 230 L 669 230", color: "#F59E0B", marker: "fa-m-arrow-amber" })}
        ${this._microArrow({ id: "fa-mpath-5", d: "M 794 230 L 816 230", color: "#EC4899", marker: "fa-m-arrow-pink" })}
        ${this._microArrow({ id: "fa-mpath-6", d: "M 941 230 L 972 230", color: "#10B981", marker: "fa-m-arrow-green" })}

        ${this._microCard({
          id: "fa-mnode-av", service: "validation_virus", x: 228, y: 155, w: 125, h: 150, stroke: "#14B8A6",
          icon: "assets/aws-icons/guardduty.svg", title: "1. Antivírus", subtitle: "GuardDuty", subColor: "#2DD4BF",
          lines: ["Magic Bytes"]
        })}
        ${this._microCard({
          id: "fa-mnode-textract", service: "ai_textract", x: 375, y: 155, w: 125, h: 150, stroke: "#6366F1",
          icon: "assets/aws-icons/textract.svg", title: "2. Textract", subtitle: "OCR & Tabelas", subColor: "#818CF8",
          lines: ["Texto Estrut."]
        })}
        ${this._microCard({
          id: "fa-mnode-bedrock", service: "bedrock", x: 522, y: 155, w: 125, h: 150, stroke: "#A855F7",
          icon: "assets/aws-icons/bedrock.svg", title: "3. Bedrock", subtitle: "Titan Embed.", subColor: "#C084FC",
          lines: ["1536d (RAG)"]
        })}
        ${this._microCard({
          id: "fa-mnode-dynamo", service: "dynamodb", x: 669, y: 155, w: 125, h: 150, stroke: "#0284C7",
          icon: "assets/aws-icons/dynamodb.svg", title: "4. DynamoDB", subtitle: "DocsAudit", subColor: "#38BDF8",
          lines: ["SHA-256 + PITR"]
        })}
        ${this._microCard({
          id: "fa-mnode-sns", service: "sns", x: 816, y: 155, w: 125, h: 150, stroke: "#EC4899",
          icon: "assets/aws-icons/sns.svg", title: "5. SNS", subtitle: "WebSocket", subColor: "#F472B6",
          lines: ["Cliente / SOC"]
        })}

        <!-- SUCCEEDED -->
        <g id="fa-mnode-succeeded" transform="translate(975, 198)">
          <circle cx="28" cy="28" r="24" fill="#065F46" stroke="#10B981" stroke-width="2.5"/>
          <path d="M 18 28 L 25 35 L 39 21" fill="none" stroke="#34D399" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="28" y="68" fill="#34D399" font-size="9" font-weight="800" text-anchor="middle">SUCCEEDED</text>
        </g>

        <!-- Branch Quarentena -->
        ${this._microArrow({ id: "fa-mpath-catch", d: "M 290 305 L 290 385", color: "#EF4444", marker: "fa-m-arrow-red", dashed: true, label: "Catch: Malware", lx: 342, ly: 344, lw: 92 })}
        ${this._microArrow({ id: "fa-mpath-qb", d: "M 420 434 L 456 434", color: "#EF4444", marker: "fa-m-arrow-red" })}
        ${this._microArrow({ id: "fa-mpath-fail", d: "M 660 434 L 696 434", color: "#EF4444", marker: "fa-m-arrow-red" })}
        ${this._microArrow({ id: "fa-mpath-secops", d: "M 832 434 L 870 434 Q 878 434 878 424 L 878 308", color: "#EC4899", marker: "fa-m-arrow-pink", dashed: true, label: "Alerta SecOps", lx: 925, ly: 368, lw: 86 })}

        ${this._microHCard({
          id: "fa-mnode-quarantine", service: "validation_virus", x: 228, y: 385, w: 192, h: 96, stroke: "#EF4444",
          icon: "assets/aws-icons/alert.svg", title: "QuarantineDoc", subtitle: "Move & bloqueia", subColor: "#FCA5A5"
        })}
        ${this._microHCard({
          id: "fa-mnode-qbucket", service: "s3_standard", x: 456, y: 385, w: 204, h: 96, stroke: "#F43F5E",
          icon: "assets/aws-icons/s3-bucket.svg", title: "docs-quarantine", subtitle: "Cofre Isolado (Zero IA)", subColor: "#FDA4AF"
        })}
        <g id="fa-mnode-failed" transform="translate(696, 405)">
          <rect width="136" height="56" rx="10" fill="#7F1D1D" stroke="#EF4444" stroke-width="2"/>
          <text x="68" y="25" fill="#FFFFFF" font-size="11.5" font-weight="800" text-anchor="middle">✕ FAILED</text>
          <text x="68" y="42" fill="#FCA5A5" font-size="9" text-anchor="middle">Execução Abortada</text>
        </g>
      `;
    }

    microSvg.innerHTML = `
      <defs>
        <linearGradient id="faMicroBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0F172A"/>
          <stop offset="100%" stop-color="#020617"/>
        </linearGradient>
        <linearGradient id="faMicroS3Grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#064E3B" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#022C22" stop-opacity="0.45"/>
        </linearGradient>
        <clipPath id="faMicroIconClip" clipPathUnits="objectBoundingBox">
          <rect width="1" height="1" rx="0.18" ry="0.18"/>
        </clipPath>
        <filter id="faMicroShadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#000000" flood-opacity="0.55"/>
        </filter>
        <marker id="fa-m-arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="#38BDF8"/></marker>
        <marker id="fa-m-arrow-rose" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="#FB7185"/></marker>
        <marker id="fa-m-arrow-purple" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="#A855F7"/></marker>
        <marker id="fa-m-arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="#F59E0B"/></marker>
        <marker id="fa-m-arrow-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="#10B981"/></marker>
        <marker id="fa-m-arrow-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="#06B6D4"/></marker>
        <marker id="fa-m-arrow-pink" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="#EC4899"/></marker>
        <marker id="fa-m-arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="#EF4444"/></marker>
      </defs>

      <rect x="10" y="56" width="1060" height="482" fill="#020617" rx="16"/>
      <rect x="18" y="64" width="1044" height="466" rx="16" fill="url(#faMicroBg)" stroke="${accentHex}" stroke-opacity="0.45" stroke-width="1.8" stroke-dasharray="7 4"/>

      ${bodySvg}

      <g id="fa-micro-packets-layer" pointer-events="none"></g>
      <g id="fa-micro-alerts-layer" pointer-events="none"></g>
    `;

    microSvg.querySelectorAll("[data-fa-service]").forEach((card) => {
      card.addEventListener("click", (e) => {
        e.stopPropagation();
        const serviceKey = card.getAttribute("data-fa-service");
        if (window.openServiceInspector && typeof AWS_SERVICES_DATA !== "undefined" && AWS_SERVICES_DATA[serviceKey]) {
          window.openServiceInspector(serviceKey);
        }
      });
    });

    microSvg.querySelectorAll("[data-p2-widget]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const mode = btn.getAttribute("data-p2-widget");
        if (mode) this.openPessoa2Widget(mode);
      });
    });
  }

  spawnMicroSlideFlow(presenterId, showBadge = false) {
    const layer = document.getElementById("fa-micro-packets-layer");
    if (!layer) return;

    const chains = {
      1: [
        { path: "fa-mpath-1", node: "fa-mnode-waf", color: "#38BDF8", flash: "green", dur: 450, badge: showBadge ? "POST + JWT" : "" },
        { path: "fa-mpath-2", node: "fa-mnode-apigw", color: "#FB7185", flash: "purple", dur: 380 },
        { path: "fa-mpath-3", node: "fa-mnode-cognito", color: "#EC4899", flash: "amber", dur: 400 }
      ],
      2: [
        { path: "fa-mpath-1", node: "fa-mnode-lambda", color: "#A855F7", flash: "amber", dur: 420, badge: showBadge ? "Invoca" : "" },
        { path: "fa-mpath-iam", node: "fa-mnode-iam", color: "#EF4444", flash: "amber", dur: 360 },
        { path: "fa-mpath-3", node: "fa-mnode-lambda", color: "#10B981", flash: "green", dur: 650, badge: showBadge ? "URL 5min" : "" }
      ],
      3: [
        { path: "fa-mpath-1", node: "fa-mnode-s3", color: "#F59E0B", flash: "green", dur: 760, badge: showBadge ? "TLS 1.3 PUT" : "" },
        { path: "fa-mpath-2", node: "fa-mnode-glacier", color: "#06B6D4", flash: "cyan", dur: 680, badge: showBadge ? "365d Lifecycle" : "" }
      ],
      4: [
        { path: "fa-mpath-0", node: "fa-mnode-eb", color: "#10B981", flash: "green", dur: 320 },
        { path: "fa-mpath-1", node: "fa-mnode-av", color: "#A855F7", flash: "green", dur: 320 },
        { path: "fa-mpath-2", node: "fa-mnode-textract", color: "#10B981", flash: "purple", dur: 320 },
        { path: "fa-mpath-3", node: "fa-mnode-bedrock", color: "#A855F7", flash: "purple", dur: 320 },
        { path: "fa-mpath-4", node: "fa-mnode-dynamo", color: "#F59E0B", flash: "cyan", dur: 320 },
        { path: "fa-mpath-5", node: "fa-mnode-sns", color: "#EC4899", flash: "green", dur: 320 },
        { path: "fa-mpath-6", node: "fa-mnode-succeeded", color: "#10B981", flash: "green", dur: 300 }
      ]
    };

    const steps = chains[presenterId];
    if (!steps || !steps.length) return;

    const runStep = (idx) => {
      if (this.presenterViewMode !== "micro" || this.activePresenter !== presenterId) return;
      const st = steps[idx];
      this.spawnPacket(st.path, {
        layerEl: layer,
        color: st.color,
        radius: 6,
        badge: st.badge || "",
        duration: st.dur,
        onComplete: () => {
          this.flashNode(st.node, st.flash, 450);
          if (idx + 1 < steps.length) runStep(idx + 1);
        }
      });
    };
    runStep(0);
  }

  triggerMicroScenarioEffect(type) {
    const layer = document.getElementById("fa-micro-packets-layer");
    const alerts = document.getElementById("fa-micro-alerts-layer");
    if (!layer || !alerts) return;

    if (type === "sqli" && this.activePresenter === 1) {
      this.flashNode("fa-mnode-client", "red", 450);
      this.spawnPacket("fa-mpath-1", {
        layerEl: layer, color: "#EF4444", radius: 7.5, isAttack: true, badge: "' OR 1=1 --", duration: 580,
        onComplete: () => {
          this.flashNode("fa-mnode-waf", "red", 1600);
          this.showImpactAlert(412, 200, "BLOQUEADO NO AWS WAF (403)", "SQL Injection neutralizado na borda", "#EF4444", alerts);
        }
      });
    } else if (type === "jwt" && this.activePresenter === 1) {
      this.spawnPacket("fa-mpath-3", {
        layerEl: layer, color: "#F59E0B", radius: 7, isAttack: true, badge: "IDOR 123->456", duration: 480,
        onComplete: () => {
          this.flashNode("fa-mnode-cognito", "red", 1500);
          this.showImpactAlert(690, 410, "BLOQUEADO NO COGNITO (401/403)", "JWT sub=123 != usuario-456", "#F59E0B", alerts);
        }
      });
    } else if (type === "leak" && (this.activePresenter === 2 || this.activePresenter === 3)) {
      const targetNode = this.activePresenter === 2 ? "fa-mnode-iam" : "fa-mnode-s3";
      const ax = this.activePresenter === 2 ? 398 : 400;
      const ay = this.activePresenter === 2 ? 420 : 250;
      this.flashNode(targetNode, "red", 1600);
      this.showImpactAlert(ax, ay, "ACESSO NEGADO (SIGV4 / IAM)", "Sem permissão DELETE ou TTL expirado", "#F59E0B", alerts);
    } else if (type === "glacier" && this.activePresenter === 3) {
      this.spawnPacket("fa-mpath-2", {
        layerEl: layer, color: "#06B6D4", radius: 7, badge: "RestoreObject 12h", duration: 680,
        onComplete: () => {
          this.flashNode("fa-mnode-glacier", "cyan", 1600);
          this.showImpactAlert(895, 220, "RESTORE INICIADO (HTTP 202)", "Janela Glacier Deep: 12h a 48h", "#06B6D4", alerts);
        }
      });
    } else if (type === "quarantine" && this.activePresenter === 4) {
      this.spawnPacket("fa-mpath-catch", {
        layerEl: layer, color: "#EF4444", radius: 7.5, isAttack: true, badge: "trojan.exe.pdf", duration: 420,
        onComplete: () => {
          this.flashNode("fa-mnode-av", "red", 1400);
          this.flashNode("fa-mnode-quarantine", "red", 1200);
          this.spawnPacket("fa-mpath-qb", {
            layerEl: layer, color: "#EF4444", radius: 7, isAttack: true, duration: 360,
            onComplete: () => {
              this.flashNode("fa-mnode-qbucket", "red", 1400);
              this.showImpactAlert(558, 395, "ISOLADO EM QUARENTENA (FAILED)", "Zero IA gasta • Alerta enviado ao SNS", "#EF4444", alerts);
              this.spawnPacket("fa-mpath-secops", {
                layerEl: layer, color: "#EC4899", radius: 6.5, isAttack: true, badge: "SecOps", duration: 460,
                onComplete: () => this.flashNode("fa-mnode-sns", "red", 1200)
              });
            }
          });
        }
      });
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  window.fullArchController = new FullArchitectureController();
});
