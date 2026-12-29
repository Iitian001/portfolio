# shreyashmishra.in

Portfolio of Shreyash Mishra: one page of elastic lettering, real generated images and working demos. Plain JavaScript, three.js and Lenis, built with Vite and deployed on Vercel.

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
```

| To change | Edit |
| --- | --- |
| Name, email, links | `src/data/site.js` |
| Project text and links | `index.html`, and the same facts in `src/data/projects.js` |
| ArtBloom prompts and pictures | the `prompts` and `WALL` lists in `src/main.js`, files in `src/media` |
| Merged pull requests | `src/data/openSource.js`, with a scene for each in `src/merged.js` |
| Skills, certificates | `src/data/skills.js`, `src/data/certificates.js` |
| Local Dive demo | `src/dive.js` |
| Contact wall and form | `src/say.js` |

A test fails if a project, pull request or certificate in the data has nothing to show on the page.

Old addresses such as `/projects` redirect into the page; the list is in `vercel.json`.
