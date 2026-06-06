# TRAMA App

**Pesquisa qualitativa que se compoe.**

Versao: 0.3.0 | Licenca: AGPL-3.0-or-later

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)

---

## Descricao

TRAMA e uma plataforma web de Analise de Dados Qualitativos (QDA), alternativa open-source ao ATLAS.ti e NVivo. Permite que pesquisadores codifiquem, categorizem e realizem analise tematica de transcricoes, notas de campo e surveys. O sistema opera sem IA -- todo controle analitico permanece com o pesquisador, garantindo privacidade absoluta e autonomia interpretativa.

Disponivel em: [https://app.trama.app.br](https://app.trama.app.br)

## Tecnologias

| Categoria | Tecnologias |
|---|---|
| Framework | Next.js 14 (App Router), React 18, TypeScript 5 |
| Estilizacao | Tailwind CSS 3, PostCSS |
| Banco de Dados | PostgreSQL 16, Prisma 6 ORM |
| Autenticacao | NextAuth.js 4 (JWT + Credentials) |
| Visualizacao | D3.js (grafo de temas), Recharts |
| Internacionalizacao | next-intl (PT, EN, ES) |
| Pagamentos | Mercado Pago (assinaturas) |
| Email | Resend (convites, notificacoes) |
| Exportacao | jsPDF, Markdown |
| Testes | Vitest, GitHub Actions |
| Infraestrutura | Docker, docker-compose, Nginx |

## Funcionalidades

- Projetos com nome, descricao e cor para organizar pesquisas
- Importacao de documentos TXT, MD, PDF, DOCX e colagem de texto
- Player de audio/video com codificacao inline (MP3, WAV, MP4, WebM)
- Codigos hierarquicos (pai/filho) com cores e descricoes
- Codificacao por selecao de texto com memo opcional
- Criacao inline de codigos no popup de codificacao
- Memorandos analiticos editaveis, vinculaveis a documentos e codificaveis
- Temas analiticos (metodo Braun & Clarke) com CRUD completo
- Grafo de temas interativo com D3.js
- Filtro de highlights por tema
- Busca full-text em todos os documentos (Cmd+K)
- Exportacao de relatorios em PDF e Markdown
- Criptografia E2EE (AES-256-GCM + PBKDF2)
- Convites por email com template HTML via Resend
- Colaboracao baseada em papeis (roles)
- Planos de assinatura: Free, Pro (R$ 39/mes), Team (R$ 99/mes)
- Painel administrativo
- Suporte PWA e fila offline
- Internacionalizacao PT/EN/ES

## Arquitetura

A aplicacao segue o modelo Next.js App Router com rotas de API integradas. O PostgreSQL roda em container Docker separado com Prisma ORM gerenciando o schema e as migracoes. A autenticacao e gerenciada pelo NextAuth.js com estrategia JWT. O frontend consome as API routes do proprio Next.js, e as integracoes externas (Mercado Pago, Resend) sao feitas via server actions e API routes.

```
trama-app/
  src/
    app/          -- App Router (paginas e API routes)
    components/   -- Componentes React reutilizaveis
    lib/          -- Utilitarios, auth, db
    i18n/         -- Configuracao de internacionalizacao
  prisma/         -- Schema, migracoes e seed
  public/         -- Assets estaticos
  messages/       -- Traducoes (PT, EN, ES)
  nginx/          -- Configuracao de proxy reverso
  uploads/        -- Arquivos enviados pelos usuarios
```

## Instalacao Local

### Pre-requisitos

- Node.js 20+
- npm 9+
- Docker e Docker Compose
- Git

### Passo a passo

```bash
# 1. Clonar o repositorio
git clone https://github.com/hdmabuse/trama-app.git
cd trama-app

# 2. Configurar variaveis de ambiente
cp .env.example .env
# Edite .env com suas configuracoes (ao menos NEXTAUTH_SECRET)

# 3. Subir o banco PostgreSQL com Docker
docker compose up -d

# 4. Instalar dependencias
npm install

# 5. Gerar Prisma Client, criar banco e popular com dados iniciais
npm run setup

# 6. Iniciar servidor de desenvolvimento
npm run dev
```

Acesse **http://localhost:3000** e faca login com:

| Campo | Valor |
|---|---|
| Email | `pesquisador@trama.app.br` |
| Senha | `trama2026` |

### Comandos uteis

```bash
npm run test              # Executar testes (Vitest)
npm run db:studio         # Abrir Prisma Studio
npm run db:reset          # Resetar banco e reseedar
npm run lint              # Verificar lint
```

## Instalacao em Droplet (Digital Ocean)

### Pre-requisitos

- Servidor Ubuntu 22.04+ com acesso SSH
- Docker e Docker Compose instalados
- Dominio configurado apontando para o IP do servidor

### Acesso ao servidor

```bash
ssh root@143.198.177.192
```

### Instalar Docker (se necessario)

```bash
apt update && apt install -y docker.io docker-compose
systemctl enable docker
```

### Clonar e configurar

```bash
mkdir -p /opt/trama-app
cd /opt/trama-app
git clone https://github.com/hdmabuse/trama-app.git .
cp .env.example .env
nano .env
# Configure DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL, RESEND_API_KEY,
# MERCADO_PAGO_ACCESS_TOKEN, etc.
```

### Build e execucao

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### Verificar status

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f
```

### Configurar Nginx como proxy reverso

```bash
apt install -y nginx
nano /etc/nginx/sites-available/trama-app
```

```nginx
server {
    listen 80;
    server_name app.trama.app.br;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
ln -s /etc/nginx/sites-available/trama-app /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

### SSL com Let's Encrypt

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d app.trama.app.br
```

### Backup do banco

```bash
docker exec trama-db pg_dump -U trama trama > backup_$(date +%Y%m%d).sql
```

## Workshop Proposto (3-4 horas)

### Modulo 1: Introducao e Configuracao (45 min)

- O que e analise de dados qualitativos? Por que o TRAMA?
- Diferencas entre TRAMA, ATLAS.ti, NVivo e Taguette
- Criacao de conta e primeiro projeto
- Conhecendo a interface: projetos, documentos, codigos, temas, memorandos
- Configuracao de perfil e preferencias de idioma

### Modulo 2: Codificacao e Analise (1 hora)

- Importacao de documentos (TXT, MD, PDF, DOCX)
- Criacao de codigos hierarquicos com cores
- Pratica: codificar uma entrevista transcrita
- Criacao inline de codigos
- Uso de memorandos para reflexoes analiticas
- Busca full-text (Cmd+K)

### Modulo 3: Analise Tematica e Visualizacao (1 hora)

- Agrupamento de codigos em temas (metodo Braun & Clarke)
- Navegacao no grafo de temas (D3.js)
- Filtro de highlights por tema
- Exportacao de relatorio em PDF e Markdown
- Interpretacao dos resultados

### Modulo 4: Colaboracao e Proximos Passos (45 min)

- Convite de colaboradores por email
- Papeis e permissoes
- Visao geral dos planos (Free, Pro, Team)
- Criptografia E2EE e privacidade
- Duvidas e exploracao livre
- Recursos adicionais e comunidade

## Status do Projeto

Em desenvolvimento ativo. Versao 0.3.0 implantada em https://app.trama.app.br.

## Licenca

AGPL-3.0-or-later. Consulte o arquivo [LICENSE](LICENSE).
