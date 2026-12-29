# shreyashmishra.in

Portfolio of Shreyash Mishra made of about 25,000 three-dimensional blocks. They start as a flat printed poster, answer the pointer, and fly apart to become every section of the page. Plain JavaScript, three.js and Lenis, built with Vite.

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
| Text and project links | `index.html`, and the same facts in `src/data/projects.js` |
| The poster, colours, and how each section feels under the pointer | `src/scenes.js` |
| Block physics, light and shadows | `src/swarm.js` |
| Scrolling, hovering, clicks and the contact form | `src/main.js` |
| Merged pull requests, skills, certificates | `src/data` |

Phones get 12,800 blocks, and the picture resolution drops by itself on slow devices. With reduced motion the blocks hold still. Without WebGL the page is plain text.

Old addresses such as `/projects` redirect into the page; the list is in `vercel.json`.
