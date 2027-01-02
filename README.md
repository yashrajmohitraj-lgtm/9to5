# CineVerse

Cloudflare Pages serves the repository root without a build step. The Pages middleware renders the landing page, watch pages, legal shell, dynamic sitemap and HTTP 404s. ES modules handle the catalog, device library, native player, server switching and Studio.

## Configuration

- Configure the server-side TMDB_KEY encrypted secret. The existing TMDB_READ_TOKEN and TMDB_API_KEY bindings remain supported. Never put credentials in browser files.
- Bind STUDIO to CineVerse-Studio. Keep OWNER_KEY on the server for Studio writes. Studio keeps private uploads in IndexedDB and published media in KV.
- Confirm the public contact details in js/config.js and the five approved texts in js/site.js before launch. The contact API stores messages in STUDIO for 90 days. It does not send email.
- Review the provider list in worker/servers.json before release. Preserve a backup of the existing servers KV value before changing the registry. Only enable sources for titles with distribution permission.
- Deploy worker/health.js separately with worker/wrangler.toml and the same namespace. Its 30-minute probe checks HTTP status, response size and error markers. Results expire after 90 minutes. This checks the host response, not the video stream.
- The player retries after 20 seconds without a frame load. Loaded embeds without a progress API require Report broken for a stall. Manual timestamps override estimated elapsed time.

## Testing

Run npm test with the development dependencies installed. Run node tests/preview.mjs --serve for a local fixture preview at http://127.0.0.1:4173. The metadata is synthetic. The server registry includes real external URLs, so intercept third-party requests in automated UI tests.

Check /watch/movie/27205, /watch/tv/1396/1/1 and /sitemap.xml again after deployment with production bindings. Verify actual media playback independently of iframe load events.

This product uses the TMDB API but is not endorsed or certified by TMDB.
