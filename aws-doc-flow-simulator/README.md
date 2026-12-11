# Startup XYZ — Case 2 • Gestão de Documentos para IA (AWS)

Apresentação interativa, simulador em tempo real e análise executiva de **FinOps (0 a 3 anos)** desenvolvidos para o **Case 2 (Startup XYZ)** da **Escola da Nuvem**, em conformidade com os **6 Pilares do AWS Well-Architected Framework**.

---

## Fluxo da Apresentação ao Vivo

A navegação principal avança e retorna sequencialmente usando apenas as setas **`←`** e **`→`**:

1. **Introdução (Slides 1–5):** Contexto da Startup XYZ (`50 mil novos arquivos/mês`, `0%` de deleção), retenção ativa por 12 meses e camada fria pós-365 dias.
2. **Pessoa 1 (`Q`):** Cliente, **AWS WAF**, **Amazon API Gateway** e **Amazon Cognito JWT Authorizer** (bloqueio SQLi / IDOR na borda).
3. **Pessoa 2 (`W`):** **AWS Lambda** (gerador de **Presigned URL** em ~50 ms, `TTL 5 min`, zero bytes de PDF trafegando pelo compute) e **IAM Role (+ STS)**.
   - Na sequência automática (`→`), abre a animação **Analogia Zero-Trust (`IAM + STS`)** e depois **Observabilidade (`CloudWatch Logs & AWS X-Ray`)** rodando em autoplay contínuo.
4. **Pessoa 3 (`E`):** Upload direto **TLS 1.3**, **AWS KMS (`SSE-KMS`)**, **Amazon S3 Standard** (0–12m) e **Lifecycle Rule ➔ Glacier Deep Archive** (`>12m`, `-95,7%` de custo).
5. **Pessoa 4 (`R`):** Pipeline assíncrona orientada a eventos (**EventBridge ➔ AWS Step Functions**: Antivírus/Quarentena ➔ **Amazon Textract** ➔ **Amazon Bedrock** ➔ **DynamoDB** ➔ **Amazon SNS**).
6. **Pessoa 5 (`T` / `C`):** **Cockpit FinOps (0 a 3 Anos)**:
   - Visão `1`: Linha do tempo dos dados (`0 ano, 1 ano, 2 anos, 3 anos`), comportamento **pós-36 meses**, premissas explícitas e comparativo **Com vs Sem Camada Fria**.
   - Visão `2`: Investimento `0–3 anos` (**Case 2 Base** vs **Completo +WAF & IA**), **Fixo vs Variável Anual** e tabela comparativa.
   - Visão `3`: Distribuição nos **5 Setores**, Unit Economics, escolha do **Glacier Deep Archive** vs alternativas descartadas e desvantagem aceita (`12–48h`, `180 dias`, `HTTP 202`).
   - Visão `4`: **TCO 3 Anos vs Legado** (`-93,3%`) e **4 Pilares de Governança FinOps**.
7. **Conclusão (`→` / `Esc`):** **Arquitetura Completa Integrada ao Vivo** com animações em tempo real.

---

## Atalhos de Teclado

| Tecla | Ação |
| --- | --- |
| `→` / `←` | Avança ou volta na pipeline completa (Slides, Pessoas 1–4, Zero-Trust/Obs, FinOps 1–4 e Arquitetura) |
| `Q` `W` `E` `R` `T` | Pula direto para a Pessoa 1, 2, 3, 4 ou FinOps (Pessoa 5) |
| `1` – `4` (no FinOps) | Alterna diretamente entre as 4 visões financeiras |
| `1` – `6` (no Diagrama) | Simula cenários: Normal (`1`), SQLi WAF (`2`), URL Vazada (`3`), Malware/Quarentena (`4`), IDOR (`5`) e Restore Glacier `>12m` (`6`) |
| `K` / `L` | Abre direto Zero-Trust (`K`) ou Observabilidade (`L`) na Pessoa 2 |
| `I` | Mostra/oculta a Pipeline de IA (`Base` vs `Completo +WAF & IA`) |
| `H` | Exibe ou oculta as barras superiores de controle |
| `M` | Exibe ou oculta o menu completo de abas do simulador |
| `F` | Modo Tela Cheia |

---

## Roteiros e Materiais em PDF

- [roteiro-introducao-e-lambda-startup-xyz.pdf](roteiro-introducao-e-lambda-startup-xyz.pdf) — Roteiro individual limpo (Página 1: Introdução 40s • Página 2: Lambda 1m30s)
- [roteiro-apresentacao-finops-startup-xyz.pdf](roteiro-apresentacao-finops-startup-xyz.pdf) — Roteiro FinOps cronometrado (2m30s–3m)
- [Roteiro_Apresentacao_15min_5Pessoas.pdf](Roteiro_Apresentacao_15min_5Pessoas.pdf) — Roteiro consolidado das 5 pessoas
- [Catalogo_Servicos_Custos_AWS_FinOps.pdf](Catalogo_Servicos_Custos_AWS_FinOps.pdf) — Catálogo de serviços e custos AWS (`us-east-1`)

---

## Como Rodar Localmente

```powershell
python -m http.server 3000
```

Acesse `http://localhost:3000/` no navegador.

---

## Publicação no GitHub Pages

1. No repositório do GitHub, abra **Settings ➔ Pages**.
2. Em **Build and deployment**, selecione **Source: Deploy from a branch**.
3. Escolha a branch **`main`** e a pasta **`/(root)`**, depois clique em **Save**.
4. Em cerca de 1 minuto o site ficará disponível em `https://<seu-usuario>.github.io/<nome-do-repo>/`.
