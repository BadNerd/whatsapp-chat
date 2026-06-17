# Carrossel de produtos (catálogo com fotos)

A lista interativa que já funciona é ótima pra testar, mas o **carrossel de verdade** — com
foto, nome e preço de cada móvel — vem de um **catálogo** no Commerce Manager. O código já
está pronto pra isso: quando você liga `USE_CATALOG=true`, o bot troca a lista pelo
**Multi-Product Message** (`sendProductList` em `src/whatsapp.js`), automaticamente.

Esse envio é **gratuito** quando feito dentro da janela de 24h (ou seja, respondendo a
quem te chamou) — que é exatamente o caso do bot.

---

## Passo 1 — Criar o catálogo

1. Acesse o **Commerce Manager**: https://business.facebook.com/commerce
2. **Adicionar catálogo** → tipo **Produtos físicos / E-commerce** → escolha a sua conta comercial.
3. Dê um nome (ex.: "Móveis MDF").

## Passo 2 — Cadastrar os produtos

Você tem o arquivo **`catalogo-mdf.csv`** já pronto, com seus 18 produtos. Os `id` dele
**batem exatamente** com os `retailer_id` do `src/catalog.js` — é isso que liga uma coisa na outra.

**Opção A — subir o CSV (mais rápido):**
1. No catálogo → **Itens** → **Adicionar itens** → **Carregar arquivo (data feed)** → envie o `catalogo-mdf.csv`.
2. Confira o mapeamento das colunas e finalize.

**Opção B — manual:** adicione item por item, usando os mesmos `id` do CSV.

> **Importante sobre as colunas:**
> - `id` é o identificador do produto = `retailer_id`. **Não mude** sem mudar também o `src/catalog.js`.
> - `image_link` **precisa ser uma URL pública https** de uma imagem real (a Meta baixa a foto). Troque as URLs de exemplo (`https://sualoja.com.br/...`) pelas suas.
> - `link` é a página do produto no seu site (pode ser provisório no começo).
> - `price` no formato `549.00 BRL`. `availability` = `in stock`. `condition` = `new`.

## Passo 3 — Vincular o catálogo ao WhatsApp

No painel do seu app (developers.facebook.com) ou no **WhatsApp Manager**, conecte o catálogo
à sua **conta do WhatsApp Business** (em *Configurações* / *Commerce*). É o que autoriza o
número a enviar produtos daquele catálogo.

## Passo 4 — Configurar o `.env`

Pegue o **ID do catálogo** (no Commerce Manager, em **Configurações** do catálogo, ou na URL)
e ajuste:

```env
USE_CATALOG=true
CATALOG_ID=123456789012345
```

## Passo 5 — Reiniciar e testar

```bash
npm start
```

Mande "quero ver mesas" pro número de teste. Agora, em vez da lista de texto, chega o
**carrossel com as fotos** das mesas. (Quem aparece é definido pelos `rows` de cada
categoria no `src/catalog.js`, pelo campo `retailer_id`.)

---

## Dicas e limites

- Produtos novos no catálogo passam por uma **revisão** rápida da Meta antes de poderem ser enviados.
- Se um produto não aparecer, quase sempre é: `retailer_id` que não bate, item reprovado/sem estoque, ou catálogo não vinculado ao número.
- O carrossel via catálogo agrupa itens em seções; dá pra montar seções diferentes mudando o `sections` na chamada de `sendProductList`.

## Alternativa: Carousel template (cards roláveis)

Se quiser o formato de **cards que deslizam** (cada um com imagem, texto e botões), existe o
**Carousel template**, que precisa ser criado e **aprovado pela Meta** antes do uso (categoria
utilidade ou marketing). É mais trabalhoso que o catálogo e faz mais sentido pra reengajar
clientes fora da janela de 24h. Pro atendimento ao vivo, o Multi-Product Message acima é o
caminho mais simples e gratuito.
