# Cardapio Web

Front público do cardápio digital do Blue ERP. Projeto Angular separado do `frontend/` (Tauri), para o consumidor final: mobile-first, sem autenticação, consumindo apenas rotas `/api/public/*` do backend.

> **Estado atual:** homolog funcionando, servido pelo backend em `/cardapio`. O front está integrado ao backend (módulo `online-menu`). Os mocks foram removidos de `DashboardService` e `OrderService`. O fluxo completo é: cardápio → carrinho → checkout → acompanhamento do pedido. A gestão do pedido pela loja (aceite, andamento, cancelamento) acontece no `frontend/` (Tauri).

## 1. Contexto

| Projeto            | Papel                                                                                          |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| `cardapio-web`     | Este projeto: páginas públicas do cardápio                                                     |
| `backend`          | Módulo `online-menu`: rotas públicas. Gestão dos pedidos online no módulo autenticado `orders` |
| `frontend` (Tauri) | Gestão de pedidos pelo computador (aceite, andamento e cancelamento dos pedidos online)        |

- Uma loja por deploy (sem slug/multi-loja nas rotas).
- Referência visual: HTML de exemplo do Multipedidos (LA CASA HAMBURGUERIA), de onde saíram os tokens de cor e o layout.
- Empresa exibida no rodapé: **Grupo Sae**. Domínio sugerido: `cliente.pedeblue.com.br`.

## 2. Requisitos e comandos

- Node.js compatível com Angular 21 (conferir `engines` no `package.json`).
- Backend em `http://localhost:3000` (API em `/api`, Swagger em `/docs` fora de production).

```bash
ng serve                    # desenvolvimento
ng serve --host 0.0.0.0     # testar no celular (mesma rede)
ng build                    # build
ng build --base-href /cardapio/   # build de produção (servido pelo backend em /cardapio)
```

A URL da API fica em `src/core/services/environment.ts`:
- **Desenvolvimento (ng serve):** `http://localhost:3000/api` (precisa de proxy para `/api` funcionar; o relativo `/api` não resolve sem proxy).
- **Produção (servido pelo backend em /cardapio):** `/api` (relativo funciona porque o cardápio e a API estão no mesmo hostname).

**Publicação:** a saída do `ng build --base-href /cardapio/` deve ser copiada para `public/cardapio-web/browser` do backend. O backend serve o cardapio-web em `/cardapio` via `ServeStaticModule`, a API pública em `/api/public/` e as imagens em `/uploads/`.

## 3. Stack e convenções

- Angular 21, standalone components, signals, `ChangeDetectionStrategy.OnPush`, control flow (`@if`, `@for`, `@switch`).
- Tailwind v4 com tokens em `@theme` (`src/styles.css`). Nunca usar cores fixas (`bg-white`, hex) nos componentes.
- Sem guards e sem interceptor de autenticação.
- Somente tema claro (`color-scheme: light`). Dark fica para depois: basta um bloco `.dark { ... }` sobrescrevendo as variáveis.
- Componentes de página usam `.ts` e `.html` separados. Componentes pequenos podem ter template inline.
- Carrinho **não** é persistido em `localStorage`. Única exceção: o **token do último pedido** (`cardapio-web:last-order`, expira em 24h), usado no atalho "Acompanhar pedido".
- Moeda: `currency: 'BRL' : 'symbol' : '1.2-2' : 'pt-BR'`.
- Mobile-first. O layout no desktop foi testado e é aceitável (uso previsto é no celular).
- Sem testes por enquanto.

## 4. Estrutura de pastas

Organização atual do projeto (caminhos de import ajustados para a estrutura real):

```
src/app/
├── app.routes.ts
├── core/services/
│   ├── environment.ts                      # apiUrl
│   └── branding.service.ts                 # título e favicon da loja
├── shared/
│   ├── components/
│   │   ├── about-modal/                    # modal "Crie seu cardápio" (<dialog>)
│   │   ├── product-detail/                 # modal de detalhe/opções do produto
│   │   └── not-found/
│   └── utils/
│       ├── starting-price.ts               # startingPrice(product): preço "A partir de"
│       ├── store-hours.ts                  # textos de horário e de tempo de entrega
│       └── http-error.ts                   # loadErrorMessage(): mensagem genérica por status
└── features/
    ├── dashboard/
    │   ├── pages/dashboard.ts + .html      # cardápio (tela inicial)
    │   ├── services/dashboard.service.ts   # getMenu() (HTTP)
    │   └── types/dashboard.ts              # Product, OptionGroup, Option, Category, Menu
    ├── store-info/
    │   ├── pages/store-info.ts + .html     # página de informações da loja
    │   └── types/store.ts                  # StoreInfo, StoreHours
    ├── cart/
    │   ├── pages/cart.ts + .html           # página do carrinho
    │   ├── components/cart-bar.ts          # barra fixa com total
    │   └── services/cart.service.ts        # estado do carrinho (CartItem, CartSelection)
    ├── checkout/
    │   ├── pages/checkout.ts + .html       # finalizar pedido
    │   ├── services/checkout.service.ts    # validações e montagem do pedido
    │   └── types/checkout.ts               # PaymentType, PaymentMethod
    └── order/
        ├── pages/order.ts + .html          # acompanhamento do pedido
        ├── services/order.service.ts       # create/get (HTTP) e token do último pedido
        └── types/order.ts                  # tipos do pedido (Order, OrderRequest, etc.)
```

## 5. Rotas

```typescript
export const routes: Routes = [
  { path: '', component: Dashboard },
  { path: 'informacoes', component: StoreInfoPage },
  { path: 'carrinho', component: CartPage },
  { path: 'checkout', component: CheckoutPage },
  { path: 'pedido/:id', component: OrderPage }, // :id é o token público do pedido
  { path: '**', component: NotFound },
];
```

O detalhe do produto **não** é rota: é um modal (`<dialog>`), para preservar o scroll do cardápio.

## 6. Design tokens (`@theme`)

| Grupo        | Tokens                                                                 |
| ------------ | ---------------------------------------------------------------------- |
| Fundos       | `page` (#fcfaf7), `surface`, `surface-alt`, `surface-hover`, `overlay` |
| Bordas       | `border`, `border-subtle`                                              |
| Texto        | `text-primary`, `text-secondary`, `text-muted`, `text-strong`          |
| Marca        | `accent` (#ef4342), `accent-hover`, `accent-soft`, `on-accent`         |
| Estados      | `danger`, `success`, `warning`                                         |
| Avisos       | `notice-bg`, `notice-border`                                           |
| Indisponível | `disabled-bg`, `disabled-text`                                         |
| Barras/modal | `cart-bar`, `cashback`, `on-dark`, `backdrop`                          |
| Outros       | `--font-sans` (Inter), `--shadow-card`, `--shadow-header`              |

- **Não existe `--color-base`.** Esse nome gerava `text-base` como cor (colidindo com o tamanho de fonte) e deixava títulos quase brancos. O fundo da página é `--color-page`.
- `accent` é fixo. Se um dia vier da API por loja, sobrescrever em runtime (`document.documentElement.style.setProperty`).

## 7. Modelo de dados e API

Os tipos ficam no código (`features/*/types/`) e espelham os DTOs públicos do backend (`PublicMenuDto`, `PublicStoreDto`, `PublicProductDto`, `PublicOptionGroupDto`, `CreatePublicOrderDto`, `PublicOrderDto`). As relações entre eles estão em `schema.txt`.

| Método | Rota                        | Resposta      |
| ------ | --------------------------- | ------------- |
| GET    | `/api/public/menu`          | `Menu`        |
| POST   | `/api/public/orders`        | `Order` (201) |
| GET    | `/api/public/orders/:token` | `Order`       |

### Cardápio (`GET /public/menu`)

- `Menu` = `store` + `categories` (só categorias e produtos visíveis, na ordem de exibição).
- `StoreInfo`: `isOpen` (aceita pedidos agora), `ordersPaused`, `hours` (um item por intervalo, com `weekday` 0 = domingo ... 6 = sábado), `deliveryTimeMin`/`deliveryTimeMax`/`takeoutTime` em minutos, `deliveryFee`, `minOrderValue`, `paymentMethods`, `latitude`/`longitude`/`whatsapp`/`instagram`/`logoUrl` anuláveis. `whatsapp` vem só com dígitos.
- Imagens (`imageUrl`) vêm como URL absoluta (montadas com `PUBLIC_BASE_URL`).

### Pedido (`POST /public/orders`)

- Envia só ids e quantidades. O backend recalcula preços e valida loja, itens, opções, pedido mínimo e pagamento.
- Corpo: `fulfillment` (`delivery` | `pickup`), `customer` (`name`, `phone` só dígitos com DDD), `address` (objeto `street`, `number`, `neighborhood`, `complement`; `null` na retirada), `payment` (`type`, `changeFor`), `items` (`productId`, `quantity`, `observation`, `selections` com `optionId` e `quantity`) e `expectedTotal`.
- `expectedTotal` é o total que o cliente viu, com no máximo 2 casas decimais. Se diferir do total calculado pelo backend, o pedido é recusado com 409.
- Limites: até 50 itens por pedido e quantidade máxima 99 (produto e opção).

### Pedido (resposta do `POST` e do `GET`)

- `id` é o **token público** (usado na rota `/pedido/:id` e no `localStorage`). O número do pedido na loja vem em `number`.
- `status` em minúsculas: `received`, `preparing`, `out_for_delivery`, `ready_for_pickup`, `completed`, `canceled`.
- `address` é **texto único** (`null` na retirada). `cancelReason` traz o motivo da recusa/cancelamento.
- `subtotal` (soma das linhas), `deliveryFee`, `total`, `items` (`name`, `quantity`, `observation`, `selections`, `total` da linha).

### Erros

| Status | Quando                                                                                        | Tratamento no front                                         |
| ------ | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 0      | Falha de conexão (rede, CORS, servidor parado)                                                | Mensagem genérica: "Não foi possível conectar à loja..."    |
| 400    | Dados inválidos, produto/opção inválidos, limites do grupo, pedido mínimo, pagamento ou troco | Exibe a `message` do backend                                |
| 404    | Cardápio indisponível (POST/menu) ou pedido não encontrado (GET)                              | Exibe a `message`; no GET, esquece o token guardado         |
| 409    | Corpo com `code`: `STORE_CLOSED`, `ORDERS_PAUSED`, `ITEMS_UNAVAILABLE` ou `TOTAL_CHANGED`     | Exibe a `message`, recarrega a loja e sincroniza o carrinho |
| >=500  | Erro interno do servidor                                                                      | Mensagem genérica: "A loja está com instabilidade..."       |

`loadErrorMessage()` em `shared/utils/http-error.ts` centraliza as mensagens por status; o checkout usa `errorMessage` com a mesma lógica.

## 8. Configuração do produto

Um produto tem **dados básicos** e **grupos de opções**.

### Dados básicos (`Product`)

| Campo          | Significado                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| `price`        | Preço que o cliente paga: o promocional quando há promoção vigente, senão o base. É o valor usado no cálculo. |
| `oldPrice`     | Preço original, só com promoção vigente (exibido riscado). `null` = sem promoção.                             |
| `available`    | Se `false`, o card fica cinza e não abre.                                                                     |
| `featured`     | Aparece no carrossel "Promoção". O backend já considera disponibilidade e promoção vigente.                   |
| `optionGroups` | Lista de grupos de opções. `[]` = produto simples.                                                            |

O "A partir de" **não vem do backend**: é calculado no front por `startingPrice(product)` (`shared/utils/starting-price.ts`).

### Grupo de opções (`OptionGroup`)

Cada grupo é uma pergunta ao cliente ("Escolha seu pão", "Adicionais").

| Campo          | Significado                                                                    |
| -------------- | ------------------------------------------------------------------------------ |
| `type`         | `single`: uma opção (radio). `multiple`: várias, com quantidade (+ / −).       |
| `min`          | Mínimo de unidades somadas no grupo. `0` = opcional; `> 0` = obrigatório.      |
| `max`          | Máximo de unidades somadas no grupo (o "0/20"). `null` = sem limite.           |
| `maxPerOption` | Máximo de unidades de uma mesma opção (ex.: até 10 ovos). `null` = sem limite. |
| `options`      | Opções: `name`, `price` (acréscimo por unidade) e `available`.                 |

`min`, `max` e `maxPerOption` já chegam resolvidos para o produto (com os overrides do vínculo produto-grupo).

### Exemplos de configuração

- **Guaraná**: `optionGroups: []`. A tela abre só com observação e quantidade.
- **Misto especial**: grupo "Adicionais no Lanche", `multiple`, `min: 3`, `max: 20`, `maxPerOption: 10`.
- **Monte seu lanche**: "Escolha seu Pão" (`single`, `min: 1`, `max: 1`) e "Adicionais" (`multiple`, `min: 3`), com `price: 0`.

### Como a tela usa isso

- Badges: `0/20` mostra a contagem e o `max`. "Obrigatório" aparece se `min > 0`; "Mínimo N" se `min > 1`.
- "Adicionar" só habilita quando todo grupo cumpre `min ≤ contagem ≤ max`.
- O `+` desabilita ao atingir `max` do grupo ou `maxPerOption` da opção.
- Preço do item = `price` + Σ(preço da opção × quantidade). Total da linha = isso × quantidade do produto.

### `startingPrice(product)`

Soma o `price` com as opções **disponíveis** mais baratas necessárias para cumprir o `min` de cada grupo obrigatório, respeitando `maxPerOption`. Retorna `null` quando não há grupo obrigatório, quando o `min` não pode ser cumprido ou quando o resultado não passa do `price`.

### Pontos de atenção

- `min`/`max` contam **unidades somadas** no grupo, não opções distintas (3 ovos já satisfazem "mínimo 3").
- O front deriva "obrigatório" de `min > 0`.
- O total do front é só exibição: o backend recalcula tudo e compara com `expectedTotal`.

## 9. Funcionalidades por tela

### Dashboard (`/`)

Componente único (os componentes filhos iniciais foram fundidos nele).

- Aviso fixo no topo quando a loja não aceita pedidos: "Pedidos pausados" (`ordersPaused`) ou "Loja fechada" com o horário de hoje.
- Atalho "Acompanhar pedido" quando há pedido recente neste navegador (o token fica no `localStorage`).
- Header da loja: **logo ao lado do nome** (some se a imagem falhar, via `logoFailed` signal), botão "Informações", endereço, horário de hoje com status (Aberto, Fechado ou Pedidos pausados), entrega e retirada (tempos em minutos; a linha some quando o tempo não está cadastrado).
- Barra sticky de categorias (pills). Clicar rola até a seção; ao rolar a página, a categoria ativa acompanha (scroll-spy com `IntersectionObserver`, pausado durante o scroll suave do clique) e a pill ativa fica centralizada na barra.
- Busca (ignora acentos e maiúsculas, em nome e descrição).
- Carrossel "Promoção" (`featured && available`), oculto durante a busca.
- Seções por categoria (categoria vazia não aparece) e `ng-template #productCard`, reutilizado na lista e no carrossel (`compact`). O card mostra "A partir de" (`startingPrice()`) ou o preço, com `oldPrice` riscado quando há promoção.
- Rodapé "Desenvolvido por Grupo Sae" com botão "Crie seu cardápio" (abre `AboutModal`).
- Estados: carregando, erro com "Tentar novamente" (mensagem por tipo de falha via `loadErrorMessage`), sem resultados.
- Clique no produto: `productDetail().open(product)` via `viewChild` (a variável de template não alcança o `ng-template` fora do bloco `@else if`).

### Product detail (modal)

- Imagem, nome, descrição, preço (com `oldPrice` riscado), grupos de opções, observação (até 100 caracteres), quantidade e botão "Adicionar • R$".
- Botão desabilitado até todos os grupos respeitarem `min` e `max`. Em produtos "A partir de" inválidos, não mostra o preço.
- Loja fechada ou com pedidos pausados: ao clicar em "Adicionar" aparece o aviso e o item **não** é adicionado (input `store`; sem ele não valida).
- Modo edição: `open(product, line)` preenche seleções, quantidade e observação; o botão vira "Salvar alterações" e chama `cart.replace`.

### Carrinho (`/carrinho`) e CartBar

- Linhas com quantidade, opções escolhidas, total por linha, stepper (com 1, o `−` remove), Editar, observação inline, Limpar, "Adicionar mais itens", total e "Finalizar pedido" (link para `/checkout`). Estado vazio.
- `CartService` (signals): `items`, `count`, `total`; `add`, `replace`, `increment`, `decrement`, `setObservation`, `sync`, `clear`.
- `CartItem` = `lineId` + `product` + `selections` + `quantity` + `observation`. Cada `CartSelection` guarda `groupId`, `groupName`, `optionId`, `name`, `price` (unitário, congelado na escolha) e `quantity`. Mesma assinatura (produto + opções + observação) agrupa na mesma linha.
- `sync(products)`: atualiza produto, nome e preço das opções pelo cardápio atual e remove as linhas cujo produto ou opção sumiu ou ficou indisponível. Devolve os nomes removidos. Usado pelo checkout depois de um 409.
- `CartBar`: barra fixa escura com badge e total, aparece com itens no carrinho e leva a `/carrinho`.

### Informações (`/informacoes`)

Abas Sobre (endereço, contato, Instagram, link "Ver no mapa"), Horários e Pagamento.

- "Ver no mapa" só aparece com `latitude` e `longitude`. O link de WhatsApp só aparece com `whatsapp` e mostra o número formatado.
- Horários: `formatStoreHours()` agrupa dias consecutivos com o mesmo horário (ex.: "Seg a Sex"), de segunda a domingo, com "Fechado" nos dias sem intervalo.

### Checkout (`/checkout`)

- Recebimento: Entrega (rua, número, bairro obrigatórios; complemento opcional) ou Retirada (mostra o endereço da loja).
- Cliente: nome e telefone com DDD (10 ou 11 dígitos).
- Pagamento: formas da loja; em dinheiro, "Troco para" opcional (não pode ser menor que o total).
- Resumo: itens + taxa fixa (só na entrega) = total.
- Loja fechada ou com pedidos pausados: aviso e envio bloqueado.
- Valor mínimo (`minOrderValue`): só para entrega, comparado ao subtotal dos itens (sem a taxa). Bloqueia o envio e mostra quanto falta.
- Ao enviar: monta o pedido com `expectedTotal`, cria o pedido, guarda o token, limpa o carrinho e navega para `/pedido/:token`.
- Erros: 400 e 404 mostram a `message` do backend (lista de validações é juntada). No 409, mostra a `message`, recarrega a loja e chama `cart.sync()`: itens indisponíveis saem do carrinho e a mensagem lista os nomes; preços atualizados refletem no resumo e o cliente pode enviar de novo.

### Acompanhamento (`/pedido/:id`)

Número do pedido (`number`), status atual, motivo do cancelamento (`cancelReason`, quando cancelado), itens com opções e observações, entrega (endereço em texto) ou retirada, pagamento, totais e botão "Falar com a loja no WhatsApp" (`wa.me` com mensagem pronta; some se a loja não tiver `whatsapp`). É um botão e não abertura automática, porque navegadores costumam bloquear janelas fora de um clique. O token guardado é esquecido quando o pedido está `completed` ou `canceled`, ou quando a consulta retorna 404. **Sem polling**: o status só atualiza ao carregar a página.

### Branding

`BrandingService.apply(store)` define o título da aba (`store.name`) e o favicon (`store.logoUrl`). É chamado no `DashboardService.getMenu()` (via `tap`), então vale para qualquer página que carregue a loja.
- **Título padrão**: "Cardápio online" (do `index.html`) quando a loja não informa o seu.
- **Favicon padrão**: o do `index.html` quando a loja não informa o seu.
- Método `reset()` volta ao padrão do `index.html`.

## 10. Integração com o backend

Antes de testar ponta a ponta:

- Aplicar a migration `online_orders_schema` no backend.
- Cadastrar na empresa: cardápio online ativo, horários, formas de pagamento, taxa de entrega e pedido mínimo.
- **Quando o produto aparece no cardápio:** categoria e produto com `onlineVisible` ligado, e o produto dentro de uma categoria visível. A tela de categorias do ERP agora edita `onlineVisible` e `onlineSortOrder`.
- **Logo da loja:** upload no ERP (`POST /company/online-menu/logo` e `DELETE /company/online-menu/logo`). JPEG, PNG ou WebP até 2 MB. Devolvida como URL absoluta no `store.logoUrl` (montada com `PUBLIC_BASE_URL`).
- Definir `PUBLIC_BASE_URL` no `.env` do backend (a aplicação não sobe sem ela). **Deve ser o endereço público do backend**, porque monta as URLs das imagens e da logo.
- Liberar no CORS do backend o domínio do cardapio-web.
- Conferir `apiUrl` em `environment.ts`.

**Publicação:**
- **Homolog:** tudo exposto no mesmo hostname (ex.: `https://blueerp.gruposae.com.br/cardapio`, `/api/public/`, `/uploads/`).
- **Produção:** regras do tunnel por caminho (`/cardapio`, `/api/public/`, `/uploads/`).

Teste ponta a ponta: pedido no cardapio-web → aceite no Tauri → avanço de status → cancelamento com motivo → tela de acompanhamento refletindo cada passo (com recarga da página).

## 11. Checklist de ligações

- [ ] `app.config.ts`: `provideRouter(routes)`, `provideHttpClient()`, `registerLocaleData(localePt)`.
- [ ] `environment.ts` com `apiUrl` (relativo `/api` em produção, absoluto `http://localhost:3000/api` em dev).
- [ ] `styles.css`: `@theme`, `:root { color-scheme: light; }`, `body { @apply bg-page text-text-primary font-sans; }`, `button { @apply cursor-pointer; }` e `.no-scrollbar`.
- [ ] `index.html`: `lang="pt-BR"`, `<meta name="color-scheme" content="light">`, `viewport-fit=cover` (opcional), a fonte Inter (Google Fonts ou `@fontsource-variable/inter`), **`<title>Cardápio online</title>` e tags `og:*` genéricas**.
- [ ] `dashboard.ts`: `imports` com `AboutModal`, `ProductDetail`, `RouterLink`, `CurrencyPipe`, `NgTemplateOutlet` (e `CartBar`); `viewChild(ProductDetail)`; `OrderService.lastOrderId`; `startingPrice` exposto ao template; textos de horário e tempos; efeitos do scroll-spy.
- [ ] `dashboard.html`: `<app-product-detail [store]="menu.store" />`, `<app-about-modal #about ctaUrl="..." />`, `<app-cart-bar />`, `pb-24` no footer, aviso de loja fechada/pausada, atalho "Acompanhar pedido", `relative` na `<nav>` e `id="nav-category-{id}"` em cada pill.
- [ ] Card de produto usando `startingPrice(product)` e `product.oldPrice`.
- [ ] `index.html` com as tags de compartilhamento (ver seção 13).

## 12. Decisões tomadas

| Tema                 | Decisão                                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| Tema                 | Só claro por ora                                                                                                |
| Lojas                | Uma por deploy                                                                                                  |
| Desktop              | Layout atual é aceitável; foco no celular                                                                       |
| Detalhe do produto   | Modal `<dialog>`, não rota                                                                                      |
| Opções               | Modelo único de `OptionGroup` (inclui "Monte seu lanche")                                                       |
| "A partir de"        | Calculado no front por `startingPrice()`; o backend não envia                                                   |
| Carrinho             | Em memória (só o token do último pedido vai ao `localStorage`)                                                  |
| Id do pedido         | Token público (UUID) na rota e na consulta; o número sequencial é só exibição                                   |
| Loja fechada/pausada | Aviso no topo do cardápio, aviso ao "Adicionar" e checkout bloqueado                                            |
| Recebimento          | Entrega e retirada                                                                                              |
| Taxa de entrega      | Fixa (`StoreInfo.deliveryFee`)                                                                                  |
| Pedido mínimo        | Configurável por loja (`minOrderValue`), só entrega                                                             |
| Pix                  | Só forma de pagamento escolhida; sem QR code nem chave                                                          |
| Total do pedido      | O backend recalcula; o front envia `expectedTotal` e trata o 409                                                |
| Itens indisponíveis  | No 409, o carrinho é sincronizado e os itens indisponíveis saem automaticamente, com aviso (sem tela de ajuste) |
| Pós-pedido           | Página de acompanhamento + botão de WhatsApp; **sem polling** (status só ao carregar a página)                  |
| Imagens              | URLs absolutas vêm do backend (montadas com `PUBLIC_BASE_URL`)                                                  |
| Rodapé               | Grupo Sae (não Multipedidos)                                                                                    |
| Testes               | Nenhum por enquanto                                                                                             |
| Publicação           | Servido pelo backend em `/cardapio`                                                                             |
| Erros ao cliente     | Sempre mensagem genérica (`loadErrorMessage` / `errorMessage`)                                                  |
| Branding             | Padrão do `index.html` quando a loja não informa                                                                |

## 13. Pendências

**Para fechar**

- `ctaUrl` do `AboutModal` (hoje placeholder).
- Tags de compartilhamento no `index.html` (a pré-visualização do WhatsApp lê só o HTML estático; como é uma loja por deploy, basta escrever as tags direto, sem SSR). Precisa de `og:image` com URL absoluta em HTTPS:

  ```html
  <title>Cardápio online</title>
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Cardápio online" />
  <meta property="og:description" content="Peça agora! É fácil e rápido" />
  <meta property="og:image" content="https://SEU-DOMINIO/logo-1200x630.png" />
  <meta property="og:url" content="https://SEU-DOMINIO/" />
  ```

- Favicon neutro (do Grupo Sae).
- Regras do tunnel de produção (caminhos `/cardapio`, `/api/public/`, `/uploads/`).
- Redirecionamento de `/` para `/cardapio/` no backend.

**Backend, antes de produção**

- Limite de requisições e idempotência no `POST /public/orders` (sem isso, um duplo clique pode criar dois pedidos).
- `Cache-Control: no-store` no `GET /public/menu` e no `GET /public/orders/:token`.

**Depois**

- Tela de ajuste no 409 `ITEMS_UNAVAILABLE` (hoje os itens saem do carrinho automaticamente), se for necessário mostrar a lista antes de remover.
- Detalhe do produto: destacar o grupo inválido e bloquear o scroll do fundo com o modal aberto.
- Imagens: fallback quando a URL quebrar e, se o backend oferecer, `thumbUrl` para listas.
- PWA: possível em SPA com `ng add @angular/pwa` (manifest, ícones e service worker; exige HTTPS e cuidado com atualização de versões).

**Opcional**

- Pedido agendado.
- Mapa embutido na página de informações (hoje é link).
- Cor da marca (`accent`) por loja.
- Atualização automática do status na página de acompanhamento (polling).

## 14. Armadilhas já encontradas

- `--color-base` colide com `text-base` (ver seção 6). Em `@theme`, qualquer `--color-*` gera utilities `bg-*`, `text-*` e `border-*` com o mesmo nome.
- Não aplicar `display` ao `<dialog>` (ele ficaria sempre visível). O layout vai num `div` interno.
- Evitar `[class.hover:bg-x]` em bindings; usar `[class]="cond ? '...' : '...'"`.
- Se `bg-surface` e `bg-disabled-bg` estiverem ambos na lista de classes, não há garantia de qual vence; torne-os condicionais.
- `crypto.randomUUID()` quebra em HTTP fora de localhost (relevante ao testar no celular com `ng serve --host 0.0.0.0`).
- Em `product-detail.ts`, importar `Option` dos tipos. Sem o import, o TypeScript usa o `Option` global do DOM (erro TS2749).
- Variáveis de template (`#detail`) não alcançam o `ng-template` definido fora do bloco `@else if`; usar `viewChild`.
- No scroll-spy, a barra sticky tem ~72px; o `rootMargin` do observer (`-80px 0px -60% 0px`) e o `scroll-mt-20` das seções dependem disso.
- `expectedTotal` aceita no máximo 2 casas decimais; o checkout arredonda com `Number(total.toFixed(2))`.
- O backend responde `payment.type` e `status` do pedido em minúsculas; os tipos do front (`PaymentType`, `OrderStatus`) seguem isso.
- **Build sem `--base-href /cardapio/`: página em branco, com erro de MIME (text/html no lugar do JavaScript).**
- **`PUBLIC_BASE_URL` com localhost: a logo e as imagens não carregam no celular.**
- **Logo em http:// com o cardápio em HTTPS: o navegador bloqueia (conteúdo misto).**

## 15. Como trabalhar neste projeto

Preferências do desenvolvedor: respostas objetivas, sem inferências, perguntar em caso de dúvida e evitar gerar documentação além do que for pedido. Entregas de página em arquivos separados (`.ts` e `.html`); ele ajusta os caminhos. Não execute comandos, não execute build, lint, tests.

Para retomar em outra conversa, enviar este README, o `schema.txt` e o arquivo que será alterado.