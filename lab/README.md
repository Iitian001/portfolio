# Three worlds

Working prototypes for the next design of the site. Each folder is one full-screen three.js scene that reads the real content in `src/data`.

```bash
npx vite lab            # then open /noise/, /marble/ or /train/
node lab/build.mjs      # writes lab/dist/<world>/, each one self-contained
```

`lab/shared/core.js` owns scrolling, text, sound and the frame loop. A world only supplies `update(state)`.
