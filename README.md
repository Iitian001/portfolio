# shreyashmishra.in

Portfolio of Shreyash Mishra as one walk through a building of light. Each of its eight rooms is shaped like a letter of the name, which the last view shows from above. Plain JavaScript, three.js and Lenis, built with Vite.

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
| Captions and project links | `index.html`, and the same facts in `src/data/projects.js` |
| The camera's route | `src/path.js` (a test checks that it never touches a wall) |
| What stands in the rooms | `src/exhibits.js` |
| Walls, floor and reflections | `src/building.js` |
| Merged pull requests, skills, certificates | `src/data` |

The light is rendered once in Blender and stored in `src/light`. After changing the floor plan (`plan.py`) or what hangs where (`things.py`), render it again with a Python that has `bpy`, `numpy` and `Pillow`, from `tools/bake`: `python things.py`, `python bake.py 0,1,2,3,3o,4,5,6,7`, `python pack.py`. `bake.py` reads the pictures as PNG files from `tools/bake/tex`.

Old addresses such as `/projects` redirect into the page; the list is in `vercel.json`.
