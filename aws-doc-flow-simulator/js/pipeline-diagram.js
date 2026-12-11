// Controlador Interativo do Diagrama de Pipeline de IA & Orquestração (AWS Step Functions)
// Gerencia a simulação passo a passo, animação de pacotes e inspeção de dados em tempo real.

class PipelineDiagramController {
  constructor() {
    this.currentStep = 0;
    this.isRunning = false;
    this.scenario = "success"; // 'success' ou 'quarantine'
    this.timer = null;

    this.stepsData = {
      s3: {
        id: "s3",
        name: "Amazon S3 — Ingestão de Origem",
        service: "Amazon Simple Storage Service (S3)",
        arn: "arn:aws:s3:::docs-ia/usuario-123/contrato-locacao.pdf",
        status: "UPLOAD_CONCLUIDO",
        type: "Gatilho de Origem",
        inputJson: {
          bucket: "docs-ia",
          key: "usuario-123/contrato-locacao.pdf",
          sizeBytes: 2450800,
          contentType: "application/pdf",
          sseKmsKeyId: "arn:aws:kms:us-east-1:123456789012:key/cmk-docs-ia"
        },
        outputJson: {
          eventSource: "aws.s3",
          eventName: "ObjectCreated:Put",
          objectKey: "usuario-123/contrato-locacao.pdf"
        },
        description: "Upload direto concluído pelo cliente via Presigned URL temporária. O S3 emite o evento s3:ObjectCreated para o barramento de eventos de forma 100% desacoplada."
      },
      eventbridge: {
        id: "eventbridge",
        name: "Amazon EventBridge — Barramento de Eventos",
        service: "Amazon EventBridge (Default EventBus)",
        arn: "arn:aws:events:us-east-1:123456789012:rule/RouteDocUploadToStepFunctions",
        status: "EVENTO_ROTEADO",
        type: "Roteador Pub/Sub Desacoplado",
        inputJson: {
          "detail-type": "Object Created",
          source: "aws.s3",
          time: new Date().toISOString()
        },
        outputJson: {
          action: "StartExecution",
          stateMachineArn: "arn:aws:states:us-east-1:123456789012:stateMachine:ValidateAndProcessDoc",
          executionName: `exec-${Date.now().toString(36)}`
        },
        description: "Regra declarativa do EventBridge avalia o evento s3:ObjectCreated, filtra pelo prefixo docs-ia e inicia a execução da State Machine no Step Functions sem servidores ociosos."
      },
      antivirus: {
        id: "antivirus",
        name: "1. Lambda Antivírus (Sanitização)",
        service: "AWS Lambda (ClamAV / GuardDuty Malware Protection)",
        arn: "arn:aws:lambda:us-east-1:123456789012:function:AntivirusScanFunction",
        status: "ANALISE_CONCLUIDA",
        type: "Task State (Lambda)",
        inputJson: {
          documentLocation: "s3://docs-ia/usuario-123/contrato-locacao.pdf",
          magicBytesExpected: "%PDF-1.7"
        },
        outputJson: {
          sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
          detectedMimeType: "application/pdf",
          malwareDetected: false,
          securityStatus: "CLEAN_APPROVED"
        },
        description: "Inspeciona os Magic Bytes do arquivo binário e executa varredura de assinatura de vírus. Se o arquivo estiver limpo, segue para o Textract; se infectado, aciona a rota Catch para Quarentena."
      },
      quarantine: {
        id: "quarantine",
        name: "QuarantineDocument (Isolamento)",
        service: "AWS Lambda + S3 Bucket docs-quarantine",
        arn: "arn:aws:lambda:us-east-1:123456789012:function:MoveToQuarantine",
        status: "BLOQUEADO_QUARENTENA",
        type: "Catch Handler (Falha / Isolamento)",
        inputJson: {
          errorType: "VirusDetectedError",
          threatFound: "Win32.Trojan.Generic",
          targetObject: "usuario-123/malware-infectado.pdf"
        },
        outputJson: {
          action: "MOVED_TO_QUARANTINE_BUCKET",
          alertSentToSecOps: true,
          executionResult: "FAILED_QUARANTINED"
        },
        description: "O documento foi identificado como malicioso. O Step Functions captura a exceção, remove o arquivo do bucket principal, isola-o no bucket de Quarentena e dispara alarme para o time de SecOps."
      },
      fail: {
        id: "fail",
        name: "Execution Failed (Bloqueio Definitivo)",
        service: "AWS Step Functions (Terminal State: Fail)",
        arn: "arn:aws:states:us-east-1:123456789012:execution:ValidateAndProcessDoc:failed",
        status: "FALHA_QUARENTENA_403",
        type: "Terminal State (Fail)",
        inputJson: {
          cause: "Documento rejeitado na política de segurança L7",
          threatLevel: "CRITICAL"
        },
        outputJson: {
          executionStatus: "FAILED",
          quarantineLocation: "s3://docs-quarantine/threats/usuario-123/",
          secOpsTicket: "SEC-9082"
        },
        description: "Execução encerrada em falha controlada. O documento infectado foi neutralizado e isolado sem afetar nenhum outro componente do sistema."
      },
      textract: {
        id: "textract",
        name: "2. Amazon Textract (OCR Inteligente)",
        service: "Amazon Textract (OCR & Extração de Dados)",
        arn: "arn:aws:states:::textract:startDocumentTextDetection.sync",
        status: "OCR_EXTRAIDO",
        type: "Task State (Serviço Gerenciado de IA)",
        inputJson: {
          DocumentLocation: { S3Bucket: "docs-ia", S3ObjectName: "usuario-123/contrato-locacao.pdf" },
          FeatureTypes: ["TABLES", "FORMS", "LAYOUT"]
        },
        outputJson: {
          totalPages: 4,
          confidenceScore: 99.4,
          tablesFound: 2,
          formFieldsCount: 18,
          extractedSummary: "CONTRATO DE LOCAÇÃO COMERCIAL - LOCADOR: EMPRESA XYZ..."
        },
        description: "Extração estruturada de conteúdo. Identifica parágrafos, tabelas financeiras e campos de formulário preservando a hierarquia semântica para indexação de IA."
      },
      bedrock: {
        id: "bedrock",
        name: "3. Amazon Bedrock (Titan Embeddings V2)",
        service: "Amazon Bedrock (IA Generativa Fundacional)",
        arn: "arn:aws:states:::bedrock:invokeModel",
        status: "VETORES_GERADOS",
        type: "Task State (IA Generativa Fundacional)",
        inputJson: {
          modelId: "amazon.titan-embed-text-v1",
          dimensions: 1536,
          inputTextLength: 3840
        },
        outputJson: {
          embeddingDimensions: 1536,
          vectorSample: [0.0241, -0.0912, 0.1553, -0.0034, 0.0821, "..."],
          tokensConsumed: 1280,
          ragReady: true
        },
        description: "Transforma os blocos de texto extraídos pelo Textract em vetores matemáticos densos de 1536 dimensões. Permite busca por similaridade de cosseno em arquiteturas RAG."
      },
      dynamodb: {
        id: "dynamodb",
        name: "4. Amazon DynamoDB (Auditoria & Metadados)",
        service: "Amazon DynamoDB (Tabela DocumentosAudit)",
        arn: "arn:aws:states:::dynamodb:putItem",
        status: "CATALOGADO_COM_SUCESSO",
        type: "Task State (Banco NoSQL Serverless)",
        inputJson: {
          TableName: "DocumentosAudit",
          Item: {
            documentId: "doc_8f92a7b1c",
            userId: "usuario-123",
            status: "APROVADO_PARA_IA",
            sha256: "e3b0c44298fc...",
            ttlTimestamp: Math.floor(Date.now() / 1000) + (90 * 86400)
          }
        },
        outputJson: {
          consumedCapacity: 1.0,
          writeStatus: "SUCCESS_200",
          pitrActive: true
        },
        description: "Grava o registro auditável no DynamoDB com Point-in-Time Recovery (PITR). O hash SHA-256 garante a imutabilidade do documento e o TTL expira metadados efêmeros automaticamente."
      },
      sns: {
        id: "sns",
        name: "5. Amazon SNS (Notificação Push)",
        service: "Amazon Simple Notification Service (SNS)",
        arn: "arn:aws:states:::sns:publish",
        status: "CLIENTE_NOTIFICADO",
        type: "Task State (Mensageria / Push)",
        inputJson: {
          TopicArn: "arn:aws:sns:us-east-1:123456789012:DocumentoProcessadoComSucesso",
          MessageStructure: "json"
        },
        outputJson: {
          messageId: `msg-${Date.now().toString(36)}`,
          subscribersDelivered: 2,
          deliveryLatencyMs: 42
        },
        description: "Publica uma notificação imediata para webhooks, filas SQS e websockets conectados. A interface web do usuário atualiza em tempo real sem polling."
      },
      end: {
        id: "end",
        name: "Execution Succeeded (Sucesso)",
        service: "AWS Step Functions (Fim da Execução)",
        arn: "arn:aws:states:us-east-1:123456789012:execution:ValidateAndProcessDoc:succeeded",
        status: "SUCESSO_TOTAL_200",
        type: "Terminal State (Succeed)",
        inputJson: {
          executionTimeMs: 1420,
          totalCostEstimatedUSD: 0.0016,
          status: "SUCCEEDED"
        },
        outputJson: {
          result: "DOCUMENT_READY_FOR_AI_QUERY",
          complianceAudit: "PASSED_WELL_ARCHITECTED"
        },
        description: "Pipeline finalizada com sucesso. O documento está 100% catalogado, protegido por criptografia KMS e pronto para consultas semânticas por agentes de IA."
      }
    };
  }

  init() {
    this.bindDomEvents();
    this.selectNode("antivirus"); // Seleção inicial
  }

  bindDomEvents() {
    const btnPlay = document.getElementById("btn-run-pipeline-sim");
    const btnReset = document.getElementById("btn-reset-pipeline-sim");
    const scenarioSelect = document.getElementById("select-pipeline-scenario");

    if (btnPlay) {
      btnPlay.addEventListener("click", () => {
        if (this.isRunning) {
          this.pauseSimulation();
        } else {
          this.startSimulation();
        }
      });
    }

    if (btnReset) {
      btnReset.addEventListener("click", () => {
        this.resetSimulation();
      });
    }

    if (scenarioSelect) {
      scenarioSelect.addEventListener("change", (e) => {
        this.scenario = e.target.value;
        this.resetSimulation();
      });
    }

    // Clique interativo em qualquer nó do SVG da pipeline
    const interactiveNodes = document.querySelectorAll(".sf-interactive-node");
    interactiveNodes.forEach(node => {
      node.addEventListener("click", () => {
        const stepId = node.getAttribute("data-step-id");
        if (stepId) {
          this.selectNode(stepId);
        }
      });
    });
  }

  selectNode(stepId) {
    const data = this.stepsData[stepId];
    if (!data) return;

    // Atualiza destaque visual dos nós
    document.querySelectorAll(".sf-interactive-node").forEach(node => {
      const isTarget = node.getAttribute("data-step-id") === stepId;
      const rect = node.querySelector("rect");
      const circle = node.querySelector("circle");

      if (rect) {
        if (isTarget) {
          rect.setAttribute("stroke-width", "3");
          rect.style.filter = "drop-shadow(0 0 12px rgba(56, 189, 248, 0.9))";
        } else {
          rect.setAttribute("stroke-width", rect.getAttribute("data-orig-stroke-width") || "1.8");
          rect.style.filter = "none";
        }
      }

      if (circle && (stepId === "end" || stepId === "fail")) {
        if (isTarget) {
          circle.setAttribute("stroke-width", "4");
          circle.style.filter = "drop-shadow(0 0 16px rgba(16, 185, 129, 0.9))";
        } else {
          circle.setAttribute("stroke-width", "2.5");
          circle.style.filter = "none";
        }
      }
    });

    // Atualiza painel do Inspector da Pipeline
    const elTitle = document.getElementById("sf-inspector-title");
    const elBadge = document.getElementById("sf-inspector-badge");
    const elService = document.getElementById("sf-inspector-service");
    const elArn = document.getElementById("sf-inspector-arn");
    const elDesc = document.getElementById("sf-inspector-desc");
    const elInput = document.getElementById("sf-inspector-input");
    const elOutput = document.getElementById("sf-inspector-output");

    if (elTitle) elTitle.innerText = data.name;
    if (elBadge) {
      elBadge.innerText = data.type;
      if (stepId === "quarantine" || stepId === "fail") {
        elBadge.className = "px-2.5 py-0.5 rounded text-[11px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/40";
      } else if (stepId === "end") {
        elBadge.className = "px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40";
      } else {
        elBadge.className = "px-2.5 py-0.5 rounded text-[11px] font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/40";
      }
    }
    if (elService) elService.innerText = data.service;
    if (elArn) elArn.innerText = data.arn;
    if (elDesc) elDesc.innerText = data.description;
    if (elInput) elInput.innerText = JSON.stringify(data.inputJson, null, 2);
    if (elOutput) elOutput.innerText = JSON.stringify(data.outputJson, null, 2);
  }

  startSimulation() {
    this.isRunning = true;
    const btnPlay = document.getElementById("btn-run-pipeline-sim");
    if (btnPlay) {
      btnPlay.innerHTML = `<span>⏸ Pausar</span>`;
      btnPlay.classList.add("bg-amber-600");
    }

    const sequence = this.scenario === "quarantine"
      ? ["s3", "eventbridge", "antivirus", "quarantine", "fail"]
      : ["s3", "eventbridge", "antivirus", "textract", "bedrock", "dynamodb", "sns", "end"];

    const runNextStep = () => {
      if (!this.isRunning) return;

      if (this.currentStep < sequence.length) {
        const stepId = sequence[this.currentStep];
        this.selectNode(stepId);
        this.animateStepVisual(stepId);
        this.updateStatusBadge(stepId, this.currentStep + 1, sequence.length);

        this.currentStep++;
        this.timer = setTimeout(runNextStep, 1500);
      } else {
        this.completeSimulation();
      }
    };

    runNextStep();
  }

  pauseSimulation() {
    this.isRunning = false;
    if (this.timer) clearTimeout(this.timer);
    const btnPlay = document.getElementById("btn-run-pipeline-sim");
    if (btnPlay) {
      btnPlay.innerHTML = `<span>▶ Continuar Simulação</span>`;
      btnPlay.classList.remove("bg-amber-600");
    }
  }

  resetSimulation() {
    this.isRunning = false;
    if (this.timer) clearTimeout(this.timer);
    this.currentStep = 0;

    const btnPlay = document.getElementById("btn-run-pipeline-sim");
    if (btnPlay) {
      btnPlay.innerHTML = `<span>▶ Simular Execução da Pipeline</span>`;
      btnPlay.classList.remove("bg-amber-600");
    }

    const statusBadge = document.getElementById("sf-pipeline-status-badge");
    if (statusBadge) {
      statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-slate-400"></span> Pronto para Execução`;
      statusBadge.className = "px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-2";
    }

    // Limpa destaque de nós
    document.querySelectorAll(".sf-interactive-node").forEach(node => {
      const rect = node.querySelector("rect");
      const circle = node.querySelector("circle");
      if (rect) {
        rect.style.filter = "none";
        rect.setAttribute("stroke-width", rect.getAttribute("data-orig-stroke-width") || "1.8");
      }
      if (circle) {
        circle.style.filter = "none";
        circle.setAttribute("stroke-width", "2.5");
      }
    });

    this.selectNode("antivirus");
  }

  updateStatusBadge(stepId, current, total) {
    const statusBadge = document.getElementById("sf-pipeline-status-badge");
    if (!statusBadge) return;

    if (stepId === "quarantine" || stepId === "fail") {
      statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span> ⚠️ VÍRUS DETECTADO: Arquivo Isolado em Quarentena`;
      statusBadge.className = "px-3 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-400 border border-rose-500/50 flex items-center gap-2 animate-pulse";
    } else if (stepId === "end") {
      statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span> ✓ Execução Concluída com Sucesso (100% OK)`;
      statusBadge.className = "px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 flex items-center gap-2";
    } else {
      const stepName = this.stepsData[stepId]?.name || stepId;
      statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span> Executando Etapa ${current}/${total}: ${stepName}`;
      statusBadge.className = "px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-2";
    }
  }

  animateStepVisual(stepId) {
    const node = document.querySelector(`.sf-interactive-node[data-step-id="${stepId}"]`);
    if (node) {
      node.classList.add("sf-node-active");
      setTimeout(() => {
        node.classList.remove("sf-node-active");
      }, 1200);
    }
  }

  completeSimulation() {
    this.isRunning = false;
    const btnPlay = document.getElementById("btn-run-pipeline-sim");
    if (btnPlay) {
      btnPlay.innerHTML = `<span>↻ Executar Novamente</span>`;
      btnPlay.classList.remove("bg-amber-600");
    }
  }
}

// Inicializa quando o DOM estiver pronto
document.addEventListener("DOMContentLoaded", () => {
  window.pipelineDiagram = new PipelineDiagramController();
  window.pipelineDiagram.init();
});
