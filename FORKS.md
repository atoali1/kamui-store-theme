# Engine forks

These theme components are copies of engine components, changed for Raed. The engine does not
update them, so each upgrade of `@salla.sa/twilight-theme-engine` can leave them behind. This file
records where each one came from, so you can see what changed upstream.

**Base** is the engine version in the repo when the fork was last edited. It is the oldest
upstream change the fork might have taken in, not proof that it was synced then.

| Fork (`app/components/…`)     | Engine source (`tailwind/…` in the engine)    | Wired in by                                        | Base   | What the fork changes                                                                                      |
| ----------------------------- | --------------------------------------------- | -------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------- |
| `product/ProductPage.tsx` | `routes/product/ProductPage.tsx` | `app/routes/$slug.p$id.tsx` | 1.0.276 | Gallery beside one card (details, form, WhatsApp help, description, tags, purchase notes), then a reviews card and the related products as a Kamui rail; drops the store-wide testimonials block |
| `product/ProductDetails.tsx` | `components/product/ProductDetails.tsx` | `ProductPage` | 1.0.276 | One live price box with the saving; the green pill shows only when the subtitle promises instant delivery; description, specs and tags are in `ProductAbout`, after the form |
| `product/ProductGallery.tsx` | `components/product/ProductGallery.tsx` | `ProductPage` | 1.0.276 | The frame takes the first picture's proportions from its URL; the strip above holds the discount, full screen and the phone heart |
| `product/AddToCartForm.tsx` | `components/product/AddToCartForm.tsx` | `ProductPage` | 1.0.276 | Salla's Core controls mount after hydration; the first available value is picked for required single choices only; phones pin the price, stepper and main button |
| `product/ProductListPage.tsx` | `routes/product-listing/ProductListPage.tsx`  | `registry` `product:list-page` in `app/router.tsx` | 1.0.276 | Kamui header card, filter column / phone sheet with chips: the Kamui account filter or, with `kamui_listing_filter_style` = `strip`, the EX character strip and Salla's filters, "show more" button; preferences in `localStorage`; fetched pages emit `products.fetched` through `lib/productsFetched.ts`; `kamui_listing_show_toolbar`, `kamui_listing_show_ex` and `data-kamui-grid-*` settings |
| `cart/CartPage.tsx` | `routes/cart/CartPage.tsx` | `app/routes/cart.tsx` | 1.0.276 | Item cards beside a summary column; renders the `CartItem` and `CartSummary` forks; own `CartSkeleton`; empty notice links to `/offers`; an error state with retry; a cart the API answers 404 for calls `salla.cart.reset()` and shows empty |
| `cart/CartItem.tsx` | `components/cart/CartItem.tsx` | `CartPage` | 1.0.276 | Card layout with a total label and round remove button; React quantity stepper that shows Salla's reason for a refusal; notes and files in `CartItemExtras.tsx`; options in `common/ProductOptionsPanel.tsx`; edits tracked in `cartEdits.ts` |
| `cart/CartSummary.tsx` | `components/cart/CartSummary.tsx` | `CartPage` | 1.0.276 | Own markup; coupon field only when the store allows it; fixed bar with opening rows below 1024px; checkout waits for unsaved quantity and note edits |
| `page/PageSingle.tsx`         | `routes/page/PageSingle.tsx`                  | `app/routes/$slug.page-$id.tsx`                    | 1.0.78 | `customised` pages render only the `information_page.information_page` hook; the page is keyed by its id, so comments reload between pages                                |
| `home/FixedProducts.tsx`      | `components/home/FixedProducts.tsx`           | `registerHomeComponents` in `app/router.tsx`       | 1.0.47 | Same markup, uses the theme `ProductCard`, shows the block's `limit` products instead of always 4, a store-wide horizontal `product_card_layout` beats `vertical_fixed_products`, which beats the block's `isVertical` (the engine reads `isVertical` first)        |
| `home/LatestProducts.tsx`     | `components/home/LatestProducts.tsx`          | `registerHomeComponents` in `app/router.tsx`       | 1.0.139 | Same markup, uses the theme `ProductCard` (the no-blocks home fallback)                                     |
| `layout/PageAdvertisements.tsx` | `components/layout/PageAdvertisements.tsx` | `layout/Header.tsx` | 1.0.139 | The theme editor preview keeps each ad's pages (the engine shows every ad on every page there); page slug read from the router matches |
| `layout/Footer.tsx` | `components/layout/Footer.tsx` | `layout/ThemeLayout.tsx` | 1.0.139 | Shown on phones too; contacts, social and menu links are rendered by React (`StoreContacts`, `SocialLinks`, `useFooterMenu`); the "Important links" column hides when the footer menu is empty; the lazy tax-certificate `ImageModal` has its own `<Suspense>`, which `ThemeLayout` needs because it renders the footer outside any boundary; Kamui footer Theme Editor settings (`lib/theme/kamuiFooterSettings.ts`): description, light/dark logo and size, WhatsApp card + support e-mail/hours/note, store/custom/both social links, colours as CSS variables, per-section visibility (about, links, contact, social, payments, apps) and column order; `footer_layout` / `footer_is_dark` read through `settingsValue` readers |

## Upgrading the engine

The engine package ships each component's source as `tailwind/<path>.tsx.txt`, under the path in
**Engine source**. For each fork, compare that file between **Base** and the new version and port
what applies:

```bash
for v in 1.0.86 1.0.90; do
  mkdir -p engine-$v && tar -xzf "$(npm pack @salla.sa/twilight-theme-engine@$v --silent)" -C engine-$v
done
diff -u engine-1.0.86/package/tailwind/routes/product/ProductPage.tsx.txt \
  engine-1.0.90/package/tailwind/routes/product/ProductPage.tsx.txt
```

Then set **Base** to the new version. Packages before 1.0.86 have no source copy, so for an older
**Base** compare the fork with the 1.0.86 source in full.

## Adding a fork

Add a row here, and say at the top of the file's doc comment what differs from the engine. Fork
only when a hook slot, the `registry`, or a home-component key can't do the job: every fork is
code you now maintain by hand. See
[Fork a built-in route](https://docs.salla.dev/twilight/react/recipes/fork-a-built-in-route).
