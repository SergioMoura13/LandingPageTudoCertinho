# LandingPageTudoCertinho

Landing page estática do **Tudo Certinho** (sistema pronto no Notion, R$39,90, pagamento único), publicada na Vercel.

- Produção: https://landing-page-tudo-certinho.vercel.app/
- Checkout: https://pay.kiwify.com.br/DFjL4y9
- Meta Pixel: `2688159314935191`

## O que vai para produção

O `vercel.json` da raiz define `outputDirectory: "public"`. **Somente a pasta `public/` é publicada.**

| Caminho | Situação |
|---|---|
| `public/index.html` | Página (PT, com tradução EN feita em `app.js`). |
| `public/style.css` | Estilos. Camadas V2–V6 no fim do arquivo; a V6 concentra os ajustes de performance/CRO. |
| `public/app.js` | Abas, ampliação de imagens, idiomas, UTMs para o checkout, barra fixa mobile, vídeo sob demanda. |
| `public/img/` | Imagens otimizadas (WebP) **geradas por script**, com hash no nome. |
| `public/assets/` | Masters originais das imagens (não referenciados pela página) e os vídeos da demonstração. |
| `public/favicon.*`, `public/apple-touch-icon.png` | Ícones gerados a partir da marca (✓ laranja). |
| `scripts/` | Script de otimização de imagens e manifesto gerado. Não é publicado. |
| `index.html`, `*.png` na raiz, `Tudo_Certinho_Vercel/` | **Versões antigas/duplicadas. Não são publicadas.** Não edite esses arquivos achando que alteram o site. |

## Visualizar localmente

```bash
python -m http.server 8080 --directory public
# abra http://localhost:8080/?utm_source=meta&utm_medium=paid&utm_campaign=teste02&utm_content=cr02
```

## Imagens

As imagens da página ficam em `public/img/` com nomes como `financeiro-720.89730512.webp`.
O trecho `89730512` é um hash do conteúdo: por isso esses arquivos podem ser armazenados em cache por 1 ano.

**Nunca substitua um arquivo de `public/img/` mantendo o mesmo nome.** Para trocar uma imagem:

1. Substitua o master correspondente em `public/assets/` (mesmo nome).
2. Rode o script (instala o `sharp` só temporariamente; não cria `package.json`):
   ```bash
   npm install --no-save --no-package-lock sharp
   node scripts/optimize-images.mjs
   ```
3. O script gera as novas variantes, apaga as antigas e atualiza as referências no `public/index.html`.

Para incluir uma imagem nova, adicione-a à lista `jobs` em `scripts/optimize-images.mjs` e use `scripts/image-manifest.json` para montar o `srcset`.

## Cache (vercel.json)

| Caminho | Cache-Control |
|---|---|
| `/img/*` (nomes com hash) | `public, max-age=31536000, immutable` |
| `/assets/*` (vídeos e masters) | `public, max-age=86400, stale-while-revalidate=604800` |
| ícones | `public, max-age=86400` |
| HTML, CSS e JS | padrão da Vercel (`max-age=0, must-revalidate`): novos deploys aparecem imediatamente |

Se substituir um vídeo em `public/assets/` mantendo o mesmo nome, visitantes recorrentes podem ver a versão anterior por até 1 dia. Para troca imediata, use um nome novo e atualize o `index.html`.

## Rastreamento

- **Meta Pixel** no `<head>` (código oficial, sem alterações): `PageView`.
- **`CheckoutClick`** (evento personalizado) ao clicar em qualquer CTA da Kiwify, com o parâmetro `cta`
  (`header`, `hero`, `early_offer`, `modules`, `offer`, `final`, `sticky_mobile`). Serve para identificar quais botões geram cliques.
- **InitiateCheckout e Purchase não são disparados pela landing page.** A Kiwify envia `InitiateCheckout` ao abrir o checkout e `Purchase` na aprovação do pagamento (Pixel/API de Conversões configurados na Kiwify).
- **UTMs:** `app.js` repassa para todos os links da Kiwify os parâmetros `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `src`, `sck`, `s1`, `s2`, `s3` (lista oficial da Kiwify) e `fbclid`. Parâmetros que já existirem no link do checkout não são sobrescritos. Os valores ficam guardados na sessão da aba.

Exemplo: `/?utm_source=meta&utm_medium=paid&utm_campaign=teste02&utm_content=cr02` →
`https://pay.kiwify.com.br/DFjL4y9?utm_source=meta&utm_medium=paid&utm_campaign=teste02&utm_content=cr02`

## Domínio

As tags Open Graph (`og:url`, `og:image`) usam o endereço absoluto `https://landing-page-tudo-certinho.vercel.app/`.
Se a página passar a usar um domínio próprio, atualize essas duas tags no `public/index.html`.
