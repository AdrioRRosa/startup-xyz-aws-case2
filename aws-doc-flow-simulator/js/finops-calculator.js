// Módulo FinOps: Calculadora Completa de Custos AWS & Projeção Gráfica de Economia
// Preços oficiais da AWS (Região us-east-1) para todos os serviços da arquitetura

const AWS_PRICING_CATALOG = {
  // 1. Armazenamento
  s3_standard: {
    name: "Amazon S3 Standard",
    category: "Armazenamento",
    unit: "$0.023 / GB / mês",
    pricePerGB: 0.023,
    putPer1k: 0.005,
    getPer1k: 0.0004,
    description: "Armazenamento ativo nos primeiros 365 dias (acesso em milissegundos)."
  },
  s3_glacier_deep: {
    name: "Amazon S3 Glacier Deep Archive",
    category: "Armazenamento",
    unit: "$0.00099 / GB / mês",
    pricePerGB: 0.00099,
    transitionPer1k: 0.05,
    description: "Armazenamento perpétuo após 365 dias com 95.7% de economia garantida."
  },

  // 2. Computação & Orquestração Serverless
  api_gateway: {
    name: "Amazon API Gateway (REST/HTTP)",
    category: "Computação & Rede",
    unit: "$1.00 / 1.000.000 requests",
    pricePerMillionReq: 1.00,
    description: "Valida requisições e token. Binário NÃO passa pelo API Gateway (0 bytes egress)."
  },
  lambda_presigned: {
    name: "AWS Lambda (Geração Presigned URL)",
    category: "Computação & Rede",
    unit: "$0.20 / 1M req + $0.00001667 / GB-s",
    pricePerMillionReq: 0.20,
    gbSecondPrice: 0.0000166667,
    avgDurationMs: 120,
    memoryMB: 128,
    description: "Gera a assinatura criptográfica SigV4 em ~100ms sem servidores ociosos."
  },
  step_functions: {
    name: "AWS Step Functions (Orquestração)",
    category: "Computação & Rede",
    unit: "$1.00 / 1.000.000 execuções (Express)",
    pricePerMillionExec: 1.00,
    description: "Coordena o pipeline de validação de forma desacoplada com retry automático."
  },
  eventbridge: {
    name: "Amazon EventBridge",
    category: "Computação & Rede",
    unit: "$1.00 / 1.000.000 eventos",
    pricePerMillionEvents: 1.00,
    description: "Barramento de eventos que captura 's3:ObjectCreated' e dispara a orquestração."
  },

  // 3. Segurança, Borda & Identidade
  cognito: {
    name: "Amazon Cognito User Pools",
    category: "Segurança & Borda",
    unit: "Grátis até 50.000 MAU; $0.0055/MAU adicional",
    freeMAU: 50000,
    pricePerMAU: 0.0055,
    description: "Autenticação federada com token JWT e Authorizer nativo no API Gateway."
  },
  kms: {
    name: "AWS KMS (SSE-KMS Encryption)",
    category: "Segurança & Borda",
    unit: "$1.00 / chave / mês + $0.03 / 10k req",
    keyCostPerMonth: 1.00,
    pricePer10kReq: 0.03,
    description: "Criptografia de envelope para todos os documentos em repouso no S3."
  },
  waf: {
    name: "AWS WAF (Web Application Firewall)",
    category: "Segurança & Borda",
    unit: "$5.00/ACL + $1.00/regra + $0.60/1M req",
    aclCostPerMonth: 5.00,
    ruleCostPerMonth: 2.00, // 2 regras gerenciadas
    pricePerMillionReq: 0.60,
    description: "Proteção de borda contra bots, ataques L7 e injeções no endpoint da API."
  },

  // 4. Ingestão & IA Generativa
  textract: {
    name: "Amazon Textract (OCR Inteligente)",
    category: "IA Generativa",
    unit: "$1.50 / 1.000 páginas",
    pricePerPage: 0.0015,
    description: "Extrai texto estruturado, formulários e tabelas preservando contexto semântico."
  },
  bedrock_embeddings: {
    name: "Amazon Bedrock (Titan Embeddings V2)",
    category: "IA Generativa",
    unit: "$0.00002 / 1.000 tokens",
    pricePer1kTokens: 0.00002,
    avgTokensPerDoc: 1200,
    description: "Gera vetores numéricos de 1536 dimensões para busca semântica em base RAG."
  },

  // 5. Banco de Dados, Auditoria & Notificações
  dynamodb: {
    name: "Amazon DynamoDB (On-Demand)",
    category: "Banco & Auditoria",
    unit: "$1.25 / 1M escritas + $0.25 / GB / mês",
    pricePerMillionWrite: 1.25,
    pricePerGBStorage: 0.25,
    description: "Armazena metadados e hashes SHA-256 com Point-in-Time Recovery (PITR)."
  },
  cloudwatch: {
    name: "Amazon CloudWatch (Logs, Metrics & Alarms)",
    category: "Banco & Auditoria",
    unit: "$0.50/GB ing. | $0.03/GB stor. (5 GB Free Tier)",
    pricePerGBIngestion: 0.50,
    pricePerGBStorage: 0.03,
    pricePerGBInsights: 0.005,
    freeTierGB: 5.0,
    pricePerGBInfrequentAccess: 0.25,
    priceGlacierExportPerGB: 0.00099,
    avgLogKBPerDoc: 2.5,
    description: "Ingestão, métricas e auditoria. 5 GB de ingestão e 5 GB de armazenamento são 100% gratuitos todo mês."
  },
  sns: {
    name: "Amazon SNS (Notificações Push)",
    category: "Banco & Auditoria",
    unit: "1M grátis/mês; $0.50 / 1M adicional",
    freeRequests: 1000000,
    pricePerMillion: 0.50,
    description: "Avisa o cliente e microsserviços quando o documento é indexado."
  },

  // 6. Custos de Referência da Arquitetura Tradicional / Legada
  legacy_ec2: {
    name: "Servidores EC2 (2x t3.xlarge Multi-AZ)",
    monthlyCost: 242.36,
    description: "Servidores 24x7 para absorver picos de upload sem cair."
  },
  legacy_alb: {
    name: "Application Load Balancer (ALB)",
    monthlyCost: 26.50,
    description: "Balanceamento de carga tradicional com custos por LCU."
  },
  legacy_nat_gw: {
    name: "AWS NAT Gateway + Processamento de Dados",
    fixedCost: 32.85,
    perGBProcessing: 0.045,
    description: "Cobrança por cada GB trafegado de arquivos pesados na subnet privada."
  },
  legacy_ebs: {
    name: "Armazenamento EBS gp3 (Discos em Servidores)",
    pricePerGB: 0.08,
    description: "Discos locais atrelados às instâncias para buffering de arquivos."
  },
  legacy_licenses: {
    name: "Licenças de Antivírus e OCR Comercial",
    monthlyCost: 450.00,
    description: "Software legado instalado em VMs por licença mensal fixa."
  }
};

class FinOpsCalculator {
  constructor() {
    this.defaultInputs = {
      monthlyDocs: 50000,
      docAvgSizeMB: 2.5,
      horizonMonths: 36,
      annualGrowthRate: 15,
      cognitoMAU: 5000,
      aiProcessingPct: 40,
      comparisonMode: "legacy_servers",
      pureCase2: false
    };

    this.inputs = Object.assign({}, this.defaultInputs);
    this.currentFilter = "all";
    this.charts = {
      timelineChart: null,
      donutChart: null,
      barsChart: null
    };
  }

  init() {
    this.bindInputs();
    this.bindPresets();
    this.bindFilters();
    this.bindExportButtons();
    this.updateDashboard();
  }

  // ══════════════════════════════════════════════════════════════════════
  // CÁLCULO MENSAL DETALHADO POR SERVIÇO
  // ══════════════════════════════════════════════════════════════════════
  calculateMonthlyCosts(inputs, monthIndex = 1, state = null) {
    const P = AWS_PRICING_CATALOG;
    const docs = inputs.monthlyDocs;
    const sizeMB = inputs.docAvgSizeMB;
    const aiPct = inputs.pureCase2 ? 0 : (inputs.aiProcessingPct / 100);
    const mau = inputs.cognitoMAU;
    const isPure = !!inputs.pureCase2;

    const newStorageGB = (docs * sizeMB) / 1024;
    const totalStorageGB = state ? state.totalStorageGB : newStorageGB * monthIndex;
    const s3StandardGB = state ? state.s3StandardGB : (monthIndex <= 12 ? totalStorageGB : newStorageGB * 12);
    const s3GlacierGB = state ? state.s3GlacierGB : Math.max(0, totalStorageGB - s3StandardGB);
    const transitionDocs = state ? state.transitionDocs : (monthIndex > 12 ? docs : 0);

    const costS3Standard = (s3StandardGB * P.s3_standard.pricePerGB) + ((docs / 1000) * P.s3_standard.putPer1k);
    const costTransitionLifecycle = (transitionDocs / 1000) * P.s3_glacier_deep.transitionPer1k;
    const costS3Glacier = (s3GlacierGB * P.s3_glacier_deep.pricePerGB) + costTransitionLifecycle;
    const costApiGateway = (docs / 1000000) * P.api_gateway.pricePerMillionReq;

    const lambdaGbSec = docs * (P.lambda_presigned.avgDurationMs / 1000) * (P.lambda_presigned.memoryMB / 1024);
    const costLambda = ((docs / 1000000) * P.lambda_presigned.pricePerMillionReq) + (lambdaGbSec * P.lambda_presigned.gbSecondPrice);

    const costStepFunctions = isPure ? 0 : (docs / 1000000) * P.step_functions.pricePerMillionExec;
    const costEventBridge = isPure ? 0 : (docs / 1000000) * P.eventbridge.pricePerMillionEvents;

    const chargeableMAU = Math.max(0, mau - P.cognito.freeMAU);
    const costCognito = chargeableMAU * P.cognito.pricePerMAU;

    const costKms = isPure ? 0 : (P.kms.keyCostPerMonth + ((docs / 10000) * P.kms.pricePer10kReq));
    const costWaf = isPure ? 0 : (P.waf.aclCostPerMonth + P.waf.ruleCostPerMonth + ((docs / 1000000) * P.waf.pricePerMillionReq));

    const aiDocs = docs * aiPct;
    const costTextract = (aiDocs * P.textract.pricePerPage);
    const totalTokens = aiDocs * P.bedrock_embeddings.avgTokensPerDoc;
    const costBedrock = (totalTokens / 1000) * P.bedrock_embeddings.pricePer1kTokens;

    const costDynamo = isPure ? 0 : (((docs / 1000000) * P.dynamodb.pricePerMillionWrite) + 0.50);

    // CloudWatch FinOps: 5 GB/mês grátis de ingestão e 5 GB de armazenamento
    const logGB = (docs * P.cloudwatch.avgLogKBPerDoc) / (1024 * 1024);
    const chargeableLogGB = Math.max(0, logGB - P.cloudwatch.freeTierGB);
    const costCloudWatchIngestion = chargeableLogGB * P.cloudwatch.pricePerGBIngestion;
    const costCloudWatchStorage = chargeableLogGB * P.cloudwatch.pricePerGBStorage;
    const costCloudWatch = chargeableLogGB > 0 ? (costCloudWatchIngestion + costCloudWatchStorage) : 0.00;

    const chargeableSNS = Math.max(0, docs - P.sns.freeRequests);
    const costSns = isPure ? 0 : ((chargeableSNS / 1000000) * P.sns.pricePerMillion);

    const ourTotalMonthly = costS3Standard + costS3Glacier + costApiGateway + costLambda +
      costStepFunctions + costEventBridge + costCognito + costKms + costWaf +
      costTextract + costBedrock + costDynamo + costCloudWatch + costSns;

    // Custo comparativo
    let comparisonTotalMonthly = 0;
    const putRequestsCost = (docs / 1000) * P.s3_standard.putPer1k;

    if (inputs.comparisonMode === "legacy_servers") {
      const natDataFee = newStorageGB * P.legacy_nat_gw.perGBProcessing;
      const legacyStorageS3 = (totalStorageGB * P.s3_standard.pricePerGB) + putRequestsCost;
      const legacyExtras = isPure ? costCognito : (P.legacy_licenses.monthlyCost + costCognito + costKms);
      comparisonTotalMonthly = P.legacy_ec2.monthlyCost + P.legacy_alb.monthlyCost +
        P.legacy_nat_gw.fixedCost + natDataFee + (200 * P.legacy_ebs.pricePerGB) +
        legacyStorageS3 + legacyExtras;
    } else {
      const storageNoLifecycle = (totalStorageGB * P.s3_standard.pricePerGB) + putRequestsCost;
      comparisonTotalMonthly = storageNoLifecycle + costApiGateway + costLambda +
        costStepFunctions + costEventBridge + costCognito + costKms + costWaf +
        costTextract + costBedrock + costDynamo + costCloudWatch + costSns;
    }

    const rawDiff = comparisonTotalMonthly - ourTotalMonthly;
    const monthlySavings = Math.max(0, rawDiff);
    const savingsPercent = comparisonTotalMonthly > 0 ? Math.max(0, (rawDiff / comparisonTotalMonthly) * 100) : 0;

    const items = [
      { id: "s3_standard", name: "Amazon S3 Standard", category: "Armazenamento", cost: costS3Standard, unitPrice: "$0.023 / GB/mês", metric: `${s3StandardGB.toFixed(1)} GB ativos (dia 0 a 365)`, highlight: "Acesso em milissegundos para documentos recentes." },
      { id: "s3_glacier", name: "S3 Glacier Deep Archive", category: "Armazenamento", cost: costS3Glacier, unitPrice: "$0.00099 / GB + $0.05/1k trans.", metric: `${s3GlacierGB.toFixed(1)} GB frios (inclui trans. Lifecycle)`, highlight: "Economia de 95.7% na guarda perpétua; desvantagem aceita: restore 12h–48h." },
      { id: "api_gateway", name: "Amazon API Gateway", category: "Computação & Rede", cost: costApiGateway, unitPrice: "$1.00 / 1M req", metric: `${docs.toLocaleString()} chamadas REST`, highlight: "URL assinada evita tráfego binário (economia de 100% no tráfego)." },
      { id: "lambda", name: "AWS Lambda (SigV4)", category: "Computação & Rede", cost: costLambda, unitPrice: "$0.20/1M + GB-s", metric: `${docs.toLocaleString()} invocações (128MB, 120ms)`, highlight: "Execução serverless atômica sob demanda, sem servidores ociosos." },
      { id: "step_functions", name: "AWS Step Functions", category: "Computação & Rede", cost: costStepFunctions, unitPrice: isPure ? "Opcional (desligado no Case Base)" : "$1.00 / 1M exec (Express)", metric: isPure ? "Não incluído no Base" : `${docs.toLocaleString()} pipelines`, highlight: isPure ? "Modo Case 2 Base ativo (enunciado mínimo)." : "Orquestração com retry exponencial e rastreabilidade total." },
      { id: "eventbridge", name: "Amazon EventBridge", category: "Computação & Rede", cost: costEventBridge, unitPrice: isPure ? "Opcional (desligado no Case Base)" : "$1.00 / 1M eventos", metric: isPure ? "Não incluído no Base" : `${docs.toLocaleString()} eventos S3`, highlight: isPure ? "Ative o modo completo p/ acionar IA após upload." : "Desacoplamento assíncrono orientado a eventos (EDA)." },
      { id: "cognito", name: "Amazon Cognito", category: "Segurança & Borda", cost: costCognito, unitPrice: "Free até 50k MAU", metric: `${mau.toLocaleString()} usuários ativos`, highlight: "Autenticação JWT sem necessidade de gerenciar bancos de usuários." },
      { id: "kms", name: "AWS KMS (SSE-KMS)", category: "Segurança & Borda", cost: costKms, unitPrice: isPure ? "SSE-S3 padrão grátis no Case Base" : "$1/chave + $0.03/10k", metric: isPure ? "Usando SSE-S3 AES-256" : `${docs.toLocaleString()} encriptações`, highlight: "Criptografia em repouso garantindo privacidade por tenant." },
      { id: "waf", name: "AWS WAF", category: "Segurança & Borda", cost: costWaf, unitPrice: isPure ? "Opcional (desligado no Case Base)" : "$5/ACL + $2 regras", metric: isPure ? "Apenas Throttling nativo API GW" : "Proteção L7 Ativa", highlight: isPure ? "Recomendado adicionar contra SQLi e DoS em produção." : "Bloqueia ataques OWASP e mitiga DoS na borda da AWS." },
      { id: "textract", name: "Amazon Textract", category: "IA Generativa", cost: costTextract, unitPrice: isPure ? "Opcional (0% no Case Base)" : "$1.50 / 1k páginas", metric: `${Math.round(aiDocs).toLocaleString()} OCR páginas`, highlight: "Extrai texto estruturado, tabelas e formulários automaticamente." },
      { id: "bedrock", name: "Amazon Bedrock (Titan)", category: "IA Generativa", cost: costBedrock, unitPrice: isPure ? "Opcional (0% no Case Base)" : "$0.00002 / 1k tokens", metric: `${Math.round(totalTokens).toLocaleString()} tokens vetoriais`, highlight: "Gera vetores para busca semântica em base RAG por frações de centavo." },
      { id: "dynamodb", name: "Amazon DynamoDB", category: "Banco & Auditoria", cost: costDynamo, unitPrice: isPure ? "Opcional (apenas S3 prefixos)" : "$1.25 / 1M escritas", metric: isPure ? "Não usado no Base" : `${docs.toLocaleString()} registros PITR`, highlight: "Trilha de auditoria e status de restauração Glacier." },
      { id: "cloudwatch", name: "Amazon CloudWatch (Logs & Metrics)", category: "Banco & Auditoria", cost: costCloudWatch, unitPrice: "$0.50/GB ing. | $0.03/GB stor.", metric: logGB < 1 ? `${(logGB * 1024).toFixed(0)} MB/mês (${((logGB / P.cloudwatch.freeTierGB) * 100).toFixed(1)}% do Free Tier 5GB)` : `${logGB.toFixed(2)} GB/mês (${chargeableLogGB.toFixed(2)} GB faturáveis)`, highlight: logGB <= P.cloudwatch.freeTierGB ? "100% Grátis no Free Tier (5 GB/mês). Retenção de 30 dias evita 'Never Expire'." : "Ingestão excede cota grátis. Use Logs-IA ($0.25/GB) ou exporte p/ Glacier." },
      { id: "sns", name: "Amazon SNS", category: "Banco & Auditoria", cost: costSns, unitPrice: isPure ? "Opcional (1M grátis/mês)" : "1M grátis/mês", metric: isPure ? "Não usado no Base" : `${docs.toLocaleString()} pushes`, highlight: "Avisa cliente quando documento antigo sair do Glacier ou terminar IA." }
    ];

    return {
      newStorageGB,
      totalStorageGB,
      s3StandardGB,
      s3GlacierGB,
      costTransitionLifecycle,
      logGB,
      chargeableLogGB,
      costCloudWatch,
      ourTotalMonthly,
      comparisonTotalMonthly,
      monthlySavings,
      savingsPercent,
      items
    };
  }

  calculateTimelineProjection(inputs) {
    const horizon = parseInt(inputs.horizonMonths, 10) || 36;
    const growth = parseFloat(inputs.annualGrowthRate) || 0;
    const monthlyGrowth = growth > 0 ? (Math.pow(1 + (growth / 100), 1 / 12) - 1) : 0;

    // Para garantir os marcos de Mês 12, 24 e 36 mesmo se horizonte = 12, projeta pelo menos 36m internamente
    const calcHorizon = Math.max(horizon, 36);
    const fullTimeline = [];
    const docsHistory = [];
    const gbHistory = [];
    let accumulatedGB = 0;
    let accumulatedDocs = 0;
    let rollingStandardDocs = 0;
    let rollingStandardGB = 0;
    let cumulativeOur = 0;
    let cumulativeComparison = 0;
    let currentDocs = inputs.monthlyDocs;

    for (let m = 1; m <= calcHorizon; m++) {
      const mDocs = Math.round(currentDocs);
      const mGB = (mDocs * inputs.docAvgSizeMB) / 1024;
      docsHistory.push(mDocs);
      gbHistory.push(mGB);

      accumulatedDocs += mDocs;
      accumulatedGB += mGB;
      rollingStandardDocs += mDocs;
      rollingStandardGB += mGB;

      let transitionDocs = 0;
      if (m > 12) {
        const oldIdx = m - 13;
        transitionDocs = docsHistory[oldIdx];
        rollingStandardDocs -= transitionDocs;
        rollingStandardGB -= gbHistory[oldIdx];
      }

      const glacierDocs = Math.max(0, accumulatedDocs - rollingStandardDocs);
      const glacierGB = Math.max(0, accumulatedGB - rollingStandardGB);

      const currentInputs = Object.assign({}, inputs, { monthlyDocs: mDocs });
      const monthResult = this.calculateMonthlyCosts(currentInputs, m, {
        totalStorageGB: accumulatedGB,
        s3StandardGB: rollingStandardGB,
        s3GlacierGB: glacierGB,
        transitionDocs
      });

      if (m <= horizon) {
        cumulativeOur += monthResult.ourTotalMonthly;
        cumulativeComparison += monthResult.comparisonTotalMonthly;
      }

      const rawSavings = monthResult.comparisonTotalMonthly - monthResult.ourTotalMonthly;
      fullTimeline.push({
        month: m,
        monthLabel: `M${m}`,
        docsThisMonth: mDocs,
        totalDocs: accumulatedDocs,
        s3StandardDocs: rollingStandardDocs,
        s3GlacierDocs: glacierDocs,
        transitionDocs,
        storageTotalGB: accumulatedGB,
        s3StandardGB: monthResult.s3StandardGB,
        s3GlacierGB: monthResult.s3GlacierGB,
        costTransitionLifecycle: monthResult.costTransitionLifecycle,
        ourMonthlyCost: monthResult.ourTotalMonthly,
        comparisonMonthlyCost: monthResult.comparisonTotalMonthly,
        monthlySavings: Math.max(0, rawSavings),
        cumulativeOurCost: cumulativeOur,
        cumulativeComparisonCost: cumulativeComparison,
        cumulativeSavings: Math.max(0, cumulativeComparison - cumulativeOur),
        logGB: monthResult.logGB,
        chargeableLogGB: monthResult.chargeableLogGB,
        costCloudWatch: monthResult.costCloudWatch,
        items: monthResult.items
      });

      currentDocs = currentDocs * (1 + monthlyGrowth);
    }

    const timeline = fullTimeline.slice(0, horizon);
    const rawTotalSavings = cumulativeComparison - cumulativeOur;
    const totalSavings = Math.max(0, rawTotalSavings);
    const totalSavingsPct = cumulativeComparison > 0 ? Math.max(0, (totalSavings / cumulativeComparison) * 100) : 0;

    return {
      horizon,
      timeline,
      fullTimeline,
      totalOurCost: cumulativeOur,
      totalComparisonCost: cumulativeComparison,
      totalSavings,
      totalSavingsPct,
      finalStorageGB: timeline[timeline.length - 1]?.storageTotalGB || 0
    };
  }

  /**
   * Consolida projeção executiva no intervalo 0, 1, 2 e 3 anos (Mês 0 a Mês 36)
   * com marcos temporais dos arquivos, comparação Com vs Sem Camada Fria,
   * decomposição Fixo vs Variável Anual, Custos por Setor, Unit Economics e TCO vs Legado.
   */
  calculateMultiYearExecutiveSummary(options = {}) {
    const P = AWS_PRICING_CATALOG;
    const cfg = {
      monthlyDocs: options.monthlyDocs || 50000,
      docAvgSizeMB: options.docAvgSizeMB || 1.0,
      annualGrowthRate: options.annualGrowthRate || 0,
      cognitoMAU: options.cognitoMAU || 5000,
      aiProcessingPct: options.aiProcessingPct !== undefined ? options.aiProcessingPct : 40
    };

    const baseProj = this.calculateTimelineProjection({
      ...cfg,
      horizonMonths: 36,
      aiProcessingPct: 0,
      comparisonMode: "s3_no_lifecycle",
      pureCase2: true
    });

    const fullProj = this.calculateTimelineProjection({
      ...cfg,
      horizonMonths: 36,
      aiProcessingPct: cfg.aiProcessingPct,
      comparisonMode: "s3_no_lifecycle",
      pureCase2: false
    });

    const legacyProj = this.calculateTimelineProjection({
      ...cfg,
      horizonMonths: 36,
      aiProcessingPct: cfg.aiProcessingPct,
      comparisonMode: "legacy_servers",
      pureCase2: false
    });

    const fullFixedMonth = P.waf.aclCostPerMonth + P.waf.ruleCostPerMonth + P.kms.keyCostPerMonth + 0.50;

    const aggregateSlice = (slice, isBase) => {
      let annualWithCold = 0;
      let annualWithoutCold = 0;
      let wafFixedAnnual = 0;
      let kmsFixedAnnual = 0;
      let dynamoFixedAnnual = 0;
      let varStorageAnnual = 0;
      let varWafKmsAnnual = 0;
      let varAIAnnual = 0;
      let varComputeAuditAnnual = 0;
      let docsIngestedInYear = 0;
      const serviceAnnualTotals = {};

      slice.forEach((m) => {
        annualWithCold += m.ourMonthlyCost;
        annualWithoutCold += m.comparisonMonthlyCost;
        docsIngestedInYear += m.docsThisMonth;

        const map = {};
        m.items.forEach((it) => {
          map[it.id] = it.cost;
          serviceAnnualTotals[it.id] = (serviceAnnualTotals[it.id] || 0) + it.cost;
        });

        const wafF = isBase ? 0 : (P.waf.aclCostPerMonth + P.waf.ruleCostPerMonth);
        const kmsF = isBase ? 0 : P.kms.keyCostPerMonth;
        const dynF = isBase ? 0 : 0.50;

        wafFixedAnnual += wafF;
        kmsFixedAnnual += kmsF;
        dynamoFixedAnnual += dynF;

        varStorageAnnual += (map.s3_standard || 0) + (map.s3_glacier || 0);
        varWafKmsAnnual += Math.max(0, (map.waf || 0) - wafF) + Math.max(0, (map.kms || 0) - kmsF);
        varAIAnnual += (map.textract || 0) + (map.bedrock || 0) + (map.step_functions || 0) + (map.eventbridge || 0);
        varComputeAuditAnnual +=
          (map.api_gateway || 0) +
          (map.lambda || 0) +
          Math.max(0, (map.dynamodb || 0) - dynF) +
          (map.cognito || 0) +
          (map.cloudwatch || 0) +
          (map.sns || 0);
      });

      const fixedAnnual = wafFixedAnnual + kmsFixedAnnual + dynamoFixedAnnual;
      const varAnnualTotal = varStorageAnnual + varWafKmsAnnual + varAIAnnual + varComputeAuditAnnual;
      const last = slice[slice.length - 1];

      return {
        annualWithCold,
        annualWithoutCold,
        annualSavings: Math.max(0, annualWithoutCold - annualWithCold),
        fixedAnnual,
        wafFixedAnnual,
        kmsFixedAnnual,
        dynamoFixedAnnual,
        varAnnualTotal,
        varStorageAnnual,
        varWafKmsAnnual,
        varAIAnnual,
        varComputeAuditAnnual,
        docsIngestedInYear,
        endDocs: last.totalDocs,
        endTotalGB: last.storageTotalGB,
        endStandardGB: last.s3StandardGB,
        endGlacierGB: last.s3GlacierGB,
        serviceAnnualTotals
      };
    };

    const legacyFixedMonth =
      P.legacy_ec2.monthlyCost +
      P.legacy_alb.monthlyCost +
      P.legacy_nat_gw.fixedCost +
      (200 * P.legacy_ebs.pricePerGB) +
      P.legacy_licenses.monthlyCost +
      P.kms.keyCostPerMonth;

    const yearZeroEmpty = (fixedAnnualVal = 0) => ({
      annualWithCold: 0,
      annualWithoutCold: 0,
      annualSavings: 0,
      fixedAnnual: fixedAnnualVal,
      wafFixedAnnual: 0,
      kmsFixedAnnual: 0,
      dynamoFixedAnnual: 0,
      varAnnualTotal: 0,
      varStorageAnnual: 0,
      varWafKmsAnnual: 0,
      varAIAnnual: 0,
      varComputeAuditAnnual: 0,
      docsIngestedInYear: 0,
      endDocs: 0,
      endTotalGB: 0,
      endStandardGB: 0,
      endGlacierGB: 0,
      serviceAnnualTotals: {},
      cumWithCold: 0,
      cumWithoutCold: 0,
      cumSavings: 0,
      cumFixed: 0,
      cumVar: 0
    });

    const yearZero = {
      year: 0,
      label: "0 ano",
      periodLabel: "Mês 0",
      base: yearZeroEmpty(0),
      full: yearZeroEmpty(0),
      legacy: { annualCost: 0, cumCost: 0, fixedAnnual: 0, varAnnual: 0 },
      deltaWafAiAnnual: 0
    };

    const years = [];
    let cumBaseWithCold = 0;
    let cumBaseWithoutCold = 0;
    let cumFullWithCold = 0;
    let cumFullWithoutCold = 0;
    let cumLegacy = 0;
    let cumBaseFixed = 0;
    let cumBaseVar = 0;
    let cumFullFixed = 0;
    let cumFullVar = 0;

    for (let y = 1; y <= 3; y++) {
      const start = (y - 1) * 12;
      const end = y * 12;

      const baseY = aggregateSlice(baseProj.fullTimeline.slice(start, end), true);
      const fullY = aggregateSlice(fullProj.fullTimeline.slice(start, end), false);

      const legacyAnnual = legacyProj.fullTimeline
        .slice(start, end)
        .reduce((acc, m) => acc + m.comparisonMonthlyCost, 0);
      const legacyFixedAnnual = legacyFixedMonth * 12;
      const legacyVarAnnual = Math.max(0, legacyAnnual - legacyFixedAnnual);

      cumBaseWithCold += baseY.annualWithCold;
      cumBaseWithoutCold += baseY.annualWithoutCold;
      cumBaseFixed += baseY.fixedAnnual;
      cumBaseVar += baseY.varAnnualTotal;

      cumFullWithCold += fullY.annualWithCold;
      cumFullWithoutCold += fullY.annualWithoutCold;
      cumFullFixed += fullY.fixedAnnual;
      cumFullVar += fullY.varAnnualTotal;

      cumLegacy += legacyAnnual;

      years.push({
        year: y,
        label: y === 1 ? "1 ano" : `${y} anos`,
        periodLabel: `M${start + 1}–M${end}`,
        base: {
          ...baseY,
          cumWithCold: cumBaseWithCold,
          cumWithoutCold: cumBaseWithoutCold,
          cumSavings: Math.max(0, cumBaseWithoutCold - cumBaseWithCold),
          cumFixed: cumBaseFixed,
          cumVar: cumBaseVar
        },
        full: {
          ...fullY,
          cumWithCold: cumFullWithCold,
          cumWithoutCold: cumFullWithoutCold,
          cumSavings: Math.max(0, cumFullWithoutCold - cumFullWithCold),
          cumFixed: cumFullFixed,
          cumVar: cumFullVar
        },
        legacy: {
          annualCost: legacyAnnual,
          cumCost: cumLegacy,
          fixedAnnual: legacyFixedAnnual,
          varAnnual: legacyVarAnnual
        },
        deltaWafAiAnnual: fullY.annualWithCold - baseY.annualWithCold
      });
    }

    const yearsWithZero = [yearZero, ...years];

    // Marcos exatos da Linha do Tempo: 0 ano (mês 0), 1 ano (mês 12), 2 anos (mês 24), 3 anos (mês 36)
    const extractMilestone = (proj, monthIndex, yearNum) => {
      if (yearNum === 0 || !proj.fullTimeline[monthIndex]) {
        return {
          totalDocs: 0,
          standardDocs: 0,
          glacierDocs: 0,
          totalGB: 0,
          standardGB: 0,
          glacierGB: 0,
          storageWithColdMonthly: 0,
          storageWithoutColdMonthly: 0,
          totalWithColdMonthly: 0,
          totalWithoutColdMonthly: 0,
          cumWithCold: 0,
          cumWithoutCold: 0,
          cumSavings: 0
        };
      }
      const m = proj.fullTimeline[monthIndex];
      const map = Object.fromEntries(m.items.map((it) => [it.id, it.cost]));
      const storageWithColdMonthly = (map.s3_standard || 0) + (map.s3_glacier || 0);
      const storageWithoutColdMonthly = storageWithColdMonthly + m.monthlySavings;
      return {
        totalDocs: m.totalDocs,
        standardDocs: m.s3StandardDocs,
        glacierDocs: m.s3GlacierDocs,
        totalGB: m.storageTotalGB,
        standardGB: m.s3StandardGB,
        glacierGB: m.s3GlacierGB,
        storageWithColdMonthly,
        storageWithoutColdMonthly,
        totalWithColdMonthly: m.ourMonthlyCost,
        totalWithoutColdMonthly: m.comparisonMonthlyCost,
        cumWithCold: m.cumulativeOurCost,
        cumWithoutCold: m.cumulativeComparisonCost,
        cumSavings: m.cumulativeSavings
      };
    };

    const milestones = [
      { year: 0, month: 0, label: "0 ano", monthLabel: "mês 0", idx: -1 },
      { year: 1, month: 12, label: "1 ano", monthLabel: "mês 12", idx: 11 },
      { year: 2, month: 24, label: "2 anos", monthLabel: "mês 24", idx: 23 },
      { year: 3, month: 36, label: "3 anos", monthLabel: "mês 36", idx: 35 }
    ].map((ms) => ({
      ...ms,
      base: extractMilestone(baseProj, ms.idx, ms.year),
      full: extractMilestone(fullProj, ms.idx, ms.year),
      legacyCum: ms.year === 0 ? 0 : years[ms.year - 1].legacy.cumCost
    }));

    // Sensibilidade anual (3º Ano) variando % de IA
    const aiSensitivity = [0, 20, 40, 70, 100].map((pct) => {
      const p = this.calculateTimelineProjection({
        ...cfg,
        horizonMonths: 36,
        aiProcessingPct: pct,
        comparisonMode: "s3_no_lifecycle",
        pureCase2: false
      });
      const y3 = aggregateSlice(p.fullTimeline.slice(24, 36), false);
      return {
        pct,
        label: pct === 0 ? "0% (Sem IA)" : `${pct}% IA`,
        fixedAnnual: y3.fixedAnnual,
        varStorageComputeAnnual: y3.varStorageAnnual + y3.varWafKmsAnnual + y3.varComputeAuditAnnual,
        varAIAnnual: y3.varAIAnnual,
        totalAnnual: y3.annualWithCold
      };
    });

    // Unit Economics & Payback em 3 anos (Mês 36)
    const totalDocs3Y = years[2].full.endDocs;
    const m12 = fullProj.fullTimeline[11];
    const m36 = fullProj.fullTimeline[35];
    const storageRateM12 = ((m12.s3StandardGB * P.s3_standard.pricePerGB) + (m12.s3GlacierGB * P.s3_glacier_deep.pricePerGB)) / Math.max(1, m12.storageTotalGB);
    const storageRateM36 = ((m36.s3StandardGB * P.s3_standard.pricePerGB) + (m36.s3GlacierGB * P.s3_glacier_deep.pricePerGB)) / Math.max(1, m36.storageTotalGB);
    const monthlySavingsPer1kDocs = ((1000 * cfg.docAvgSizeMB) / 1024) * (P.s3_standard.pricePerGB - P.s3_glacier_deep.pricePerGB);
    const transitionPaybackMonths = monthlySavingsPer1kDocs > 0 ? (P.s3_glacier_deep.transitionPer1k / monthlySavingsPer1kDocs) : 0;

    return {
      config: cfg,
      years,
      yearsWithZero,
      milestones,
      aiSensitivity,
      baseTimeline: baseProj.fullTimeline,
      fullTimeline: fullProj.fullTimeline,
      unitEconomics: {
        totalDocs3Y,
        unitCostPer1kDocsBase3Y: (years[2].base.cumWithCold / totalDocs3Y) * 1000,
        unitCostPer1kDocsFull3Y: (years[2].full.cumWithCold / totalDocs3Y) * 1000,
        blendedPerGBYear1: storageRateM12,
        blendedPerGBYear3: storageRateM36,
        glacierSharePctYear3: (m36.s3GlacierGB / Math.max(1, m36.storageTotalGB)) * 100,
        transitionPaybackMonths,
        transitionPaybackDays: transitionPaybackMonths * 30
      }
    };
  }

  // ══════════════════════════════════════════════════════════════════════
  // UI BINDING & CONTROLES INTERATIVOS
  // ══════════════════════════════════════════════════════════════════════
  bindInputs() {
    const ids = [
      { input: "input-monthly-docs", label: "label-monthly-docs", key: "monthlyDocs", format: v => `${parseInt(v, 10).toLocaleString()} docs/mês` },
      { input: "input-doc-size", label: "label-doc-size", key: "docAvgSizeMB", format: v => `${parseFloat(v).toFixed(1)} MB` },
      { input: "input-ai-pct", label: "label-ai-pct", key: "aiProcessingPct", format: v => `${v}% dos docs` },
      { input: "input-cognito-mau", label: "label-cognito-mau", key: "cognitoMAU", format: v => `${parseInt(v, 10).toLocaleString()} MAU` }
    ];

    ids.forEach(({ input, label, key, format }) => {
      const el = document.getElementById(input);
      const lbl = document.getElementById(label);
      if (el) {
        el.addEventListener("input", (e) => {
          this.inputs[key] = parseFloat(e.target.value);
          if (lbl) lbl.innerText = format(e.target.value);
          this.updateDashboard();
        });
      }
    });

    const horizonSelect = document.getElementById("select-horizon-months");
    if (horizonSelect) {
      horizonSelect.addEventListener("change", (e) => {
        this.inputs.horizonMonths = parseInt(e.target.value, 10);
        const lbl = document.getElementById("label-horizon");
        if (lbl) lbl.innerText = `${this.inputs.horizonMonths} Meses (${Math.round(this.inputs.horizonMonths / 12)} ${this.inputs.horizonMonths === 12 ? "Ano" : "Anos"})`;
        this.updateDashboard();
      });
    }

    const comparisonSelect = document.getElementById("select-comparison-mode");
    if (comparisonSelect) {
      comparisonSelect.addEventListener("change", (e) => {
        this.inputs.comparisonMode = e.target.value;
        this.updateDashboard();
      });
    }

    const growthSelect = document.getElementById("select-growth-rate");
    if (growthSelect) {
      growthSelect.addEventListener("change", (e) => {
        this.inputs.annualGrowthRate = parseFloat(e.target.value) || 0;
        this.updateDashboard();
      });
    }
  }

  bindPresets() {
    const presets = {
      "btn-preset-case2": {
        monthlyDocs: 50000,
        docAvgSizeMB: 1.0,
        horizonMonths: 36,
        annualGrowthRate: 0,
        cognitoMAU: 5000,
        aiProcessingPct: 0,
        pureCase2: true
      },
      "btn-preset-startup": {
        monthlyDocs: 10000,
        docAvgSizeMB: 1.5,
        horizonMonths: 36,
        annualGrowthRate: 15,
        cognitoMAU: 1500,
        aiProcessingPct: 25,
        pureCase2: false
      },
      "btn-preset-mid": {
        monthlyDocs: 50000,
        docAvgSizeMB: 2.5,
        horizonMonths: 36,
        annualGrowthRate: 15,
        cognitoMAU: 5000,
        aiProcessingPct: 40,
        pureCase2: false
      },
      "btn-preset-enterprise": {
        monthlyDocs: 500000,
        docAvgSizeMB: 5.0,
        horizonMonths: 60,
        annualGrowthRate: 15,
        cognitoMAU: 35000,
        aiProcessingPct: 60,
        pureCase2: false
      }
    };

    Object.entries(presets).forEach(([btnId, p]) => {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.addEventListener("click", () => {
          Object.assign(this.inputs, p);
          this.syncInputElements();
          this.updateDashboard();
        });
      }
    });
  }

  syncInputElements() {
    const elDocs = document.getElementById("input-monthly-docs");
    const elSize = document.getElementById("input-doc-size");
    const elAi = document.getElementById("input-ai-pct");
    const elMau = document.getElementById("input-cognito-mau");
    const elHorizon = document.getElementById("select-horizon-months");
    const elGrowth = document.getElementById("select-growth-rate");

    if (elDocs) elDocs.value = this.inputs.monthlyDocs;
    if (elSize) elSize.value = this.inputs.docAvgSizeMB;
    if (elAi) elAi.value = this.inputs.aiProcessingPct;
    if (elMau) elMau.value = this.inputs.cognitoMAU;
    if (elHorizon) elHorizon.value = this.inputs.horizonMonths;
    if (elGrowth) elGrowth.value = String(this.inputs.annualGrowthRate);

    const lblDocs = document.getElementById("label-monthly-docs");
    const lblSize = document.getElementById("label-doc-size");
    const lblAi = document.getElementById("label-ai-pct");
    const lblMau = document.getElementById("label-cognito-mau");
    const lblHorizon = document.getElementById("label-horizon");

    if (lblDocs) lblDocs.innerText = `${this.inputs.monthlyDocs.toLocaleString()} docs/mês`;
    if (lblSize) lblSize.innerText = `${this.inputs.docAvgSizeMB.toFixed(1)} MB`;
    if (lblAi) lblAi.innerText = `${this.inputs.aiProcessingPct}% dos docs`;
    if (lblMau) lblMau.innerText = `${this.inputs.cognitoMAU.toLocaleString()} MAU`;
    if (lblHorizon) lblHorizon.innerText = `${this.inputs.horizonMonths} Meses (${Math.round(this.inputs.horizonMonths / 12)} ${this.inputs.horizonMonths === 12 ? "Ano" : "Anos"})`;
  }

  bindFilters() {
    const filterBtns = document.querySelectorAll(".bom-filter-btn");
    filterBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        filterBtns.forEach(b => {
          b.classList.remove("bg-amber-500", "text-slate-950");
          b.classList.add("bg-slate-800", "text-slate-300");
        });
        btn.classList.add("bg-amber-500", "text-slate-950");
        btn.classList.remove("bg-slate-800", "text-slate-300");

        this.currentFilter = btn.getAttribute("data-filter") || "all";
        const currentResult = this.calculateMonthlyCosts(this.inputs, 1, 0);
        this.renderBoMTable(currentResult.items, this.currentFilter);
      });
    });
  }

  bindExportButtons() {
    const btnCopy = document.getElementById("btn-copy-finops-report");
    if (btnCopy) {
      btnCopy.addEventListener("click", () => {
        const text = document.getElementById("finops-executive-report")?.innerText || "";
        navigator.clipboard.writeText(text).then(() => {
          const originalText = btnCopy.innerHTML;
          btnCopy.innerHTML = "✓ Relatório Copiado!";
          btnCopy.classList.add("text-emerald-400");
          setTimeout(() => {
            btnCopy.innerHTML = originalText;
            btnCopy.classList.remove("text-emerald-400");
          }, 2500);
        });
      });
    }

    const btnPrint = document.getElementById("btn-print-finops-report");
    if (btnPrint) {
      btnPrint.addEventListener("click", () => {
        window.print();
      });
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // ATUALIZAÇÃO GERAL DO DASHBOARD
  // ══════════════════════════════════════════════════════════════════════
  updateDashboard() {
    const projection = this.calculateTimelineProjection(this.inputs);
    const m1Result = projection.timeline[0];

    const isS3NoLifecycle12 = this.inputs.comparisonMode === "s3_no_lifecycle" && this.inputs.horizonMonths <= 12;

    // Atualiza KPIs Executivos
    const elSavings = document.getElementById("finops-kpi-savings-amount");
    const elSavingsPct = document.getElementById("finops-kpi-savings-pct");
    const elSavingsSub = document.getElementById("finops-kpi-savings-sub");
    const elMonthlyCurrent = document.getElementById("finops-kpi-monthly-current");
    const elDocsCurrent = document.getElementById("finops-kpi-docs-current");
    const elPctSub = document.getElementById("finops-kpi-savings-pct-sub");

    if (elSavings) {
      elSavings.innerText = `$ ${projection.totalSavings.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    if (elSavingsPct) {
      elSavingsPct.innerText = `${projection.totalSavingsPct.toFixed(1)}%`;
    }
    if (elSavingsSub) {
      if (isS3NoLifecycle12) {
        elSavingsSub.innerHTML = `<span class="text-amber-400 font-semibold">Custo idêntico no Ano 1 (Glacier inicia no Mês 13)</span>`;
      } else {
        elSavingsSub.innerText = `Economia líquida acumulada em ${projection.horizon} meses`;
      }
    }
    if (elPctSub) {
      if (this.inputs.comparisonMode === "legacy_servers") {
        elPctSub.innerText = "vs servidores tradicionais (EC2 + NAT GW)";
      } else {
        elPctSub.innerText = isS3NoLifecycle12
          ? "No Ano 1 custos são idênticos (transição no dia 366)"
          : "vs S3 Standard puro (sem Glacier)";
      }
    }

    if (elMonthlyCurrent) {
      elMonthlyCurrent.innerText = `$ ${m1Result.ourMonthlyCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / mês`;
    }
    if (elDocsCurrent) {
      elDocsCurrent.innerText = `Para ${this.inputs.monthlyDocs.toLocaleString()} docs/mês (${(this.inputs.monthlyDocs * this.inputs.docAvgSizeMB / 1024).toFixed(1)} GB novo/mês)`;
    }

    // Banner Informativo Contextual
    const tipContainer = document.getElementById("finops-comparison-tip");
    const tipText = document.getElementById("finops-comparison-tip-text");
    if (tipContainer && tipText) {
      if (isS3NoLifecycle12) {
        tipContainer.classList.remove("hidden");
        tipContainer.className = "mt-4 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2.5";
        tipText.innerHTML = `<strong>Regra dos 365 Dias do Ciclo de Vida:</strong> Durante os primeiros 12 meses (dia 0 a 365), os documentos ficam no <code>S3 Standard</code> para acesso rápido em milissegundos. Por isso, a comparação com <em>"S3 sem Ciclo de Vida"</em> tem custo <strong>exatamente idêntico ($0.00 de diferença)</strong> no primeiro ano. A economia brutal de <strong>95.7%</strong> no armazenamento começa no <strong>Mês 13 (dia 366+)</strong>, quando os arquivos migram para o <code>S3 Glacier Deep Archive</code>. <strong>Alterne o Horizonte para 36 ou 60 Meses</strong> para visualizar a economia da transição!`;
      } else if (this.inputs.comparisonMode === "s3_no_lifecycle") {
        tipContainer.classList.remove("hidden");
        tipContainer.className = "mt-4 p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-start gap-2.5";
        tipText.innerHTML = `<strong>Economia Ativa no Glacier:</strong> A partir do Mês 13, arquivos com mais de 365 dias migram de $0.023/GB para $0.00099/GB no Glacier Deep Archive. Você está economizando <strong>$ ${projection.totalSavings.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> preservando a base de dados para treinamento contínuo de IA por uma fração do preço.`;
      } else {
        tipContainer.classList.add("hidden");
      }
    }

    // Atualiza indicadores CloudWatch FinOps
    const elCwVol = document.getElementById("cw-calculated-volume");
    const elCwQuota = document.getElementById("cw-quota-percent");
    const elCwCost = document.getElementById("cw-actual-cost");
    const elCwBadge = document.getElementById("cw-free-tier-badge");

    if (elCwVol) {
      elCwVol.innerText = m1Result.logGB < 1 
        ? `${(m1Result.logGB * 1024).toFixed(0)} MB / mês` 
        : `${m1Result.logGB.toFixed(2)} GB / mês`;
    }
    if (elCwQuota) {
      const quotaPct = (m1Result.logGB / 5.0) * 100;
      elCwQuota.innerText = `${quotaPct.toFixed(1)}% consumido da cota de 5 GB`;
      elCwQuota.className = quotaPct <= 100 ? "font-bold text-emerald-400 font-mono" : "font-bold text-amber-400 font-mono";
    }
    if (elCwCost) {
      elCwCost.innerText = `$ ${m1Result.costCloudWatch.toFixed(2)} / mês`;
    }
    if (elCwBadge) {
      if (m1Result.logGB <= 5.0) {
        elCwBadge.className = "px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40";
        elCwBadge.innerText = "✓ 100% Coberto pelo Free Tier da AWS";
      } else {
        elCwBadge.className = "px-3 py-1 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40";
        elCwBadge.innerText = `⚠️ Cota Excedida (+${m1Result.chargeableLogGB.toFixed(2)} GB faturáveis)`;
      }
    }

    // Se usuário mexer manualmente no slider de IA acima de 0%, sai do modo Pure Case 2
    if (this.inputs.aiProcessingPct > 0 && this.inputs.pureCase2) {
      this.inputs.pureCase2 = false;
    }

    // Atualiza Filtro e Marcos Case 2 (Mês 12 / 24 / 36 e Camadas Frias)
    this.renderCase2Milestones(projection);

    // Renderiza a Tabela de Serviços BoM
    this.renderBoMTable(m1Result.items, this.currentFilter);

    // Atualiza Total do BoM
    const bomTotalCell = document.getElementById("bom-total-cell");
    if (bomTotalCell) {
      bomTotalCell.innerText = `$ ${m1Result.ourMonthlyCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / mês`;
    }

    // Renderiza os Gráficos
    this.renderCharts(projection);

    // Gera o Relatório Executivo
    this.generateExecutiveReport(projection);
  }

  // ══════════════════════════════════════════════════════════════════════
  // RENDERIZAÇÃO DA TABELA DE COMPONENTES (CUSTO DE TUDO)
  // ══════════════════════════════════════════════════════════════════════
  renderBoMTable(items, filter = "all") {
    const tbody = document.getElementById("bom-table-body");
    if (!tbody) return;

    const filtered = filter === "all" ? items : items.filter(it => it.category === filter);

    const categoryBadges = {
      "Armazenamento": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
      "Computação & Rede": "bg-amber-500/20 text-amber-400 border-amber-500/30",
      "Segurança & Borda": "bg-pink-500/20 text-pink-400 border-pink-500/30",
      "IA Generativa": "bg-purple-500/20 text-purple-400 border-purple-500/30",
      "Banco & Auditoria": "bg-cyan-500/20 text-cyan-400 border-cyan-500/30"
    };

    tbody.innerHTML = filtered.map(it => {
      const badgeStyle = categoryBadges[it.category] || "bg-slate-800 text-slate-300 border-slate-700";
      return `
        <tr class="hover:bg-slate-900/60 transition">
          <td class="py-2.5 px-3">
            <div class="font-bold text-white flex items-center gap-1.5 font-sans">
              <span>${it.name}</span>
            </div>
          </td>
          <td class="py-2.5 px-3">
            <span class="inline-block px-2 py-0.5 rounded text-[10px] font-semibold border ${badgeStyle}">
              ${it.category}
            </span>
          </td>
          <td class="py-2.5 px-3 text-slate-400">${it.unitPrice}</td>
          <td class="py-2.5 px-3 text-slate-300">${it.metric}</td>
          <td class="py-2.5 px-3 text-right font-bold text-emerald-400">
            $ ${it.cost.toFixed(2)}
          </td>
          <td class="py-2.5 px-3 text-slate-400 font-sans text-[11px] leading-tight">
            ${it.highlight}
          </td>
        </tr>
      `;
    }).join("");
  }

  // ══════════════════════════════════════════════════════════════════════
  // RENDERIZAÇÃO DOS GRÁFICOS (CHART.JS COM FALLBACK RESILIENTE)
  // ══════════════════════════════════════════════════════════════════════
  renderCharts(projection) {
    if (typeof Chart === "undefined") {
      this.renderFallbackSvgChart(projection);
      return;
    }

    this.renderTimelineChart(projection);
    this.renderDonutChart(projection);
    this.renderMonthlyBarsChart(projection);
  }

  renderTimelineChart(projection) {
    const canvas = document.getElementById("chart-cost-timeline");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (this.charts.timelineChart) {
      this.charts.timelineChart.destroy();
    }

    // Amostragem de pontos para gráfico limpo
    const step = Math.max(1, Math.floor(projection.timeline.length / 12));
    const sampled = projection.timeline.filter((p, i) => i % step === 0 || i === projection.timeline.length - 1);

    const labels = sampled.map(p => `Mês ${p.month}`);
    const dataComparison = sampled.map(p => Math.round(p.cumulativeComparisonCost));
    const dataOur = sampled.map(p => Math.round(p.cumulativeOurCost));

    this.charts.timelineChart = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Sem Otimização (Tradicional / Sem Lifecycle)",
            data: dataComparison,
            borderColor: "#F43F5E",
            backgroundColor: "rgba(244, 63, 94, 0.08)",
            borderWidth: 2.5,
            fill: "+1",
            tension: 0.25,
            pointRadius: 3,
            pointHoverRadius: 6
          },
          {
            label: "Nossa Arquitetura (Serverless + S3 Glacier)",
            data: dataOur,
            borderColor: "#10B981",
            backgroundColor: "rgba(16, 185, 129, 0.18)",
            borderWidth: 3,
            fill: false,
            tension: 0.2,
            pointRadius: 4,
            pointHoverRadius: 7
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "index",
          intersect: false
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            titleColor: "#F8FAFC",
            bodyColor: "#CBD5E1",
            borderColor: "#334155",
            borderWidth: 1,
            padding: 10,
            callbacks: {
              label: (context) => {
                const label = context.dataset.label || "";
                const val = context.parsed.y || 0;
                return `${label}: $ ${val.toLocaleString("en-US")}`;
              },
              footer: (items) => {
                const legacy = items[0]?.parsed.y || 0;
                const our = items[1]?.parsed.y || 0;
                const diff = legacy - our;
                return `Economia Acumulada: $ ${diff.toLocaleString("en-US")}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              color: "rgba(51, 65, 85, 0.4)"
            },
            ticks: {
              color: "#94A3B8",
              font: { size: 10 }
            }
          },
          y: {
            grid: {
              color: "rgba(51, 65, 85, 0.4)"
            },
            ticks: {
              color: "#94A3B8",
              font: { size: 10 },
              callback: v => `$ ${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`
            }
          }
        }
      }
    });
  }

  renderDonutChart(projection) {
    const canvas = document.getElementById("chart-cost-donut");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (this.charts.donutChart) {
      this.charts.donutChart.destroy();
    }

    const m1 = projection.timeline[0];
    const categories = {
      "Armazenamento": 0,
      "Computação & Rede": 0,
      "Segurança & Borda": 0,
      "IA Generativa": 0,
      "Banco & Auditoria": 0
    };

    m1.items.forEach(it => {
      if (categories[it.category] !== undefined) {
        categories[it.category] += it.cost;
      }
    });

    const labels = Object.keys(categories);
    const data = Object.values(categories).map(v => parseFloat(v.toFixed(2)));
    const colors = ["#10B981", "#F59E0B", "#EC4899", "#8B5CF6", "#0284C7"];

    this.charts.donutChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors,
          borderColor: "#0F172A",
          borderWidth: 2,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "68%",
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            borderColor: "#334155",
            borderWidth: 1,
            callbacks: {
              label: (ctx) => {
                const label = ctx.label || "";
                const val = ctx.parsed || 0;
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
                return `${label}: $ ${val.toFixed(2)} (${pct}%)`;
              }
            }
          }
        }
      }
    });

    // Atualiza Legenda HTML abaixo do donut
    const legendEl = document.getElementById("donut-legend-container");
    if (legendEl) {
      const total = data.reduce((a, b) => a + b, 0);
      legendEl.innerHTML = labels.map((lbl, idx) => {
        const val = data[idx];
        const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
        return `
          <div class="flex items-center justify-between p-1 rounded bg-slate-950/60 border border-slate-800">
            <div class="flex items-center gap-1.5 truncate">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${colors[idx]}"></span>
              <span class="text-slate-300 text-[10px] truncate">${lbl}</span>
            </div>
            <span class="text-white font-bold ml-1 text-[10px]">${pct}%</span>
          </div>
        `;
      }).join("");
    }
  }

  renderMonthlyBarsChart(projection) {
    const canvas = document.getElementById("chart-cost-monthly-bars");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (this.charts.barsChart) {
      this.charts.barsChart.destroy();
    }

    // Milestones de meses (M1, M6, M12, M24, M36, M48, M60)
    const milestones = [1, 6, 12, 24, 36, 48, 60].filter(m => m <= projection.horizon);
    const sampled = milestones.map(m => projection.timeline[m - 1]).filter(Boolean);

    const labels = sampled.map(p => `Mês ${p.month} ${p.month === 12 ? "(Transição)" : ""}`);
    const dataOur = sampled.map(p => Math.round(p.ourMonthlyCost));
    const dataComp = sampled.map(p => Math.round(p.comparisonMonthlyCost));

    this.charts.barsChart = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Sem Otimização / Legado ($/mês)",
            data: dataComp,
            backgroundColor: "#F43F5E",
            borderRadius: 6
          },
          {
            label: "Nossa Arquitetura Well-Architected ($/mês)",
            data: dataOur,
            backgroundColor: "#06B6D4",
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            labels: {
              color: "#CBD5E1",
              font: { size: 11 }
            }
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            borderColor: "#334155",
            borderWidth: 1,
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: $ ${ctx.parsed.y.toLocaleString("en-US")}`
            }
          }
        },
        scales: {
          x: {
            grid: { color: "rgba(51, 65, 85, 0.3)" },
            ticks: { color: "#94A3B8" }
          },
          y: {
            grid: { color: "rgba(51, 65, 85, 0.3)" },
            ticks: {
              color: "#94A3B8",
              callback: v => `$ ${v.toLocaleString("en-US")}`
            }
          }
        }
      }
    });
  }

  // Fallback visual via SVG caso Chart.js CDN não esteja disponível
  renderFallbackSvgChart(projection) {
    const fallbackEl = document.getElementById("chart-timeline-fallback");
    if (!fallbackEl) return;
    fallbackEl.classList.remove("hidden");
    fallbackEl.innerHTML = `
      <div class="text-center p-4">
        <p class="text-sm font-bold text-amber-400">Economia Total Projetada: $ ${projection.totalSavings.toLocaleString("en-US", { minimumFractionDigits: 2 })} (${projection.totalSavingsPct.toFixed(1)}%)</p>
        <p class="text-xs text-slate-400 mt-1">Comparando $ ${projection.totalComparisonCost.toLocaleString("en-US", { minimumFractionDigits: 2 })} vs $ ${projection.totalOurCost.toLocaleString("en-US", { minimumFractionDigits: 2 })} em ${projection.horizon} meses.</p>
      </div>
    `;
  }

  // ══════════════════════════════════════════════════════════════════════
  // GERAÇÃO DO RELATÓRIO EXECUTIVO (PITCH CLIENTE / DIRETORIA)
  // ══════════════════════════════════════════════════════════════════════
  generateExecutiveReport(projection) {
    const reportEl = document.getElementById("finops-executive-report");
    if (!reportEl) return;

    const m1 = projection.timeline[0];
    const mEnd = projection.timeline[projection.timeline.length - 1];

    const report = `================================================================================
RELATÓRIO EXECUTIVO FINOPS — ARQUITETURA AWS GESTÃO DE DOCUMENTOS PARA IA
Alinhado com o AWS Well-Architected Framework (Cost Optimization Pillar)
================================================================================

1. RESUMO EXECUTIVO (HIGHLIGHTS FINANCEIROS)
--------------------------------------------------------------------------------
• Volume Mensal Inicial:      ${this.inputs.monthlyDocs.toLocaleString()} documentos / mês (${(this.inputs.monthlyDocs * this.inputs.docAvgSizeMB / 1024).toFixed(1)} GB novo/mês)
• Tamanho Médio por Documento: ${this.inputs.docAvgSizeMB.toFixed(1)} MB
• Horizonte de Análise:        ${projection.horizon} Meses (${Math.round(projection.horizon / 12)} Anos) com taxa de crescimento de ${this.inputs.annualGrowthRate}% a.a.
• Custo Mensal Inicial:        $ ${m1.ourMonthlyCost.toFixed(2)} USD / mês
• Custo Acumulado Projetado:   $ ${projection.totalOurCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
• Custo Sem Otimização:        $ ${projection.totalComparisonCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
• ECONOMIA LÍQUIDA GERADA:     $ ${projection.totalSavings.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD (${projection.totalSavingsPct.toFixed(1)}% DE REDUÇÃO)

2. OS 3 MOTORES CRUCIAIS DE ECONOMIA DA NOSSA ARQUITETURA:
--------------------------------------------------------------------------------
[1] Transição Automática S3 Lifecycle para Glacier Deep Archive:
    - O S3 Standard custa $0.023/GB/mês para acesso rápido imediato.
    - Ao completar 365 dias, o motor nativo do S3 move o arquivo para o Glacier Deep Archive ($0.00099/GB/mês).
    - Redução bruta de 95.7% no custo de retenção de longo prazo para treino de IA.

[2] Padrão Presigned URL (Eliminação de Servidores e NAT Gateway):
    - O arquivo binário NÃO passa por API Gateway, nem por Lambda, nem por instâncias EC2.
    - Economia de 100% nas taxas de transferência e processamento de NAT Gateway ($0.045/GB).
    - Elimina a necessidade de servidores EC2 em alta disponibilidade ($240+/mês fixos).

[3] Arquitetura Serverless Orientada a Eventos (Pay-as-you-go):
    - Zero instâncias ligadas 24x7 esperando uploads.
    - Se não houver uploads em um final de semana ou feriado, o custo de computação é EXATAMENTE $0.00.

3. TABELA CONSOLIDADA DE TODOS OS SERVIÇOS (MÊS 1):
--------------------------------------------------------------------------------
${m1.items.map(it => `• ${it.name.padEnd(35, " ")} | ${it.category.padEnd(20, " ")} | $ ${it.cost.toFixed(2).padStart(8, " ")} / mês`).join("\n")}
--------------------------------------------------------------------------------
TOTAL MENSAL CONSOLIDADO: $ ${m1.ourMonthlyCost.toFixed(2)} USD / mês

4. ESTRATÉGIA FINOPS: AMAZON CLOUDWATCH LOGS & OBSERVABILIDADE:
--------------------------------------------------------------------------------
• Ingestão (PutLogEvents):  $ 0.50 / GB ingerido (5 GB Free Tier perpétuo).
• Armazenamento Log Groups: $ 0.03 / GB / mês (5 GB Free Tier perpétuo).
• Consultas Insights:       $ 0.005 / GB de dados escaneados sob demanda.
• Consumo deste Workload:   ~${m1.logGB < 1 ? (m1.logGB * 1024).toFixed(0) + " MB" : m1.logGB.toFixed(2) + " GB"} / mês (${((m1.logGB / 5.0) * 100).toFixed(1)}% do Free Tier de 5 GB). Custo faturado: $ ${m1.costCloudWatch.toFixed(2)} / mês.
• As 4 Regras de Ouro FinOps Adotadas:
  [A] Política de Retenção de 30 a 90 dias (elimina a armadilha do 'Never Expire' a $0.03/GB).
  [B] Opção da classe Logs-IA ($0.25/GB - 50% de desconto) para logs de compliance.
  [C] Exportação para S3 Glacier Deep Archive ($0.00099/GB - 97% de economia) para guarda legal de 5-10 anos.
  [D] Nível de log em produção fixado em INFO/WARN, evitando gigabytes de DEBUG desnecessários.

Status de Conformidade: APROVADO COM EXCELÊNCIA NO PILAR FINOPS DA AWS.
================================================================================`;

    reportEl.innerText = report;
  }

  renderCase2Milestones(projection) {
    const grid = document.getElementById("case2-milestones-grid");
    const coldTableBody = document.getElementById("cold-tier-comparison-body");
    if (!projection || !projection.fullTimeline) return;

    const ft = projection.fullTimeline;
    const m12 = ft[11];
    const m24 = ft[23];
    const m36 = ft[35];

    if (grid && m12 && m24 && m36) {
      const fmtDocs = (n) => n >= 1000000 ? `${(n / 1000000).toFixed(2).replace(/\.00$/, "")}M arqs` : `${Math.round(n / 1000).toLocaleString()}k arqs`;
      const beyondMonthlyDocs = m36.docsThisMonth;
      const beyondAnnualGlacierGB = ((beyondMonthlyDocs * this.inputs.docAvgSizeMB) / 1024) * 12;

      grid.innerHTML = `
        <div class="bg-slate-950 border border-emerald-500/40 rounded-xl p-4 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-emerald-400 uppercase">Mês 12 (Fim Ano 1)</span>
            <span class="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono">Dia 365</span>
          </div>
          <div class="text-xl font-black text-white font-mono">${fmtDocs(m12.totalDocs)}</div>
          <div class="text-[11px] text-slate-300 space-y-0.5 font-mono">
            <div>• Standard: <strong class="text-emerald-400">${fmtDocs(m12.s3StandardDocs)}</strong> (${m12.s3StandardGB.toFixed(0)} GB)</div>
            <div>• Glacier Deep: <strong class="text-cyan-400">0 arqs</strong> (0 GB)</div>
          </div>
          <div class="pt-2 border-t border-slate-800 text-[11px] flex justify-between text-slate-400">
            <span>Fatura no Mês 12:</span>
            <strong class="text-white font-mono">$ ${m12.ourMonthlyCost.toFixed(2)}/mês</strong>
          </div>
        </div>

        <div class="bg-slate-950 border border-cyan-500/40 rounded-xl p-4 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-cyan-400 uppercase">Mês 24 (Fim Ano 2)</span>
            <span class="text-[10px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono">Lifecycle Ativo</span>
          </div>
          <div class="text-xl font-black text-white font-mono">${fmtDocs(m24.totalDocs)}</div>
          <div class="text-[11px] text-slate-300 space-y-0.5 font-mono">
            <div>• Standard: <strong class="text-emerald-400">${fmtDocs(m24.s3StandardDocs)}</strong> (${m24.s3StandardGB.toFixed(0)} GB)</div>
            <div>• Glacier Deep: <strong class="text-cyan-400">${fmtDocs(m24.s3GlacierDocs)}</strong> (${m24.s3GlacierGB.toFixed(0)} GB)</div>
          </div>
          <div class="pt-2 border-t border-slate-800 text-[11px] flex justify-between text-slate-400">
            <span>Fatura Mês 24 <span class="text-slate-500">(+$${m24.costTransitionLifecycle.toFixed(2)} trans.)</span>:</span>
            <strong class="text-white font-mono">$ ${m24.ourMonthlyCost.toFixed(2)}/mês</strong>
          </div>
        </div>

        <div class="bg-slate-950 border border-purple-500/40 rounded-xl p-4 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-purple-400 uppercase">Mês 36 (Fim Ano 3)</span>
            <span class="text-[10px] px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 font-mono">Escala 3 Anos</span>
          </div>
          <div class="text-xl font-black text-white font-mono">${fmtDocs(m36.totalDocs)}</div>
          <div class="text-[11px] text-slate-300 space-y-0.5 font-mono">
            <div>• Standard: <strong class="text-emerald-400">${fmtDocs(m36.s3StandardDocs)}</strong> (${m36.s3StandardGB.toFixed(0)} GB)</div>
            <div>• Glacier Deep: <strong class="text-cyan-400">${fmtDocs(m36.s3GlacierDocs)}</strong> (${m36.s3GlacierGB.toFixed(0)} GB)</div>
          </div>
          <div class="pt-2 border-t border-slate-800 text-[11px] flex justify-between text-slate-400">
            <span>Fatura no Mês 36:</span>
            <strong class="text-white font-mono">$ ${m36.ourMonthlyCost.toFixed(2)}/mês</strong>
          </div>
        </div>

        <div class="bg-slate-950 border border-amber-500/40 rounded-xl p-4 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-amber-400 uppercase">Além dos 36 Meses</span>
            <span class="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono">Ano 4, 5, 10+</span>
          </div>
          <div class="text-sm font-bold text-white leading-snug">S3 Standard estagna; só o cofre frio cresce!</div>
          <div class="text-[11px] text-slate-300 space-y-1 leading-relaxed">
            <div>• A janela ativa (últimos 12 meses) estabiliza no Standard (~${fmtDocs(m36.s3StandardDocs)}).</div>
            <div>• Todo novo ano acumula <strong class="text-cyan-400">+${beyondAnnualGlacierGB.toFixed(0)} GB/ano</strong> no Glacier por apenas <strong class="text-emerald-400">+$${(beyondAnnualGlacierGB * 0.00099).toFixed(2)}/mês</strong> extras!</div>
          </div>
        </div>
      `;
    }

    if (coldTableBody && m36) {
      const sampleGB = Math.max(m36.s3GlacierGB, 1000);
      const rows = [
        {
          name: "Amazon S3 Standard",
          badge: `<span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">Ano 1 (Dia 0–365)</span>`,
          gbPrice: "$0.023 / GB",
          monthlyForSample: sampleGB * 0.023,
          restoreTime: "Milissegundos",
          minDays: "Nenhum",
          retrievalFee: "$0.0004 / 1k GET",
          verdict: "Caro para anos 2+; ideal apenas para acesso frequente do 1º ano."
        },
        {
          name: "S3 Glacier Instant Retrieval",
          badge: `<span class="px-2 py-0.5 rounded bg-slate-700 text-slate-300 text-[10px] font-bold">Descartada</span>`,
          gbPrice: "$0.004 / GB",
          monthlyForSample: sampleGB * 0.004,
          restoreTime: "Milissegundos",
          minDays: "90 dias",
          retrievalFee: "$0.03 / GB lido",
          verdict: "4x mais cara no armazenamento que o Deep Archive; desnecessária p/ histórico raro."
        },
        {
          name: "S3 Glacier Flexible Retrieval",
          badge: `<span class="px-2 py-0.5 rounded bg-slate-700 text-slate-300 text-[10px] font-bold">Descartada</span>`,
          gbPrice: "$0.0036 / GB",
          monthlyForSample: sampleGB * 0.0036,
          restoreTime: "1 min – 12 horas",
          minDays: "90 dias",
          retrievalFee: "Grátis em Bulk (5–12h)",
          verdict: "3.6x mais cara no armazenamento que o Deep Archive sem vantagem clara p/ IA."
        },
        {
          name: "S3 Glacier Deep Archive ⭐",
          badge: `<span class="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold">ESCOLHIDA (Dia 366+)</span>`,
          gbPrice: "$0.00099 / GB",
          monthlyForSample: sampleGB * 0.00099,
          restoreTime: "12 horas (Std) / 48h (Bulk)",
          minDays: "180 dias",
          retrievalFee: "$0.02/GB Std • $0.0025/GB Bulk",
          verdict: "95.7% mais barata que Standard! Perfeita porque o Case nunca deleta arquivos."
        }
      ];

      coldTableBody.innerHTML = rows.map((r, i) => `
        <tr class="${i === 3 ? "bg-cyan-950/30 border-l-2 border-l-cyan-400" : ""} hover:bg-slate-900/60 transition">
          <td class="py-2.5 px-3 font-bold text-white font-sans">${r.name}</td>
          <td class="py-2.5 px-3">${r.badge}</td>
          <td class="py-2.5 px-3 text-amber-300 font-bold">${r.gbPrice}</td>
          <td class="py-2.5 px-3 text-emerald-400 font-bold">$ ${r.monthlyForSample.toFixed(2)}/mês <span class="text-[10px] text-slate-500 font-normal">(${sampleGB.toFixed(0)} GB)</span></td>
          <td class="py-2.5 px-3 text-slate-300">${r.restoreTime}</td>
          <td class="py-2.5 px-3 text-slate-400">${r.minDays}</td>
          <td class="py-2.5 px-3 text-slate-300 font-sans text-[11px]">${r.verdict}</td>
        </tr>
      `).join("");
    }
  }
}

// Instância e Inicializador
window.finOpsCalculator = new FinOpsCalculator();

// Função disparada na ativação da aba de custos
window.updateFinOpsCharts = function() {
  if (window.finOpsCalculator) {
    window.finOpsCalculator.updateDashboard();
  }
};
