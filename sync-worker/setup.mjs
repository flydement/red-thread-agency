// Run on a trusted computer. The password stays with the owner; only the verifier goes to the server.
import {generate, derive} from '../js/m3SyncCrypto.mjs';
import {createHash,webcrypto} from 'node:crypto';
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const password=generate(),{token}=await derive(password);
console.log('Game password (keep privately): '+password);
console.log('AUTH_SHA256 (configure as worker secret): '+createHash('sha256').update(token).digest('hex'));
