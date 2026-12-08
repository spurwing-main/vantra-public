# Vantra website code

Site JavaScript, a commit-pinned loader and modules to copy into a project.

```text
src/              source and module tests
dist/             generated bundle.js and its chunks, served from jsDelivr
loader.js         source selection and development panel
library/          implemented modules and setup instructions
docs/             loader settings and module-writing instructions
dev.mjs           local server
tag.mjs           pinned script tag
```

## Project setup

This repository starts from the shared code template. The loader namespace is `vantra`. Copy modules from `library/` into `src/modules/` when the site needs them, and keep their setup notes in `docs/`. Run the tests and build before committing code.

## Commands

Run from the code repository.

| Command | Result |
|---|---|
| `npm install` | Install dependencies. |
| `npm run dev` | Serve http://127.0.0.1:5500/bundle.js. |
| `npm test` | Run tests once. |
| `npm run test:watch` | Watch tests. |
| `npm run build` | Generate the bundle. |
| `npm run tag` | Print the tag for the current commit. |
| `npm run tag -- REF` | Print the tag for a specific Git revision. |

`npm run tag` refuses a commit that is not on origin. For the current commit it
also refuses a `dist/` that was not built from it. An earlier commit is
not rebuilt, so rollback uses the bundle checked when it was released.

## Release

1. Run tests and build. Commit source, loader and generated bundle together.
2. Push, then generate its tag.
3. Install it once in the site-wide head, without `async`/`defer`, before
   gated content can paint.
4. Publish in Webflow and check the served version and behaviour.

Git push and Webflow publish are separate. To return to an earlier release,
generate its tag and replace the current one in the same head location.

Release selection, deliberate Local mode and visibility recovery are described
in the [loader reference](docs/loader.md). Production uses the pinned source.
Content stays visible without the loading class. Check `readyTimeout` before release; recovery does not prove startup success.

## Motion+

`motion-plus` (used for heading line splits) installs from a local tarball, so no
registry token reaches this repository. Fetch it once into the ignored `vendor/`
folder, then run `npm install`:

```sh
curl -L -o vendor/motion-plus-6.0.0.tgz "https://api.motion.dev/registry.tgz?package=motion-plus&version=6.0.0&token=$MOTION_TOKEN"
```

Keep the token outside the repository.

## Repository files

Commit `dist/`: the CDN serves its bundle. `.gitattributes` keeps text endings
consistent and marks generated files; `.gitignore` excludes dependencies,
credentials and temporary files.
