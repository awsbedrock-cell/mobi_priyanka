# Single-file build (claude.ai artifact)

Builds the whole app into one self-contained HTML page, as published on claude.ai.

```
node artifact-build/build.mjs . mobi-page.html
```

`lucide-react.ts` and `router.tsx` are small shims used only by this build. For normal development use `npm install` and `npm run dev` (Vite).
