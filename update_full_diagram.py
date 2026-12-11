# -*- coding: utf-8 -*-
"""Updates index.html with the redesigned Tab 5 (Full Architecture with AWS icons, live stream & shortcuts)."""
import os

HTML_PATH = r"C:\Users\Adrio\.gemini\antigravity\scratch\aws-doc-flow-simulator\index.html"

with open(HTML_PATH, "r", encoding="utf-8") as f:
    html = f.read()

# 1. Update Navigation Tabs so all 5 fit cleanly without clipping
old_nav_start = '      <nav class="flex space-x-6 overflow-x-auto text-sm" aria-label="Tabs">'
old_nav_end = '      </nav>'
n_start = html.find(old_nav_start)
n_end = html.find(old_nav_end, n_start) + len(old_nav_end)

if n_start == -1 or n_end == -1:
    raise RuntimeError("Could not find <nav> tabs")

new_nav = """      <nav class="flex flex-wrap sm:flex-nowrap gap-x-4 lg:gap-x-5 gap-y-1 overflow-x-auto text-xs sm:text-sm" aria-label="Tabs">
        <button data-tab-target="tab-diagram" class="active-tab py-2.5 border-b-2 border-amber-500 text-amber-400 font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5">
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          Simulador Interativo
        </button>
        <button data-tab-target="tab-orchestration" class="py-2.5 border-b-2 border-transparent text-slate-400 hover:text-slate-200 font-medium whitespace-nowrap transition-colors flex items-center gap-1.5">
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
          Pipeline Step Functions
        </button>
        <button data-tab-target="tab-recommendations" class="py-2.5 border-b-2 border-transparent text-slate-400 hover:text-slate-200 font-medium whitespace-nowrap transition-colors flex items-center gap-1.5">
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
          Well-Architected & IAM
        </button>
        <button data-tab-target="tab-costs" class="py-2.5 border-b-2 border-transparent text-slate-400 hover:text-slate-200 font-medium whitespace-nowrap transition-colors flex items-center gap-1.5">
          <svg class="w-4 h-4 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
          <span class="font-bold text-emerald-400">FinOps & Custos</span>
        </button>
        <button data-tab-target="tab-full-architecture" class="py-2.5 border-b-2 border-transparent text-slate-400 hover:text-slate-200 font-medium whitespace-nowrap transition-colors flex items-center gap-1.5">
          <svg class="w-4 h-4 text-sky-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"></path></svg>
          <span class="font-bold text-sky-400">Arquitetura Completa (Live)</span>
        </button>
      </nav>"""

html = html[:n_start] + new_nav + html[n_end:]

# 2. Remove existing misplaced #tab-full-architecture block (from comment to just before footer)
old_tab5_start = html.find('    <!-- ABA 5: DIAGRAMA COMPLETO DE TODOS OS SERVIÇOS AWS -->')
footer_pos = html.find('  <!-- RODAPÉ -->')
if old_tab5_start != -1 and footer_pos != -1:
    # Make sure footer starts cleanly at column 2
    html = html[:old_tab5_start] + html[footer_pos:]

# 3. Insert the redesigned #tab-full-architecture INSIDE </main>
main_close_tag = '  </main>'
main_close_idx = html.find(main_close_tag)
if main_close_idx == -1:
    raise RuntimeError("Could not find </main>")

new_tab5 = """    <!-- ABA 5: ARQUITETURA COMPLETA AO VIVO (COM ÍCONES OFICIAIS AWS + ATALHOS) -->
    <div id="tab-full-architecture" class="tab-panel hidden space-y-4">

      <!-- HEADER COMPACTO & CONTROLES DE APRESENTAÇÃO -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2 mb-1.5">
            <span id="fa-live-status-badge" class="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-xs">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span class="font-bold text-emerald-400">TEMPO REAL ATIVO</span>
            </span>
            <span class="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">Ícones Oficiais AWS</span>
            <span class="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30">Clique em qualquer ícone p/ inspecionar</span>
          </div>
          <h2 class="text-xl sm:text-2xl font-bold text-white tracking-tight">Arquitetura Completa & Simulador de Segurança Ao Vivo</h2>
          <p class="text-xs sm:text-sm text-slate-400 mt-0.5">
            Fluxo contínuo em tempo real com simulação interativa de ataques, vazamento de URL, quarentena e camada opcional de IA via atalhos de teclado.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <!-- Botão Destaque: IA Opcional [I] -->
          <button id="fa-btn-toggle-ai" class="px-3.5 py-2 rounded-lg text-xs font-bold border border-purple-500/40 bg-slate-800 text-purple-300 hover:bg-purple-600 hover:text-white transition flex items-center gap-2 shadow">
            <kbd class="kbd-key bg-slate-950 text-purple-300 border border-purple-500/50">I</kbd>
            <span id="fa-ai-toggle-label">Mostrar IA</span>
          </button>

          <!-- Botão Mix Automático [A] -->
          <button id="fa-btn-toggle-mix" class="px-3 py-2 rounded-lg text-xs font-bold border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition flex items-center gap-1.5" title="Alterna incidentes automáticos durante o stream">
            <kbd class="kbd-key bg-slate-950 text-amber-400 border border-slate-600">A</kbd>
            <span>Auto-Ataques</span>
          </button>

          <!-- Velocidade -->
          <select id="fa-speed-select" class="bg-slate-800 border border-slate-700 text-xs text-slate-200 font-semibold rounded-lg px-2.5 py-2 outline-none cursor-pointer">
            <option value="0.7">0.7x Lento (Didático)</option>
            <option value="1" selected>1x Tempo Real</option>
            <option value="1.6">1.6x Rápido</option>
          </select>

          <!-- Pausar / Retomar [P] -->
          <button id="fa-btn-toggle-pause" class="px-3 py-2 rounded-lg text-xs font-bold border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 transition flex items-center gap-1.5">
            <kbd class="kbd-key bg-slate-950 text-sky-400 border border-slate-600">P</kbd>
            <span id="fa-pause-label">Pausar</span>
          </button>

          <!-- Ocultar Barra de Atalhos [H] -->
          <button id="fa-btn-toggle-hud" class="px-2.5 py-2 rounded-lg text-xs font-bold border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition flex items-center gap-1" title="Esconder/Mostrar barra de atalhos [H]">
            <kbd class="kbd-key bg-slate-950 text-slate-400 border border-slate-600">H</kbd>
          </button>

          <!-- Tela Cheia [F] -->
          <button id="fa-btn-fullscreen" class="px-3 py-2 rounded-lg text-xs font-bold border border-amber-500/40 bg-amber-500/15 text-amber-400 hover:bg-amber-500 hover:text-slate-950 transition flex items-center gap-1.5" title="Tela Cheia [F]">
            <kbd class="kbd-key bg-slate-950 text-amber-400 border border-amber-500/40">F</kbd>
            <span class="hidden sm:inline">Tela Cheia</span>
          </button>
        </div>
      </div>

      <!-- CONTAINER TELA CHEIA DO DIAGRAMA + HUD + TELEMETRIA -->
      <div id="fa-canvas-wrapper" class="space-y-3">

        <!-- BARRA DE ATALHOS INTERATIVOS (TRIGGER DE INCIDENTES) -->
        <div id="fa-shortcuts-dock" class="bg-slate-900/95 border border-slate-800 rounded-xl p-2.5 shadow-lg flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1.5">Atalhos ao Vivo:</span>

            <button id="fa-btn-stream-normal" class="px-3 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition flex items-center gap-1.5">
              <kbd class="kbd-key bg-emerald-900/80 text-emerald-200 border border-emerald-500">1</kbd>
              <span>Fluxo Normal</span>
            </button>

            <button id="fa-btn-attack-sqli" class="px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-semibold transition flex items-center gap-1.5">
              <kbd class="kbd-key bg-rose-900/80 text-rose-200 border border-rose-500">2</kbd>
              <span>SQL Injection (WAF)</span>
            </button>

            <button id="fa-btn-attack-leak" class="px-3 py-1.5 rounded-lg bg-amber-950/60 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 text-xs font-semibold transition flex items-center gap-1.5">
              <kbd class="kbd-key bg-amber-900/80 text-amber-200 border border-amber-500">3</kbd>
              <span>Vazamento URL Assinada</span>
            </button>

            <button id="fa-btn-attack-malware" class="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-600/30 border border-red-500/40 text-red-300 text-xs font-semibold transition flex items-center gap-1.5">
              <kbd class="kbd-key bg-red-900/80 text-red-200 border border-red-500">4</kbd>
              <span>Malware ➔ Quarentena</span>
            </button>

            <button id="fa-btn-attack-jwt" class="px-3 py-1.5 rounded-lg bg-orange-950/60 hover:bg-orange-600/30 border border-orange-500/40 text-orange-300 text-xs font-semibold transition flex items-center gap-1.5">
              <kbd class="kbd-key bg-orange-900/80 text-orange-200 border border-orange-500">5</kbd>
              <span>Token JWT Inválido</span>
            </button>
          </div>

          <!-- Mini Contadores Ao Vivo -->
          <div class="flex flex-wrap items-center gap-3 text-[11px] font-mono bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
            <span class="text-slate-400">Req: <strong id="fa-stat-requests" class="text-sky-400">0</strong></span>
            <span class="text-slate-400">S3 OK: <strong id="fa-stat-uploads" class="text-emerald-400">0</strong></span>
            <span class="text-slate-400">WAF Block: <strong id="fa-stat-waf" class="text-rose-400">0</strong></span>
            <span class="text-slate-400">URL/JWT Deny: <strong id="fa-stat-leak" class="text-amber-400">0</strong></span>
            <span class="text-slate-400">Quarentena: <strong id="fa-stat-quarantine" class="text-red-400">0</strong></span>
            <span class="text-slate-400">IA RAG: <strong id="fa-stat-ai" class="text-purple-400">0</strong></span>
          </div>
        </div>

        <!-- BANNER EXPLICATIVO DO CENÁRIO ATUAL -->
        <div id="fa-scenario-banner" class="rounded-xl border bg-sky-950/50 border-sky-500/40 text-sky-300 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all">
          <div class="flex items-center gap-2.5">
            <span class="font-bold text-xs sm:text-sm">📦 Arquitetura Base em Tempo Real [Pressione I para mostrar IA]</span>
          </div>
          <span class="text-xs text-slate-300">Use as teclas <strong class="text-white">1</strong> a <strong class="text-white">5</strong> para simular tráfego e ataques, ou <strong class="text-white">I</strong> para revelar a Pipeline de IA.</span>
        </div>

        <!-- CANVAS SVG ULTRA ESPAÇADO (1600 x 950) COM ÍCONES OFICIAIS AWS -->
        <div class="bg-slate-950 border border-slate-800 rounded-2xl p-2 sm:p-4 shadow-2xl relative overflow-hidden">
          <svg id="full-arch-svg" viewBox="0 0 1600 950" class="w-full h-auto font-sans select-none" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="faCloudBg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#0F172A" stop-opacity="0.96"/>
                <stop offset="100%" stop-color="#020617" stop-opacity="0.99"/>
              </linearGradient>
              <linearGradient id="faS3Grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#064E3B" stop-opacity="0.22"/>
                <stop offset="100%" stop-color="#022C22" stop-opacity="0.38"/>
              </linearGradient>

              <!-- ClipPath proporcional para deixar os ícones quadrados oficiais com borda arredondada -->
              <clipPath id="faIconClip" clipPathUnits="objectBoundingBox">
                <rect width="1" height="1" rx="0.18" ry="0.18"/>
              </clipPath>

              <filter id="faCardShadow" x="-10%" y="-10%" width="120%" height="130%">
                <feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#000000" flood-opacity="0.55"/>
              </filter>

              <!-- Setas -->
              <marker id="fa-arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#38BDF8"/>
              </marker>
              <marker id="fa-arrow-rose" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#FB7185"/>
              </marker>
              <marker id="fa-arrow-purple" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#A855F7"/>
              </marker>
              <marker id="fa-arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#F59E0B"/>
              </marker>
              <marker id="fa-arrow-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#10B981"/>
              </marker>
              <marker id="fa-arrow-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#06B6D4"/>
              </marker>
              <marker id="fa-arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#EF4444"/>
              </marker>
              <marker id="fa-arrow-pink" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#EC4899"/>
              </marker>
            </defs>

            <!-- FUNDO -->
            <rect width="1600" height="950" fill="#020617" rx="16"/>

            <!-- CONTAINER EXTERNO: AWS CLOUD -->
            <rect x="215" y="18" width="1365" height="802" rx="16" fill="url(#faCloudBg)" stroke="#334155" stroke-width="2"/>
            <g transform="translate(232, 27)">
              <image href="assets/aws-icons/aws-cloud.svg" x="0" y="0" width="28" height="24"/>
              <text x="36" y="17" fill="#F8FAFC" font-size="14" font-weight="800">AWS Cloud</text>
              <text x="122" y="17" fill="#64748B" font-size="11.5" font-weight="600">• Região us-east-1 (Multi-AZ • Serverless Zero-Trust)</text>
            </g>

            <!-- BORDA INTERNA DA REGIÃO -->
            <rect x="230" y="58" width="1335" height="748" rx="14" fill="none" stroke="#0891B2" stroke-width="1.2" stroke-dasharray="8 5" opacity="0.55"/>

            <!-- ═══════════════════════════════════════════════════ -->
            <!-- CAMADA DE ROTAS SVG PARA ANIMAÇÃO E VISUALIZAÇÃO    -->
            <!-- ═══════════════════════════════════════════════════ -->
            <g id="fa-paths-layer">
              <!-- Corredor Superior: 5. Upload/Download Direto S3 -->
              <path id="fa-path-direct-s3" d="M 85 195 L 85 95 Q 85 85 95 85 L 1110 85 Q 1120 85 1120 95 L 1120 205" fill="none" stroke="#F59E0B" stroke-width="2.5" stroke-dasharray="8 5" class="fa-dash-animated" marker-end="url(#fa-arrow-amber)"/>
              <rect x="385" y="73" width="460" height="22" rx="6" fill="#0F172A" stroke="#F59E0B" stroke-width="1"/>
              <text x="615" y="88" fill="#FBBF24" font-size="11" font-weight="700" text-anchor="middle">5. PUT / GET direto no S3 com URL assinada (TLS 1.3 • até 5 GB)</text>

              <!-- Corredor Superior: 4. Retorno URL Assinada -->
              <path id="fa-path-url-return" d="M 815 195 L 815 140 Q 815 130 805 130 L 145 130 Q 135 130 135 140 L 135 195" fill="none" stroke="#10B981" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#fa-arrow-green)"/>
              <rect x="315" y="118" width="335" height="22" rx="6" fill="#0F172A" stroke="#10B981" stroke-width="1"/>
              <text x="482" y="133" fill="#34D399" font-size="10.5" font-weight="700" text-anchor="middle">4. Lambda devolve Presigned URL (SigV4 • TTL ~5 min)</text>

              <!-- Linha Principal Entrada -->
              <path id="fa-path-req-waf" d="M 180 275 L 255 275" fill="none" stroke="#38BDF8" stroke-width="2.5" marker-end="url(#fa-arrow-blue)"/>
              <text x="217" y="263" fill="#38BDF8" font-size="10" font-weight="700" text-anchor="middle">1. POST</text>
              <text x="217" y="292" fill="#94A3B8" font-size="9" text-anchor="middle">+ JWT</text>

              <path id="fa-path-waf-apigw" d="M 420 275 L 470 275" fill="none" stroke="#FB7185" stroke-width="2.5" marker-end="url(#fa-arrow-rose)"/>
              <text x="445" y="264" fill="#FDA4AF" font-size="9.5" font-weight="700" text-anchor="middle">OK</text>

              <path id="fa-path-apigw-lambda" d="M 655 275 L 720 275" fill="none" stroke="#A855F7" stroke-width="2.5" marker-end="url(#fa-arrow-purple)"/>
              <text x="687" y="263" fill="#E879F9" font-size="10" font-weight="700" text-anchor="middle">2. Invoca</text>

              <path id="fa-path-lambda-s3" d="M 910 275 L 1010 275" fill="none" stroke="#F59E0B" stroke-width="2.5" stroke-dasharray="5 3" marker-end="url(#fa-arrow-amber)"/>
              <text x="955" y="263" fill="#FBBF24" font-size="10" font-weight="700" text-anchor="middle">3. Assina</text>
              <text x="955" y="292" fill="#94A3B8" font-size="9" text-anchor="middle">SigV4</text>

              <!-- Lifecycle S3 Standard -> Glacier -->
              <path id="fa-path-s3-glacier" d="M 1185 285 L 1345 285" fill="none" stroke="#06B6D4" stroke-width="2.5" stroke-dasharray="6 4" class="fa-dash-animated" marker-end="url(#fa-arrow-cyan)"/>

              <!-- Conectores Row 2 (Cognito & IAM) -->
              <path d="M 562 355 L 562 402" fill="none" stroke="#EC4899" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#fa-arrow-pink)"/>
              <rect x="524" y="370" width="76" height="16" rx="4" fill="#0F172A" stroke="#EC4899" stroke-width="0.8"/>
              <text x="562" y="381" fill="#F472B6" font-size="9" font-weight="700" text-anchor="middle">Valida JWT</text>

              <path d="M 815 355 L 815 402" fill="none" stroke="#EF4444" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#fa-arrow-red)"/>
              <rect x="772" y="370" width="86" height="16" rx="4" fill="#0F172A" stroke="#EF4444" stroke-width="0.8"/>
              <text x="815" y="381" fill="#FCA5A5" font-size="9" font-weight="700" text-anchor="middle">Put / Get Only</text>

              <!-- Rotas Ocultas / Internas para o Engine de Partículas da Pipeline de IA -->
              <path id="fa-path-s3-eventbridge" d="M 1092 355 L 1092 502 Q 1092 512 1082 512 L 345 512 Q 335 512 335 522 L 335 565" fill="none" stroke="none"/>
              <path id="fa-path-eb-antivirus" d="M 415 629 L 485 629" fill="none" stroke="none"/>
              <path id="fa-path-av-textract" d="M 637 634 L 672 634" fill="none" stroke="none"/>
              <path id="fa-path-textract-bedrock" d="M 824 634 L 859 634" fill="none" stroke="none"/>
              <path id="fa-path-bedrock-dynamo" d="M 1011 634 L 1046 634" fill="none" stroke="none"/>
              <path id="fa-path-dynamo-sns" d="M 1198 634 L 1233 634" fill="none" stroke="none"/>
              <path id="fa-path-sns-success" d="M 1385 634 L 1440 634" fill="none" stroke="none"/>
              <path id="fa-path-av-quarantine" d="M 561 693 L 561 718" fill="none" stroke="none"/>
              <path id="fa-path-quarantine-bucket" d="M 695 750 L 740 750" fill="none" stroke="none"/>
              <path id="fa-path-bucket-fail" d="M 950 750 L 995 750" fill="none" stroke="none"/>
              <path id="fa-path-quarantine-sns" d="M 1150 750 L 1299 750 Q 1309 750 1309 740 L 1309 693" fill="none" stroke="none"/>
            </g>

            <!-- ═══════════════════════════════════════════════════ -->
            <!-- LINHA 1: NÓS DE ENTRADA, SEGURANÇA E ARMAZENAMENTO  -->
            <!-- ═══════════════════════════════════════════════════ -->

            <!-- CLIENTE -->
            <g id="fa-node-client" data-fa-service="client" class="fa-node-card" transform="translate(25, 195)">
              <rect width="155" height="160" rx="14" fill="#1E293B" stroke="#3B82F6" stroke-width="2" filter="url(#faCardShadow)"/>
              <rect x="49" y="16" width="56" height="56" rx="12" fill="#0F172A" stroke="#3B82F6" stroke-width="1.5"/>
              <image href="assets/aws-icons/user.svg" x="55" y="22" width="44" height="44"/>
              <text x="77" y="92" fill="#F8FAFC" font-size="14" font-weight="800" text-anchor="middle">Cliente</text>
              <text x="77" y="109" fill="#94A3B8" font-size="10.5" text-anchor="middle">(App / Web Browser)</text>
              <rect x="14" y="122" width="127" height="24" rx="6" fill="#1E3A8A" fill-opacity="0.45"/>
              <text x="77" y="138" fill="#60A5FA" font-size="10" font-weight="700" text-anchor="middle">JWT Auth • TLS 1.3</text>
            </g>

            <!-- AWS WAF -->
            <g id="fa-node-waf" data-fa-service="waf" class="fa-node-card" transform="translate(255, 195)">
              <rect width="165" height="160" rx="14" fill="#1E293B" stroke="#E11D48" stroke-width="2" filter="url(#faCardShadow)"/>
              <image href="assets/aws-icons/waf.svg" x="56" y="16" width="52" height="52" clip-path="url(#faIconClip)"/>
              <text x="82" y="88" fill="#F8FAFC" font-size="14" font-weight="800" text-anchor="middle">AWS WAF</text>
              <text x="82" y="105" fill="#FDA4AF" font-size="10.5" font-weight="600" text-anchor="middle">Firewall L7 de Borda</text>
              <text x="82" y="124" fill="#94A3B8" font-size="9.5" text-anchor="middle">• Anti-SQLi / XSS</text>
              <text x="82" y="138" fill="#94A3B8" font-size="9.5" text-anchor="middle">• Rate Limit / Bots</text>
            </g>

            <!-- AMAZON API GATEWAY -->
            <g id="fa-node-apigw" data-fa-service="apigateway" class="fa-node-card" transform="translate(470, 195)">
              <rect width="185" height="160" rx="14" fill="#1E293B" stroke="#D946EF" stroke-width="2" filter="url(#faCardShadow)"/>
              <image href="assets/aws-icons/api-gateway.svg" x="66" y="16" width="52" height="52" clip-path="url(#faIconClip)"/>
              <text x="92" y="88" fill="#F8FAFC" font-size="13.5" font-weight="800" text-anchor="middle">Amazon API Gateway</text>
              <text x="92" y="105" fill="#F0ABFC" font-size="10.5" font-weight="600" text-anchor="middle">REST Gateway</text>
              <text x="92" y="124" fill="#94A3B8" font-size="9.5" text-anchor="middle">• POST /documentos</text>
              <text x="92" y="138" fill="#94A3B8" font-size="9.5" text-anchor="middle">• JSON Schema & CORS</text>
            </g>

            <!-- AWS LAMBDA -->
            <g id="fa-node-lambda" data-fa-service="lambda" class="fa-node-card" transform="translate(720, 195)">
              <rect width="190" height="160" rx="14" fill="#1E293B" stroke="#F59E0B" stroke-width="2" filter="url(#faCardShadow)"/>
              <image href="assets/aws-icons/lambda.svg" x="69" y="16" width="52" height="52" clip-path="url(#faIconClip)"/>
              <text x="95" y="88" fill="#F8FAFC" font-size="14" font-weight="800" text-anchor="middle">AWS Lambda</text>
              <text x="95" y="105" fill="#FBBF24" font-size="10.5" font-weight="600" text-anchor="middle">Gerador Presigned URL</text>
              <text x="95" y="124" fill="#94A3B8" font-size="9.5" text-anchor="middle">• Isola usuario-{id}/uuid</text>
              <text x="95" y="138" fill="#94A3B8" font-size="9.5" text-anchor="middle">• Assina PUT/GET (5 min)</text>
            </g>

            <!-- CONTAINER S3 BUCKET -->
            <g transform="translate(990, 162)">
              <rect width="555" height="222" rx="14" fill="url(#faS3Grad)" stroke="#10B981" stroke-width="2"/>
              <image href="assets/aws-icons/s3.svg" x="16" y="10" width="24" height="24" clip-path="url(#faIconClip)"/>
              <text x="48" y="27" fill="#E2E8F0" font-size="14" font-weight="800">Amazon S3 — bucket <tspan fill="#34D399">docs-ia</tspan></text>
              <text x="538" y="27" fill="#94A3B8" font-size="10.5" font-weight="600" text-anchor="end">Block Public Access: <tspan fill="#34D399" font-weight="800">ON</tspan> • SSE-KMS • Versionamento</text>

              <!-- S3 Standard -->
              <g id="fa-node-s3-standard" data-fa-service="s3_standard" class="fa-node-card" transform="translate(20, 43)">
                <rect width="165" height="150" rx="12" fill="#1E293B" stroke="#22C55E" stroke-width="2" filter="url(#faCardShadow)"/>
                <image href="assets/aws-icons/s3-standard.svg" x="58" y="14" width="48" height="48"/>
                <text x="82" y="82" fill="#F8FAFC" font-size="13.5" font-weight="800" text-anchor="middle">S3 Standard</text>
                <text x="82" y="100" fill="#86EFAC" font-size="10.5" font-weight="600" text-anchor="middle">Dia 0 a 12 meses</text>
                <text x="82" y="118" fill="#94A3B8" font-size="9.5" text-anchor="middle">Acesso Imediato (ms)</text>
                <rect x="22" y="126" width="121" height="16" rx="4" fill="#065F46"/>
                <text x="82" y="137" fill="#34D399" font-size="8.5" font-weight="700" text-anchor="middle">$0.023 / GB-mês</text>
              </g>

              <!-- Lifecycle Icon & Text inside S3 -->
              <g data-fa-service="s3_lifecycle" class="fa-node-card" transform="translate(230, 56)">
                <rect x="0" y="0" width="84" height="58" rx="8" fill="#0F172A" stroke="#06B6D4" stroke-width="1"/>
                <image href="assets/aws-icons/s3-lifecycle.svg" x="25" y="4" width="34" height="34"/>
                <text x="42" y="49" fill="#38BDF8" font-size="9" font-weight="800" text-anchor="middle">Lifecycle Rule</text>
                <text x="42" y="86" fill="#CBD5E1" font-size="9.5" font-weight="600" text-anchor="middle">Após 365 dias</text>
                <text x="42" y="99" fill="#34D399" font-size="9" font-weight="700" text-anchor="middle">Economiza 95.7%</text>
              </g>

              <!-- S3 Glacier Deep Archive -->
              <g id="fa-node-glacier" data-fa-service="s3_glacier" class="fa-node-card" transform="translate(360, 43)">
                <rect width="175" height="150" rx="12" fill="#1E293B" stroke="#0284C7" stroke-width="2" filter="url(#faCardShadow)"/>
                <image href="assets/aws-icons/glacier-deep.svg" x="63" y="14" width="48" height="48"/>
                <text x="87" y="80" fill="#F8FAFC" font-size="12.5" font-weight="800" text-anchor="middle">Glacier Deep Archive</text>
                <text x="87" y="98" fill="#38BDF8" font-size="10.5" font-weight="600" text-anchor="middle">Acima de 12 meses</text>
                <text x="87" y="116" fill="#94A3B8" font-size="9.5" text-anchor="middle">Retenção Compliance</text>
                <rect x="20" y="126" width="135" height="16" rx="4" fill="#0C4A6E"/>
                <text x="87" y="137" fill="#38BDF8" font-size="8.5" font-weight="700" text-anchor="middle">$0.00099 / GB-mês</text>
              </g>

              <!-- Rodapé S3 alinhado à direita (deixa x=100..150 limpo pro fluxo EventBridge!) -->
              <text x="538" y="211" fill="#A7F3D0" font-size="10" font-family="monospace" text-anchor="end">Prefixos: docs-ia/usuario-{id}/uuid-contrato.pdf</text>
            </g>

            <!-- ═══════════════════════════════════════════════════ -->
            <!-- LINHA 2: SERVIÇOS DE IDENTIDADE & PERMISSÃO         -->
            <!-- ═══════════════════════════════════════════════════ -->

            <!-- AMAZON COGNITO -->
            <g id="fa-node-cognito" data-fa-service="cognito" class="fa-node-card" transform="translate(470, 402)">
              <rect width="185" height="93" rx="12" fill="#1E293B" stroke="#EC4899" stroke-width="2" filter="url(#faCardShadow)"/>
              <image href="assets/aws-icons/cognito.svg" x="14" y="22" width="48" height="48" clip-path="url(#faIconClip)"/>
              <text x="72" y="36" fill="#F8FAFC" font-size="12.5" font-weight="800">Amazon Cognito</text>
              <text x="72" y="53" fill="#F472B6" font-size="10" font-weight="700">Authorizer JWT</text>
              <text x="72" y="69" fill="#94A3B8" font-size="9">Valida claim 'sub' (ID)</text>
              <text x="72" y="81" fill="#64748B" font-size="8.5">Bloqueia IDOR (401)</text>
            </g>

            <!-- AWS IAM ROLE -->
            <g id="fa-node-iam" data-fa-service="iam_lambda" class="fa-node-card" transform="translate(720, 402)">
              <rect width="190" height="93" rx="12" fill="#1E293B" stroke="#EF4444" stroke-width="2" filter="url(#faCardShadow)"/>
              <image href="assets/aws-icons/iam.svg" x="14" y="22" width="48" height="48" clip-path="url(#faIconClip)"/>
              <text x="72" y="36" fill="#F8FAFC" font-size="12.5" font-weight="800">AWS IAM Role</text>
              <text x="72" y="53" fill="#FCA5A5" font-size="10" font-weight="700">Menor Privilégio</text>
              <text x="72" y="69" fill="#94A3B8" font-size="9">s3:PutObject / Get</text>
              <text x="72" y="81" fill="#64748B" font-size="8.5">Sem Delete / Sem List</text>
            </g>

            <!-- ═══════════════════════════════════════════════════ -->
            <!-- LINHA 3: CAMADA OPCIONAL DE IA & ORQUESTRAÇÃO [I]   -->
            <!-- ═══════════════════════════════════════════════════ -->

            <!-- ESTADO A: MÓDULO DE IA RECOLHIDO (PADRÃO OPCIONAL) -->
            <g id="layer-ai-collapsed" class="cursor-pointer fa-layer-transition">
              <rect x="255" y="538" width="1290" height="250" rx="16" fill="#0B1120" stroke="#8B5CF6" stroke-width="2" stroke-dasharray="10 6" opacity="0.92"/>

              <!-- Ícones sutis em fila mostrando o que há dentro -->
              <g transform="translate(495, 570)" opacity="0.48">
                <image href="assets/aws-icons/eventbridge.svg" x="0" y="0" width="44" height="44" clip-path="url(#faIconClip)"/>
                <image href="assets/aws-icons/step-functions.svg" x="85" y="0" width="44" height="44" clip-path="url(#faIconClip)"/>
                <image href="assets/aws-icons/guardduty.svg" x="170" y="0" width="44" height="44" clip-path="url(#faIconClip)"/>
                <image href="assets/aws-icons/textract.svg" x="255" y="0" width="44" height="44" clip-path="url(#faIconClip)"/>
                <image href="assets/aws-icons/bedrock.svg" x="340" y="0" width="44" height="44" clip-path="url(#faIconClip)"/>
                <image href="assets/aws-icons/dynamodb.svg" x="425" y="0" width="44" height="44" clip-path="url(#faIconClip)"/>
                <image href="assets/aws-icons/sns.svg" x="510" y="0" width="44" height="44" clip-path="url(#faIconClip)"/>
              </g>

              <rect x="460" y="638" width="680" height="96" rx="14" fill="#1E1B4B" fill-opacity="0.7" stroke="#A855F7" stroke-width="1.5"/>
              <text x="800" y="666" fill="#F8FAFC" font-size="15" font-weight="800" text-anchor="middle">🤖 Camada Opcional do Case: Orquestração, Antivírus & IA Generativa</text>
              <text x="800" y="688" fill="#C4B5FD" font-size="11.5" text-anchor="middle">EventBridge • Step Functions • GuardDuty Antivírus • Textract OCR • Bedrock Embeddings • DynamoDB • SNS</text>
              <rect x="645" y="700" width="310" height="24" rx="6" fill="#7C3AED"/>
              <text x="800" y="716" fill="#FFFFFF" font-size="11" font-weight="800" text-anchor="middle">Pressione a tecla [ I ] (ou clique aqui) para mostrar</text>
            </g>

            <!-- ESTADO B: MÓDULO DE IA EXPANDIDO (REVELADO COM [I]) -->
            <g id="layer-ai-expanded" style="display: none;" class="fa-layer-transition">

              <!-- Seta Ortogonal Limpa: S3 Standard -> EventBridge pelo corredor vazio (y=512) -->
              <path d="M 1092 355 L 1092 502 Q 1092 512 1082 512 L 345 512 Q 335 512 335 522 L 335 565" fill="none" stroke="#10B981" stroke-width="2.5" stroke-dasharray="7 4" class="fa-dash-animated" marker-end="url(#fa-arrow-green)"/>
              <rect x="575" y="501" width="275" height="20" rx="5" fill="#0F172A" stroke="#10B981" stroke-width="1"/>
              <text x="712" y="515" fill="#34D399" font-size="10" font-weight="700" text-anchor="middle">Gatilho s3:ObjectCreated (100% Assíncrono)</text>

              <!-- EVENTBRIDGE -->
              <g id="fa-node-eventbridge" data-fa-service="eventbridge" class="fa-node-card" transform="translate(255, 565)">
                <rect width="160" height="128" rx="14" fill="#1E293B" stroke="#10B981" stroke-width="2" filter="url(#faCardShadow)"/>
                <image href="assets/aws-icons/eventbridge.svg" x="56" y="12" width="46" height="46" clip-path="url(#faIconClip)"/>
                <text x="80" y="76" fill="#F8FAFC" font-size="12.5" font-weight="800" text-anchor="middle">EventBridge</text>
                <text x="80" y="92" fill="#34D399" font-size="9.5" font-weight="600" text-anchor="middle">Default Event Bus</text>
                <text x="80" y="110" fill="#94A3B8" font-size="9" text-anchor="middle">Roteamento por Regra</text>
              </g>

              <!-- Seta EventBridge -> Step Functions -->
              <path d="M 415 629 L 485 629" fill="none" stroke="#A855F7" stroke-width="2.5" marker-end="url(#fa-arrow-purple)"/>
              <text x="450" y="619" fill="#C084FC" font-size="9" font-weight="700" text-anchor="middle">Start</text>

              <!-- CONTAINER STEP FUNCTIONS -->
              <rect x="465" y="535" width="1080" height="257" rx="16" fill="#0B0F1E" fill-opacity="0.7" stroke="#A855F7" stroke-width="2" stroke-dasharray="9 5"/>
              <g transform="translate(482, 543)">
                <image href="assets/aws-icons/step-functions.svg" x="0" y="0" width="22" height="22" clip-path="url(#faIconClip)"/>
                <text x="30" y="15" fill="#C084FC" font-size="12" font-weight="800">AWS Step Functions</text>
                <text x="165" y="15" fill="#E2E8F0" font-size="11" font-weight="600">ValidateAndProcessDoc (Express Workflow)</text>
              </g>

              <!-- Botão discreto para recolher IA direto no header do Step Functions -->
              <g id="fa-btn-collapse-ai" class="cursor-pointer" transform="translate(1415, 543)">
                <rect width="114" height="22" rx="5" fill="#1E293B" stroke="#64748B" stroke-width="1"/>
                <text x="57" y="15" fill="#CBD5E1" font-size="9.5" font-weight="700" text-anchor="middle">[ I ] Ocultar IA</text>
              </g>

              <!-- 1. ANTIVÍRUS / GUARDDUTY -->
              <g id="fa-node-antivirus" data-fa-service="validation_virus" class="fa-node-card" transform="translate(485, 575)">
                <rect width="152" height="118" rx="12" fill="#1E293B" stroke="#14B8A6" stroke-width="2" filter="url(#faCardShadow)"/>
                <image href="assets/aws-icons/guardduty.svg" x="55" y="10" width="42" height="42" clip-path="url(#faIconClip)"/>
                <text x="76" y="68" fill="#F8FAFC" font-size="11.5" font-weight="800" text-anchor="middle">1. Antivírus</text>
                <text x="76" y="83" fill="#2DD4BF" font-size="9.5" text-anchor="middle">GuardDuty / ClamAV</text>
                <text x="76" y="100" fill="#94A3B8" font-size="8.5" text-anchor="middle">Magic Bytes & Scan</text>
              </g>
              <path d="M 637 634 L 672 634" fill="none" stroke="#10B981" stroke-width="2" marker-end="url(#fa-arrow-green)"/>
              <text x="654" y="625" fill="#34D399" font-size="8.5" font-weight="700" text-anchor="middle">Limpo</text>

              <!-- 2. AMAZON TEXTRACT -->
              <g id="fa-node-textract" data-fa-service="ai_textract" class="fa-node-card" transform="translate(672, 575)">
                <rect width="152" height="118" rx="12" fill="#1E293B" stroke="#6366F1" stroke-width="2" filter="url(#faCardShadow)"/>
                <image href="assets/aws-icons/textract.svg" x="55" y="10" width="42" height="42" clip-path="url(#faIconClip)"/>
                <text x="76" y="68" fill="#F8FAFC" font-size="11.5" font-weight="800" text-anchor="middle">2. Textract</text>
                <text x="76" y="83" fill="#818CF8" font-size="9.5" text-anchor="middle">OCR & Tabelas</text>
                <text x="76" y="100" fill="#94A3B8" font-size="8.5" text-anchor="middle">Extrai Texto Estrut.</text>
              </g>
              <path d="M 824 634 L 859 634" fill="none" stroke="#A855F7" stroke-width="2" marker-end="url(#fa-arrow-purple)"/>
              <text x="841" y="625" fill="#C084FC" font-size="8.5" font-weight="700" text-anchor="middle">Texto</text>

              <!-- 3. AMAZON BEDROCK -->
              <g id="fa-node-bedrock" data-fa-service="bedrock" class="fa-node-card" transform="translate(859, 575)">
                <rect width="152" height="118" rx="12" fill="#1E293B" stroke="#A855F7" stroke-width="2" filter="url(#faCardShadow)"/>
                <image href="assets/aws-icons/bedrock.svg" x="55" y="10" width="42" height="42" clip-path="url(#faIconClip)"/>
                <text x="76" y="68" fill="#F8FAFC" font-size="11.5" font-weight="800" text-anchor="middle">3. Bedrock IA</text>
                <text x="76" y="83" fill="#C084FC" font-size="9.5" text-anchor="middle">Titan Embeddings</text>
                <text x="76" y="100" fill="#94A3B8" font-size="8.5" text-anchor="middle">Vetores 1536d (RAG)</text>
              </g>
              <path d="M 1011 634 L 1046 634" fill="none" stroke="#F59E0B" stroke-width="2" marker-end="url(#fa-arrow-amber)"/>
              <text x="1028" y="625" fill="#FBBF24" font-size="8.5" font-weight="700" text-anchor="middle">Audit</text>

              <!-- 4. AMAZON DYNAMODB -->
              <g id="fa-node-dynamodb" data-fa-service="dynamodb" class="fa-node-card" transform="translate(1046, 575)">
                <rect width="152" height="118" rx="12" fill="#1E293B" stroke="#0284C7" stroke-width="2" filter="url(#faCardShadow)"/>
                <image href="assets/aws-icons/dynamodb.svg" x="55" y="10" width="42" height="42" clip-path="url(#faIconClip)"/>
                <text x="76" y="68" fill="#F8FAFC" font-size="11.5" font-weight="800" text-anchor="middle">4. DynamoDB</text>
                <text x="76" y="83" fill="#38BDF8" font-size="9.5" text-anchor="middle">DocumentosAudit</text>
                <text x="76" y="100" fill="#94A3B8" font-size="8.5" text-anchor="middle">Hash SHA-256 • PITR</text>
              </g>
              <path d="M 1198 634 L 1233 634" fill="none" stroke="#EC4899" stroke-width="2" marker-end="url(#fa-arrow-pink)"/>
              <text x="1215" y="625" fill="#F472B6" font-size="8.5" font-weight="700" text-anchor="middle">Push</text>

              <!-- 5. AMAZON SNS -->
              <g id="fa-node-sns" data-fa-service="sns" class="fa-node-card" transform="translate(1233, 575)">
                <rect width="152" height="118" rx="12" fill="#1E293B" stroke="#EC4899" stroke-width="2" filter="url(#faCardShadow)"/>
                <image href="assets/aws-icons/sns.svg" x="55" y="10" width="42" height="42" clip-path="url(#faIconClip)"/>
                <text x="76" y="68" fill="#F8FAFC" font-size="11.5" font-weight="800" text-anchor="middle">5. Amazon SNS</text>
                <text x="76" y="83" fill="#F472B6" font-size="9.5" text-anchor="middle">WebSocket / Alert</text>
                <text x="76" y="100" fill="#94A3B8" font-size="8.5" text-anchor="middle">Notifica Cliente/SOC</text>
              </g>
              <path d="M 1385 634 L 1434 634" fill="none" stroke="#10B981" stroke-width="2" marker-end="url(#fa-arrow-green)"/>

              <!-- SUCCEEDED -->
              <g id="fa-node-succeeded" transform="translate(1440, 599)">
                <circle cx="32" cy="35" r="28" fill="#065F46" stroke="#10B981" stroke-width="2.5" filter="url(#faCardShadow)"/>
                <path d="M 21 35 L 29 43 L 44 27" fill="none" stroke="#34D399" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
                <text x="32" y="76" fill="#34D399" font-size="9.5" font-weight="800" text-anchor="middle">SUCCEEDED</text>
              </g>

              <!-- FLUXO DE QUARENTENA (ABAIXO DO ANTIVÍRUS, 100% SEPARADO DO SUCCEEDED) -->
              <path d="M 561 693 L 561 718" fill="none" stroke="#EF4444" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#fa-arrow-red)"/>
              <rect x="572" y="698" width="95" height="15" rx="4" fill="#7F1D1D"/>
              <text x="619" y="709" fill="#FCA5A5" font-size="8.5" font-weight="700" text-anchor="middle">Catch: Malware</text>

              <!-- QuarantineDocument -->
              <g id="fa-node-quarantine" data-fa-service="validation_virus" class="fa-node-card" transform="translate(485, 718)">
                <rect width="210" height="64" rx="10" fill="#1E293B" stroke="#EF4444" stroke-width="2" filter="url(#faCardShadow)"/>
                <image href="assets/aws-icons/alert.svg" x="12" y="14" width="36" height="36"/>
                <text x="58" y="29" fill="#FCA5A5" font-size="11.5" font-weight="800">QuarantineDocument</text>
                <text x="58" y="47" fill="#94A3B8" font-size="9.5">Move & bloqueia objeto</text>
              </g>
              <path d="M 695 750 L 740 750" fill="none" stroke="#EF4444" stroke-width="2" marker-end="url(#fa-arrow-red)"/>

              <!-- Bucket Quarentena -->
              <g id="fa-node-quarantine-bucket" data-fa-service="s3_standard" class="fa-node-card" transform="translate(740, 718)">
                <rect width="210" height="64" rx="10" fill="#1E293B" stroke="#F43F5E" stroke-width="2" filter="url(#faCardShadow)"/>
                <image href="assets/aws-icons/s3-bucket.svg" x="12" y="14" width="36" height="36"/>
                <text x="58" y="29" fill="#FDA4AF" font-size="11.5" font-weight="800">s3://docs-quarantine</text>
                <text x="58" y="47" fill="#94A3B8" font-size="9.5">Cofre Isolado (Zero IA)</text>
              </g>
              <path d="M 950 750 L 995 750" fill="none" stroke="#EF4444" stroke-width="2" marker-end="url(#fa-arrow-red)"/>

              <!-- FAILED -->
              <g id="fa-node-failed" transform="translate(995, 724)">
                <rect width="155" height="52" rx="10" fill="#7F1D1D" stroke="#EF4444" stroke-width="2"/>
                <text x="77" y="24" fill="#FFFFFF" font-size="11.5" font-weight="800" text-anchor="middle">✕ FAILED</text>
                <text x="77" y="40" fill="#FCA5A5" font-size="9" text-anchor="middle">Execução Abortada</text>
              </g>

              <!-- Rota de Alerta SecOps do Failed -> SNS -->
              <path d="M 1150 750 L 1299 750 Q 1309 750 1309 740 L 1309 693" fill="none" stroke="#EC4899" stroke-width="1.8" stroke-dasharray="5 3" marker-end="url(#fa-arrow-pink)"/>
              <text x="1230" y="743" fill="#F472B6" font-size="9" font-weight="700" text-anchor="middle">Alerta SecOps</text>
            </g>

            <!-- ═══════════════════════════════════════════════════ -->
            <!-- LINHA 4: BARRA TRANSVERSAL GLOBAL (100% DO FLUXO)   -->
            <!-- ═══════════════════════════════════════════════════ -->
            <rect x="25" y="835" width="1555" height="100" rx="14" fill="#0B1325" stroke="#0EA5E9" stroke-width="1.5" stroke-dasharray="7 4"/>
            <text x="45" y="855" fill="#38BDF8" font-size="11" font-weight="800" letter-spacing="0.8">CAMADA TRANSVERSAL — SEGURANÇA, CRIPTOGRAFIA, OBSERVABILIDADE & LIFECYCLE (ATUA EM TODAS AS ETAPAS)</text>

            <!-- Card 1: IAM -->
            <g id="fa-node-iam-bar" data-fa-service="iam_lambda" class="fa-node-card" transform="translate(45, 865)">
              <rect width="282" height="56" rx="10" fill="#1E293B" stroke="#EF4444" stroke-width="1.5"/>
              <image href="assets/aws-icons/iam.svg" x="10" y="9" width="38" height="38" clip-path="url(#faIconClip)"/>
              <text x="58" y="25" fill="#F8FAFC" font-size="12" font-weight="800">AWS IAM</text>
              <text x="58" y="43" fill="#94A3B8" font-size="9.5">Policies & Menor Privilégio Zero-Trust</text>
            </g>

            <!-- Card 2: KMS -->
            <g id="fa-node-kms" data-fa-service="kms" class="fa-node-card" transform="translate(347, 865)">
              <rect width="282" height="56" rx="10" fill="#1E293B" stroke="#A855F7" stroke-width="1.5"/>
              <image href="assets/aws-icons/kms.svg" x="10" y="9" width="38" height="38" clip-path="url(#faIconClip)"/>
              <text x="58" y="25" fill="#F8FAFC" font-size="12" font-weight="800">AWS KMS</text>
              <text x="58" y="43" fill="#94A3B8" font-size="9.5">Criptografia SSE-KMS em Repouso (AES-256)</text>
            </g>

            <!-- Card 3: CloudWatch -->
            <g id="fa-node-cloudwatch" data-fa-service="cloudwatch" class="fa-node-card" transform="translate(649, 865)">
              <rect width="292" height="56" rx="10" fill="#1E293B" stroke="#EC4899" stroke-width="1.5"/>
              <image href="assets/aws-icons/cloudwatch.svg" x="10" y="9" width="38" height="38" clip-path="url(#faIconClip)"/>
              <text x="58" y="25" fill="#F8FAFC" font-size="12" font-weight="800">Amazon CloudWatch</text>
              <text x="58" y="43" fill="#94A3B8" font-size="9.5">Logs, Métricas, Audit & Alarmes (5 GB Free)</text>
            </g>

            <!-- Card 4: X-Ray -->
            <g id="fa-node-xray" data-fa-service="xray" class="fa-node-card" transform="translate(961, 865)">
              <rect width="282" height="56" rx="10" fill="#1E293B" stroke="#6366F1" stroke-width="1.5"/>
              <image href="assets/aws-icons/xray.svg" x="10" y="9" width="38" height="38" clip-path="url(#faIconClip)"/>
              <text x="58" y="25" fill="#F8FAFC" font-size="12" font-weight="800">AWS X-Ray</text>
              <text x="58" y="43" fill="#94A3B8" font-size="9.5">Tracing Distribuído ponta a ponta</text>
            </g>

            <!-- Card 5: S3 Lifecycle -->
            <g id="fa-node-lifecycle" data-fa-service="s3_lifecycle" class="fa-node-card" transform="translate(1263, 865)">
              <rect width="297" height="56" rx="10" fill="#1E293B" stroke="#10B981" stroke-width="1.5"/>
              <image href="assets/aws-icons/s3-lifecycle.svg" x="10" y="9" width="38" height="38"/>
              <text x="58" y="25" fill="#F8FAFC" font-size="12" font-weight="800">S3 Lifecycle Automation</text>
              <text x="58" y="43" fill="#34D399" font-size="9.5">Standard ➔ Glacier Deep Archive (365 dias)</text>
            </g>

            <!-- CAMADAS DINÂMICAS DE ANIMAÇÃO AO VIVO (ACIMA DOS NÓS) -->
            <g id="fa-packets-layer" pointer-events="none"></g>
            <g id="fa-alerts-layer" pointer-events="none"></g>

          </svg>
        </div>

        <!-- LIVE TELEMETRY LOG FEED (CLOUDWATCH AO VIVO) -->
        <div class="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-lg flex flex-col sm:flex-row sm:items-center gap-3">
          <div class="flex items-center gap-2 shrink-0 border-r border-slate-800 pr-3">
            <img src="assets/aws-icons/cloudwatch.svg" alt="CloudWatch" class="w-6 h-6 rounded">
            <div>
              <div class="text-[11px] font-bold text-slate-200 uppercase tracking-wider">CloudWatch Live</div>
              <div class="text-[10px] text-slate-500">Telemetria em tempo real</div>
            </div>
          </div>
          <div id="fa-live-ticker" class="flex-1 space-y-0.5 overflow-hidden">
            <div class="text-[11px] font-mono text-slate-400">[SYSTEM] Aguardando eventos no stream...</div>
          </div>
        </div>

      </div>

      <!-- TABELA INVENTÁRIO COMPACTA -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
        <h3 class="text-base font-bold text-white mb-3 flex items-center gap-2">
          <span>📋</span> Guia Rápido de Atalhos & Serviços da Arquitetura
        </h3>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div class="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1">
            <div class="font-bold text-purple-400">Tecla [ I ] — Mostrar / Ocultar Camada de IA</div>
            <p class="text-slate-400">Como a parte de IA (EventBridge, Step Functions, Textract OCR, Bedrock RAG, DynamoDB, SNS) é opcional no Case, comece com ela oculta e revele ao vivo durante a apresentação.</p>
          </div>
          <div class="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1">
            <div class="font-bold text-rose-400">Tecla [ 2 ] e [ 5 ] — Ataques de Entrada (WAF & Cognito)</div>
            <p class="text-slate-400"><strong>[2] SQL Injection:</strong> barrado no AWS WAF antes do backend ($0 gasto). <strong>[5] Token JWT Falso:</strong> barrado no API Gateway + Cognito (401) antes da Lambda.</p>
          </div>
          <div class="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1">
            <div class="font-bold text-amber-400">Tecla [ 3 ] e [ 4 ] — Vazamento URL & Quarentena</div>
            <p class="text-slate-400"><strong>[3] Vazamento URL:</strong> terceiro tenta DELETE/adulteração e o S3 rejeita (403 SigV4). <strong>[4] Malware:</strong> GuardDuty detecta e isola em docs-quarantine.</p>
          </div>
        </div>
      </div>

    </div>

"""

html = html[:main_close_idx] + new_tab5 + html[main_close_idx:]

# 4. Ensure full-architecture-controller.js script tag is loaded
script_tag = '<script src="js/full-architecture-controller.js"></script>'
if script_tag not in html:
    html = html.replace('<script src="js/pipeline-diagram.js"></script>', '<script src="js/pipeline-diagram.js"></script>\n  ' + script_tag)

with open(HTML_PATH, "w", encoding="utf-8") as f:
    f.write(html)

print("index.html atualizado com sucesso! Novo tamanho:", len(html))
