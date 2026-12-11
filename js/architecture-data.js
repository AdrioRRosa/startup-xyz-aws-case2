// Dados e Definições da Arquitetura AWS Well-Architected
// Compatível com o Caso 2 (Gestão de Documentos para IA) + Orquestração Enterprise

const AWS_SERVICES_DATA = {
  client: {
    id: "client",
    name: "Cliente (App / Browser / Mobile)",
    category: "Frontend & Client Tier",
    badge: "Originador",
    icon: "laptop",
    color: "#3B82F6",
    summary: "Aplicações web, mobile ou serviços cliente que solicitam upload e consomem dados usando credenciais e tokens autenticados.",
    description: "O cliente NUNCA envia o arquivo binário pesado através do API Gateway (o que estouraria o limite de 10 MB e geraria custo desnecessário de computação na Lambda). Em vez disso, envia apenas os metadados para obter uma URL pré-assinada (Presigned URL) e, em seguida, faz o upload direto para o Amazon S3.",
    wellArchitected: {
      security: "Autentica-se previamente no Amazon Cognito e envia Token JWT nas requisições. O upload direto para o S3 utiliza TLS 1.3.",
      cost: "Economiza 100% dos custos de tráfego binário em instâncias de backend e evita timeouts de requisição.",
      performance: "Upload direto ao S3 maximiza throughput com suporte a S3 Transfer Acceleration e uploads multipartes.",
      reliability: "Implementa retry com exponential backoff caso a rede oscile durante o envio."
    },
    recommendations: [
      "Use S3 Multipart Upload para arquivos acima de 100 MB via URLs pré-assinadas para cada parte.",
      "Sempre envie o cabeçalho 'Content-Type' e 'x-amz-checksum-sha256' para garantir integridade ponta a ponta.",
      "Nunca armazene tokens de longa duração no LocalStorage sem proteção contra XSS."
    ],
    antiPatterns: [
      "❌ Enviar arquivos codificados em base64 no corpo da requisição do API Gateway.",
      "❌ Passar o ID de usuário no body da requisição em vez de extraí-lo do token JWT verificado."
    ],
    iamPolicy: null
  },

  waf: {
    id: "waf",
    name: "AWS WAF (Web Application Firewall)",
    category: "Security, Identity & Compliance",
    badge: "Borda / Proteção L7",
    icon: "shield-check",
    color: "#E11D48",
    summary: "Protege o Amazon API Gateway contra exploits web comuns, ataques DDoS na camada 7, bots e injeções SQL.",
    description: "Integrado nativamente ao API Gateway, inspeciona todos os cabeçalhos e payloads antes de atingir as rotas internas, bloqueando tráfego malicioso e aplicando Rate Limiting por IP.",
    wellArchitected: {
      security: "Bloqueia ataques OWASP Top 10 e mitiga flood de requisições de geração de presigned URLs.",
      cost: "Evita que ataques invoquem funções Lambda, protegendo contra faturas astronômicas de computação.",
      performance: "Filtragem em tempo real na borda com latência inferior a 1ms.",
      reliability: "Garante alta disponibilidade gerenciada globalmente pela AWS."
    },
    recommendations: [
      "Habilite os AWS Managed Rules (Core Rule Set e Known Bad Inputs).",
      "Configure Rate-Based Rules (ex: limite de 300 requisições a cada 5 minutos por IP).",
      "Ative o registro de logs do WAF enviando para o Amazon Kinesis Data Firehose / CloudWatch."
    ],
    antiPatterns: [
      "❌ Deixar endpoints de API abertos publicamente sem qualquer camada de firewall na borda.",
      "❌ Bloquear tráfego legítimo por regras regex excessivamente restritivas sem fase de teste (COUNT mode)."
    ],
    iamPolicy: null
  },

  apigateway: {
    id: "apigateway",
    name: "Amazon API Gateway",
    category: "Application Integration",
    badge: "Porta de Entrada REST",
    icon: "network",
    color: "#D946EF",
    summary: "Ponto de entrada único e seguro para gerenciar requisições da API, autenticação e validação de schema.",
    description: "Porta de entrada que recebe 'POST /documentos', valida a presença do token JWT via Cognito Authorizer, rejeita requisições não autorizadas (HTTP 401) sem gastar execução de Lambda e injeta o contexto do usuário autenticado no payload.",
    wellArchitected: {
      security: "Integração nativa com Cognito Authorizer. Nenhum token falso consegue invocar o backend Lambda.",
      cost: "Cobrança por milhão de requisições. Como não trafega arquivo binário, o payload é mínimo (poucos bytes).",
      performance: "Suporta cache de autorização e baixa latência de roteamento.",
      reliability: "Multi-AZ nativo, throttling configurável para prevenir saturação de sistemas legados."
    },
    recommendations: [
      "Utilize validação de Request Body (JSON Schema) no próprio API Gateway para barrar dados inválidos antes da Lambda.",
      "Ative CORS com origens estritamente declaradas (evite Access-Control-Allow-Origin: * em produção).",
      "Habilite AWS X-Ray Tracing para rastreabilidade de ponta a ponta."
    ],
    antiPatterns: [
      "❌ Aumentar o limite de payload para trafegar binários no API Gateway (limite rígido de 10 MB).",
      "❌ Validar token JWT manualmente dentro do código da Lambda em vez de usar Cognito Authorizer."
    ],
    iamPolicy: {
      name: "APIGateway-Invoke-Lambda-ResourcePolicy",
      json: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "apigateway.amazonaws.com"
      },
      "Action": "lambda:InvokeFunction",
      "Resource": "arn:aws:lambda:us-east-1:123456789012:function:GerarPresignedUrlDocumento",
      "Condition": {
        "ArnLike": {
          "AWS:SourceArn": "arn:aws:execute-api:us-east-1:123456789012:api-id/*/*/documentos"
        }
      }
    }
  ]
}`
    }
  },

  cognito: {
    id: "cognito",
    name: "Amazon Cognito (Authorizer / JWT)",
    category: "Security, Identity & Compliance",
    badge: "Autenticação e Identidade",
    icon: "users",
    color: "#EC4899",
    summary: "Gerencia diretório de usuários, emissão e validação de tokens JWT (ID e Access Tokens) e isolamento multi-tenant.",
    description: "Identifica o usuário de forma criptograficamente segura. O token JWT contém a claim 'sub' (User ID imutável). O API Gateway valida a assinatura do token diretamente com o Cognito e repassa o 'userId' validado para a Lambda, impedindo qualquer tentativa de falsificação de identidade (IDOR).",
    wellArchitected: {
      security: "Elimina senhas em texto puro, oferece suporte a MFA, proteção contra credenciais vazadas e conformidade SOC/ISO.",
      cost: "Primeiros 50.000 MAUs (usuários ativos mensais) são gratuitos no tier Always Free.",
      performance: "Verificação de assinatura JWT localmente pelo API Gateway com cache de JWKS das chaves públicas.",
      reliability: "Serviço totalmente gerenciado pela AWS em múltiplas Zonas de Disponibilidade."
    },
    recommendations: [
      "Utilize sempre a claim 'sub' como identificador persistente do usuário para compor o prefixo S3.",
      "Habilite MFA obrigatório para usuários que manipulam documentos confidenciais de IA.",
      "Defina tempo de expiração curto para Access Tokens (ex: 60 minutos) com Refresh Tokens rotativos."
    ],
    antiPatterns: [
      "❌ Confiar em IDs de usuário enviados pelo cliente no corpo JSON ou na query string.",
      "❌ Desativar a verificação de assinatura JWT para simplificar testes locais."
    ],
    iamPolicy: null
  },

  lambda: {
    id: "lambda",
    name: "AWS Lambda (Gerador de Presigned URL)",
    category: "Compute (Serverless)",
    badge: "Lógica de Negócio",
    icon: "zap",
    color: "#F59E0B",
    summary: "Função serverless que valida permissões, monta a chave única no formato usuario-{id}/arquivo.pdf e gera a URL assinada.",
    description: "Executada sob demanda apenas para calcular a assinatura criptográfica (Signature Version 4) da URL do S3. A Lambda usa a IAM Role de mínimo privilégio, gera a URL com validade de 5 minutos (300s) e retorna ao cliente. Ela nunca armazena o arquivo nem gasta memória processando uploads.",
    wellArchitected: {
      security: "Executa sob IAM Execution Role restrita exclusivamente ao bucket 'docs-ia'.",
      cost: "Executa em menos de 100ms e consome apenas 128 MB de memória, custando frações mínimas de centavo.",
      performance: "Latência ultra baixa (geração de presigned URL é uma operação matemática local do AWS SDK, sem chamada de rede ao S3).",
      reliability: "Escalabilidade automática sem necessidade de provisionamento de servidores ou contêineres."
    },
    recommendations: [
      "Defina a expiração da URL pré-assinada para o mínimo viável (máximo 5 a 15 minutos).",
      "Obrigue parâmetros como 'Content-Type' e 'Content-Length-Range' na assinatura para impedir upload de tipos ou tamanhos indevidos.",
      "Utilize AWS Lambda Powertools para rastreamento de métricas, tracing e logging JSON estruturado."
    ],
    antiPatterns: [
      "❌ Fazer a Lambda fazer download do arquivo para depois repassar ao S3 (proxy de upload).",
      "❌ Gerar URLs pré-assinadas com validade de várias horas ou dias para operações de upload."
    ],
    iamPolicy: {
      name: "Lambda-Docs-PresignedUrl-Policy",
      json: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowPutObjectWithUserPrefix",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject"
      ],
      "Resource": "arn:aws:s3:::docs-ia/usuario-\${cognito:sub}/*"
    },
    {
      "Sid": "AllowKMSKeyUsageForSSE",
      "Effect": "Allow",
      "Action": [
        "kms:GenerateDataKey",
        "kms:Decrypt"
      ],
      "Resource": "arn:aws:kms:us-east-1:123456789012:key/docs-ia-kms-key"
    },
    {
      "Sid": "AllowLoggingCloudWatch",
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:us-east-1:123456789012:log-group:/aws/lambda/*"
    }
  ]
}`
    }
  },

  iam_lambda: {
    id: "iam_lambda",
    name: "IAM Role da Lambda (Menor Privilégio)",
    category: "Security, Identity & Compliance",
    badge: "Segurança & Mínimo Privilégio",
    icon: "key",
    color: "#EF4444",
    summary: "Garante isolamento absoluto de permissões: a função só pode interagir com o bucket 'docs-ia' e suas chaves KMS.",
    description: "A política IAM segue o princípio do menor privilégio (PoLP). Ela bloqueia ações destrutivas (ex: s3:DeleteObject), impede acesso a outros buckets da conta e pode até validar condições baseadas no tenant ou tags.",
    wellArchitected: {
      security: "Zero Trust. Nenhuma permissão com curinga '*' irrestrito em recursos críticos.",
      cost: "Sem custo adicional pelo uso de políticas IAM e AWS IAM Access Analyzer.",
      performance: "Avaliação em tempo de execução com credenciais temporárias do STS.",
      reliability: "Garantia formal de que uma falha no código da Lambda não causará vazamento de dados em outros buckets."
    },
    recommendations: [
      "Utilize AWS IAM Access Analyzer para verificar se há permissões públicas ou compartilhamento externo não intencional.",
      "Nunca anexe a política gerenciada 'AdministratorAccess' ou 'AmazonS3FullAccess'.",
      "Defina condições como 's3:x-amz-server-side-encryption': 'aws:kms' para forçar criptografia."
    ],
    antiPatterns: [
      "❌ Conceder permissão 's3:*' para toda a conta da AWS.",
      "❌ Permitir s3:DeleteBucket ou s3:DeleteObject em funções de ingestão."
    ],
    iamPolicy: {
      name: "IAMRole-Trust-Policy",
      json: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "lambda.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}`
    }
  },

  cloudwatch: {
    id: "cloudwatch",
    name: "Amazon CloudWatch & X-Ray",
    category: "Management & Governance",
    badge: "Observabilidade & FinOps",
    icon: "activity",
    color: "#8B5CF6",
    summary: "Monitoramento de métricas, retenção de logs centralizados e rastreamento distribuído de requisições.",
    description: "Registra cada geração de URL, validação de token, erros 4xx/5xx e duração de execução. Métricas chave como 'PresignedUrlsGenerated' e 'UploadErrors' alimentam alarmes automáticos no CloudWatch Alarms. Conta com Free Tier permanente de 5 GB de ingestão e 5 GB de armazenamento por mês.",
    wellArchitected: {
      security: "Logs mascarados para não gravar dados sensíveis (PII) nem tokens JWT completos.",
      cost: "5 GB de ingestão e 5 GB de storage grátis no Free Tier. Retenção de 30 a 90 dias evita acúmulo eterno de $0.03/GB. Exportação para Glacier ($0.00099/GB) para compliance.",
      performance: "Métricas com resolução de 1 minuto em tempo real sem latência adicional nas Lambdas.",
      reliability: "Alarmes conectados ao SNS notificam o time de SRE em caso de anomalias operacionais."
    },
    recommendations: [
      "Configure política de retenção explícita (ex: 30 a 90 dias) para evitar a armadilha do padrão 'Never Expire'.",
      "Mantenha nível INFO ou WARN em produção para operar 100% dentro da franquia gratuita de 5 GB/mês.",
      "Para logs que só servem para auditoria esporádica, utilize a classe CloudWatch Logs-IA ($0.25/GB - 50% de desconto).",
      "Para conformidade de 5 a 10 anos (compliance bancário), exporte do CloudWatch para S3 Glacier Deep Archive ($0.00099/GB).",
      "Utilize CloudWatch Logs Insights ($0.005/GB escaneado) para pesquisas sob demanda sem indexação pesada."
    ],
    antiPatterns: [
      "❌ Deixar Log Groups no modo padrão 'Never Expire', gerando custos cumulativos eternos de armazenamento ($0.03/GB/mês).",
      "❌ Habilitar nível DEBUG em produção de alta escala gerando gigabytes de logs desnecessários.",
      "❌ Escrever payloads inteiros de documentos confidenciais ou senhas nos logs."
    ],
    iamPolicy: null
  },

  kms: {
    id: "kms",
    name: "AWS KMS (Key Management Service)",
    category: "Security, Identity & Compliance",
    badge: "Criptografia de Dados (SSE-KMS)",
    icon: "lock",
    color: "#10B981",
    summary: "Chave gerenciada pelo cliente (Customer Managed Key - CMK) com rotação automática anual para cifragem de documentos.",
    description: "Criptografa todos os objetos em repouso no Amazon S3 com chaves dedicadas. Garante que mesmo que um invasor obtenha uma URL assinada, ele não consiga ler dados sem a permissão explícita na política da chave KMS.",
    wellArchitected: {
      security: "Criptografia envelope com hardware certificado FIPS 140-3 Nível 3.",
      cost: "Custa $1/mês por chave ativa + frações de centavo por 10.000 requisições.",
      performance: "Criptografia de dados local através de Data Keys sem enviar o arquivo ao KMS.",
      reliability: "Disponibilidade de 99.999% com suporte a multi-região para disaster recovery."
    },
    recommendations: [
      "Utilize SSE-KMS com Customer Managed Keys (CMK) para atender regulações como LGPD/GDPR e HIPAA.",
      "Habilite rotação automática de chave anual (Key Rotation).",
      "Utilize S3 Bucket Keys para reduzir chamadas ao KMS em até 99%, otimizando drasticamente o custo."
    ],
    antiPatterns: [
      "❌ Utilizar buckets sem nenhuma criptografia em repouso.",
      "❌ Compartilhar a mesma chave KMS entre ambientes de Produção e Desenvolvimento."
    ],
    iamPolicy: {
      name: "KMS-Key-Policy",
      json: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowRootAccountAdministration",
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::123456789012:root" },
      "Action": "kms:*",
      "Resource": "*"
    },
    {
      "Sid": "AllowLambdaAndS3UseOfKey",
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::123456789012:role/LambdaPresignedUrlRole"
      },
      "Action": [
        "kms:Encrypt",
        "kms:Decrypt",
        "kms:ReEncrypt*",
        "kms:GenerateDataKey*",
        "kms:DescribeKey"
      ],
      "Resource": "*"
    }
  ]
}`
    }
  },

  s3_standard: {
    id: "s3_standard",
    name: "Amazon S3 Standard (Bucket: docs-ia)",
    category: "Storage",
    badge: "Armazenamento Ativo (Dia 0 a 12 meses)",
    icon: "database",
    color: "#22C55E",
    summary: "Armazenamento de objetos de alta durabilidade (99.999999999% - 11 noves) com latência em milissegundos para uso imediato.",
    description: "O bucket 'docs-ia' possui Block Public Access 100% ativado, versionamento ligado, criptografia SSE-KMS e organização por prefixo seguro ('usuario-123/arquivo.pdf'). Os dados ficam nesta classe de armazenamento rápido para processamento de IA, treinamento recente e download instantâneo.",
    wellArchitected: {
      security: "Block Public Access ligado nativamente. Criptografia SSE-KMS ativada por padrão. Bucket Policy que rejeita tráfego não-HTTPS.",
      cost: "Custo de $0.023 por GB/mês. Ideal para arquivos consultados frequentemente nos primeiros 12 meses.",
      performance: "3.500 requisições PUT e 5.500 requisições GET por segundo por partição de prefixo.",
      reliability: "Dados replicados automaticamente em pelo menos 3 Zonas de Disponibilidade geograficamente separadas."
    },
    recommendations: [
      "Sempre ative 'Block all public access' tanto a nível de conta quanto no bucket.",
      "Habilite 'Bucket Versioning' para proteger contra exclusões acidentais ou ataques de ransomware.",
      "Defina 'Enforce TLS' via Bucket Policy com a condição 'aws:SecureTransport': 'false' -> Deny."
    ],
    antiPatterns: [
      "❌ Permitir acesso público ao bucket S3.",
      "❌ Misturar arquivos de usuários diferentes na mesma pasta raiz sem prefixo isolado.",
      "❌ Manter arquivos frios em S3 Standard indefinidamente sem regras de ciclo de vida."
    ],
    iamPolicy: {
      name: "S3-Bucket-Policy-StrictSecurity",
      json: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "EnforceHTTPSOnly",
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": [
        "arn:aws:s3:::docs-ia",
        "arn:aws:s3:::docs-ia/*"
      ],
      "Condition": {
        "Bool": {
          "aws:SecureTransport": "false"
        }
      }
    },
    {
      "Sid": "DenyUnencryptedUploads",
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::docs-ia/*",
      "Condition": {
        "StringNotEquals": {
          "s3:x-amz-server-side-encryption": "aws:kms"
        }
      }
    }
  ]
}`
    }
  },

  s3_lifecycle: {
    id: "s3_lifecycle",
    name: "S3 Lifecycle Policy (Regra de Ciclo de Vida)",
    category: "Storage Management",
    badge: "Automação de Custo",
    icon: "refresh-cw",
    color: "#0284C7",
    summary: "Automação que move objetos transparentemente do S3 Standard para o S3 Glacier após 365 dias sem intervenção humana.",
    description: "Gerenciada nativamente pelo S3. Nenhuma computação ou script Lambda é necessária para movimentar os dados. O objeto permanece no mesmo bucket com o mesmo nome e prefixo, alterando unicamente sua classe interna de armazenamento para economizar até 95% do custo.",
    wellArchitected: {
      security: "Mantém os mesmos metadados, permissões de acesso, chaves KMS e hashes de integridade do arquivo.",
      cost: "Reduz o custo de armazenamento de $0.023/GB para $0.00099/GB (Glacier Deep Archive), gerando economia brutal em escala.",
      performance: "Transição totalmente assíncrona gerenciada pelo plano de controle da AWS.",
      sustainability: "Reduz a pegada de carbono alocando dados frios em mídia de armazenamento de consumo elétrico reduzido."
    },
    recommendations: [
      "Configure regras para múltiplos prefixos se documentos tiverem tempos de retenção diferenciados.",
      "Para documentos com padrão de acesso imprevisível, considere a classe S3 Intelligent-Tiering.",
      "Combine com expiração de versões anteriores após 90 dias para evitar acúmulo de rascunhos antigos."
    ],
    antiPatterns: [
      "❌ Criar scripts em cron/Lambda para copiar arquivos para outro bucket em vez de usar Lifecycle nativo.",
      "❌ Deletar dados de treino de IA em vez de migrá-los para classes de arquivo de longo prazo."
    ],
    iamPolicy: {
      name: "S3-Lifecycle-Configuration-XML",
      json: `<LifecycleConfiguration>
  <Rule>
    <ID>TransitionDocsToGlacierDeepArchiveAfter365Days</ID>
    <Filter>
      <Prefix></Prefix>
    </Filter>
    <Status>Enabled</Status>
    <Transition>
      <Days>365</Days>
      <StorageClass>DEEP_ARCHIVE</StorageClass>
    </Transition>
    <NoncurrentVersionTransition>
      <NoncurrentDays>90</NoncurrentDays>
      <StorageClass>GLACIER</StorageClass>
    </NoncurrentVersionTransition>
  </Rule>
</LifecycleConfiguration>`
    }
  },

  s3_glacier: {
    id: "s3_glacier",
    name: "Amazon S3 Glacier Deep Archive",
    category: "Storage (Archive)",
    badge: "Armazenamento Frio (Base de Treino de IA)",
    icon: "archive",
    color: "#1E293B",
    summary: "Classe de armazenamento de menor custo da nuvem AWS ($0.00099/GB/mês) para retenção de 7 a 10 anos e re-treinamento de IA.",
    description: "Documentos de texto, imagens e relatórios armazenados para sempre como patrimônio de dados da empresa. Quando novos modelos de IA forem criados ou re-treinados, os documentos podem ser restaurados em lotes para alimentar pipelines de Machine Learning.",
    wellArchitected: {
      security: "Mesmo nível de segurança do S3 Standard (11 noves de durabilidade e suporte a S3 Object Lock para conformidade WORM).",
      cost: "Apenas ~$1.00 por Terabyte por mês. A forma mais econômica de manter datasets gigantescos de IA.",
      performance: "Tempo de recuperação de 12 a 48 horas (Bulk/Standard retrieval). Ideal para jobs de batch training de IA.",
      sustainability: "Maior eficiência energética do datacenter AWS."
    },
    recommendations: [
      "Utilize S3 Batch Operations para restaurar milhões de documentos de uma só vez quando for re-treinar o modelo de IA.",
      "Ative S3 Object Lock em modo 'Compliance' se houver obrigatoriedade regulatória de nunca deletar os documentos.",
      "Mantenha metadados indexados no DynamoDB ou OpenSearch para saber o que restaurar sem precisar ler o Glacier."
    ],
    antiPatterns: [
      "❌ Usar Glacier Deep Archive para arquivos que precisam ser abertos em tempo real pelo usuário final no browser.",
      "❌ Excluir arquivos antes do período mínimo de faturamento (180 dias no Glacier Deep Archive)."
    ],
    iamPolicy: null
  },

  eventbridge: {
    id: "eventbridge",
    name: "Amazon EventBridge (S3 Event Notifications)",
    category: "Application Integration",
    badge: "Barramento de Eventos",
    icon: "git-branch",
    color: "#6366F1",
    summary: "Captura o evento de upload concluído no S3 ('s3:ObjectCreated') e despacha de forma assíncrona para orquestração.",
    description: "Desacopla totalmente a ingestão do arquivo do seu processamento posterior. O upload do cliente nunca fica bloqueado esperando validação de antivírus ou extração de IA; tudo roda de forma assíncrona e resiliente via barramento de eventos.",
    wellArchitected: {
      security: "Políticas de barramento IAM garantem que apenas eventos do bucket específico acionem as regras.",
      cost: "EventBridge padrão oferece milhões de eventos gratuitos por mês com custo insignificante.",
      performance: "Entrega de eventos em menos de 500ms com filtragem por prefixo e sufixo de arquivo.",
      reliability: "Dead-Letter Queues (DLQ) no SQS para capturar qualquer falha de entrega de evento."
    },
    recommendations: [
      "Habilite 'EventBridge notifications' nas configurações do bucket S3 em vez do antigo S3 Event Notifications legador.",
      "Crie regras com filtros específicos (ex: apenas arquivos '.pdf', '.png' e '.tiff').",
      "Conecte uma fila SQS como DLQ para garantir zero perda de eventos."
    ],
    antiPatterns: [
      "❌ Fazer a Lambda geradora de URL pré-assinada esperar o upload terminar via polling.",
      "❌ Acionar pipelines caros de IA para arquivos temporários ou de teste sem filtragem."
    ],
    iamPolicy: null
  },

  stepfunctions: {
    id: "stepfunctions",
    name: "AWS Step Functions (Orquestrador de Validações)",
    category: "Application Integration",
    badge: "Orquestrador de Workflow",
    icon: "workflow",
    color: "#F43F5E",
    summary: "Máquina de estados visual que coordena validação antivírus, sanitização, extração de texto para IA e auditoria.",
    description: "Gerencia fluxos de trabalho distribuídos com tratamento nativo de erros, retries automáticos com backoff exponencial e execução paralela. Se o antivírus reprovar o documento, a máquina aborta, marca o status no DynamoDB e move o arquivo para quarentena.",
    wellArchitected: {
      security: "IAM Role dedicada com permissões granulares para cada serviço invocado na máquina de estados.",
      cost: "Cobrado por transição de estado. Utiliza 'Express Workflows' para processamento de alto volume ultra econômico.",
      performance: "Execução paralela de tarefas de validação (ex: análise de vírus e leitura de metadados em paralelo).",
      reliability: "Recuperação automática de falhas, checkpoints de estado e garantia de execução exatamente uma vez."
    },
    recommendations: [
      "Use 'Express Workflows' para validações que duram menos de 5 minutos e têm alto throughput.",
      "Configure 'Catch' e 'Retry' com backoff exponencial em todas as chamadas de API externas.",
      "Integre com AWS X-Ray para rastrear a linha do tempo de cada documento no pipeline."
    ],
    antiPatterns: [
      "❌ Escrever scripts monolíticos de 1000 linhas de código dentro de uma única Lambda para fazer tudo.",
      "❌ Falta de Dead-Letter Queue (DLQ) para documentos que falharem na validação."
    ],
    iamPolicy: {
      name: "StepFunctions-ValidationPipeline-Policy",
      json: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "lambda:InvokeFunction"
      ],
      "Resource": [
        "arn:aws:lambda:us-east-1:123456789012:function:AntivirusScanFunction",
        "arn:aws:lambda:us-east-1:123456789012:function:SanitizeDocumentFunction"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "textract:StartDocumentTextDetection",
        "textract:GetDocumentTextDetection"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:PutItem",
        "dynamodb:UpdateItem"
      ],
      "Resource": "arn:aws:dynamodb:us-east-1:123456789012:table/DocumentosAudit"
    }
  ]
}`
    }
  },

  validation_virus: {
    id: "validation_virus",
    name: "AWS Lambda Sanitizer & Antivírus",
    category: "Security & Compute",
    badge: "Validação & Sanitização",
    icon: "check-circle",
    color: "#14B8A6",
    summary: "Verifica assinatura de malware, formato MIME real (magic bytes) e sanitiza metadados ocultos do arquivo.",
    description: "Primeira etapa de validação na máquina de estados. Garante que o arquivo enviado não é um executável malicioso disfarçado de PDF, bloqueando ameaças antes que sejam enviadas aos modelos de inteligência artificial.",
    wellArchitected: {
      security: "Isolamento em sandbox estrita. Se infectado, move o arquivo para o bucket 'docs-quarentena' e alerta o SOC.",
      cost: "Execução rápida sob demanda somente quando novos arquivos chegam.",
      performance: "Validação de cabeçalhos binários em milissegundos.",
      reliability: "Impede contaminação de bases vetoriais e dados de treinamento de IA."
    },
    recommendations: [
      "Use AWS GuardDuty Malware Protection for S3 ou ClamAV em container Lambda.",
      "Valide o MIME type real através dos 'magic numbers' do cabeçalho binário, nunca pela extensão do arquivo.",
      "Remova scripts embutidos ou macros de arquivos PDF/Office antes de enviar para processamento de IA."
    ],
    antiPatterns: [
      "❌ Confiar apenas na extensão '.pdf' fornecida pelo usuário no nome do arquivo.",
      "❌ Permitir que arquivos não sanitizados entrem no pipeline de embeddings de IA."
    ],
    iamPolicy: null
  },

  ai_textract: {
    id: "ai_textract",
    name: "Amazon Textract & Bedrock (Extração para IA)",
    category: "Machine Learning & AI",
    badge: "Processamento de IA",
    icon: "cpu",
    color: "#8B5CF6",
    summary: "Extrai texto, tabelas, dados estruturados e gera embeddings vetoriais para alimentar modelos de linguagem (LLM).",
    description: "Processa o documento higienizado. O Amazon Textract lê formulários e OCR com alta acurácia, enquanto o Amazon Bedrock (com modelos como Claude ou Titan) resume, classifica e extrai entidades para busca semântica (RAG).",
    wellArchitected: {
      security: "Seus dados NUNCA são utilizados pela AWS para treinar modelos públicos de terceiros.",
      cost: "Processamento síncrono para documentos de 1 página e assíncrono para PDFs de centenas de páginas.",
      performance: "Pipelines escaláveis capazes de ingerir milhares de páginas por minuto.",
      reliability: "Respostas padronizadas em JSON com níveis de confiança (confidence score) para auditoria humana."
    },
    recommendations: [
      "Para PDFs com mais de 5 páginas, utilize a API assíncrona (StartDocumentAnalysis).",
      "Defina um limiar mínimo de confiança (ex: 85%) para disparar fluxo de aprovação humana (Amazon A2I - Augmented AI).",
      "Armazene os embeddings gerados no Amazon OpenSearch Serverless ou pgvector no Aurora."
    ],
    antiPatterns: [
      "❌ Usar OCR genérico que perde o layout relacional e a hierarquia de tabelas em documentos jurídicos/fiscais.",
      "❌ Chamar LLMs com documentos brutos sem pré-filtragem ou chunking inteligente."
    ],
    iamPolicy: null
  },

  dynamodb: {
    id: "dynamodb",
    name: "Amazon DynamoDB (Auditoria & Metadados)",
    category: "Database",
    badge: "Catálogo & Auditoria",
    icon: "table",
    color: "#0284C7",
    summary: "Tabela NoSQL com Point-in-Time Recovery (PITR) que rastreia status, hash SHA256, metadados e ciclo do documento.",
    description: "Guarda o histórico imutável de cada documento: quem fez o upload, data/hora, tamanho, status de validação ('APROVADO_IA', 'QUARENTENA'), tags de confidencialidade e a chave do arquivo no S3. Permite consulta instantânea com latência de um dígito de milissegundo.",
    wellArchitected: {
      security: "Criptografia em repouso com chave KMS gerenciada pelo cliente e auditoria de acessos via CloudTrail.",
      cost: "Modo 'On-Demand Capacity' ideal para tráfego variável de uploads.",
      performance: "Leituras e gravações consistentes com latência inferior a 10ms.",
      reliability: "Point-in-Time Recovery (PITR) ativo garante restauração de qualquer segundo dos últimos 35 dias."
    },
    recommendations: [
      "Use Partition Key 'userId' e Sort Key 'documentId' para isolar consultas por usuário.",
      "Ative DynamoDB Streams para disparar indexação em tempo real no OpenSearch.",
      "Habilite Time to Live (TTL) em registros de sessões temporárias se houver."
    ],
    antiPatterns: [
      "❌ Fazer scan na tabela inteira em vez de usar Query com índices secundários globais (GSI).",
      "❌ Armazene o arquivo binário dentro do DynamoDB (limite rígido de 400 KB por item)."
    ],
    iamPolicy: {
      name: "DynamoDB-Audit-Policy",
      json: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:GetItem"
      ],
      "Resource": "arn:aws:dynamodb:us-east-1:123456789012:table/DocumentosAudit"
    }
  ]
}`
    }
  },

  sns: {
    id: "sns",
    name: "Amazon SNS (Notificações de Status)",
    category: "Application Integration",
    badge: "Mensageria Pub/Sub",
    icon: "bell",
    color: "#E11D48",
    summary: "Notifica o frontend via Webhook/WebSocket e avisa os sistemas de downstream que o documento foi aprovado e processado.",
    description: "Serviço totalmente gerenciado de publicação e assinatura de mensagens. Publica tópicos como 'DocumentoProcessadoComSucesso' ou 'DocumentoEmQuarentena' para alertar o usuário final e outros microserviços.",
    wellArchitected: {
      security: "Tópicos criptografados com KMS e políticas estritas de acesso de publicadores.",
      cost: "Primeiro 1 milhão de publicações gratuitas por mês.",
      performance: "Distribuição quase instantânea (sub-segundo) para múltiplos assinantes simultâneos.",
      reliability: "Retries automáticos com entrega garantida para HTTP/S, SQS e Lambda."
    },
    recommendations: [
      "Configure assinatura de Dead-Letter Queue (DLQ) para endpoints HTTPS que falharem.",
      "Utilize Message Filtering no SNS para que sistemas downstream recebam apenas mensagens de seu interesse.",
      "Criptografe tópicos com chaves KMS dedicadas."
    ],
    antiPatterns: [
      "❌ Enviar dados não filtrados contendo informações sensíveis em tópicos sem criptografia."
    ],
    iamPolicy: null
  },

  bedrock: {
    id: "bedrock",
    name: "Amazon Bedrock (Titan Embeddings V2 & RAG)",
    category: "Generative AI",
    badge: "IA Fundacional Privada",
    icon: "cpu",
    color: "#A855F7",
    summary: "Converte texto extraído em vetores de 1536 dimensões (Titan Embeddings V2) e resumos semânticos em ambiente 100% privado.",
    description: "Serviço totalmente gerenciado de IA Generativa. Os documentos nunca saem da sua região AWS nem são usados para treinar modelos públicos. Os embeddings gerados alimentam consultas semânticas e chats RAG corporativos.",
    wellArchitected: {
      security: "Privacidade garantida por contrato AWS — dados não treinam modelos globais e trafegam via AWS PrivateLink.",
      cost: "Cobrança estritamente sob demanda por token (~$0,00002 / 1k tokens no Titan Embeddings).",
      performance: "Respostas sub-segundo sem gerenciar GPUs.",
      reliability: "SLA gerenciado com múltiplas Zonas de Disponibilidade."
    },
    recommendations: [
      "Utilize chunking semântico (500–800 tokens por bloco) antes de gerar os vetores.",
      "Combine Bedrock Knowledge Bases com Guardrails para filtrar PII e alucinações."
    ],
    antiPatterns: [
      "❌ Enviar documentos brutos sem passar primeiro por antivírus e extração estruturada."
    ],
    iamPolicy: null
  },

  xray: {
    id: "xray",
    name: "AWS X-Ray (Tracing Distribuído)",
    category: "Developer Tools & Observability",
    badge: "Rastreabilidade Ponta a Ponta",
    icon: "activity",
    color: "#818CF8",
    summary: "Mapeia o caminho completo de cada requisição entre API Gateway, Lambda, S3, Step Functions e DynamoDB.",
    description: "Gera mapas de serviços em tempo real mostrando exatamente quantos milissegundos cada etapa consumiu e onde ocorreram gargalos ou falhas.",
    wellArchitected: {
      security: "Propagação automática de Trace IDs sem expor dados sensíveis do documento.",
      cost: "Primeiros 100.000 traces gravados/mês gratuitos no Free Tier.",
      performance: "Identifica cold starts de Lambda e latência externa rapidamente.",
      reliability: "Acelera o MTTR (Tempo Médio de Recuperação) em incidentes."
    },
    recommendations: [
      "Ative Active Tracing no API Gateway, Lambda e Step Functions."
    ],
    antiPatterns: [
      "❌ Investigar lentidões assíncronas olhando logs isolados sem Trace ID compartilhado."
    ],
    iamPolicy: null
  }
};

// Passos dos fluxos de simulação
const SIMULATION_FLOWS = {
  // FLUXO 1: Exatamente o caso da imagem (Upload Seguro com Presigned URL & S3 Lifecycle)
  case2_image: {
    id: "case2_image",
    title: "Caso 2: Gestão de Documentos para IA (Fluxo da Imagem)",
    subtitle: "API Gateway • AWS Lambda • Amazon S3 + Lifecycle (Glacier)",
    steps: [
      {
        stepNumber: 1,
        title: "1. Solicitação de Upload e Envio de Token",
        from: "client",
        to: "apigateway",
        pathId: "path-step-1",
        shortDesc: "POST /documentos com token JWT do usuário",
        detail: "O cliente (browser/app) faz um POST HTTP para o endpoint '/documentos' informando apenas o nome do arquivo ('contrato.pdf') e tamanho. No cabeçalho 'Authorization: Bearer <JWT>', vai o token emitido pelo Cognito.",
        packetData: {
          method: "POST",
          path: "/documentos",
          headers: {
            "Authorization": "Bearer eyJraWQiOiJ1c...",
            "Content-Type": "application/json"
          },
          body: {
            "fileName": "contrato.pdf",
            "fileSize": 1450200,
            "mimeType": "application/pdf"
          }
        },
        logs: [
          "[WAF] Inspecionando cabeçalhos e IP de origem... Regras AWSManagedRulesCommonRuleSet aprovadas (0 ms)",
          "[API Gateway] Requisição recebida em POST /documentos. Encaminhando para Cognito Authorizer."
        ],
        pptCallout: {
          slideBadge: "Slide 1 / 8 • Ingestão Segura",
          title: "1. O Cliente Inicia o Upload sem Sobrecarga",
          whatHappens: "O cliente (browser/app) faz um POST HTTP contendo apenas metadados leves (nome do arquivo, tipo MIME e tamanho) junto ao token JWT seguro emitido pelo Cognito.",
          businessValue: "O arquivo pesado NÃO passa pelo API Gateway nem por servidores web intermediários. Isso elimina riscos de queda por lentidão, economiza 100% de custos de banda e contorna o limite rígido de 10 MB da AWS.",
          speakerNotes: "🗣️ O que falar para o cliente: 'Atenção a este ponto crucial: servidores tradicionais travam quando múltiplos usuários fazem upload simultâneo. Na nossa arquitetura, o servidor recebe apenas uma requisição de poucos bytes para pedir autorização, garantindo alta disponibilidade.'",
          bestPractice: "Padrão Presigned URL (AWS Performance Pillar)",
          balloonPos: { top: "25%", left: "14%", arrow: "left" }
        }
      },
      {
        stepNumber: 2,
        title: "Autenticação e Extração de Usuário (Cognito)",
        from: "apigateway",
        to: "cognito",
        pathId: "path-step-cognito",
        shortDesc: "Cognito Authorizer valida JWT e extrai o userId",
        detail: "O API Gateway consulta a chave pública (JWKS) do Cognito User Pool para validar a assinatura criptográfica do token JWT, o prazo de validade e o emissor. O token é válido e o userId ('usr_892a71f') é extraído com segurança.",
        packetData: {
          tokenStatus: "VALID_JWT",
          claims: {
            "sub": "usr_892a71f",
            "email": "ana.silva@empresa.com",
            "iss": "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_xyz123",
            "exp": 1740000000
          }
        },
        logs: [
          "[Cognito] Token validado com sucesso. Assinatura RS256 confirmada.",
          "[API Gateway] Injetando claims no 'requestContext.authorizer.jwt.claims.sub = usr_892a71f'."
        ],
        pptCallout: {
          slideBadge: "Slide 2 / 8 • Autenticação & Identidade",
          title: "2. Validação Criptográfica com Amazon Cognito",
          whatHappens: "O API Gateway consulta a chave pública (JWKS) do Cognito e valida a assinatura do token JWT sem necessidade de código customizado.",
          businessValue: "Segurança de Nível Bancário: O ID do usuário (sub) é extraído criptograficamente pelo gateway. Um usuário NUNCA consegue falsificar sua identidade ou enviar dados em nome de outro (imune a ataques IDOR).",
          speakerNotes: "🗣️ O que falar para o cliente: 'Demonstramos aqui a conformidade Zero-Trust. O sistema não confia em nada enviado pelo usuário; o Cognito é o nosso cartório digital que carimba a identidade antes de liberar qualquer ação.'",
          bestPractice: "Cognito User Pool Authorizer (AWS Security Pillar)",
          balloonPos: { top: "54%", left: "26%", arrow: "top" }
        }
      },
      {
        stepNumber: 3,
        title: "2. Invoca Função Lambda com Contexto",
        from: "apigateway",
        to: "lambda",
        pathId: "path-step-2",
        shortDesc: "API Gateway invoca Lambda passando userId no contexto",
        detail: "O API Gateway aciona a função AWS Lambda via chamada síncrona. A função recebe o payload e, mais importante, o 'userId' verificado no contexto de segurança. Nenhum dado de identidade fornecido no body pelo usuário é utilizado.",
        packetData: {
          lambdaContext: {
            "functionName": "GerarPresignedUrlDocumento",
            "awsRequestId": "req-98f24b10-22c3",
            "authorizer": { "userId": "usr_892a71f" }
          }
        },
        logs: [
          "[Lambda] START RequestId: req-98f24b10-22c3 Version: $LATEST",
          "[Lambda] Usuário identificado com segurança: usr_892a71f",
          "[Lambda] Montando prefixo de isolamento: usuario-usr_892a71f/contrato.pdf"
        ],
        pptCallout: {
          slideBadge: "Slide 3 / 8 • Lógica Serverless",
          title: "3. AWS Lambda: Preparação com Isolamento de Diretório",
          whatHappens: "A função Lambda é invocada recebendo o 'userId' validado no contexto de segurança e monta a chave no padrão isolado usuario-{id}/arquivo.pdf.",
          businessValue: "Multi-tenant Isolado: Cada usuário tem sua própria 'pasta virtual' blindada. A função Lambda executa em menos de 70 milissegundos, gerando custo de apenas frações de centavo por milhão de chamadas.",
          speakerNotes: "🗣️ O que falar para o cliente: 'A Lambda não armazena arquivos nem processa dados pesados. Ela atua como um concierge digital ultra-rápido que organiza exatamente onde o arquivo será guardado.'",
          bestPractice: "Isolamento Multi-Tenant por Prefixo (AWS Well-Architected)",
          balloonPos: { top: "14%", left: "40%", arrow: "bottom" }
        }
      },
      {
        stepNumber: 4,
        title: "Assunção de Permissão IAM & Logs CloudWatch",
        from: "lambda",
        to: "iam_lambda",
        pathId: "path-step-iam",
        shortDesc: "IAM Role restringe acesso apenas ao bucket docs-ia",
        detail: "A execução da Lambda utiliza a IAM Role anexada. A política de menor privilégio permite 's3:PutObject' única e exclusivamente no ARN 'arn:aws:s3:::docs-ia/usuario-usr_892a71f/*'. Enquanto isso, métricas e logs são transmitidos em tempo real para o Amazon CloudWatch.",
        packetData: {
          iamRole: "arn:aws:iam::123456789012:role/LambdaDocsPresignedUrlRole",
          allowedPrefix: "usuario-usr_892a71f/*",
          kmsKeyArn: "arn:aws:kms:us-east-1:123456789012:key/docs-ia-kms-key"
        },
        logs: [
          "[CloudWatch] LOGS INGESTED: Gerando URL pré-assinada para chave usuario-usr_892a71f/2026/03/contrato.pdf",
          "[IAM Engine] STS AssumeRole validado. Menor privilégio confirmado."
        ],
        pptCallout: {
          slideBadge: "Slide 4 / 8 • Menor Privilégio & Auditoria",
          title: "4. IAM Role de Mínimo Privilégio e Observabilidade",
          whatHappens: "A Lambda assume uma IAM Role estritamente delimitada: ela só tem permissão de 's3:PutObject' na pasta daquele usuário específico. O CloudWatch registra cada evento em tempo real.",
          businessValue: "Auditoria & Compliance Regulatório: Mesmo que houvesse uma falha de software, a IAM Role impede matematicamente que qualquer outro arquivo da empresa seja tocado. 100% aderente a LGPD, SOC2 e ISO 27001.",
          speakerNotes: "🗣️ O que falar para o cliente: 'Este é o padrão ouro de segurança da AWS: Princípio do Menor Privilégio. Se alguém tentar invadir essa função, ela não tem permissão para deletar buckets nem ler documentos de terceiros.'",
          bestPractice: "IAM Least Privilege + CloudWatch Logs (AWS Security Pillar)",
          balloonPos: { top: "56%", left: "43%", arrow: "top" }
        }
      },
      {
        stepNumber: 5,
        title: "3. Assinatura da URL para S3",
        from: "lambda",
        to: "s3_standard",
        pathId: "path-step-3",
        shortDesc: "AWS SDK assina URL com Signature V4 para a chave específica",
        detail: "A Lambda utiliza o método 'getSignedUrlPromise(putObject)' do AWS SDK. O SDK calcula o hash criptográfico SigV4 localmente contendo o bucket 'docs-ia', a chave 'usuario-usr_892a71f/contrato.pdf', método PUT e expiração em 300 segundos (5 min). Nenhuma conexão de dados pesados ao S3 é feita neste momento.",
        packetData: {
          action: "s3:PutObject (Signature V4)",
          bucket: "docs-ia",
          key: "usuario-usr_892a71f/contrato.pdf",
          expiresIn: 300,
          sseKMS: "aws:kms"
        },
        logs: [
          "[AWS SDK] Gerada presigned URL com sucesso. Expiração: 300 segundos.",
          "[Lambda] Resposta formatada: HTTP 200 OK com uploadUrl assinada."
        ],
        pptCallout: {
          slideBadge: "Slide 5 / 8 • Assinatura de Acesso",
          title: "5. Geração Local da Presigned URL (SigV4)",
          whatHappens: "O AWS SDK calcula a assinatura criptográfica Signature Version 4 localmente. Gera uma URL com validade estrita de 5 minutos (300 segundos).",
          businessValue: "Janela de Exposição Mínima: A URL expira automaticamente. Não há necessidade de credenciais permanentes da AWS no dispositivo do cliente. Se o link for interceptado após 5 minutos, ele se torna completamente inútil.",
          speakerNotes: "🗣️ O que falar para o cliente: 'A chave gerada tem prazo de validade de 5 minutos e só serve para esse arquivo específico. Isso elimina vazamento de chaves permanentes em apps móveis ou navegadores.'",
          bestPractice: "Time-To-Live (TTL) Curto para Presigned URLs",
          balloonPos: { top: "18%", left: "54%", arrow: "bottom" }
        }
      },
      {
        stepNumber: 6,
        title: "4. Devolve URL Assinada ao Cliente",
        from: "lambda",
        to: "client",
        pathId: "path-step-4",
        shortDesc: "Devolve URL assinada temporária (expira em ~5 min)",
        detail: "A Lambda devolve a resposta através do API Gateway até o cliente (linha tracejada). O cliente recebe o link seguro temporário e as instruções dos cabeçalhos obrigatórios que deve incluir no upload.",
        packetData: {
          statusCode: 200,
          responseBody: {
            "uploadUrl": "https://docs-ia.s3.us-east-1.amazonaws.com/usuario-usr_892a71f/contrato.pdf?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=...&X-Amz-Expires=300&X-Amz-Signature=...",
            "expiresInSeconds": 300,
            "requiredHeaders": {
              "Content-Type": "application/pdf",
              "x-amz-server-side-encryption": "aws:kms"
            }
          }
        },
        logs: [
          "[API Gateway] Resposta 200 enviada ao cliente com tempo total de 68ms.",
          "[Cliente] URL pré-assinada recebida. Iniciando upload binário direto ao S3."
        ],
        pptCallout: {
          slideBadge: "Slide 6 / 8 • Devolução Segura",
          title: "6. Cliente Recebe a Autorização Imediata",
          whatHappens: "O cliente recebe a resposta HTTP 200 contendo a URL assinada e a instrução dos cabeçalhos obrigatórios (como 'Content-Type' e 'x-amz-server-side-encryption: aws:kms').",
          businessValue: "Experiência de Usuário Instantânea: Todo o processo de autenticação e emissão da URL levou menos de 100ms. A interface já pode exibir a barra de progresso do upload.",
          speakerNotes: "🗣️ O que falar para o cliente: 'Em menos de um décimo de segundo, o aplicativo já tem a autorização em mãos e o usuário final nem percebe a complexidade de segurança que rodou por trás.'",
          bestPractice: "Fast Handshake Pattern",
          balloonPos: { top: "12%", left: "22%", arrow: "bottom" }
        }
      },
      {
        stepNumber: 7,
        title: "5. PUT Direto no S3 com a URL Assinada",
        from: "client",
        to: "s3_standard",
        pathId: "path-step-5",
        shortDesc: "PUT direto no S3 com a URL assinada (acesso privado e temporário)",
        detail: "O cliente faz a requisição 'PUT' do arquivo binário direto nos servidores do Amazon S3 us-east-1. O tráfego do arquivo NÃO passa pelo API Gateway nem pela Lambda. O S3 valida a assinatura na URL e grava o arquivo com SSE-KMS, versionamento ativado e Block Public Access ligado.",
        packetData: {
          method: "PUT",
          target: "https://docs-ia.s3.us-east-1.amazonaws.com/usuario-usr_892a71f/contrato.pdf",
          fileUploaded: "contrato.pdf (1.45 MB)",
          storageClass: "STANDARD",
          encryption: "aws:kms",
          versionId: "3/L4kqtJlcpXroDTDmJ+rmSpXd3dIbrHY"
        },
        logs: [
          "[S3 us-east-1] PUT request recebido com Signature V4 válida.",
          "[S3 us-east-1] Criptografia SSE-KMS aplicada com chave Customer Managed Key.",
          "[S3 us-east-1] Objeto salvo com sucesso: docs-ia/usuario-usr_892a71f/contrato.pdf [HTTP 200 OK]."
        ],
        pptCallout: {
          slideBadge: "Slide 7 / 8 • Upload Direto & Seguro",
          title: "7. Upload Direto no Amazon S3 com Criptografia SSE-KMS",
          whatHappens: "O cliente envia o arquivo binário direto para os servidores do S3 via HTTPS. O S3 valida a assinatura SigV4, cifra os dados com AWS KMS e armazena com Block Public Access 100% ativo.",
          businessValue: "Throughput Ilimitado & Escalabilidade Extrema: Suporta uploads de gigabytes sem gargalos. 99,999999999% (11 noves) de durabilidade com versionamento automático contra ransomware.",
          speakerNotes: "🗣️ O que falar para o cliente: 'Aqui está a maior vantagem competitiva: o arquivo vai direto do navegador para o storage da AWS. Sua infraestrutura nunca vai sofrer lentidão por uploads pesados e a criptografia KMS protege os dados em repouso.'",
          bestPractice: "Direct-to-S3 Upload + SSE-KMS Encryption (AWS Storage Pillar)",
          balloonPos: { top: "28%", left: "64%", arrow: "left" }
        }
      },
      {
        stepNumber: 8,
        title: "Lifecycle Rule: Transição Automática após 365 Dias",
        from: "s3_standard",
        to: "s3_glacier",
        pathId: "path-step-lifecycle",
        shortDesc: "Transição automática para S3 Glacier Deep Archive após 365 dias",
        detail: "Durante os primeiros 12 meses (Dia 0 a 365), o arquivo fica no S3 Standard para acesso rápido e imediato (milissegundos). Ao completar 365 dias, o motor de ciclo de vida nativo do S3 faz a transição transparente para o S3 Glacier Deep Archive. O arquivo NUNCA é deletado, mantém o mesmo nome de chave e o custo cai de $0.023 para $0.00099/GB/mês, servindo como base permanente para treino de novos modelos de IA.",
        packetData: {
          ruleId: "TransitionDocsToGlacierDeepArchiveAfter365Days",
          triggerDay: 365,
          previousClass: "STANDARD ($0.023 / GB)",
          newClass: "GLACIER_DEEP_ARCHIVE ($0.00099 / GB)",
          costSavings: "Economia de 95.7% no custo de armazenamento!"
        },
        logs: [
          "[S3 Lifecycle Engine] Objeto completou 365 dias de retenção ativa.",
          "[S3 Storage Engine] Transição automática de STANDARD para GLACIER_DEEP_ARCHIVE concluída.",
          "[S3 Metadata] Chave mantida inalterada: docs-ia/usuario-usr_892a71f/contrato.pdf. Status: Arquivado com segurança."
        ],
        pptCallout: {
          slideBadge: "Slide 8 / 8 • Redução de Custo Automática",
          title: "8. S3 Lifecycle: Transição Automática & 95,7% de Economia",
          whatHappens: "Após 365 dias de acesso rápido no S3 Standard, o motor nativo de ciclo de vida move o arquivo para o S3 Glacier Deep Archive sem alterar o nome nem mover de bucket.",
          businessValue: "FinOps & Dataset Permanente de IA: O custo despenca de $0,023 para apenas $0,00099 por GB/mês. Milhões de documentos ficam preservados eternamente para treinar novos modelos de IA por uma fração do preço.",
          speakerNotes: "🗣️ O que falar para o cliente: 'Esta é a cereja do bolo financeira: após 1 ano, a AWS reduz automaticamente sua fatura em 95,7% para esses arquivos. Nenhum documento é perdido, formando um ativo histórico valioso para IA por centavos ao mês.'",
          bestPractice: "S3 Lifecycle Policy (AWS Cost Optimization Pillar)",
          balloonPos: { top: "28%", left: "64%", arrow: "right" }
        }
      }
    ]
  },

  // FLUXO 2: Enterprise com Orquestração Step Functions, Validação e IA
  enterprise_orchestration: {
    id: "enterprise_orchestration",
    title: "Pipeline Enterprise: Upload + Orquestração Step Functions & Validações de IA",
    subtitle: "S3 Event -> EventBridge -> Step Functions -> Antivírus -> Textract/Bedrock -> DynamoDB -> Glacier",
    steps: [
      {
        stepNumber: 1,
        title: "Ingestão Segura (Presigned URL)",
        from: "client",
        to: "s3_standard",
        pathId: "path-ent-1",
        shortDesc: "Cliente realiza upload direto com presigned URL gerada via Cognito & Lambda",
        detail: "O cliente conclui o upload privado direto no S3 Standard através da URL pré-assinada de 5 minutos, sem onerar a infraestrutura de computação.",
        packetData: {
          file: "relatorio_financeiro.pdf",
          size: "4.8 MB",
          bucket: "docs-ia",
          prefix: "usuario-usr_892a71f/relatorio_financeiro.pdf"
        },
        logs: [
          "[S3] Objeto gravado no bucket docs-ia com SSE-KMS."
        ],
        pptCallout: {
          slideBadge: "Slide 1 / 8 • Ingestão Concluída",
          title: "1. Upload Concluído com Segurança no S3",
          whatHappens: "O documento é gravado com criptografia SSE-KMS diretamente no bucket docs-ia sem sobrecarregar a infraestrutura.",
          businessValue: "Alta Durabilidade: Garantia de 11 noves de resiliência e isolamento absoluto de diretório por usuário.",
          speakerNotes: "🗣️ O que falar para o cliente: 'O arquivo acabou de pousar no S3. A partir deste exato segundo, a arquitetura orientada a eventos entra em ação automaticamente.'",
          bestPractice: "Event-Driven Storage Trigger",
          balloonPos: { top: "22%", left: "18%", arrow: "bottom" }
        }
      },
      {
        stepNumber: 2,
        title: "Evento Assíncrono Desacoplado (EventBridge)",
        from: "s3_standard",
        to: "eventbridge",
        pathId: "path-ent-2",
        shortDesc: "S3 emite evento 'ObjectCreated' para o Amazon EventBridge",
        detail: "Em milissegundos após o PUT ser concluído, o Amazon S3 dispara uma notificação rica para o barramento padrão do EventBridge com metadados do arquivo (tamanho, chave, ETag e hash).",
        packetData: {
          "detail-type": "Object Created",
          "source": "aws.s3",
          "detail": {
            "bucket": { "name": "docs-ia" },
            "object": { "key": "usuario-usr_892a71f/relatorio_financeiro.pdf", "size": 4820140 }
          }
        },
        logs: [
          "[EventBridge] Evento capturado: aws.s3:ObjectCreated.",
          "[EventBridge Rule] Regra 'OnNewDocumentUpload' acionada. Disparando Step Functions."
        ],
        pptCallout: {
          slideBadge: "Slide 2 / 8 • Barramento de Eventos",
          title: "2. Desacoplamento Total com Amazon EventBridge",
          whatHappens: "O S3 notifica o EventBridge instantaneamente. O cliente é liberado imediatamente sem precisar esperar as validações pesadas de IA.",
          businessValue: "Experiência Fluida & Tolerância a Falhas: Se um milhão de arquivos chegarem ao mesmo tempo, a esteira enfileira e processa sem travar o usuário final.",
          speakerNotes: "🗣️ O que falar para o cliente: 'O EventBridge é o sistema nervoso da arquitetura: ele desacopla quem envia o arquivo de quem vai processá-lo.'",
          bestPractice: "Decoupled Event-Driven Architecture",
          balloonPos: { top: "24%", left: "34%", arrow: "left" }
        }
      },
      {
        stepNumber: 3,
        title: "Início da Máquina de Estados (Step Functions)",
        from: "eventbridge",
        to: "stepfunctions",
        pathId: "path-ent-3",
        shortDesc: "EventBridge inicia State Machine 'ValidateAndProcessDoc'",
        detail: "A máquina de estados orquestra o pipeline distribuído de validações. O Step Functions garante retries automáticos com exponential backoff caso qualquer serviço enfrente throttling momentâneo.",
        packetData: {
          executionArn: "arn:aws:states:us-east-1:123456789012:execution:ValidateAndProcessDoc:exec-773a",
          status: "RUNNING"
        },
        logs: [
          "[Step Functions] Execução iniciada: ValidateAndProcessDoc (exec-773a).",
          "[Step Functions] Estado 1: InvokeSanitizerLambda."
        ],
        pptCallout: {
          slideBadge: "Slide 3 / 8 • Orquestração Serverless",
          title: "3. AWS Step Functions: O Maestro da Operação",
          whatHappens: "Uma máquina de estados visual gerencia o workflow de validação, retries automáticos com backoff exponencial e tratamento de falhas.",
          businessValue: "Zero Código Espaguete & Resiliência Visual: Elimina scripts gigantescos dentro de Lambdas. Cada etapa é auditável visualmente pelo console AWS.",
          speakerNotes: "🗣️ O que falar para o cliente: 'O Step Functions garante que se qualquer API oscilar, ele tenta novamente com calma sem perder o documento.'",
          bestPractice: "State Machine Orchestration Pattern",
          balloonPos: { top: "18%", left: "50%", arrow: "bottom" }
        }
      },
      {
        stepNumber: 4,
        title: "Validação 1: Antivírus e Sanitização de MIME",
        from: "stepfunctions",
        to: "validation_virus",
        pathId: "path-ent-4",
        shortDesc: "Lambda Sanitizer escaneia malware e valida integridade binária",
        detail: "A função de sanitização inspeciona os magic bytes do arquivo, roda varredura de assinatura antivírus (GuardDuty Malware Protection / ClamAV) e remove scripts incorporados. Arquivo aprovado com 0 ameaças.",
        packetData: {
          virusScanStatus: "CLEAN",
          detectedMimeType: "application/pdf (Magic: %PDF-1.7)",
          hasEmbeddedJavascript: false,
          checksumVerified: true
        },
        logs: [
          "[Sanitizer] Magic numbers confirmados: PDF válido.",
          "[Sanitizer] Varredura antivírus concluída: Nenhuma assinatura maliciosa encontrada.",
          "[Step Functions] Estado 1 APROVADO. Transição para Estado 2: ExtractWithTextractAndBedrock."
        ],
        pptCallout: {
          slideBadge: "Slide 4 / 8 • Segurança & Sanitização",
          title: "4. Barreira Antivírus & Validação de Magic Bytes",
          whatHappens: "Varredura com GuardDuty/ClamAV inspeciona cabeçalhos binários reais (Magic Bytes) para garantir que um executável malicioso não esteja disfarçado de PDF.",
          businessValue: "Proteção da Base de IA: Nenhum malware ou payload infectado entra no pipeline corporativo ou contamina a base de conhecimento da empresa.",
          speakerNotes: "🗣️ O que falar para o cliente: 'Nunca confiamos na extensão .pdf do nome do arquivo; inspecionamos os bytes reais do arquivo antes de alimentar nossos modelos.'",
          bestPractice: "Defense-in-Depth Malware Scanning",
          balloonPos: { top: "12%", left: "68%", arrow: "right" }
        }
      },
      {
        stepNumber: 5,
        title: "Validação 2: Extração & Análise para IA (Textract & Bedrock)",
        from: "stepfunctions",
        to: "ai_textract",
        pathId: "path-ent-5",
        shortDesc: "Amazon Textract extrai OCR e Bedrock sintetiza embeddings para IA",
        detail: "O Amazon Textract extrai tabelas estruturadas e texto corrido com 99.4% de confiança. O Amazon Bedrock gera os embeddings vetoriais que serão usados pela IA generativa da empresa em buscas semânticas (RAG).",
        packetData: {
          pagesProcessed: 12,
          confidenceScore: 0.994,
          extractedEntities: ["Contrato", "CNPJ", "Vigência: 36 meses"],
          embeddingsGenerated: "1536-dim vector (Titan Embeddings G1)"
        },
        logs: [
          "[Textract] OCR e extração estruturada de tabelas finalizados com alta confiança.",
          "[Bedrock] Vetor de embeddings gerado para indexação RAG.",
          "[Step Functions] Estado 2 APROVADO. Transição para Estado 3: SaveAuditDynamoDB."
        ],
        pptCallout: {
          slideBadge: "Slide 5 / 8 • Inteligência Artificial",
          title: "5. Extração OCR & Embeddings com Bedrock (IA)",
          whatHappens: "Amazon Textract extrai tabelas e formulários com 99,4% de confiança, e o Amazon Bedrock (Titan/Claude) gera vetores de busca semântica (RAG).",
          businessValue: "Inteligência Imediata: O documento passa a ser consultável por linguagem natural pela IA generativa da empresa em poucos segundos.",
          speakerNotes: "🗣️ O que falar para o cliente: 'Aqui a mágica acontece: transformamos um PDF estático em dados semânticos prontos para responder perguntas em linguagem natural.'",
          bestPractice: "Enterprise RAG Pipeline on AWS",
          balloonPos: { top: "25%", left: "68%", arrow: "right" }
        }
      },
      {
        stepNumber: 6,
        title: "Gravação de Metadados & Auditoria (DynamoDB)",
        from: "stepfunctions",
        to: "dynamodb",
        pathId: "path-ent-6",
        shortDesc: "DynamoDB grava metadados, status 'APROVADO_PARA_IA' e hash SHA256",
        detail: "Gravação atômica na tabela de auditoria com Point-in-Time Recovery ativo. Armazena o ID do documento, tamanho, usuário criador, data e hora, resultado do antivírus e status final 'APROVADO_PARA_IA'.",
        packetData: {
          documentId: "doc_9281749",
          userId: "usr_892a71f",
          status: "APROVADO_PARA_IA",
          s3Uri: "s3://docs-ia/usuario-usr_892a71f/relatorio_financeiro.pdf",
          sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
          timestamp: 1740000050
        },
        logs: [
          "[DynamoDB] Item inserido com sucesso na tabela DocumentosAudit (latência: 4ms).",
          "[Step Functions] Estado 3 APROVADO. Transição para Estado 4: NotifyClientSNS."
        ],
        pptCallout: {
          slideBadge: "Slide 6 / 8 • Auditoria & Catálogo",
          title: "6. Trilha de Auditoria Imutável no DynamoDB",
          whatHappens: "Gravação atômica com Point-in-Time Recovery (PITR) registrando hash criptográfico SHA256, metadados e status 'APROVADO_PARA_IA'.",
          businessValue: "Não-Repúdio & Governança de Dados: Latência de leitura de 4ms. Se qualquer auditor pedir o histórico do documento em 5 anos, os metadados estão preservados.",
          speakerNotes: "🗣️ O que falar para o cliente: 'Cada arquivo ganha uma certidão de nascimento digital no DynamoDB com carimbo de tempo e hash para auditorias fiscais e regulatórias.'",
          bestPractice: "Immutable Audit Ledger Pattern",
          balloonPos: { top: "38%", left: "68%", arrow: "right" }
        }
      },
      {
        stepNumber: 7,
        title: "Notificação de Conclusão (Amazon SNS)",
        from: "stepfunctions",
        to: "sns",
        pathId: "path-ent-7",
        shortDesc: "SNS notifica frontend e sistemas parceiros do sucesso do processamento",
        detail: "O Step Functions publica mensagem no tópico SNS 'DocumentoProcessadoComSucesso'. O frontend recebe o push em tempo real (via WebSocket) atualizando a interface do usuário para 'Documento Validado e Pronto para IA'.",
        packetData: {
          topicArn: "arn:aws:sns:us-east-1:123456789012:DocumentoProcessadoComSucesso",
          notification: {
            "status": "SUCESSO",
            "documentId": "doc_9281749",
            "message": "Documento validado por antivírus e indexado para Inteligência Artificial."
          }
        },
        logs: [
          "[SNS] Mensagem despachada para inscritos (Push WebSocket + SQS de microsserviços).",
          "[Step Functions] State Machine execution status: SUCCEEDED."
        ],
        pptCallout: {
          slideBadge: "Slide 7 / 8 • Notificação em Tempo Real",
          title: "7. Push de Conclusão via Amazon SNS",
          whatHappens: "Amazon SNS dispara notificação quase instantânea para o frontend e outros microsserviços interessados.",
          businessValue: "UX Moderna: O usuário vê a confirmação 'Aprovado para IA' na tela em tempo real, sem precisar recarregar a página.",
          speakerNotes: "🗣️ O que falar para o cliente: 'A arquitetura fecha o ciclo avisando o usuário e os outros sistemas da empresa de que o documento já está disponível.'",
          bestPractice: "Pub/Sub Fan-Out Pattern",
          balloonPos: { top: "26%", left: "80%", arrow: "right" }
        }
      },
      {
        stepNumber: 8,
        title: "Ciclo de Vida Automático (S3 Glacier Deep Archive)",
        from: "s3_standard",
        to: "s3_glacier",
        pathId: "path-ent-8",
        shortDesc: "Após 365 dias, transição transparente para Glacier Deep Archive",
        detail: "O ciclo de vida encerra migrando o documento para a classe de menor custo da nuvem após 1 ano, mantendo-o eternamente como ativo de treino para futuras gerações de IA.",
        packetData: {
          rule: "Transição 365 dias",
          storageSavings: "95.7% de economia mensal permanente",
          accessibility: "Disponível para batch training futuro via S3 Batch Operations"
        },
        logs: [
          "[S3 Glacier] Documento catalogado em retenção fria permanente."
        ],
        pptCallout: {
          slideBadge: "Slide 8 / 8 • Arquivamento Estratégico",
          title: "8. Retenção Fria de Longo Prazo para Treino de IA",
          whatHappens: "O documento migra automaticamente para o Glacier Deep Archive mantendo-se acessível para re-treinamento de modelos em lotes.",
          businessValue: "Economia Permanente: Custo de apenas $0,00099 por GB para guardar terabytes de documentos para o futuro da IA da organização.",
          speakerNotes: "🗣️ O que falar para o cliente: 'Concluímos com chave de ouro: o documento fica guardado por 10 anos pelo menor custo da nuvem mundial.'",
          bestPractice: "S3 Automated Archival Strategy",
          balloonPos: { top: "48%", left: "18%", arrow: "bottom" }
        }
      }
    ]
  }
};

// Recomendações do Well-Architected Framework (6 Pilares)
const WELL_ARCHITECTED_PILLARS = [
  {
    id: "security",
    title: "1. Segurança (Security Pillar)",
    icon: "shield",
    color: "#EF4444",
    status: "Conforme (100%)",
    score: 100,
    highlights: [
      "Zero Trust com IAM Least Privilege (sem s3:* e com s3:prefix restrito)",
      "Autenticação obrigatória com Amazon Cognito JWT Authorizer",
      "S3 Block Public Access 100% ativo na conta e no bucket",
      "Criptografia SSE-KMS com Customer Managed Keys (CMK) e rotação anual",
      "Proteção de borda com AWS WAF e validação rigorosa de Magic Bytes"
    ],
    antiPatterns: [
      "Permissões com Action: '*' em buckets compartilhados",
      "Tráfego HTTP sem TLS 1.3 / aws:SecureTransport",
      "Presigned URLs com expiração superior a 15 minutos"
    ]
  },
  {
    id: "cost",
    title: "2. Otimização de Custos (Cost Pillar)",
    icon: "dollar-sign",
    color: "#10B981",
    status: "Otimizado (Economia de até 95.7%)",
    score: 98,
    highlights: [
      "Upload direto ao S3 elimina 100% dos custos de largura de banda e computação no API Gateway/Lambda",
      "Transição automática para S3 Glacier Deep Archive após 365 dias ($0.00099/GB vs $0.023/GB)",
      "S3 Bucket Keys reduzem requisições ao AWS KMS em até 99%",
      "Serverless sob demanda: cobrança zero quando o sistema está ocioso"
    ],
    antiPatterns: [
      "Fazer streaming de upload passando arquivos binários por funções Lambda ou instâncias EC2",
      "Manter arquivos brutos em S3 Standard indefinidamente sem política de Lifecycle"
    ]
  },
  {
    id: "performance",
    title: "3. Eficiência de Performance (Performance Pillar)",
    icon: "zap",
    color: "#F59E0B",
    status: "Alta Eficiência",
    score: 96,
    highlights: [
      "Throughput direto com o storage engine do S3 (milissegundos para obter URL assinada)",
      "Suporte a S3 Transfer Acceleration e Multipart Upload para arquivos grandes",
      "Processamento assíncrono orientado a eventos via EventBridge e Step Functions",
      "Banco DynamoDB com respostas em tempo de leitura/escrita sub-10ms"
    ],
    antiPatterns: [
      "Bloquear a resposta ao usuário final aguardando OCR de IA terminar de forma síncrona",
      "Gargalos de fila com processamento em batch acoplado"
    ]
  },
  {
    id: "reliability",
    title: "4. Confiabilidade (Reliability Pillar)",
    icon: "layers",
    color: "#3B82F6",
    status: "Resiliência Multi-AZ",
    score: 97,
    highlights: [
      "S3 oferece 99.999999999% (11 noves) de durabilidade distribuída em 3+ Zonas de Disponibilidade",
      "Step Functions com retries exponenciais automáticos em caso de indisponibilidade transitória",
      "Dead-Letter Queues (DLQ) no Amazon SQS para falhas de eventos",
      "Point-in-Time Recovery (PITR) no DynamoDB para restauração contínua"
    ],
    antiPatterns: [
      "Arquitetura de ponto único de falha (Single Point of Failure)",
      "Processamento de eventos sem idempotência e sem tratamento de mensagens mortas"
    ]
  },
  {
    id: "operational",
    title: "5. Excelência Operacional (Operational Excellence)",
    icon: "settings",
    color: "#8B5CF6",
    status: "Monitoramento Completo",
    score: 95,
    highlights: [
      "Observabilidade fim-a-fim com Amazon CloudWatch e AWS X-Ray Tracing",
      "Logs estruturados em formato JSON com Lambda Powertools",
      "Alarmes no CloudWatch Alarms acionam equipes via SNS e PagerDuty",
      "Infraestrutura gerenciada como código (IaC) com AWS CDK / Terraform"
    ],
    antiPatterns: [
      "Ausência de correlação de Trace ID entre API Gateway, Lambda e S3",
      "Logs manuais em texto sem estrutura que impedem dashboards automatizados"
    ]
  },
  {
    id: "sustainability",
    title: "6. Sustentabilidade (Sustainability Pillar)",
    icon: "globe",
    color: "#14B8A6",
    status: "Baixa Pegada de Carbono",
    score: 94,
    highlights: [
      "Uso de arquitetura 100% Serverless elimina servidores subutilizados gerando calor e consumindo energia",
      "S3 Glacier Deep Archive armazena dados em mídias de fita magnética de baixíssimo consumo elétrico",
      "Seleção de regiões AWS com metas de energia 100% renovável"
    ],
    antiPatterns: [
      "Instâncias provisionadas 24x7 rodando com 5% de uso de CPU para esperar uploads"
    ]
  }
];
