// Engine de Renderização de Diagramas SVG Interativos e Animação de Dados
// Versão Widescreen Ultra-Espaçada (1600x1020) com Posicionamento Inteligente e Balão PPT Draggable

class DiagramEngine {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.options = Object.assign({
      onNodeClick: null,
      onStepChange: null,
      onBalloonNext: null,
      onBalloonPrev: null,
      onBalloonIAM: null
    }, options);

    this.currentMode = "case2_image"; // "case2_image" ou "enterprise_orchestration"
    this.activeStep = 0;
    this.isAnimating = false;
    this.animationSpeed = 1; // 0.5x, 1x, 2x
    this.userDraggedBalloon = false;
    this.balloonMinimized = false;

    this.init();
  }

  init() {
    this.render();
    window.addEventListener("resize", () => this.handleResize());
  }

  setMode(mode) {
    if (this.currentMode === mode) return;
    this.currentMode = mode;
    this.activeStep = 0;
    this.userDraggedBalloon = false;
    this.render();
  }

  render() {
    if (this.currentMode === "case2_image") {
      this.renderCase2ImageDiagram();
    } else {
      this.renderEnterpriseDiagram();
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  // 1. DIAGRAMA CASO 2: GESTÃO DE DOCUMENTOS PARA IA (UPLOAD DIRETO S3 + LIFECYCLE)
  // ════════════════════════════════════════════════════════════════════════
  renderCase2ImageDiagram() {
    this.container.innerHTML = `
      <div class="diagram-wrapper relative w-full overflow-hidden select-none">
        <svg id="aws-svg-canvas" viewBox="0 0 1600 1020" class="w-full h-auto drop-shadow-2xl font-sans" preserveAspectRatio="xMidYMid meet">
          <defs>
            <!-- Gradientes de Fundo -->
            <linearGradient id="cloudBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#0F172A" stop-opacity="0.96" />
              <stop offset="100%" stop-color="#020617" stop-opacity="0.99" />
            </linearGradient>

            <linearGradient id="s3BoxGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#064E3B" stop-opacity="0.22" />
              <stop offset="100%" stop-color="#022C22" stop-opacity="0.38" />
            </linearGradient>

            <linearGradient id="prefixBoxGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#1E293B" stop-opacity="0.95" />
              <stop offset="100%" stop-color="#0F172A" stop-opacity="0.95" />
            </linearGradient>

            <!-- Marcadores de Seta -->
            <marker id="arrow-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#10B981" />
            </marker>
            <marker id="arrow-orange" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#F97316" />
            </marker>
            <marker id="arrow-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#06B6D4" />
            </marker>
            <marker id="arrow-purple" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#A855F7" />
            </marker>

            <!-- Filtros de Brilho Neon (Glow) -->
            <filter id="glow-packet" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="5" result="blur1" />
              <feGaussianBlur stdDeviation="10" result="blur2" />
              <feMerge>
                <feMergeNode in="blur2" />
                <feMergeNode in="blur1" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="nodeShadow" x="-10%" y="-10%" width="120%" height="130%">
              <feDropShadow dx="0" dy="5" stdDeviation="8" flood-color="#000000" flood-opacity="0.55"/>
            </filter>
          </defs>

          <!-- 1. BORDA EXTERNA: AWS Cloud -->
          <rect x="200" y="35" width="1375" height="640" rx="16" fill="url(#cloudBgGrad)" stroke="#334155" stroke-width="2" />
          
          <!-- Cabeçalho AWS Cloud -->
          <g transform="translate(215, 48)">
            <rect x="0" y="0" width="130" height="30" rx="6" fill="#1E293B" stroke="#334155" stroke-width="1" />
            <path d="M 12 20 L 17 8 L 22 20 M 13.5 16 L 20.5 16" stroke="#FF9900" stroke-width="2.5" fill="none" stroke-linecap="round"/>
            <text x="32" y="20" fill="#F8FAFC" font-size="13.5" font-weight="700">AWS Cloud</text>
          </g>

          <!-- 2. BORDA INTERNA: Região us-east-1 -->
          <rect x="225" y="90" width="1335" height="565" rx="12" fill="none" stroke="#0891B2" stroke-width="1.6" stroke-dasharray="8 5" opacity="0.75" />
          <g transform="translate(240, 102)">
            <rect x="0" y="0" width="220" height="28" rx="6" fill="#0891B2" fill-opacity="0.18" stroke="#0891B2" stroke-width="1" />
            <path d="M 10 20 L 10 8 L 20 14 L 10 18" fill="#06B6D4" />
            <text x="28" y="19" fill="#E2E8F0" font-size="12" font-weight="600">Região: us-east-1 (exemplo)</text>
          </g>

          <!-- 3. CLIENTE (Fora da AWS Cloud) -->
          <g id="node-client" class="interactive-node cursor-pointer" transform="translate(25, 270)" data-service="client">
            <rect x="0" y="0" width="145" height="180" rx="14" fill="#1E293B" stroke="#3B82F6" stroke-width="2.5" filter="url(#nodeShadow)" />
            <circle cx="72" cy="52" r="26" fill="#3B82F6" fill-opacity="0.15" stroke="#3B82F6" stroke-width="2" />
            <circle cx="72" cy="45" r="10" fill="#60A5FA" />
            <path d="M 56 64 Q 72 56 88 64" fill="none" stroke="#60A5FA" stroke-width="3" stroke-linecap="round" />
            <text x="72" y="102" text-anchor="middle" fill="#F8FAFC" font-size="16" font-weight="700">Cliente</text>
            <text x="72" y="122" text-anchor="middle" fill="#94A3B8" font-size="12">(app / browser)</text>
            <rect x="15" y="138" width="115" height="26" rx="6" fill="#3B82F6" fill-opacity="0.15" />
            <text x="72" y="155" text-anchor="middle" fill="#60A5FA" font-size="11" font-weight="600">Ver Detalhes</text>
          </g>

          <!-- 4. AMAZON API GATEWAY -->
          <g id="node-apigateway" class="interactive-node cursor-pointer" transform="translate(320, 270)" data-service="apigateway">
            <rect x="0" y="0" width="165" height="180" rx="12" fill="#1E293B" stroke="#D946EF" stroke-width="2.5" filter="url(#nodeShadow)" />
            <rect x="52" y="20" width="60" height="52" rx="8" fill="#D946EF" />
            <text x="82" y="54" text-anchor="middle" fill="#FFFFFF" font-size="24" font-weight="800">&lt;/&gt;</text>
            <text x="82" y="96" text-anchor="middle" fill="#F8FAFC" font-size="13.5" font-weight="700">Amazon API Gateway</text>
            <text x="82" y="118" text-anchor="middle" fill="#CBD5E1" font-size="11">Porta de entrada</text>
            <text x="82" y="136" text-anchor="middle" fill="#94A3B8" font-size="10.5">autentica • valida token</text>
            <rect x="20" y="148" width="125" height="20" rx="4" fill="#D946EF" fill-opacity="0.12" />
            <text x="82" y="162" text-anchor="middle" fill="#F472B6" font-size="10" font-weight="600">REST API Gateway</text>
          </g>

          <!-- 5. AMAZON COGNITO -->
          <g id="node-cognito" class="interactive-node cursor-pointer" transform="translate(315, 500)" data-service="cognito">
            <rect x="0" y="0" width="175" height="125" rx="12" fill="#1E293B" stroke="#EC4899" stroke-width="2" filter="url(#nodeShadow)" />
            <rect x="62" y="14" width="50" height="42" rx="6" fill="#EC4899" />
            <circle cx="87" cy="30" r="8" fill="#FFFFFF" />
            <path d="M 74 46 C 74 40 100 40 100 46" fill="#FFFFFF" />
            <circle cx="102" cy="44" r="5" fill="#10B981" />
            <text x="87" y="78" text-anchor="middle" fill="#F8FAFC" font-size="13" font-weight="700">Amazon Cognito</text>
            <text x="87" y="96" text-anchor="middle" fill="#CBD5E1" font-size="11">(Authorizer / JWT)</text>
            <text x="87" y="112" text-anchor="middle" fill="#94A3B8" font-size="10">identifica o usuário</text>
          </g>

          <!-- Seta API Gateway <-> Cognito -->
          <path id="path-step-cognito" d="M 402 450 L 402 500" fill="none" stroke="#EC4899" stroke-width="2.5" stroke-dasharray="5 3" marker-end="url(#arrow-purple)" />

          <!-- 6. AWS LAMBDA -->
          <g id="node-lambda" class="interactive-node cursor-pointer" transform="translate(640, 270)" data-service="lambda">
            <rect x="0" y="0" width="180" height="180" rx="12" fill="#1E293B" stroke="#F59E0B" stroke-width="2.5" filter="url(#nodeShadow)" />
            <rect x="60" y="20" width="60" height="52" rx="8" fill="#F59E0B" />
            <path d="M 78 30 L 90 62 M 100 30 L 88 62 M 69 62 L 79 62 M 93 62 L 103 62" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" />
            <text x="90" y="96" text-anchor="middle" fill="#F8FAFC" font-size="15" font-weight="700">AWS Lambda</text>
            <text x="90" y="116" text-anchor="middle" fill="#CBD5E1" font-size="11">valida o usuário</text>
            <text x="90" y="134" text-anchor="middle" fill="#CBD5E1" font-size="10.5">monta prefixo usuario-{id}/</text>
            <text x="90" y="152" text-anchor="middle" fill="#94A3B8" font-size="10.5">gera URL assinada</text>
          </g>

          <!-- 7. IAM ROLE DA LAMBDA -->
          <g id="node-iam_lambda" class="interactive-node cursor-pointer" transform="translate(600, 500)" data-service="iam_lambda">
            <rect x="0" y="0" width="195" height="125" rx="12" fill="#1E293B" stroke="#EF4444" stroke-width="2" filter="url(#nodeShadow)" />
            <rect x="76" y="12" width="44" height="36" rx="6" fill="#EF4444" />
            <path d="M 86 32 L 98 16 L 110 32 Z" fill="#FFFFFF" />
            <text x="97" y="72" text-anchor="middle" fill="#F8FAFC" font-size="12.5" font-weight="700">IAM Role da Lambda</text>
            <text x="97" y="90" text-anchor="middle" fill="#EF4444" font-size="11" font-weight="600">menor privilégio:</text>
            <text x="97" y="106" text-anchor="middle" fill="#CBD5E1" font-size="10">s3:PutObject / s3:GetObject</text>
          </g>

          <!-- 8. CLOUDWATCH (Logs e Métricas) -->
          <g id="node-cloudwatch" class="interactive-node cursor-pointer" transform="translate(815, 500)" data-service="cloudwatch">
            <rect x="0" y="0" width="150" height="125" rx="12" fill="#1E293B" stroke="#EC4899" stroke-width="2" filter="url(#nodeShadow)" />
            <rect x="52" y="14" width="46" height="38" rx="6" fill="#EC4899" />
            <circle cx="75" cy="33" r="9" fill="none" stroke="#FFFFFF" stroke-width="2.2" />
            <line x1="82" y1="40" x2="90" y2="48" stroke="#FFFFFF" stroke-width="2.2" />
            <text x="75" y="74" text-anchor="middle" fill="#F8FAFC" font-size="13" font-weight="700">CloudWatch</text>
            <text x="75" y="92" text-anchor="middle" fill="#CBD5E1" font-size="11">logs e métricas</text>
            <text x="75" y="108" text-anchor="middle" fill="#94A3B8" font-size="10">retenção configurada</text>
          </g>

          <!-- Setas de suporte: Lambda -> IAM Role, Lambda -> CloudWatch -->
          <path id="path-step-iam" d="M 697 450 L 697 500" fill="none" stroke="#EF4444" stroke-width="2.5" stroke-dasharray="4 3" marker-end="url(#arrow-orange)" />
          <path id="path-step-cloudwatch" d="M 760 450 L 760 475 L 890 475 L 890 500" fill="none" stroke="#EC4899" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#arrow-purple)" />
          <text x="820" y="470" fill="#EC4899" font-size="11" font-weight="600">logs</text>

          <!-- 9. CONTAINER S3 BUCKET (docs-ia) -->
          <g transform="translate(1000, 130)">
            <rect x="0" y="0" width="530" height="505" rx="14" fill="url(#s3BoxGrad)" stroke="#10B981" stroke-width="2" />
            
            <!-- Header do Bucket S3 -->
            <text x="24" y="32" fill="#E2E8F0" font-size="15.5" font-weight="700">Amazon S3 — bucket <tspan fill="#34D399" font-weight="800">docs-ia</tspan></text>
            <text x="24" y="54" fill="#94A3B8" font-size="11.5">Block Public Access: <tspan fill="#34D399" font-weight="700">ON</tspan> • Criptografia <tspan fill="#38BDF8">SSE-KMS</tspan> • Versionamento Ativo</text>

            <!-- S3 Standard -->
            <g id="node-s3_standard" class="interactive-node cursor-pointer" transform="translate(35, 75)" data-service="s3_standard">
              <rect x="0" y="0" width="160" height="155" rx="12" fill="#1E293B" stroke="#22C55E" stroke-width="2.5" filter="url(#nodeShadow)" />
              <rect x="50" y="16" width="60" height="52" rx="8" fill="#22C55E" />
              <path d="M 62 26 L 98 26 L 94 56 L 66 56 Z" fill="#FFFFFF" />
              <text x="80" y="92" text-anchor="middle" fill="#F8FAFC" font-size="14" font-weight="700">S3 Standard</text>
              <text x="80" y="112" text-anchor="middle" fill="#A7F3D0" font-size="11">dia 0 a 12 meses</text>
              <text x="80" y="130" text-anchor="middle" fill="#94A3B8" font-size="10.5">acesso rápido</text>
            </g>

            <!-- Lifecycle Rule Transição -->
            <g transform="translate(205, 120)">
              <line x1="0" y1="28" x2="115" y2="28" stroke="#94A3B8" stroke-width="2.2" stroke-dasharray="6 4" marker-end="url(#arrow-cyan)" />
              <text x="58" y="16" text-anchor="middle" fill="#F8FAFC" font-size="11.5" font-weight="700">Lifecycle Rule</text>
              <text x="58" y="50" text-anchor="middle" fill="#38BDF8" font-size="10">transição automática</text>
              <text x="58" y="64" text-anchor="middle" fill="#38BDF8" font-size="10">após 365 dias</text>
            </g>

            <!-- S3 Glacier Deep Archive -->
            <g id="node-s3_glacier" class="interactive-node cursor-pointer" transform="translate(330, 75)" data-service="s3_glacier">
              <rect x="0" y="0" width="165" height="155" rx="12" fill="#1E293B" stroke="#0284C7" stroke-width="2.5" filter="url(#nodeShadow)" />
              <rect x="52" y="16" width="60" height="52" rx="8" fill="#0284C7" />
              <path d="M 64 26 L 100 26 L 96 56 L 68 56 Z" fill="#FFFFFF" />
              <circle cx="82" cy="41" r="8" fill="#38BDF8" />
              <text x="82" y="90" text-anchor="middle" fill="#F8FAFC" font-size="13" font-weight="700">S3 Glacier Deep</text>
              <text x="82" y="106" text-anchor="middle" fill="#F8FAFC" font-size="13" font-weight="700">Archive</text>
              <text x="82" y="126" text-anchor="middle" fill="#38BDF8" font-size="10">custo baixo • nunca deletar</text>
              <text x="82" y="142" text-anchor="middle" fill="#94A3B8" font-size="9.5">base para treino de IA</text>
            </g>

            <!-- Organização por Prefixo (Isolamento) -->
            <g transform="translate(30, 260)">
              <rect x="0" y="0" width="470" height="215" rx="10" fill="url(#prefixBoxGrad)" stroke="#475569" stroke-width="1.2" />
              <text x="24" y="32" fill="#F8FAFC" font-size="13.5" font-weight="700">Organização por prefixo (isolamento)</text>
              
              <g transform="translate(24, 56)">
                <path d="M 0 5 L 6 0 L 14 0 L 20 5 L 26 5 L 26 18 L 0 18 Z" fill="#F59E0B" />
                <text x="36" y="16" fill="#FBBF24" font-size="13" font-family="monospace">usuario-123/doc.pdf</text>
              </g>
              <g transform="translate(24, 92)">
                <path d="M 0 5 L 6 0 L 14 0 L 20 5 L 26 5 L 26 18 L 0 18 Z" fill="#F59E0B" />
                <text x="36" y="16" fill="#FBBF24" font-size="13" font-family="monospace">usuario-456/contrato.pdf</text>
              </g>
              <g transform="translate(24, 128)">
                <path d="M 0 5 L 6 0 L 14 0 L 20 5 L 26 5 L 26 18 L 0 18 Z" fill="#F59E0B" />
                <text x="36" y="16" fill="#FBBF24" font-size="13" font-family="monospace">usuario-789/...</text>
              </g>
              <line x1="24" y1="162" x2="445" y2="162" stroke="#334155" stroke-width="1.2" />
              <text x="24" y="188" fill="#E2E8F0" font-size="12" font-style="italic">A URL assinada só vale para a chave do próprio usuário</text>
            </g>
          </g>

          <!-- ═══════════════════════════════════════════════════ -->
          <!-- 10. LINHAS DE FLUXO NUMERADAS (1 a 5)              -->
          <!-- ═══════════════════════════════════════════════════ -->

          <!-- Caminho 1: Cliente -> API Gateway -->
          <path id="path-step-1" d="M 170 360 L 320 360" fill="none" stroke="#10B981" stroke-width="2.8" marker-end="url(#arrow-green)" />
          <g transform="translate(185, 330)">
            <rect x="0" y="0" width="105" height="24" rx="5" fill="#065F46" opacity="0.95"/>
            <text x="10" y="17" fill="#A7F3D0" font-size="11" font-weight="700">1 POST /docs</text>
          </g>
          <text x="185" y="388" fill="#94A3B8" font-size="10">+ token do usuário</text>

          <!-- Caminho 2: API Gateway -> Lambda -->
          <path id="path-step-2" d="M 485 360 L 640 360" fill="none" stroke="#F59E0B" stroke-width="2.8" marker-end="url(#arrow-orange)" />
          <g transform="translate(510, 330)">
            <rect x="0" y="0" width="95" height="24" rx="5" fill="#78350F" opacity="0.95"/>
            <text x="10" y="17" fill="#FDE68A" font-size="11" font-weight="700">2 invoca</text>
          </g>
          <text x="495" y="388" fill="#94A3B8" font-size="10">(userId no contexto)</text>

          <!-- Caminho 3: Lambda -> S3 Standard -->
          <path id="path-step-3" d="M 820 350 L 1035 280" fill="none" stroke="#F59E0B" stroke-width="2.8" marker-end="url(#arrow-orange)" />
          <g transform="translate(850, 290)">
            <rect x="0" y="0" width="140" height="36" rx="6" fill="#78350F" stroke="#F59E0B" stroke-width="1"/>
            <text x="10" y="17" fill="#FEF08A" font-size="10.5" font-weight="700">3 assina URL para</text>
            <text x="10" y="30" fill="#CBD5E1" font-size="9" font-family="monospace">usuario-[id]/arquivo.pdf</text>
          </g>

          <!-- Caminho 4: Lambda -> Cliente (Tracejado de Retorno) -->
          <path id="path-step-4" d="M 680 270 C 680 155, 95 155, 95 270" fill="none" stroke="#F97316" stroke-width="2.5" stroke-dasharray="8 5" marker-end="url(#arrow-orange)" />
          <g transform="translate(250, 145)">
            <rect x="0" y="0" width="280" height="26" rx="6" fill="#7C2D12" stroke="#F97316" stroke-width="1.2"/>
            <text x="12" y="18" fill="#FFEDD5" font-size="11" font-weight="700">4 devolve URL assinada <tspan fill="#FDBA74" font-weight="normal">(expira em ~5 min)</tspan></text>
          </g>

          <!-- Caminho 5: Cliente -> S3 Standard (Upload Direto com Presigned URL) -->
          <path id="path-step-5" d="M 80 270 C 80 80, 1110 80, 1110 200" fill="none" stroke="#10B981" stroke-width="3.2" marker-end="url(#arrow-green)" />
          <g transform="translate(420, 72)">
            <rect x="0" y="0" width="450" height="28" rx="6" fill="#064E3B" stroke="#10B981" stroke-width="1.4"/>
            <text x="14" y="19" fill="#D1FAE5" font-size="12" font-weight="700">5 PUT / GET direto no S3 com a URL assinada <tspan fill="#6EE7B7" font-weight="normal">(acesso privado e temporário)</tspan></text>
          </g>

          <!-- Caminho Lifecycle Interno -->
          <path id="path-step-lifecycle" d="M 1195 280 L 1330 280" fill="none" stroke="transparent" />

          <!-- PONTO ANIMADO DE DADOS (PACKET) -->
          <g id="animated-packet" opacity="0" filter="url(#glow-packet)">
            <circle cx="0" cy="0" r="12" fill="#FBBF24" />
            <circle cx="0" cy="0" r="5" fill="#FFFFFF" />
            <circle cx="0" cy="0" r="20" fill="#F59E0B" fill-opacity="0.35">
              <animate attributeName="r" values="12;22;12" dur="1.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.85;0.2;0.85" dur="1.2s" repeatCount="indefinite" />
            </circle>
          </g>

          <!-- ═══════════════════════════════════════════════════ -->
          <!-- 11. TIMELINE DE LIFECYCLE (Embaixo)                -->
          <!-- ═══════════════════════════════════════════════════ -->
          <g transform="translate(25, 700)">
            <text x="0" y="0" fill="#F8FAFC" font-size="15.5" font-weight="700">Lifecycle Policy — Amazon S3 <tspan fill="#94A3B8" font-size="12.5" font-weight="normal">(os arquivos nunca são deletados: não existe regra de expiração)</tspan></text>
            
            <g transform="translate(0, 20)">
              <rect x="0" y="0" width="280" height="74" rx="10" fill="#65A30D" />
              <text x="140" y="30" text-anchor="middle" fill="#FFFFFF" font-size="15" font-weight="700">Upload</text>
              <text x="140" y="50" text-anchor="middle" fill="#ECFCCB" font-size="12.5">Dia 0</text>
              <text x="140" y="65" text-anchor="middle" fill="#ECFCCB" font-size="11.5">S3 Standard</text>
            </g>

            <line x1="290" y1="57" x2="350" y2="57" stroke="#94A3B8" stroke-width="2.5" marker-end="url(#arrow-cyan)" />

            <g transform="translate(360, 20)">
              <rect x="0" y="0" width="340" height="74" rx="10" fill="#84CC16" />
              <text x="170" y="30" text-anchor="middle" fill="#FFFFFF" font-size="15" font-weight="700">1 a 12 meses</text>
              <text x="170" y="50" text-anchor="middle" fill="#F7FEE7" font-size="12.5">Acesso rápido ativo</text>
              <text x="170" y="65" text-anchor="middle" fill="#F7FEE7" font-size="11.5">(milissegundos)</text>
            </g>

            <line x1="710" y1="57" x2="770" y2="57" stroke="#94A3B8" stroke-width="2.5" marker-end="url(#arrow-cyan)" />

            <g transform="translate(780, 20)">
              <rect x="0" y="0" width="340" height="74" rx="10" fill="#0284C7" />
              <text x="170" y="30" text-anchor="middle" fill="#FFFFFF" font-size="15" font-weight="700">Após 12 meses</text>
              <text x="170" y="50" text-anchor="middle" fill="#E0F2FE" font-size="12.5">Transição automática</text>
              <text x="170" y="65" text-anchor="middle" fill="#E0F2FE" font-size="11.5">(Lifecycle Rule)</text>
            </g>

            <line x1="1130" y1="57" x2="1190" y2="57" stroke="#94A3B8" stroke-width="2.5" marker-end="url(#arrow-cyan)" />

            <g transform="translate(1200, 20)">
              <rect x="0" y="0" width="350" height="74" rx="10" fill="#0F172A" stroke="#0284C7" stroke-width="2" />
              <text x="175" y="30" text-anchor="middle" fill="#38BDF8" font-size="15" font-weight="700">S3 Glacier Deep Archive</text>
              <text x="175" y="50" text-anchor="middle" fill="#CBD5E1" font-size="12.5">Custo baixo • longo prazo</text>
              <text x="175" y="65" text-anchor="middle" fill="#94A3B8" font-size="11.5">base permanente para IA</text>
            </g>
          </g>

          <!-- ═══════════════════════════════════════════════════ -->
          <!-- 12. PONTOS DE ATENÇÃO (4 CARDS MODERNOS EM GRID)   -->
          <!-- ═══════════════════════════════════════════════════ -->
          <g transform="translate(25, 815)">
            <rect x="0" y="0" width="1550" height="180" rx="14" fill="#0F172A" stroke="#334155" stroke-width="1.8" />
            
            <g transform="translate(24, 22)">
              <text x="0" y="0" fill="#FBBF24" font-size="15" font-weight="800">Pilares de Arquitetura AWS Well-Architected & Boas Práticas:</text>
            </g>

            <!-- 4 Cards de Pilares -->
            <g transform="translate(24, 38)">
              <!-- Card 1: Segurança -->
              <rect x="0" y="0" width="355" height="120" rx="10" fill="#1E293B" stroke="#10B981" stroke-width="1.2" />
              <text x="16" y="26" fill="#34D399" font-size="12.5" font-weight="700">🛡️ Segurança (Security)</text>
              <text x="16" y="50" fill="#CBD5E1" font-size="11">• Block Public Access 100% ativo</text>
              <text x="16" y="70" fill="#CBD5E1" font-size="11">• Criptografia SSE-KMS ponta a ponta</text>
              <text x="16" y="90" fill="#CBD5E1" font-size="11">• Prefixo isolado pelo JWT verificado</text>
              <text x="16" y="108" fill="#94A3B8" font-size="10">Zero credencial estática no cliente</text>

              <!-- Card 2: Performance -->
              <g transform="translate(380, 0)">
                <rect x="0" y="0" width="355" height="120" rx="10" fill="#1E293B" stroke="#38BDF8" stroke-width="1.2" />
                <text x="16" y="26" fill="#38BDF8" font-size="12.5" font-weight="700">⚡ Performance & Throughput</text>
                <text x="16" y="50" fill="#CBD5E1" font-size="11">• Upload direto no S3 via Presigned URL</text>
                <text x="16" y="70" fill="#CBD5E1" font-size="11">• Evita limite de 10MB do API Gateway</text>
                <text x="16" y="90" fill="#CBD5E1" font-size="11">• Zero timeout ou throttling de Lambda</text>
                <text x="16" y="108" fill="#94A3B8" font-size="10">Escalabilidade horizontal nativa</text>
              </g>

              <!-- Card 3: Custos FinOps -->
              <g transform="translate(760, 0)">
                <rect x="0" y="0" width="355" height="120" rx="10" fill="#1E293B" stroke="#F59E0B" stroke-width="1.2" />
                <text x="16" y="26" fill="#FBBF24" font-size="12.5" font-weight="700">💰 Otimização de Custos (FinOps)</text>
                <text x="16" y="50" fill="#CBD5E1" font-size="11">• S3 Lifecycle automático após 365 dias</text>
                <text x="16" y="70" fill="#CBD5E1" font-size="11">• Custo cai de $0.023 para $0.00099/GB</text>
                <text x="16" y="90" fill="#CBD5E1" font-size="11">• Economia imediata garantida de 95.7%</text>
                <text x="16" y="108" fill="#94A3B8" font-size="10">Retenção perene para treino de IA</text>
              </g>

              <!-- Card 4: Confiabilidade & IAM -->
              <g transform="translate(1140, 0)">
                <rect x="0" y="0" width="360" height="120" rx="10" fill="#1E293B" stroke="#EF4444" stroke-width="1.2" />
                <text x="16" y="26" fill="#F87171" font-size="12.5" font-weight="700">🔒 Confiabilidade & Menor Privilégio</text>
                <text x="16" y="50" fill="#CBD5E1" font-size="11">• IAM Role restringe 's3:PutObject'</text>
                <text x="16" y="70" fill="#CBD5E1" font-size="11">• Apenas na chave do próprio usuário</text>
                <text x="16" y="90" fill="#CBD5E1" font-size="11">• Logs auditáveis no CloudWatch</text>
                <text x="16" y="108" fill="#94A3B8" font-size="10">Em conformidade com NIST & CIS</text>
              </g>
            </g>
          </g>
        </svg>
      </div>
    `;

    this._ensureBalloonInBody();
    this.bindEvents();
  }

  // ════════════════════════════════════════════════════════════════════════
  // 2. DIAGRAMA ENTERPRISE: PIPELINE DE ORQUESTRAÇÃO STEP FUNCTIONS & IA
  // ════════════════════════════════════════════════════════════════════════
  renderEnterpriseDiagram() {
    this.container.innerHTML = `
      <div class="diagram-wrapper relative w-full overflow-hidden select-none">
        <svg id="aws-svg-canvas" viewBox="0 0 1600 1020" class="w-full h-auto drop-shadow-2xl font-sans" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="cloudBgGradEnt" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#0F172A" stop-opacity="0.96" />
              <stop offset="100%" stop-color="#020617" stop-opacity="0.99" />
            </linearGradient>

            <marker id="arrow-green-ent" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#10B981" />
            </marker>
            <marker id="arrow-orange-ent" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#F97316" />
            </marker>
            <marker id="arrow-purple-ent" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#A855F7" />
            </marker>
            <marker id="arrow-cyan-ent" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#06B6D4" />
            </marker>

            <filter id="glow-packet-ent" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="nodeShadowEnt" x="-10%" y="-10%" width="120%" height="130%">
              <feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#000000" flood-opacity="0.55"/>
            </filter>
          </defs>

          <!-- Borda AWS Cloud -->
          <rect x="200" y="35" width="1375" height="690" rx="16" fill="url(#cloudBgGradEnt)" stroke="#334155" stroke-width="2" />
          <g transform="translate(215, 48)">
            <rect x="0" y="0" width="280" height="30" rx="6" fill="#1E293B" stroke="#334155" stroke-width="1" />
            <text x="14" y="20" fill="#FF9900" font-size="13.5" font-weight="700">AWS Cloud — us-east-1</text>
            <text x="180" y="20" fill="#94A3B8" font-size="11">(Orquestração & IA)</text>
          </g>

          <!-- CLIENTE -->
          <g id="node-client" class="interactive-node cursor-pointer" transform="translate(25, 270)" data-service="client">
            <rect x="0" y="0" width="145" height="180" rx="14" fill="#1E293B" stroke="#3B82F6" stroke-width="2.5" filter="url(#nodeShadowEnt)" />
            <circle cx="72" cy="52" r="26" fill="#3B82F6" fill-opacity="0.15" stroke="#3B82F6" stroke-width="2" />
            <circle cx="72" cy="45" r="10" fill="#60A5FA" />
            <path d="M 56 64 Q 72 56 88 64" fill="none" stroke="#60A5FA" stroke-width="3" stroke-linecap="round" />
            <text x="72" y="102" text-anchor="middle" fill="#F8FAFC" font-size="15.5" font-weight="700">Cliente</text>
            <text x="72" y="122" text-anchor="middle" fill="#94A3B8" font-size="12">(App / Web)</text>
            <rect x="15" y="138" width="115" height="26" rx="6" fill="#3B82F6" fill-opacity="0.15" />
            <text x="72" y="155" text-anchor="middle" fill="#60A5FA" font-size="11" font-weight="600">Ver Permissões</text>
          </g>

          <!-- S3 BUCKET STANDARD -->
          <g id="node-s3_standard" class="interactive-node cursor-pointer" transform="translate(240, 250)" data-service="s3_standard">
            <rect x="0" y="0" width="165" height="190" rx="12" fill="#1E293B" stroke="#22C55E" stroke-width="2.5" filter="url(#nodeShadowEnt)" />
            <rect x="52" y="18" width="60" height="50" rx="8" fill="#22C55E" />
            <path d="M 64 28 L 100 28 L 94 58 L 70 58 Z" fill="#FFFFFF" />
            <text x="82" y="92" text-anchor="middle" fill="#F8FAFC" font-size="14.5" font-weight="700">Amazon S3</text>
            <text x="82" y="112" text-anchor="middle" fill="#34D399" font-size="12" font-family="monospace">docs-ia</text>
            <text x="82" y="132" text-anchor="middle" fill="#94A3B8" font-size="10.5">SSE-KMS • Versioning</text>
            <text x="82" y="148" text-anchor="middle" fill="#A7F3D0" font-size="10.5">Block Public Access: ON</text>
            <rect x="15" y="160" width="135" height="20" rx="4" fill="#065F46" />
            <text x="82" y="174" text-anchor="middle" fill="#D1FAE5" font-size="10" font-weight="600">Upload Concluído</text>
          </g>

          <!-- S3 GLACIER DEEP ARCHIVE -->
          <g id="node-s3_glacier" class="interactive-node cursor-pointer" transform="translate(240, 520)" data-service="s3_glacier">
            <rect x="0" y="0" width="165" height="145" rx="12" fill="#1E293B" stroke="#0284C7" stroke-width="2.5" filter="url(#nodeShadowEnt)" />
            <rect x="52" y="16" width="60" height="48" rx="8" fill="#0284C7" />
            <path d="M 64 26 L 100 26 L 96 54 L 68 54 Z" fill="#FFFFFF" />
            <text x="82" y="86" text-anchor="middle" fill="#F8FAFC" font-size="13" font-weight="700">Glacier Deep Archive</text>
            <text x="82" y="104" text-anchor="middle" fill="#38BDF8" font-size="11">Transição 365 Dias</text>
            <text x="82" y="122" text-anchor="middle" fill="#94A3B8" font-size="10">Retenção de 10 Anos</text>
          </g>

          <!-- EVENTBRIDGE (BARRAMENTO DE EVENTOS) -->
          <g id="node-eventbridge" class="interactive-node cursor-pointer" transform="translate(480, 265)" data-service="eventbridge">
            <rect x="0" y="0" width="160" height="160" rx="12" fill="#1E293B" stroke="#6366F1" stroke-width="2.5" filter="url(#nodeShadowEnt)" />
            <rect x="55" y="18" width="50" height="46" rx="8" fill="#6366F1" />
            <circle cx="80" cy="32" r="6" fill="#FFFFFF" />
            <circle cx="68" cy="50" r="5" fill="#C7D2FE" />
            <circle cx="92" cy="50" r="5" fill="#C7D2FE" />
            <line x1="80" y1="32" x2="68" y2="50" stroke="#FFFFFF" stroke-width="1.8" />
            <line x1="80" y1="32" x2="92" y2="50" stroke="#FFFFFF" stroke-width="1.8" />

            <text x="80" y="88" text-anchor="middle" fill="#F8FAFC" font-size="14.5" font-weight="700">EventBridge</text>
            <text x="80" y="108" text-anchor="middle" fill="#A5B4FC" font-size="11">Captura S3 Event</text>
            <text x="80" y="124" text-anchor="middle" fill="#CBD5E1" font-size="10.5">s3:ObjectCreated</text>
            <text x="80" y="142" text-anchor="middle" fill="#94A3B8" font-size="10">Desacoplamento Total</text>
          </g>

          <!-- STEP FUNCTIONS (MÁQUINA DE ESTADOS) -->
          <g id="node-stepfunctions" class="interactive-node cursor-pointer" transform="translate(710, 185)" data-service="stepfunctions">
            <rect x="0" y="0" width="220" height="340" rx="14" fill="#1E293B" stroke="#F43F5E" stroke-width="2.8" filter="url(#nodeShadowEnt)" />
            <rect x="80" y="16" width="60" height="52" rx="8" fill="#F43F5E" />
            <rect x="94" y="28" width="12" height="12" rx="2" fill="#FFFFFF" />
            <rect x="112" y="28" width="12" height="12" rx="2" fill="#FECDD3" />
            <rect x="103" y="44" width="12" height="12" rx="2" fill="#FFFFFF" />

            <text x="110" y="94" text-anchor="middle" fill="#F8FAFC" font-size="16" font-weight="800">AWS Step Functions</text>
            <text x="110" y="114" text-anchor="middle" fill="#FDA4AF" font-size="12" font-weight="600">Orquestrador de Fluxo</text>
            
            <!-- Etapas internas da State Machine -->
            <g transform="translate(20, 130)">
              <rect x="0" y="0" width="180" height="42" rx="6" fill="#0F172A" stroke="#14B8A6" stroke-width="1.2" />
              <text x="90" y="26" text-anchor="middle" fill="#5EEAD4" font-size="11.5" font-weight="600">1. Antivírus & Magic Bytes</text>
            </g>
            <g transform="translate(20, 185)">
              <rect x="0" y="0" width="180" height="42" rx="6" fill="#0F172A" stroke="#8B5CF6" stroke-width="1.2" />
              <text x="90" y="26" text-anchor="middle" fill="#C4B5FD" font-size="11.5" font-weight="600">2. Textract & IA Embed</text>
            </g>
            <g transform="translate(20, 240)">
              <rect x="0" y="0" width="180" height="42" rx="6" fill="#0F172A" stroke="#0284C7" stroke-width="1.2" />
              <text x="90" y="26" text-anchor="middle" fill="#7DD3FC" font-size="11.5" font-weight="600">3. Auditoria DynamoDB</text>
            </g>
            <text x="110" y="315" text-anchor="middle" fill="#94A3B8" font-size="11">Retry Automático com Backoff</text>
          </g>

          <!-- SERVIÇO 1: ANTIVÍRUS LAMBDA -->
          <g id="node-validation_virus" class="interactive-node cursor-pointer" transform="translate(1020, 130)" data-service="validation_virus">
            <rect x="0" y="0" width="210" height="120" rx="12" fill="#1E293B" stroke="#14B8A6" stroke-width="2" filter="url(#nodeShadowEnt)" />
            <rect x="80" y="12" width="50" height="40" rx="6" fill="#14B8A6" />
            <path d="M 92 30 L 102 40 L 118 20" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round" />
            <text x="105" y="74" text-anchor="middle" fill="#F8FAFC" font-size="13.5" font-weight="700">Lambda Antivírus</text>
            <text x="105" y="92" text-anchor="middle" fill="#5EEAD4" font-size="11">ClamAV / GuardDuty</text>
            <text x="105" y="108" text-anchor="middle" fill="#94A3B8" font-size="10">Valida Magic Bytes (MIME)</text>
          </g>

          <!-- SERVIÇO 2: TEXTRACT & BEDROCK -->
          <g id="node-ai_textract" class="interactive-node cursor-pointer" transform="translate(1020, 280)" data-service="ai_textract">
            <rect x="0" y="0" width="210" height="135" rx="12" fill="#1E293B" stroke="#8B5CF6" stroke-width="2" filter="url(#nodeShadowEnt)" />
            <rect x="80" y="12" width="50" height="40" rx="6" fill="#8B5CF6" />
            <rect x="90" y="20" width="30" height="22" rx="3" fill="none" stroke="#FFFFFF" stroke-width="2" />
            <line x1="96" y1="28" x2="114" y2="28" stroke="#FFFFFF" stroke-width="2" />
            <line x1="96" y1="34" x2="110" y2="34" stroke="#FFFFFF" stroke-width="2" />
            <text x="105" y="74" text-anchor="middle" fill="#F8FAFC" font-size="13.5" font-weight="700">Textract & Bedrock</text>
            <text x="105" y="94" text-anchor="middle" fill="#C4B5FD" font-size="11">OCR Estruturado & Tabelas</text>
            <text x="105" y="110" text-anchor="middle" fill="#CBD5E1" font-size="10">Vetor de Embeddings (RAG)</text>
            <text x="105" y="124" text-anchor="middle" fill="#94A3B8" font-size="9.5">Modelos: Claude / Titan</text>
          </g>

          <!-- SERVIÇO 3: DYNAMODB -->
          <g id="node-dynamodb" class="interactive-node cursor-pointer" transform="translate(1020, 445)" data-service="dynamodb">
            <rect x="0" y="0" width="210" height="120" rx="12" fill="#1E293B" stroke="#0284C7" stroke-width="2" filter="url(#nodeShadowEnt)" />
            <rect x="80" y="12" width="50" height="40" rx="6" fill="#0284C7" />
            <ellipse cx="105" cy="24" rx="16" ry="5" fill="#FFFFFF" />
            <path d="M 89 24 L 89 40 C 89 44 121 44 121 40 L 121 24" fill="none" stroke="#FFFFFF" stroke-width="2" />
            <text x="105" y="74" text-anchor="middle" fill="#F8FAFC" font-size="13.5" font-weight="700">Amazon DynamoDB</text>
            <text x="105" y="92" text-anchor="middle" fill="#7DD3FC" font-size="11">Auditoria & Metadados</text>
            <text x="105" y="108" text-anchor="middle" fill="#94A3B8" font-size="10">PITR Ativo (Point-in-Time)</text>
          </g>

          <!-- SERVIÇO 4: AMAZON SNS -->
          <g id="node-sns" class="interactive-node cursor-pointer" transform="translate(1310, 290)" data-service="sns">
            <rect x="0" y="0" width="190" height="120" rx="12" fill="#1E293B" stroke="#E11D48" stroke-width="2" filter="url(#nodeShadowEnt)" />
            <rect x="70" y="12" width="50" height="40" rx="6" fill="#E11D48" />
            <path d="M 95 20 C 88 20 86 26 86 32 L 80 36 L 110 36 L 104 32 C 104 26 102 20 95 20 Z" fill="#FFFFFF" />
            <text x="95" y="74" text-anchor="middle" fill="#F8FAFC" font-size="13.5" font-weight="700">Amazon SNS</text>
            <text x="95" y="92" text-anchor="middle" fill="#FDA4AF" font-size="11">Push de Notificação</text>
            <text x="95" y="108" text-anchor="middle" fill="#94A3B8" font-size="10">Avisa App & WebSocket</text>
          </g>

          <!-- CAMINHOS DE ORQUESTRAÇÃO -->
          <path id="path-ent-1" d="M 170 360 L 240 360" fill="none" stroke="#10B981" stroke-width="2.8" marker-end="url(#arrow-green-ent)" />
          <path id="path-ent-2" d="M 405 345 L 480 345" fill="none" stroke="#6366F1" stroke-width="2.8" marker-end="url(#arrow-purple-ent)" />
          <path id="path-ent-3" d="M 640 345 L 710 345" fill="none" stroke="#F43F5E" stroke-width="2.8" marker-end="url(#arrow-orange-ent)" />
          <path id="path-ent-4" d="M 930 250 L 1020 190" fill="none" stroke="#14B8A6" stroke-width="2.5" marker-end="url(#arrow-cyan-ent)" />
          <path id="path-ent-5" d="M 930 345 L 1020 345" fill="none" stroke="#8B5CF6" stroke-width="2.5" marker-end="url(#arrow-purple-ent)" />
          <path id="path-ent-6" d="M 930 435 L 1020 500" fill="none" stroke="#0284C7" stroke-width="2.5" marker-end="url(#arrow-cyan-ent)" />
          <path id="path-ent-7" d="M 1230 345 L 1310 345" fill="none" stroke="#E11D48" stroke-width="2.5" marker-end="url(#arrow-orange-ent)" />
          <path id="path-ent-8" d="M 322 440 L 322 520" fill="none" stroke="#38BDF8" stroke-width="2.2" stroke-dasharray="5 4" marker-end="url(#arrow-cyan-ent)" />

          <!-- PACKET ANIMADO -->
          <g id="animated-packet" opacity="0" filter="url(#glow-packet-ent)">
            <circle cx="0" cy="0" r="12" fill="#F43F5E" />
            <circle cx="0" cy="0" r="5" fill="#FFFFFF" />
            <circle cx="0" cy="0" r="22" fill="#F43F5E" fill-opacity="0.35">
              <animate attributeName="r" values="12;22;12" dur="1s" repeatCount="indefinite" />
            </circle>
          </g>

          <!-- RODAPÉ EXPLICATIVO -->
          <g transform="translate(25, 755)">
            <rect x="0" y="0" width="1550" height="235" rx="14" fill="#1E293B" stroke="#6366F1" stroke-width="1.8" />
            <text x="24" y="32" fill="#A5B4FC" font-size="15.5" font-weight="800">Orquestração Serverless & Padrão Assíncrono Orientado a Eventos (EDA):</text>
            <text x="24" y="66" fill="#E2E8F0" font-size="13">• <tspan font-weight="700" fill="#6366F1">Amazon EventBridge:</tspan> Desacopla o upload do processamento pesado. O cliente recebe confirmação de upload em segundos sem esperar a IA.</text>
            <text x="24" y="96" fill="#E2E8F0" font-size="13">• <tspan font-weight="700" fill="#F43F5E">AWS Step Functions:</tspan> Garante resiliência operacional, retries automáticos com backoff exponencial e rastreabilidade total de auditoria.</text>
            <text x="24" y="126" fill="#E2E8F0" font-size="13">• <tspan font-weight="700" fill="#5EEAD4">Validação em Profundidade:</tspan> Antivírus inspeciona magic numbers e assinaturas antes que qualquer dado entre na base vetorial da IA.</text>
            <text x="24" y="156" fill="#E2E8F0" font-size="13">• <tspan font-weight="700" fill="#38BDF8">Rastreabilidade Imutável:</tspan> Metadados e hash SHA256 são gravados no DynamoDB com Point-in-Time Recovery (PITR) para conformidade e auditoria.</text>
            <text x="24" y="186" fill="#E2E8F0" font-size="13">• <tspan font-weight="700" fill="#FBBF24">FinOps Permanente:</tspan> Transição nativa após 365 dias para S3 Glacier Deep Archive com economia de 95.7%.</text>
          </g>
        </svg>
      </div>
    `;

    this._ensureBalloonInBody();
    this.bindEvents();
  }

  // ════════════════════════════════════════════════════════════════════════
  // 3. EVENTOS, BALÃO PPT DRAGGABLE E ANIMAÇÃO
  // ════════════════════════════════════════════════════════════════════════
  bindEvents() {
    const nodes = this.container.querySelectorAll(".interactive-node");
    nodes.forEach(node => {
      node.addEventListener("click", () => {
        const serviceId = node.getAttribute("data-service");
        if (this.options.onNodeClick) {
          this.options.onNodeClick(serviceId);
        }
        this.highlightNode(serviceId);
      });
    });

    this._bindBalloonButtons();
  }

  _ensureBalloonInBody() {
    let balloon = document.getElementById("ppt-callout-balloon");
    if (balloon) {
      return;
    }

    const targetParent = document.getElementById("diagram-card-container") || document.body;
    balloon = document.createElement("div");
    balloon.id = "ppt-callout-balloon";
    balloon.className = "ppt-balloon-card hidden";
    balloon.innerHTML = `
      <!-- Cabeçalho Draggable com Indicador de Arraste -->
      <div id="balloon-drag-header" class="ppt-balloon-drag-header flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
        <div class="flex items-center gap-1.5">
          <span class="text-amber-400/70 text-xs font-mono select-none" title="Arraste para mover">⠿</span>
          <span id="balloon-slide-badge" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40">
            Slide 1 / 8
          </span>
        </div>
        <div class="flex items-center gap-1">
          <button id="btn-minimize-balloon" title="Minimizar / Expandir Balão" class="text-slate-400 hover:text-white text-xs px-1.5 py-0.5 rounded hover:bg-slate-800 transition">
            _
          </button>
          <button id="btn-close-balloon" title="Fechar Balão" class="text-slate-400 hover:text-white text-xs px-1.5 py-0.5 rounded hover:bg-slate-800 transition">
            ✕
          </button>
        </div>
      </div>

      <!-- Corpo do Balão -->
      <div class="balloon-content-body space-y-2.5">
        <h4 id="balloon-title" class="text-sm font-bold text-white leading-snug"></h4>
        
        <div class="space-y-2 text-xs">
          <div class="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/90">
            <span class="text-slate-400 font-semibold uppercase text-[10px] block mb-0.5">🔍 O que está acontecendo:</span>
            <p id="balloon-what-happens" class="text-slate-200 leading-relaxed text-[11.5px]"></p>
          </div>
          <div class="bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-500/40">
            <span class="text-emerald-400 font-bold uppercase text-[10px] flex items-center gap-1 mb-0.5">
              <span>💎</span> Valor para o Cliente (Pitch):
            </span>
            <p id="balloon-business-value" class="text-emerald-200 leading-relaxed text-[11px]"></p>
          </div>
        </div>

        <!-- Controles de Navegação do Balão -->
        <div class="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
          <button id="btn-balloon-prev" class="px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold border border-slate-700 transition">
            ◀ Voltar
          </button>
          <button id="btn-balloon-iam" class="px-2.5 py-1 text-[11px] rounded bg-slate-800/90 hover:bg-slate-700 text-amber-400 font-medium border border-amber-500/30 transition">
            Ver IAM
          </button>
          <button id="btn-balloon-next" class="px-3.5 py-1 text-xs rounded bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-bold shadow transition">
            Próximo ➔
          </button>
        </div>
      </div>
    `;
    targetParent.appendChild(balloon);
    this._bindBalloonButtons();
    this._makeBalloonDraggable(balloon);
  }

  _makeBalloonDraggable(balloon) {
    const handle = document.getElementById("balloon-drag-header") || balloon;
    let isDragging = false;
    let startX = 0, startY = 0;
    let initialLeft = 0, initialTop = 0;

    const onStart = (clientX, clientY) => {
      isDragging = true;
      this.userDraggedBalloon = true;
      startX = clientX;
      startY = clientY;
      const rect = balloon.getBoundingClientRect();
      initialLeft = rect.left;
      initialTop = rect.top;
      balloon.style.transition = "none";
    };

    const onMove = (clientX, clientY) => {
      if (!isDragging) return;
      const dx = clientX - startX;
      const dy = clientY - startY;
      const newLeft = Math.max(10, Math.min(window.innerWidth - balloon.offsetWidth - 10, initialLeft + dx));
      const newTop = Math.max(10, Math.min(window.innerHeight - balloon.offsetHeight - 10, initialTop + dy));
      balloon.style.left = `${newLeft}px`;
      balloon.style.top = `${newTop}px`;
      balloon.style.right = "auto";
    };

    const onEnd = () => {
      if (isDragging) {
        isDragging = false;
        balloon.style.transition = "opacity 0.25s ease, box-shadow 0.25s ease";
      }
    };

    handle.addEventListener("mousedown", (e) => {
      if (e.target.tagName === "BUTTON") return;
      onStart(e.clientX, e.clientY);
    });

    window.addEventListener("mousemove", (e) => {
      onMove(e.clientX, e.clientY);
    });

    window.addEventListener("mouseup", () => {
      onEnd();
    });

    // Suporte a Touch em Mobile / Tablet
    handle.addEventListener("touchstart", (e) => {
      if (e.target.tagName === "BUTTON") return;
      const touch = e.touches[0];
      onStart(touch.clientX, touch.clientY);
    }, { passive: true });

    window.addEventListener("touchmove", (e) => {
      if (!isDragging) return;
      const touch = e.touches[0];
      onMove(touch.clientX, touch.clientY);
    }, { passive: true });

    window.addEventListener("touchend", () => {
      onEnd();
    });
  }

  _bindBalloonButtons() {
    const btnNext = document.getElementById("btn-balloon-next");
    if (btnNext) {
      btnNext.onclick = (e) => {
        e.stopPropagation();
        if (this.options.onBalloonNext) this.options.onBalloonNext();
      };
    }

    const btnPrev = document.getElementById("btn-balloon-prev");
    if (btnPrev) {
      btnPrev.onclick = (e) => {
        e.stopPropagation();
        if (this.options.onBalloonPrev) this.options.onBalloonPrev();
      };
    }

    const btnIAM = document.getElementById("btn-balloon-iam");
    if (btnIAM) {
      btnIAM.onclick = (e) => {
        e.stopPropagation();
        if (this.options.onBalloonIAM) this.options.onBalloonIAM();
      };
    }

    const btnClose = document.getElementById("btn-close-balloon");
    if (btnClose) {
      btnClose.onclick = (e) => {
        e.stopPropagation();
        this.hideCalloutBalloon();
      };
    }

    const btnMin = document.getElementById("btn-minimize-balloon");
    if (btnMin) {
      btnMin.onclick = (e) => {
        e.stopPropagation();
        const balloon = document.getElementById("ppt-callout-balloon");
        if (balloon) {
          this.balloonMinimized = !this.balloonMinimized;
          if (this.balloonMinimized) {
            balloon.classList.add("is-minimized");
            btnMin.innerText = "+";
            btnMin.title = "Expandir Balão";
          } else {
            balloon.classList.remove("is-minimized");
            btnMin.innerText = "_";
            btnMin.title = "Minimizar Balão";
          }
        }
      };
    }
  }

  showCalloutBalloon(stepData) {
    const balloon = document.getElementById("ppt-callout-balloon");
    if (!balloon || !stepData || !stepData.pptCallout) return;

    const ppt = stepData.pptCallout;
    const badgeEl = document.getElementById("balloon-slide-badge");
    const titleEl = document.getElementById("balloon-title");
    const whatEl = document.getElementById("balloon-what-happens");
    const bizEl = document.getElementById("balloon-business-value");

    if (badgeEl) badgeEl.innerText = ppt.slideBadge;
    if (titleEl) titleEl.innerText = ppt.title;
    if (whatEl) whatEl.innerText = ppt.whatHappens;
    if (bizEl) bizEl.innerText = ppt.businessValue;

    // Se o usuário ainda NÃO arrastou manualmente o balão, aplica o posicionamento inteligente:
    if (!this.userDraggedBalloon) {
      const diagramViewport = document.getElementById("diagram-viewport");
      const isFullscreen = !!document.fullscreenElement;

      if (diagramViewport) {
        const vpRect = diagramViewport.getBoundingClientRect();
        const balloonWidth = 390;
        const margin = 24;
        const vw = isFullscreen ? document.fullscreenElement.clientWidth : window.innerWidth;
        const vh = isFullscreen ? document.fullscreenElement.clientHeight : window.innerHeight;

        const targetNodeId = stepData.to || stepData.from || "";
        // Se a etapa ativa for do lado direito (S3, Glacier, Textract, Bedrock, DynamoDB, SNS),
        // colocamos o balão no canto SUPERIOR ESQUERDO para NÃO cobrir os nós ativos!
        const isRightSideStep = ["s3_standard", "s3_glacier", "dynamodb", "sns", "ai_textract"].includes(targetNodeId);

        let posLeft;
        if (isRightSideStep) {
          // Lado esquerdo (sobre área do cliente/cognito onde não há animação acontecendo agora)
          posLeft = Math.max(vpRect.left + margin, margin);
        } else {
          // Lado direito (sobre área do S3 quando a atividade está no Cliente/API Gateway)
          posLeft = vpRect.right - balloonWidth - margin;
          if (posLeft + balloonWidth > vw - margin) posLeft = vw - balloonWidth - margin;
          if (posLeft < margin) posLeft = margin;
        }

        let posTop = Math.max(vpRect.top + margin, margin + 15);
        if (posTop > vh - 320) posTop = Math.max(vh - 380, margin);

        balloon.style.left = `${posLeft}px`;
        balloon.style.top = `${posTop}px`;
        balloon.style.right = "auto";
      }
    }

    balloon.classList.remove("hidden");
  }

  hideCalloutBalloon() {
    const balloon = document.getElementById("ppt-callout-balloon");
    if (balloon) {
      balloon.classList.add("hidden");
    }
  }

  highlightNode(serviceId) {
    const nodes = this.container.querySelectorAll(".interactive-node");
    nodes.forEach(node => {
      if (node.getAttribute("data-service") === serviceId) {
        node.classList.add("ring-node");
        node.style.filter = "drop-shadow(0 0 14px #38BDF8)";
      } else {
        node.classList.remove("ring-node");
        node.style.filter = "";
      }
    });
  }

  // Animação de envio de dados através de um caminho SVG
  animateStep(stepIndex, onComplete) {
    const flow = SIMULATION_FLOWS[this.currentMode];
    if (!flow || stepIndex < 0 || stepIndex >= flow.steps.length) return;

    const step = flow.steps[stepIndex];
    this.activeStep = stepIndex;

    const pathElement = document.getElementById(step.pathId);
    const packet = document.getElementById("animated-packet");

    if (!pathElement || !packet) {
      if (onComplete) onComplete();
      return;
    }

    const pathLength = pathElement.getTotalLength();
    packet.setAttribute("opacity", "1");

    // Destaca o nó de destino
    this.highlightNode(step.to);

    let startTime = null;
    const duration = 1400 / this.animationSpeed;

    const stepAnimation = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const easedProgress = progress < 0.5 
        ? 2 * progress * progress 
        : -1 + (4 - 2 * progress) * progress;

      const currentDistance = easedProgress * pathLength;
      const point = pathElement.getPointAtLength(currentDistance);

      packet.setAttribute("transform", `translate(${point.x}, ${point.y})`);

      if (progress < 1) {
        requestAnimationFrame(stepAnimation);
      } else {
        if (onComplete) onComplete();
      }
    };

    requestAnimationFrame(stepAnimation);
  }

  resetPacket() {
    const packet = document.getElementById("animated-packet");
    if (packet) {
      packet.setAttribute("opacity", "0");
      packet.setAttribute("transform", "translate(0, 0)");
    }
    const nodes = this.container.querySelectorAll(".interactive-node");
    nodes.forEach(n => {
      n.classList.remove("ring-node");
      n.style.filter = "";
    });
  }

  handleResize() {
    // Redimensiona mantendo a proporção viewBox widescreen
  }
}
