# LinkMap

A lightweight, frontend-only web app for visualising connections between people, objects, and items. No backend or build step required — share diagrams directly via a Base64-encoded URL.

## Features

- **Shapes**: Create **Circles** (`C`) and **Rectangles** (`R`), customise labels, notes, sizes, and colors.
- **Connections**: Link any shape to one or many others using **Connect mode** (`L`), dragging a node's connection handle, or `Shift + drag`. Supports edge labels, arrows (`None` / `Arrow` / `Both`), and `Solid` / `Dashed` styles.
- **Dynamic canvas**: Pan by dragging the background, zoom toward the cursor with the scroll wheel, fit all shapes (`F`), or toggle force-directed **Physics** (`P`).
- **Base64 URL sharing**: Click **Share URL** to serialise the entire graph into a compact `#g=...` hash fragment.
- **Extras**: Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), Dark Mode, Snap to Grid, and SVG export.

## Credits & Licensing

- **Excalifont** (`fonts/Excalifont-Regular.woff2`) is created by **Excalidraw** and licensed under the **SIL Open Font License 1.1** ([`fonts/OFL-Excalifont.txt`](fonts/OFL-Excalifont.txt)).
  - Source package: [aur.archlinux.org/packages/woff2-excalifont](https://aur.archlinux.org/packages/woff2-excalifont)
