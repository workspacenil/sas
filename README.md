# SuperManager SAS Súria (1r i 2n ESO)

PWA Fantasy de Bàsquet estil SuperManager ACB adaptada per a la **Societat Atlètica Súria (SA Súria)** en **català**.

## Desenvolupament i Execució Local

```bash
npm install
npm run build
npm start
```

O en mode desenvolupament (frontend Vite + backend Node/SQLite):

```bash
npm run dev:all
```

La base de dades SQLite es crea automàticament a `data/lliga_sas.db` i les imatges pujades a `uploads/`.
- **Admin inicial:** `admin` / `sasadmin`

## Previsualització a GitHub Pages vs Servidor Multi-Usuari

- **GitHub Pages (`gh-pages`):** Inclou un mode demo automàtic (`localStorage`) per previsualitzar tota la PWA des de `https://workspacenil.github.io/sas/`.
- **Servidor multi-usuari real (Render / Railway / VPS):** Perquè tots els jugadors comparteixin comptes, fitxatges i classificació des dels seus mòbils, connecta aquest repositori a **Render** (inclou `render.yaml`) amb `npm ci && npm run build` i `npm start`.
