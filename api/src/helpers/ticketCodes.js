// The QR code on a ticket is a signed string:  TR1.<ticket id>.<event id>.<signature>
//
// Signed with Ed25519, a public-key signature: the server signs with the PRIVATE key,
// and anyone with the PUBLIC key can check a code. A gate scanner only gets the public key,
// so it can check tickets offline (S8), and a stolen scanner still can't make new tickets.
// With HMAC, the scanner would need the secret, and the same secret can make tickets.
const crypto = require("crypto");
const config = require("../config");

const VERSION = "TR1"; // lets us change the format later without breaking old tickets

// Node wants the 32-byte key wrapped in the standard PKCS#8 format.
// For Ed25519 the wrapper is always this same 16-byte prefix.
const ED25519_PKCS8_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");

const privateKey = crypto.createPrivateKey({
  key: Buffer.concat([ED25519_PKCS8_PREFIX, Buffer.from(config.ticketSigningKey, "hex")]),
  format: "der",
  type: "pkcs8",
});
const publicKey = crypto.createPublicKey(privateKey);

function signTicketCode({ ticketId, eventId }) {
  const payload = `${ticketId}.${eventId}`;
  const signature = crypto.sign(null, Buffer.from(payload), privateKey).toString("base64url");
  return `${VERSION}.${payload}.${signature}`;
}

// Returns { ticketId, eventId }, or null if the code is fake, edited or damaged.
function readTicketCode(code) {
  const parts = String(code).split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) return null;

  const [, ticketId, eventId, signature] = parts;
  try {
    const valid = crypto.verify(
      null,
      Buffer.from(`${ticketId}.${eventId}`),
      publicKey,
      Buffer.from(signature, "base64url"),
    );
    return valid ? { ticketId, eventId } : null;
  } catch {
    return null; // a signature of the wrong length throws instead of returning false
  }
}

// Scanners download this to check tickets without asking the server.
function ticketPublicKeyPem() {
  return publicKey.export({ type: "spki", format: "pem" });
}

module.exports = { signTicketCode, readTicketCode, ticketPublicKeyPem };
