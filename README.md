# Globex WebGL Revival

Original multi-scene WebGL experiment revived with minimal modernization.

## Run

```bash
npm install
npm run dev -- --port 5174
```

Open `http://localhost:5174/`.

## Scene modes

- Default (rings): `http://localhost:5174/`
- Globe attempt: `http://localhost:5174/?scene=globe`

If `scene=globe` fails because of unresolved legacy dependencies, the app logs the error and falls back to rings automatically.

## Useful view params

You can still pass legacy tiling params:

- `fullWidth`
- `fullHeight`
- `x`
- `y`

Example:

`http://localhost:5174/?fullWidth=1920&fullHeight=1080&x=0&y=0`

## Notes

- `index.html` is the active entrypoint.
- `index_ok.html`, `web-render.html`, and alternate `Rings_*` files are preserved as historical prototypes.
- Legacy socket sync server remains in `server/` and was not rewritten in this pass.
