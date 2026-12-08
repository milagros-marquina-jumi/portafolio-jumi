# Despliegue

Cómo se publica el portafolio en GitHub Pages, qué comprueba cada workflow y
cómo se mantienen los controles de seguridad vendorizados.

## GitHub Pages

El sitio se sirve en
`https://milagros-marquina-jumi.github.io/portafolio-jumi/`, publicado desde
GitHub Actions (no desde una rama `gh-pages`).

```mermaid
flowchart LR
  M[push a master] --> C[construir:<br/>install, lint, build]
  C --> A[upload-pages-artifact dist/]
  A --> P[publicar:<br/>deploy-pages]
  P --> S[github-pages]
```

`.github/workflows/deploy.yml` corre en cada push a `master` y a mano
(`workflow_dispatch`). El job `construir` instala con
`pnpm install --frozen-lockfile --ignore-scripts`, pasa `pnpm run lint`, compila
con `pnpm run build` y sube `dist/` como artefacto de Pages; `publicar` lo
despliega en el entorno `github-pages`. Los permisos son los mínimos que pide
Pages: `contents: read`, `pages: write` e `id-token: write`. No se despliegan
dos versiones a la vez (`concurrency: pages`).

**No hay `pnpm run deploy`.** El comando manual existía cuando Pages se servía
desde la rama `gh-pages`, y mantenerlo ahora sería peor que no tenerlo, porque
publicaría en una rama que ya no sirve el sitio y parecería que funcionó.

## Ruta base

`base: "/portafolio-jumi/"` en `vite.config.ts` tiene que coincidir con el
nombre del repositorio. Si no coincide, todos los assets dan 404 y la página
queda en blanco. `public/404.html` asume un único segmento de ruta base
(`segmentosBase = 1`) para reconstruir las rutas profundas de la SPA.

## Workflows

| Workflow | Disparo | Pasos |
|---|---|---|
| `build.yml` (check `Compilar y revisar el codigo`) | PR a `master` o `develop` | Instalar, `build`, `lint`, `test` |
| `security-integrity.yml` (check `Escanear configuraciones y assets`) | PR a `master` o `develop`, push a `master` | Controles vendorizados de `mimotech-security` |
| `deploy.yml` | Push a `master` o a mano | Lint, build y publicación |

El de build existe porque un control de seguridad en verde no dice que el
proyecto funcione: hubo pull requests que pasaron toda la seguridad y dejaron la
rama sin poder instalarse.

## Controles vendorizados

Este repositorio está en una cuenta personal, fuera de la organización
`mimotech-projects`, y una GitHub Action privada solo la pueden invocar
repositorios de la misma organización. Por eso los controles de
[mimotech-security](https://github.com/mimotech-projects/mimotech-security) están
**vendorizados**: son copias dentro de `.github/` (`scan-malware.sh`,
`check-prohibidos.sh`, `check-node.sh` y el resto), con perfil `node`.

`.github/motor-version.txt` anota de qué versión vienen (hoy la 0.13.0), con qué
perfil y con qué sumas. **Esas copias no se actualizan solas**: hay que volver a
ejecutar, desde el clon del motor en la punta de `master`:

```bash
bash scripts/vendorizar.sh /ruta/a/portafolio-milagros-marquina --perfil node
```

Lo que vigila el escaneo: malware, archivos prohibidos, identidades no
autorizadas, bits de ejecución no declarados y un solo gestor de paquetes sin
scripts de instalación ocultos.
