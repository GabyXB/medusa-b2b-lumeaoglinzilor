# invoice/assets

`dejavu-sans.ts` / `dejavu-sans-bold.ts` — the DejaVu Sans font (regular + bold),
gzip-compressed and base64-encoded into a TS module, decoded once at load.

Why embedded instead of a `.ttf` file: `medusa build` compiles TypeScript into
`.medusa/server` but does **not** copy binary assets, so a plain `.ttf` would be
missing in a production build. Embedding keeps `pnpm dev` and `pnpm start`
identical.

Why DejaVu and not a PDF standard font: pdfkit's built-in fonts are WinAnsi and
lack the Romanian `ș` (U+0219) and `ț` (U+021B). DejaVu covers full Latin
Extended.

Source: https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/
License: Bitstream Vera / DejaVu license (free to use and redistribute, including
bundled with software).

Regenerate:

```bash
cd backend/src/modules/invoice/assets
curl -sLO https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf
curl -sLO https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans-Bold.ttf
node -e 'const fs=require("fs"),z=require("zlib");for(const [v,f,o] of [["DEJAVU_SANS_GZIP_B64","DejaVuSans.ttf","dejavu-sans.ts"],["DEJAVU_SANS_BOLD_GZIP_B64","DejaVuSans-Bold.ttf","dejavu-sans-bold.ts"]]){const b=z.gzipSync(fs.readFileSync(f),{level:9}).toString("base64");fs.writeFileSync(o,`import zlib from "zlib";\n\nconst ${v} =\n  "${b}";\n\nexport const font: Buffer = zlib.gunzipSync(Buffer.from(${v}, "base64"));\n`)}'
rm DejaVuSans.ttf DejaVuSans-Bold.ttf
```
