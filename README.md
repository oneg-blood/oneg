# oneg.dev

Static website for [oneg.dev](https://oneg.dev), hosted with GitHub Pages.

The homepage is a single-page, zero-build ritual: the mythic-comedic ascension
of a spaghetti-coder into a Blood-pilled developer, powered by Blood and AI,
by the grace of Haemotep, God of Blood.

## Files

- `index.html`: semantic markup, playback controls, and the ARIA live caption.
- `styles.css`: palette, layout, GPU-composited transitions, and reduced-motion rules.
- `scene.js`: the 24-second timeline engine, controls, keyboard shortcuts, and parallax.
- `vfx-gl.js`: WebGL2 particle and post-processing layer, with a Canvas2D fallback.
- `characters.js`: the SVG developer rig, the Blood-Ankh staff, and the Blood+AI nodes.
- `audio.js`: an optional procedural Web Audio soundscape, muted by default.
- `layout.js`: shared stage geometry and act timings.
- `assets/haemotep.webp`: the temple artwork, converted from the source JPEG.

## Keyboard controls

- `Space`: play or pause.
- `R`: replay the ritual.
- `M`: sound on or off.
- `Left` and `Right` arrows: scrub back or forward by one second.
- `Up` and `Down` arrows: jump to the previous or next act.

## Deployment

- GitHub Pages serves the site from the root of the `main` branch.
- The custom domain is set in the `CNAME` file (`oneg.dev`).
- The `.nojekyll` file is present so GitHub Pages serves files as-is without Jekyll processing.

## Local preview

No build step is required. From the repository root, run:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000> in a browser.
