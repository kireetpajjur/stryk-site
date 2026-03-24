/**
 * Generates Apple client secret JWT for Supabase Apple Sign-In config.
 *
 * Usage:
 *   node scripts/generate-apple-secret.js <path-to-AuthKey.p8> <key-id> <team-id> [client-id]
 *
 * Example:
 *   node scripts/generate-apple-secret.js AuthKey_ABC123.p8 ABC123 TEAMID123 com.stryk.app
 */

const jwt = require('jsonwebtoken');
const fs = require('fs');

const args = process.argv.slice(2);

if (args.length < 3) {
  console.error('Usage: node generate-apple-secret.js <p8-file> <key-id> <team-id> [client-id]');
  process.exit(1);
}

const [p8Path, keyId, teamId] = args;
const clientId = args[3] || 'com.stryk.app';

let privateKey;
try {
  privateKey = fs.readFileSync(p8Path, 'utf8');
} catch (err) {
  console.error(`Error reading .p8 file: ${err.message}`);
  process.exit(1);
}

const token = jwt.sign({}, privateKey, {
  algorithm: 'ES256',
  expiresIn: '180d',
  audience: 'https://appleid.apple.com',
  issuer: teamId,
  subject: clientId,
  header: {
    alg: 'ES256',
    kid: keyId,
  },
});

console.log('');
console.log('Apple Client Secret JWT (valid 6 months):');
console.log('');
console.log(token);
console.log('');
console.log('Paste into Supabase -> Auth -> Providers -> Apple -> Secret Key');
console.log('Client ID: ' + clientId);
