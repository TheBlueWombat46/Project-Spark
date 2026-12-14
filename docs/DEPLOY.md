# Test site on GitHub Pages

The test site is the same static app, published by `.github/workflows/pages.yml`. Each run:

1. downloads today's Scryfall and MTGJSON files (checksummed into `catalog/sources.lock.json` on the site);
2. builds the catalog and runs the unit tests (the full-catalog checks included);
3. publishes `apps/web/dist`, with the compressed 4.3 MB catalog.

## One-time setup

1. Create an empty GitHub repository (no README) and push this project to `main`.
2. In the repository, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Go to **Actions → Test site → Run workflow**. The first run takes about 5 minutes. The address appears on the run page, usually `https://<user>.github.io/<repo>/`.

## Updating the catalog

Run the workflow again; any push to `main` also runs it. There is no daily schedule yet (that's M4b). The run's "catalog-build-report" download holds the MTGJSON reconciliation report.

## Notes

- **Search engines:** the site asks them not to index it (`noindex`), but anyone with the link can open it.
- **Private repository:** a free GitHub account can only publish Pages from a public repository. With a private repository, Pages needs a paid plan.
- **Card data and images:** the site serves a catalog derived from Scryfall data and links to Scryfall's card images. See the open permission items in DECISIONS.md (M4a).
