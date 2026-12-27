# Contact Deck

[Deutsch](README.de.md)

A local, visual QR contact deck. Instead of revealing every contact detail, share a phone number, messenger link, website or a selected vCard. The complete card can optionally include a tiny, locally processed contact photo.

**Live PWA:** https://contactdeck.labs.est-in.eu/
**Standalone HTML:** https://contactdeck.labs.est-in.eu/Contact-Deck.html

## Features
- German and English bundled offline. The device language is selected on first use; change it in the menu without installing another PWA.
- Installable PWA (HTTPS) with cache-first service worker and local storage. No database, account, analytics or contact uploads.
- Blank or personalized offline HTML export. The app-sharing QR contains only the public app address, never personal data.
- Contact-card or direct-link QR, swipe navigation, fullscreen QR, PNG export and a lost-phone lock screen with an alternative contact method.
- Manual update check in the info menu. The service worker serves the cached interface after the initial installation; the browser can still perform its own service worker update checks. Clearing browser data may remove the cache and profile; back up your deck as HTML.

## Development and self-hosting

Node.js 22+; no npm dependencies.

```sh
npm run verify
python3 -m http.server 8080 --directory dist
```

Set `CONTACT_DECK_URL=https://example.org/contact-deck/ npm run build` for another canonical address. Localhost is suitable for testing; production requires HTTPS. Deploy `dist/` to any static host. Cloudflare Pages supports static uploads without Functions. Do not long-cache `sw.js` at the HTTP layer. The host can see ordinary HTTP access logs, but contact details and photos remain local. URLs are only encoded as text in QR codes; recipients choose whether to open them.

Optional browser acceptance: provide Playwright and Chrome (`PLAYWRIGHT_MODULE` and `CHROME`) and run `node tests/browser.cjs`. QR images can be independently decoded with Pillow/libzbar using `python3 tests/decode.py`. Test data is synthetic.

## Source and release

OpenCommit is the EU-first public source; GitHub is a one-way mirror, and the self-hosted GitLab is the internal build and deployment system. A static `gh-pages` branch contains the built app; enable Pages on that branch. Each installation origin has separate local storage and offline cache; use HTML export/import to move a deck. Subpath hosting scopes the manifest, service worker and profile data to that app path.

Update the version in `package.json`, run tests and build, then publish the same verified release to the mirrors.

## License

[MIT](LICENSE). The QR code generator library by Project Nayuki is MIT-licensed; its original notice is included in the source and build. No personal contact data is included in the repository.
