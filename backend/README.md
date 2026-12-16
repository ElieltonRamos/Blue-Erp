# 🗄️ Setup Completo MySQL no Windows – Blue ERP

Este guia resolve os dois problemas mais comuns ao rodar o projeto no Windows:

1. ❌ `mysqldump não é reconhecido`
2. ❌ `RSA public key is not available client side`

---

# 🔧 PARTE 1 – Corrigir erro do mysqldump no Windows

## ❌ Erro

```
'mysqldump' não é reconhecido como um comando interno
ou externo, um programa operável ou um arquivo em lotes.
```

## 🎯 Causa

A pasta `bin` do MySQL não está na variável de ambiente `PATH` do Windows.

---

## ✅ Solução definitiva

### 1️⃣ Abrir configurações do sistema

Pressione:

```
Win + R
```

Digite:

```
sysdm.cpl
```

Pressione Enter.

---

### 2️⃣ Acessar variáveis de ambiente

Vá em:

```
Aba Avançado
→ Variáveis de Ambiente
```

---

### 3️⃣ Editar o PATH do Sistema

⚠️ Edite o **Path da seção "Variáveis do sistema"** (parte inferior da janela).

1. Selecione `Path`
2. Clique em **Editar**
3. Clique em **Novo**
4. Adicione:

```
C:\Program Files\MySQL\MySQL Server 8.0\bin
```

Sem aspas.

Clique em OK até fechar tudo.

---

### 4️⃣ Reiniciar o terminal

Feche todos os CMD abertos.
Abra um novo Prompt de Comando.

Teste:

```
mysqldump --version
```

Se aparecer algo como:

```
mysqldump  Ver 8.0.xx for Win64
```

✅ Problema resolvido.

---

# 🔐 PARTE 2 – Corrigir erro de chave pública RSA

## ❌ Erro

```
RSA public key is not available client side
SQLState: 08S01
```

## 🎯 Causa

O MySQL 8 usa por padrão o plugin de autenticação:

```
caching_sha2_password
```

Alguns drivers Node.js não conseguem autenticar sem SSL ou chave pública RSA.

---

# ✅ SOLUÇÃO RÁPIDA (Desenvolvimento)

### 1️⃣ Acesse o MySQL

```
mysql -u root -p
```

---

### 2️⃣ Execute:

```sql
ALTER USER 'root'@'localhost'
IDENTIFIED WITH mysql_native_password BY 'password';

FLUSH PRIVILEGES;
```

---

### 3️⃣ Reinicie o MySQL

Teste novamente sua aplicação.

✔ O erro de RSA será resolvido.

---

# 🚀 SOLUÇÃO RECOMENDADA

Criar usuário específico para aplicação:

```sql
CREATE USER 'blueerp'@'%' IDENTIFIED WITH mysql_native_password BY '123456';
GRANT ALL PRIVILEGES ON db_blue_erp.* TO 'blueerp'@'%';
FLUSH PRIVILEGES;
```

Atualizar `.env`:

```
DATABASE_URL="mysql://blueerp:123456@127.0.0.1:3306/db_blue_erp"
```

⚠️ Evite usar `root` em aplicações.

---

# 🔎 Como verificar o plugin do usuário

```sql
SELECT user, host, plugin FROM mysql.user;
```

Se aparecer `caching_sha2_password`, esse é o motivo do erro.

---

# 🎯 Resultado Final

Após seguir este guia:

* ✔ Backup via `mysqldump` funciona no Windows
* ✔ Conexão com MySQL não gera erro de RSA
* ✔ Ambiente de desenvolvimento configurado corretamente

---

📌 Guia válido para MySQL 8+ no Windows 10/11.


# 🚀 Blue ERP

ERP multi-nicho (restaurante/bar, oficina, varejo, PDV) com emissão fiscal. Este README complementa o `schema.prisma`: aqui está só o que o schema não diz.

![Version](https://img.shields.io/badge/version-1.0-blue)
![Backend](https://img.shields.io/badge/backend-NestJS-red)
![Frontend](https://img.shields.io/badge/frontend-Angular-green)
![Mobile](https://img.shields.io/badge/mobile-Kotlin-orange)

💼 **Sistema ERP completo para gestão de empresas**,
desenvolvido pelo **Grupo Sae**.

## Apps

| App         | Stack                                                    |
| ----------- | -------------------------------------------------------- |
| `backend/`  | NestJS 11, Prisma 7, MariaDB/MySQL                       |
| `frontend/` | Angular 21 (standalone, signals), Tauri 2, TailwindCSS 4 |
| `cardapio-web/` | Angular 21, standalone, TailwindCSS 4 (cardápio público, mobile-first) |
| `android/`  | Kotlin, Compose, Hilt, Retrofit, DataStore               |

Fluxo (restaurante): garçom (mobile) abre pedido → backend cria itens e dispara produções por local → cozinha/bar (kitchen-display) → caixa fecha e recebe → NFC-e/NF-e.

## Setup

```bash
# Backend
cd backend && npm install
cp .env-example .env
npm run prisma:generate && npm run prisma:migrate && npm run prisma:seed
npm run start:dev          # API: /api | Swagger: /docs (só fora de production)

# Frontend
cd frontend && npm install && npm run tauri:dev

# Cardapio-web
cd cardapio-web && npm install && ng serve

# Mobile: abrir android/ no Android Studio
# Ajustar BASE_URL no build.gradle.kts (emulador: http://10.0.2.2:3000/api/)
```

Build: `npm run release` (backend, gera `release/server.js`), `npm run tauri:build` (front), `npm run installer:win` (instalador NSIS completo).
Cardapio-web: `ng build --base-href /cardapio/` e copiar a saída para `public/cardapio-web/browser` do backend.

### Variáveis de ambiente (backend)

`PORT`, `ENVIRONMENT`, `DATABASE_URL`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`, `DATABASE_HOST`, `DATABASE_PORT`, `JWT_SECRET`, `LICENSE_PUBLIC_KEY`, `LICENSING_SERVER`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `PRINTER_BAR`, `PRINTER_COZINHA_DOM_JUAN`, `MYSQLDUMP_PATH`.

**`PUBLIC_BASE_URL`** — **obrigatória, validada no bootstrap** (a aplicação não sobe sem ela). Deve ser o endereço **público do backend** (ex.: `https://api.meudominio.com`), sem barra final. Usada para montar URLs absolutas de imagens de produtos e logo da loja no cardápio online.

Frontend: `environment.ts` (`apiUrl`). Cardapio-web: `environment.ts` (`apiUrl`). Mobile: `BuildConfig.BASE_URL`.

## Backend

### Convenções

- Um módulo por domínio: `module`, `controller`, `service`, `dto/`, `entities/`. Serviços grandes são divididos por responsabilidade (ex.: orders → items, status, production, stock, table, print) com `*.mapper.ts` para includes/mapeamento de entity.
- Sem Repository: `PrismaService` direto (`this.prisma.client`). Transações com `$transaction`; serviços auxiliares recebem o `tx`.
- DTOs com `class-validator` + `class-transformer` + Swagger. Mensagens em `ValidationMessages`.
- `ValidationPipe` global: `whitelist`, `forbidNonWhitelisted`, `transform`. Campo extra no body = 400.
- Erros: exceptions nativas do NestJS; fiscal usa `fiscal.exception.ts`.
- Auth: `@UseGuards(JwtAuthGuard, RolesGuard)`, `@Roles(...)`, `@CurrentUser()` (`JwtPayload`: `userId`, `role`).
- Logs: `Logger` nativo, formato `[Pedido {id}] operador={id} | mensagem | {ms}ms`.
- Datas de negócio: usar `resolveLogicalDateTime()` (`common/date-utils`).
- Jobs `@nestjs/schedule` com `@SingleInstance()` (execução única em cluster PM2): 05:00 backup, 05:30 produções órfãs, 05:45 limpeza de comandas, 06:00 relatório Telegram.

### Roles (`User.role` é string)

`ADMIN` (tudo) · `CAIXA` (fecha pedido, gera venda, emite NFC-e, reimprime, remove/reduz itens) · `GARCOM` (abre pedido, adiciona itens, vê mesas; não remove/reduz itens) · `COZINHEIRO` (tela de produção).

### Fluxos de status

#### Pedidos do ERP (mesa/balcão)

- **Order**: `OPEN → CLOSED → PAID`; `OPEN/CLOSED → CANCELED`; `CANCELED → OPEN` (reopen). `PAID` é imutável. `CANCELED` só aceita troca de status. Itens são alterados só via `OrderItemsService`, não pelo `update`.
- **OrderProduction**: `PENDING → IN_PROGRESS → COMPLETED` (+ `deliveredAt` opcional). Cancelar pedido cancela produções ativas; reduzir item reduz `quantityRequested`.
- **Sale (fiscal)**: `PENDENTE → EMITIDA | CANCELADA | ERRO`. Só emite se o pedido estiver `CLOSED`. `EMITIDA`/`CANCELADA` não são alteráveis. `isPaid = false` se houver pagamento `CREDITO_LOJA`.
- **Document**: `DRAFT → APPROVED → IN_PROGRESS → COMPLETED | CANCELED`.

#### Pedidos online (cardápio web)

**OnlineOrderStatus** (independente do `OrderStatus` do ERP, que continua mandando na cozinha, no fechamento e na venda; só pedidos online têm valor; pedidos do ERP ficam com `null`):

| Status            | Significado                                                    |
| ----------------- | -------------------------------------------------------------- |
| `RECEIVED`        | Enviado pelo cliente, aguardando aceite da loja                |
| `PREPARING`       | Aceito, em preparo                                             |
| `OUT_FOR_DELIVERY`| Saiu para entrega (só `DELIVERY`)                              |
| `READY_FOR_PICKUP`| Pronto para retirada (só `PICKUP`)                             |
| `COMPLETED`       | Entregue/retirado; segue aguardando a conversão em venda       |
| `CANCELED`        | Recusado ou cancelado pela loja (ver `cancelReason`)           |

**Transições permitidas** (implementadas em `OrderOnlineService.advance()`):

- `RECEIVED` → `PREPARING` (aceite: cria produções e imprime)
- `PREPARING` → `OUT_FOR_DELIVERY` (só `DELIVERY`)
- `PREPARING` → `READY_FOR_PICKUP` (só `PICKUP`)
- `OUT_FOR_DELIVERY` → `COMPLETED`
- `READY_FOR_PICKUP` → `COMPLETED`
- Qualquer status exceto `COMPLETED` → `CANCELED` (exige motivo)

**Forma de pagamento** (intenção do cliente, pagamento real acontece na entrega/retirada):
- `OnlinePaymentType`: `PIX`, `CARD`, `CASH`

### Estoque, produção, comissão

- Baixa de estoque só para `RESALE` (`decrement` no create/addItems; `increment` no remove/cancel).
- `MANUFACTURED`/`SEMI_MANUFACTURED` não baixam estoque: geram `OrderProduction` por `productionLocation`.
- Composição (ficha técnica) não baixa matéria-prima automaticamente.
- Comissão: `User.commissionRate` e, por item, em `DocumentItem`. `SaleItem` não tem comissão própria.

### Preço e promoção do produto

- `Product.price` no banco é sempre o **preço base**. `promoPrice`, `promoStartsAt` e `promoEndsAt` guardam a promoção.
- A API de produtos (`/products`, `/products/code/:code`, `/products/:id`, respostas de `POST`/`PATCH` e das imagens) devolve `price` com o **preço vigente** (promocional, se a promoção estiver válida) e `oldPrice` com o preço base, **só com promoção vigente**. Sem promoção vigente, `oldPrice` é `null`.
- Promoção vigente: `promoPrice`, início e fim preenchidos e "agora" entre início e fim (extremos incluídos). A regra está em `common/utils/promotion.ts` (`resolveCurrentPrice`) e é a mesma do cardápio online.
- O front não decide a validade da promoção: usa `price` e, para o preço riscado, `oldPrice !== null`.
- No cadastro de produto, o preço base é `oldPrice ?? price` (helper `basePrice`). Nunca gravar de volta o `price` lido da API sem passar por ele.
- Pedido e venda aceitam o `unitPrice` enviado pelo front, gravado em cada item (itens lançados mantêm o preço da época).
- Validação do cadastro: `promoPrice` menor que o preço base, início anterior ao fim, e preço, início e fim juntos ou nenhum.

### Fiscal (`fiscal-module/lib/`)

XML (`xml/nfce-xml-builder.ts`) → assinatura A1 (`transport/nfe-signer.ts`, node-forge) → SEFAZ (`transport/nfe-sender.ts`, endpoints por UF em `nfe-endpoints.config.ts`) → parser (`nfe-response.parser.ts`) → DANFE PDF (`danfe/nfce-danfe-generator.ts`, pdf-lib).

- CFOP padrão 5102, sobrescrevível na venda. Impostos: alíquotas do produto, fallback IBPT por NCM.
- `infAdic` é validado antes da emissão e deve conter: "Tributos aproximados R$ X", "federais", "estaduais", "municipais", "IBPT".
- Numeração via `reserveNfceNumber` (incremento atômico, rollback se falhar antes da SEFAZ).
- Certificado lido via `CompanyService.getCertificateBuffer()`. XMLs em disco via `StorageService` (`storage/NFCE/AAAA/MM/CHAVE.xml`).

## Rotas públicas e arquivos estáticos

O backend serve três frentes pelo `ServeStaticModule` (`app.module.ts`):

| Caminho           | Origem                                           | Observação                                    |
| ----------------- | ------------------------------------------------ | --------------------------------------------- |
| `/`               | `public/frontend/browser`                        | Frontend Tauri compilado (index.html + assets) |
| `/cardapio`       | `public/cardapio-web/browser`                    | Cardápio online (build com `--base-href /cardapio/`) |
| `/uploads`        | pasta `uploads/` na raiz do backend              | Imagens de produtos, logo da loja; `fallthrough: false` |
| `/api`            | NestJS controllers                               | API autenticada + `/api/public/*` (cardápio)  |

**Exclusões no `/`**: `/api/{*any}`, `/uploads/{*any}`, `/cardapio`, `/cardapio/{*any}` (para não interceptar as outras frentes).
**Exclusão no `/cardapio`**: `/api/{*any}` (a API continua em `/api`).

## Frontend

- Estrutura: `src/app/features/{feature}/{components,pages,services,types}`. Standalone components.
- Services `providedIn: 'root'`, `inject(HttpClient)`, retornam `Observable`. `authInterceptor` injeta o Bearer token.
- Estado: sem store global; services + `signal()` local.
- Rotas: `app.routes.ts` com `authGuard` (JWT/expiração, role via `route.data['role']`) e `offlineGuard` (redireciona para `/offline` se `__TAURI_OFFLINE__`).
- **Ao criar novos componentes, consultar o `styles.css` e usar os tokens globais.**

## Mobile

- Camadas: `data` (api, repository, model) → `ui` (screens, navigation, components). Models separados por nicho (`restaurante/`, `oficina/`).
- `AppModule` (Hilt) provê OkHttp (AuthInterceptor + logging), Retrofit, `ApiService`.
- `AuthInterceptor` usa token do `TokenManager` (DataStore); em 401 limpa o token e emite evento. NavGraph depende do token.
- minSdk 26 / targetSdk 36 / Java 11. Sem flavors; apenas debug/release.

## Cardapio-web (cardápio público)

- Projeto Angular separado, mobile-first, sem autenticação, consome só `/api/public/*`.
- Fluxo: cardápio → carrinho → checkout → acompanhamento.
- Build: `ng build --base-href /cardapio/` → copiar para `backend/public/cardapio-web/browser`.
- `apiUrl` relativo (`/api`) quando servido pelo backend; absoluto em dev (`http://localhost:3000/api`).
- Tokens de cor e layout vindos do exemplo Multipedidos (LA CASA HAMBURGUERIA).

## Pontos de atenção

1. **Licença (`LicenseSystemService`)** — não alterar sem cuidado:
   - `verifyToken()` usa `ignoreExpiration: true`; `exp` é checado manualmente em `checkToken()` (base do grace period offline).
   - `fetchToken()`: 4xx = rejeição (limpa token); 5xx/timeout = mantém cache. Inverter quebra o bloqueio/offline.
   - `isClockRolledBack()` compara com as 2 últimas vendas; sem vendas não detecta. Tolerância de 5 min.
   - `sendUsageReport()` marca `lastUsageReportDay` antes de enviar (evita duplicidade).
   - `maxOfflineDays` vem do claim do JWT, não é configurável localmente.
2. **Criação de pedido é uma única transação** (pedido, estoque, produção, mesa). A impressão só é despachada após o commit.
3. **Valores vêm do cliente**: `unitPrice`, `total` e `serviceCharge` do `CreateOrderDto` não são recalculados no backend.
4. **Fuso**: filtros de data usam `-03:00` fixo.
5. **Offline do front**: apenas visualização/cozinha. Não há fila nem sync de ações offline; o app assume conexão estável com a API.
6. **Testes**: praticamente inexistentes (`app.e2e-spec.ts` vazio).
7. **Fiscal**: nunca logar XML completo (só chave/protocolo).
8. **Mobile**: `BASE_URL` hardcoded/comentado em `build.gradle.kts`; configurar por ambiente.
9. Frontend compilado é servido estaticamente pelo NestJS (`ServeStaticModule`, `public/frontend/browser`).
10. **`PUBLIC_BASE_URL` deve ser o endereço público do backend** (não localhost), pois monta URLs de imagens/logo que o cardapio-web consome. Em dev com celular, use o IP da máquina ou tunnel HTTPS.
11. **`price` na API não é o `price` do banco quando há promoção.** `oldPrice` não pode ir no body de `PATCH /products/:id` (o `ValidationPipe` rejeita campo extra com 400). Relatórios e margens que leem `Product.price` direto do banco usam o preço base; os que usam a resposta da API usam o vigente.

# 📄 Licença

🔒 Software proprietário do **Grupo Sae**.

---

# 👨‍💻 Autor

**Grupo Sae**  
💻 Soluções em software para empresas