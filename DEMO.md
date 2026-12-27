# Demo: PDF-Annotation & Drawing (V1)

This branch contains a V1 proof-of-concept for two features:

1. **PDF annotation** — draw/highlight/erase on PDF attachments directly in the
   built-in PDF preview. Annotations are stored on the attachment node inside
   the note content, so they are end-to-end encrypted and synced like any
   other note edit.
2. **Drawing in notes** — insert freehand drawings into a note via the pen
   icon in the editor action bar. Click an existing drawing to edit it.

## Quickstart (tested in a fresh environment)

Requires **Node.js 22** (`node --version` should print `v22.x`).

```bash
# 1. Root dependencies only (skips the prepare script, which would
#    bootstrap the entire monorepo including mobile)
npm install --ignore-scripts

# 2. Bootstrap only the web app and its local dependencies
npm run bootstrap -- --scope web

# 3. Start the web app
npm run start:web
```

Then open the forwarded port **3000** (in Codespaces: "Open in Browser"
popup, or the Ports panel in the status bar). The dev server runs on
port 3000 (configured in `apps/web/vite.config.ts`).

> Do **not** run a plain `npm install` or `npm run bootstrap` without
> arguments in a fresh environment: the root `prepare` script bootstraps
> every app in the monorepo (including mobile), which is slow and often
> fails. The three commands above are the tested minimal path.

## How to try the features

### Drawing (works without an account)

1. Create a new note.
2. Click the **pen icon** in the editor action bar (top, next to undo/redo).
3. Draw, then click **Save**. The drawing is inserted into the note.
4. Click the drawing in the note to edit it again.

### PDF annotation (requires being logged in)

1. Log in to Notesnook (a free account is enough) — attaching files
   requires an account.
2. Attach a PDF to a note and click it to open the preview side panel.
3. Click the **pen icon** in the PDF toolbar to enable annotation mode.
4. Draw on the page. Strokes are saved to the note automatically
   (after ~1 second, together with the note autosave).
5. Close and reopen the preview to verify the strokes persisted.

Note: in this V1 the annotate button only appears when the PDF is opened
**from within a note** (side panel), not from the global attachments panel.

## Standalone PDF annotation demo (no account needed)

If you cannot log in (e.g. no confirmation email arrives), you can test the
PDF annotation layer without any account:

1. Start the dev server as described above.
2. Open `/pdf-demo.html` on port 3000 (in Codespaces: the forwarded port
   URL plus `/pdf-demo.html`).
3. The page shows a sample PDF with the annotation toolbar (pen,
   highlighter, eraser, colors, sizes, undo, clear page).
4. Strokes are stored in your browser's localStorage — reload the page to
   verify they persist. "Reset demo" clears them.

The page mounts the same annotation plugin and page overlay as the real
PDF preview; only the persistence target differs (localStorage instead of
the note content).

## Known limitations of this V1

- New UI strings are hardcoded in English (intl extraction is a follow-up).
- Annotation/drawing data lives in `data-*` attributes of the note HTML;
  export formats may include or strip them.
- Mobile and desktop clients are not covered.
- Tools: pen, highlighter, eraser only (no text notes yet).
