# oneg.dev

Static website for [oneg.dev](https://oneg.dev), hosted with GitHub Pages.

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
