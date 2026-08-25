const fs = require("fs");
const path = require("path");

const ENCODINGS = [
  { name: "br", extension: ".br" },
  { name: "gzip", extension: ".gz" },
];

const CONTENT_TYPES = {
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
};

/**
 * Serves the pre-generated `.br`/`.gz` sibling of a static asset (built by the
 * frontend postbuild script) when the client accepts that encoding, instead of
 * sending the uncompressed file. Falls through to the regular static handler
 * when no sibling exists.
 * @param {string} publicDir absolute path of the static assets directory
 * @returns {import('express').RequestHandler}
 */
function servePrecompressed(publicDir) {
  return function (req, res, next) {
    if (req.method !== "GET" && req.method !== "HEAD") return next();

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
      return next();
    }
    const contentType = CONTENT_TYPES[path.extname(pathname).toLowerCase()];
    if (!contentType) return next();

    const filePath = path.normalize(path.join(publicDir, pathname));
    if (!filePath.startsWith(publicDir + path.sep)) return next();

    const accepted = String(req.headers["accept-encoding"] || "");
    for (const { name, extension } of ENCODINGS) {
      if (!accepted.includes(name)) continue;
      const compressedPath = `${filePath}${extension}`;
      if (!fs.existsSync(compressedPath)) continue;

      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Encoding", name);
      res.setHeader("Vary", "Accept-Encoding");
      res.removeHeader("X-Powered-By");
      res.setHeader("X-Frame-Options", "DENY");
      // Built assets are content-hashed, so repeat visits can reuse them
      // without a revalidation round trip.
      if (pathname.startsWith("/assets/"))
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      return res.sendFile(compressedPath);
    }
    return next();
  };
}

module.exports = { servePrecompressed };
