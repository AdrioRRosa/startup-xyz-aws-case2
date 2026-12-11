// Gerenciador de Simulação Interativa, Modo Apresentação (Pitch Cliente) e Console de Logs

class SimulationController {
  constructor(diagramEngine, options = {}) {
    this.diagram = diagramEngine;
    this.options = options;

    this.isPlaying = false;
    this.currentStepIndex = 0;
    
    // Configurações de Apresentação
    this.viewMode = "simulator"; // "simulator" ou "presentation"
    this.pitchType = "manual"; // "manual" ou "auto"
    this.showBalloon = true;
    this.autoIntervalSeconds = 8;
    this.autoTimer = null;
    this.countdownRemaining = 8;

    this.selectedFile = {
      name: "contrato_prestacao_servicos.pdf",
      size: "1.45 MB",
      type: "application/pdf",
      status: "ready"
    };

    // Elementos DOM
    this.dom = {
      btnPlay: document.getElementById("btn-sim-play"),
      btnPause: document.getElementById("btn-sim-pause"),
      btnNext: document.getElementById("btn-sim-next"),
      btnReset: document.getElementById("btn-sim-reset"),
      speedSelect: document.getElementById("sim-speed-select"),
      stepCounter: document.getElementById("sim-step-counter"),
      stepTitle: document.getElementById("sim-step-title"),
      stepDesc: document.getElementById("sim-step-desc"),
      logsContainer: document.getElementById("cloudwatch-logs-terminal"),
      payloadViewer: document.getElementById("live-payload-viewer"),
      fileSelector: document.getElementById("sim-file-selector"),
      progressBar: document.getElementById("sim-progress-bar"),

      // Controles do Modo Apresentação
      btnModeSimulator: document.getElementById("btn-mode-simulator"),
      btnModePresentation: document.getElementById("btn-mode-presentation"),
      presentationOptionsBar: document.getElementById("presentation-options-bar"),
      btnPitchManual: document.getElementById("btn-pitch-manual"),
      btnPitchAuto: document.getElementById("btn-pitch-auto"),
      pitchAutoControls: document.getElementById("pitch-auto-controls"),
      pitchTimerInterval: document.getElementById("pitch-timer-interval"),
      pitchCountdownBadge: document.getElementById("pitch-countdown-badge"),
      chkToggleBalloon: document.getElementById("chk-toggle-balloon"),
      btnToggleFullscreen: document.getElementById("btn-toggle-fullscreen"),
      speakerNotesText: document.getElementById("speaker-notes-text"),
      diagramWrapper: document.getElementById("diagram-card-container")
    };

    this.init();
  }

  init() {
    this.bindControls();
    this.bindKeyboard();
    this.bindBalloonCallbacks();
    this.updateUI();
  }

  bindBalloonCallbacks() {
    this.diagram.options.onBalloonNext = () => this.nextStep();
    this.diagram.options.onBalloonPrev = () => this.prevStep();
    this.diagram.options.onBalloonIAM = () => {
      const flow = SIMULATION_FLOWS[this.diagram.currentMode];
      const step = flow.steps[this.currentStepIndex];
      if (step && this.options.onNodeClick) {
        this.options.onNodeClick(step.to || step.from);
      }
    };
  }

  bindControls() {
    if (this.dom.btnPlay) {
      this.dom.btnPlay.addEventListener("click", () => this.play());
    }
    if (this.dom.btnPause) {
      this.dom.btnPause.addEventListener("click", () => this.pause());
    }
    if (this.dom.btnNext) {
      this.dom.btnNext.addEventListener("click", () => this.nextStep());
    }
    if (this.dom.btnReset) {
      this.dom.btnReset.addEventListener("click", () => this.reset());
    }
    if (this.dom.speedSelect) {
      this.dom.speedSelect.addEventListener("change", (e) => {
        this.diagram.animationSpeed = parseFloat(e.target.value);
      });
    }
    if (this.dom.fileSelector) {
      this.dom.fileSelector.addEventListener("change", (e) => {
        this.changeFile(e.target.value);
      });
    }

    // Alternador de Modo: Simulador vs Apresentação
    if (this.dom.btnModeSimulator) {
      this.dom.btnModeSimulator.addEventListener("click", () => this.setViewMode("simulator"));
    }
    if (this.dom.btnModePresentation) {
      this.dom.btnModePresentation.addEventListener("click", () => this.setViewMode("presentation"));
    }

    // Modo Apresentação: Manual vs Automático
    if (this.dom.btnPitchManual) {
      this.dom.btnPitchManual.addEventListener("click", () => this.setPitchType("manual"));
    }
    if (this.dom.btnPitchAuto) {
      this.dom.btnPitchAuto.addEventListener("click", () => this.setPitchType("auto"));
    }
    if (this.dom.pitchTimerInterval) {
      this.dom.pitchTimerInterval.addEventListener("change", (e) => {
        this.autoIntervalSeconds = parseInt(e.target.value, 10);
        if (this.pitchType === "auto") {
          this.countdownRemaining = this.autoIntervalSeconds;
          this.updateCountdownBadge();
        }
      });
    }

    // Toggle de Balão PPT
    if (this.dom.chkToggleBalloon) {
      this.dom.chkToggleBalloon.addEventListener("change", (e) => {
        this.showBalloon = e.target.checked;
        const flow = SIMULATION_FLOWS[this.diagram.currentMode];
        const step = flow.steps[this.currentStepIndex];
        if (this.showBalloon && step) {
          this.diagram.showCalloutBalloon(step);
        } else {
          this.diagram.hideCalloutBalloon();
        }
      });
    }

    // Fullscreen
    if (this.dom.btnToggleFullscreen) {
      this.dom.btnToggleFullscreen.addEventListener("click", () => this.toggleFullscreen());
    }
  }

  bindKeyboard() {
    window.addEventListener("keydown", (e) => {
      // Ignora se estiver digitando em um input
      if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)) return;

      // Só opera atalhos da Aba 1 se os slides iniciais estiverem fechados e a Aba 1 estiver visível
      const introStage = document.getElementById("intro-slides-stage");
      if (introStage && !introStage.classList.contains("hidden")) return;

      const tabDiagram = document.getElementById("tab-diagram");
      if (tabDiagram && tabDiagram.classList.contains("hidden")) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        this.nextStep();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.prevStep();
      } else if (e.key === " " && !this.isPlaying) {
        e.preventDefault();
        if (this.pitchType === "auto") {
          this.play();
        } else {
          this.nextStep();
        }
      } else if (e.key === "Escape") {
        this.exitFullscreen();
      }
    });
  }

  setViewMode(mode) {
    this.viewMode = mode;
    if (this.dom.btnModeSimulator && this.dom.btnModePresentation) {
      if (mode === "simulator") {
        this.dom.btnModeSimulator.classList.add("bg-amber-500", "text-slate-950", "shadow");
        this.dom.btnModeSimulator.classList.remove("text-slate-400");
        this.dom.btnModePresentation.classList.remove("bg-amber-500", "text-slate-950", "shadow");
        this.dom.btnModePresentation.classList.add("text-slate-400");
        this.stopAutoTimer();
      } else {
        this.dom.btnModePresentation.classList.add("bg-amber-500", "text-slate-950", "shadow");
        this.dom.btnModePresentation.classList.remove("text-slate-400");
        this.dom.btnModeSimulator.classList.remove("bg-amber-500", "text-slate-950", "shadow");
        this.dom.btnModeSimulator.classList.add("text-slate-400");

        // No modo apresentação, exibe imediatamente o balão do passo atual
        const flow = SIMULATION_FLOWS[this.diagram.currentMode];
        const step = flow.steps[this.currentStepIndex];
        if (step && this.showBalloon) {
          this.diagram.showCalloutBalloon(step);
          this.updateSpeakerNotes(step);
        }

        if (this.pitchType === "auto") {
          this.startAutoTimer();
        }
      }
    }
  }

  setPitchType(type) {
    this.pitchType = type;
    if (this.dom.btnPitchManual && this.dom.btnPitchAuto) {
      if (type === "manual") {
        this.dom.btnPitchManual.classList.add("bg-blue-600", "text-white", "shadow");
        this.dom.btnPitchManual.classList.remove("text-slate-400");
        this.dom.btnPitchAuto.classList.remove("bg-blue-600", "text-white", "shadow");
        this.dom.btnPitchAuto.classList.add("text-slate-400");
        if (this.dom.pitchAutoControls) this.dom.pitchAutoControls.classList.add("hidden");
        this.stopAutoTimer();

        // No modo manual, força o balão a aparecer com foco
        const flow = SIMULATION_FLOWS[this.diagram.currentMode];
        const step = flow.steps[this.currentStepIndex];
        if (step && this.showBalloon) {
          this.diagram.showCalloutBalloon(step);
        }
      } else {
        this.dom.btnPitchAuto.classList.add("bg-blue-600", "text-white", "shadow");
        this.dom.btnPitchAuto.classList.remove("text-slate-400");
        this.dom.btnPitchManual.classList.remove("bg-blue-600", "text-white", "shadow");
        this.dom.btnPitchManual.classList.add("text-slate-400");
        if (this.dom.pitchAutoControls) this.dom.pitchAutoControls.classList.remove("hidden");
        this.startAutoTimer();
      }
    }
  }

  startAutoTimer() {
    this.stopAutoTimer();
    this.countdownRemaining = this.autoIntervalSeconds;
    this.updateCountdownBadge();

    this.autoTimer = setInterval(() => {
      this.countdownRemaining--;
      this.updateCountdownBadge();

      if (this.countdownRemaining <= 0) {
        this.countdownRemaining = this.autoIntervalSeconds;
        this.nextStep();
      }
    }, 1000);
  }

  stopAutoTimer() {
    if (this.autoTimer) {
      clearInterval(this.autoTimer);
      this.autoTimer = null;
    }
  }

  updateCountdownBadge() {
    if (this.dom.pitchCountdownBadge) {
      this.dom.pitchCountdownBadge.innerText = `Próximo em ${this.countdownRemaining}s...`;
    }
  }

  toggleFullscreen() {
    const el = this.dom.diagramWrapper;
    if (!el) return;

    if (!document.fullscreenElement) {
      if (el.requestFullscreen) {
        el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
      this.setViewMode("presentation");
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }

  exitFullscreen() {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen();
    }
  }

  changeFile(filePreset) {
    const presets = {
      pdf_normal: {
        name: "contrato_prestacao_servicos.pdf",
        size: "1.45 MB",
        type: "application/pdf",
        isMalware: false
      },
      image_ocr: {
        name: "relatorio_financeiro_scan.png",
        size: "4.8 MB",
        type: "image/png",
        isMalware: false
      },
      large_doc: {
        name: "base_juridica_treino_ia.pdf",
        size: "28.5 MB",
        type: "application/pdf",
        isMalware: false
      },
      malware_test: {
        name: "arquivo_suspeito.pdf.exe",
        size: "2.1 MB",
        type: "application/x-dosexec",
        isMalware: true
      }
    };

    this.selectedFile = presets[filePreset] || presets.pdf_normal;
    this.appendLog(`[Arquivo Selecionado] "${this.selectedFile.name}" (${this.selectedFile.size}) pronto para ingestão.`);
    this.reset();
  }

  play() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.updateUI();
    this.runStepLoop();
  }

  pause() {
    this.isPlaying = false;
    this.stopAutoTimer();
    this.updateUI();
  }

  reset() {
    this.pause();
    this.currentStepIndex = 0;
    this.diagram.resetPacket();
    this.diagram.hideCalloutBalloon();
    this.clearLogs();
    this.appendLog("[AWS CloudWatch] Sistema pronto. Aguardando disparo de upload.");
    this.updateUI();

    // Se estiver no modo apresentação, posiciona no primeiro slide
    if (this.viewMode === "presentation") {
      const flow = SIMULATION_FLOWS[this.diagram.currentMode];
      if (flow && flow.steps[0]) {
        this.executeStep(0);
      }
    }
  }

  runStepLoop() {
    if (!this.isPlaying) return;

    const flow = SIMULATION_FLOWS[this.diagram.currentMode];
    if (this.currentStepIndex >= flow.steps.length) {
      this.isPlaying = false;
      this.updateUI();
      this.appendLog("[SIMULAÇÃO CONCLUÍDA] Todos os passos do fluxo foram executados com sucesso.");
      return;
    }

    this.executeStep(this.currentStepIndex, () => {
      if (this.isPlaying) {
        this.currentStepIndex++;
        const delay = 800 / this.diagram.animationSpeed;
        setTimeout(() => this.runStepLoop(), delay);
      }
    });
  }

  nextStep() {
    const flow = SIMULATION_FLOWS[this.diagram.currentMode];
    if (this.currentStepIndex >= flow.steps.length - 1) {
      this.currentStepIndex = 0;
      this.diagram.resetPacket();
    } else {
      this.currentStepIndex++;
    }

    // Se estiver no auto timer, reseta a contagem
    if (this.pitchType === "auto") {
      this.countdownRemaining = this.autoIntervalSeconds;
      this.updateCountdownBadge();
    }

    this.executeStep(this.currentStepIndex);
  }

  prevStep() {
    this.stopAutoTimer();
    const flow = SIMULATION_FLOWS[this.diagram.currentMode];
    if (this.currentStepIndex > 0) {
      this.currentStepIndex--;
    } else {
      this.currentStepIndex = flow.steps.length - 1;
    }

    if (this.pitchType === "auto") {
      this.countdownRemaining = this.autoIntervalSeconds;
      this.updateCountdownBadge();
    }

    this.executeStep(this.currentStepIndex);
  }

  executeStep(stepIndex, onComplete) {
    const flow = SIMULATION_FLOWS[this.diagram.currentMode];
    const step = flow.steps[stepIndex];
    if (!step) return;

    this.currentStepIndex = stepIndex;
    this.updateStepInfo(step, stepIndex, flow.steps.length);

    // Registra logs do passo
    if (step.logs && step.logs.length) {
      step.logs.forEach(log => this.appendLog(log));
    }

    // Atualiza JSON Payload Viewer
    this.updatePayloadViewer(step.packetData);

    // Atualiza Balão PPT (se ativado)
    if (this.showBalloon && step.pptCallout) {
      this.diagram.showCalloutBalloon(step);
    } else {
      this.diagram.hideCalloutBalloon();
    }

    // Atualiza Notas do Apresentador
    this.updateSpeakerNotes(step);

    // Executa animação no SVG
    this.diagram.animateStep(stepIndex, () => {
      if (onComplete) onComplete();
    });
  }

  updateSpeakerNotes(step) {
    if (this.dom.speakerNotesText) {
      if (step && step.pptCallout && step.pptCallout.speakerNotes) {
        this.dom.speakerNotesText.innerText = step.pptCallout.speakerNotes;
      } else if (step) {
        this.dom.speakerNotesText.innerText = `🗣️ Destaque ao cliente: ${step.detail}`;
      }
    }
  }

  updateStepInfo(step, index, total) {
    if (this.dom.stepCounter) {
      this.dom.stepCounter.innerText = `Etapa ${index + 1} de ${total}`;
    }
    if (this.dom.stepTitle) {
      this.dom.stepTitle.innerText = step.title;
    }
    if (this.dom.stepDesc) {
      this.dom.stepDesc.innerText = step.detail;
    }
    if (this.dom.progressBar) {
      const pct = Math.round(((index + 1) / total) * 100);
      this.dom.progressBar.style.width = `${pct}%`;
    }
  }

  updatePayloadViewer(data) {
    if (this.dom.payloadViewer) {
      this.dom.payloadViewer.innerHTML = `<pre class="text-xs text-emerald-400 font-mono leading-relaxed whitespace-pre-wrap">${JSON.stringify(data, null, 2)}</pre>`;
    }
  }

  appendLog(message) {
    if (!this.dom.logsContainer) return;
    const time = new Date().toISOString().substring(11, 23);
    const line = document.createElement("div");
    line.className = "log-line text-xs font-mono py-0.5 leading-tight flex items-start space-x-2";
    
    let colorClass = "text-slate-300";
    if (message.includes("ERROR") || message.includes("Falha")) colorClass = "text-red-400";
    else if (message.includes("WAF") || message.includes("Security")) colorClass = "text-cyan-400";
    else if (message.includes("Cognito") || message.includes("IAM")) colorClass = "text-pink-400";
    else if (message.includes("Lambda") || message.includes("Step Functions")) colorClass = "text-amber-400";
    else if (message.includes("S3") || message.includes("concluído")) colorClass = "text-emerald-400";

    line.innerHTML = `<span class="text-slate-500 shrink-0">[${time}]</span> <span class="${colorClass}">${this.escapeHtml(message)}</span>`;
    this.dom.logsContainer.appendChild(line);
    this.dom.logsContainer.scrollTop = this.dom.logsContainer.scrollHeight;
  }

  clearLogs() {
    if (this.dom.logsContainer) {
      this.dom.logsContainer.innerHTML = "";
    }
  }

  updateUI() {
    if (this.dom.btnPlay) {
      this.dom.btnPlay.disabled = this.isPlaying;
      if (this.isPlaying) {
        this.dom.btnPlay.classList.add("opacity-50", "cursor-not-allowed");
      } else {
        this.dom.btnPlay.classList.remove("opacity-50", "cursor-not-allowed");
      }
    }
    if (this.dom.btnPause) {
      this.dom.btnPause.disabled = !this.isPlaying;
      if (!this.isPlaying) {
        this.dom.btnPause.classList.add("opacity-50", "cursor-not-allowed");
      } else {
        this.dom.btnPause.classList.remove("opacity-50", "cursor-not-allowed");
      }
    }
  }

  escapeHtml(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }
}
