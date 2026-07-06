# ATIVAR — ligar os backends reais (passos humanos, pós-loop)

O video-router está pronto e testado (roteamento+cascata). Cada backend REAL
precisa de um bridge HTTP no contrato { /health, POST /generate_video }.

## 1. Veo (gemini-omni) — já 90% pronto
- A sessão logada existe (Chrome CDP :9224, server.py vivo).
- Falta: expor `/generate_video` HTTP em GEMINI_OMNI_URL (o server.py já tem a tool;
  embrulhar num endpoint HTTP ou reusar o omni-bridge).
- ⚠️ Política de CPU: o Chrome do Gemini fica DESLIGADO por padrão; sobe sob demanda.

## 2. Higgsfield — bridge com a auth
- MCP já conectado (máquina-de-mídia). Falta um proxy HTTP local (HIGGSFIELD_URL)
  que segure a chave e exponha /generate_video. ⚠️ Chamadas REAIS gastam crédito.

## 3. LTX-Desktop-WanGP — no PC
- No PC (RTX 3060 Ti): clonar deepbeepmeep/LTX-Desktop-WanGP, instalar (6GB VRAM),
  subir servidor + túnel Cloudflare → LTX_TUNNEL_URL (mesmo padrão do cockpit-render).
- Grátis/offline; qualidade < Veo.

## Teste de fumaça pós-ativação (com serviço real)
DRY_RUN=0 node -e "require('./router').generateVideo({prompt:'teste',tier:'offline'}).then(r=>console.log(r))"
