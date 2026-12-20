/**
 * Corrects one line in Next.js 15.5 after every install.
 *
 * When a visitor leaves while /_next/image is still reading a photo, Next hands
 * the closed connection to its file sender. The sender believes it is done, the
 * photo never arrives, and everybody who asks for that photo in that size waits
 * until the server restarts. Reading the file needs no connection, so it gets none.
 *
 * After updating Next.js, test without this script. If photos survive a visitor
 * leaving early, delete it and its line in package.json and the Dockerfile.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const FROM = "socket: _req.socket,";
const TO = "socket: null,";

for (const file of ["node_modules/next/dist/server/image-optimizer.js", "node_modules/next/dist/esm/server/image-optimizer.js"]) {
  const code = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (code.split(FROM).length === 2) {
    writeFileSync(file, code.replace(FROM, TO));
    console.log(`patch-next: corrected ${file}`);
  } else if (!code.includes(TO)) {
    console.warn(`patch-next: ${file} has changed. Check if the photo fix is still needed (see scripts/patch-next.mjs).`);
  }
}
