# Switching documents mid-load with Nutrient Web SDK (Angular)

A minimal Angular example showing how to switch documents while a previous
`NutrientViewer.load()` may still be in flight, including large linearized PDFs
and files that require GdPicture conversion.

## Running

```bash
yarn install
yarn start
```

Then open the printed local URL (default `http://localhost:4200`). Click a
document, then click another before the first finishes loading. The in-flight
load is cancelled and the next document renders cleanly.

The SDK is loaded from the Nutrient CDN via a `<script>` tag in
`src/index.html`, so there is no `@nutrient-sdk/viewer` dependency to install
and no WASM artifacts to copy. The CDN build exposes a global `NutrientViewer`
and self-locates its assets.

To run without the evaluation watermark, add your license key to the `load()`
call in `src/app/app.ts`:

```ts
await NutrientViewer.load({
  container,
  document: doc.url,
  allowLinearizedLoading: doc.linearized ?? false,
  licenseKey: 'your-key-here',
});
```

## The pattern

The whole approach is one rule: **call `unload(container)` immediately before
every `load()`.**

```ts
// src/app/app.ts
const container = this.viewerContainer().nativeElement;

// Cancel whatever is happening in this container, then start fresh.
NutrientViewer.unload(container);

await NutrientViewer.load({
  container,
  document: doc.url,
  allowLinearizedLoading: doc.linearized ?? false,
});
```

`unload(container)` does the right thing in every state:

- **Nothing mounted yet:** no-op.
- **A load still in flight** (downloading a linearized PDF, converting a DOCX):
  it tears down the in-progress backend. The worker is recycled cleanly, so the
  next `load()` starts fresh instead of hanging.
- **A fully-rendered instance:** it unmounts it.

So switching documents is always the same two lines, no matter how far the
previous load got.

### One behavior to know

When `unload()` cancels an in-flight load, that load's `load()` promise never
settles. It neither resolves nor rejects. That is expected. Don't block
navigation waiting on the old promise. Just `unload()` and `load()` the next
document.

### Cancelling without `unload()`

If you need an explicit signal that a load was cancelled, pass an `AbortSignal`
instead. Then `abort()` rejects the promise with an `AbortError`, and you call
`unload()` only on an instance that already resolved. The key is to pick one
mechanism: `unload()`-before-`load()`, or `AbortSignal` + unload-resolved-only.
Mixing them (aborting *and* unloading the same in-flight load) is what causes
trouble.

## How it's wired into Angular

- **`src/index.html`** loads `nutrient-viewer.js` from the CDN.
- **`src/nutrient-viewer.d.ts`** is a small ambient declaration that types the
  `load`/`unload` surface of the global, so TypeScript is happy without the npm
  package.
- **`src/app/app.ts`** is a standalone component. `viewChild.required('viewer')`
  resolves the container element, `ngAfterViewInit` opens the first document,
  and `openDocument()` holds the switch logic. The document list and event log
  are Angular signals.

## Documents

Bundled under `public/docs/`:

| Document | Type |
| --- | --- |
| `Journal-Article.pdf` | 60 MB, 85-page linearized (Fast Web View) |
| `Learning_Flex_4.pdf` | 19 MB, 478-page linearized book |
| `Hacker_Monthly.pdf` | 5 MB, linearized magazine |
| `Paper.docx` | Word, GdPicture conversion |
| `Slides.pptx` | PowerPoint, GdPicture conversion |
| `Chart.xlsx` | Excel, GdPicture conversion |
