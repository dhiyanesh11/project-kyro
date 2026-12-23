import { type JWK, type KeyLike, SignJWT, exportJWK, importJWK, jwtVerify } from 'jose';
import { randomUUID } from 'node:crypto';

export interface AccessClaims {
  sub: string;
  sid: string;
  role: string;
  /** Unix seconds of the last password/OTP proof; used for admin step-up. */
  authAt: number;
}

export const ACCESS_TTL_SEC = 15 * 60;
const ALG = 'EdDSA';

/** Ed25519-signed access tokens with a `kid` so keys can be rotated via JWKS. */
export class TokenService {
  private constructor(
    private readonly privateKey: KeyLike | Uint8Array,
    private readonly publicKey: KeyLike | Uint8Array,
    private readonly publicJwk: JWK,
    private readonly issuer: string,
    private readonly audience: string,
  ) {}

  static async create(privateJwk: JWK, issuer: string, audience: string): Promise<TokenService> {
    if (!privateJwk.kid) throw new Error('JWT key needs a kid');
    const privateKey = await importJWK(privateJwk, ALG);
    const { d: _d, ...publicJwk } = privateJwk;
    const publicKey = await importJWK(publicJwk, ALG);
    return new TokenService(privateKey, publicKey, { ...publicJwk, alg: ALG, use: 'sig' }, issuer, audience);
  }

  sign(claims: AccessClaims): Promise<string> {
    return new SignJWT({ sid: claims.sid, role: claims.role, aat: claims.authAt })
      .setProtectedHeader({ alg: ALG, kid: this.publicJwk.kid as string, typ: 'JWT' })
      .setSubject(claims.sub)
      .setIssuer(this.issuer)
      .setAudience(this.audience)
      .setIssuedAt()
      .setJti(randomUUID())
      .setExpirationTime(`${ACCESS_TTL_SEC}s`)
      .sign(this.privateKey);
  }

  async verify(token: string): Promise<AccessClaims | null> {
    try {
      const { payload } = await jwtVerify(token, this.publicKey, {
        issuer: this.issuer,
        audience: this.audience,
        algorithms: [ALG],
      });
      if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') return null;
      return { sub: payload.sub, sid: payload.sid, role: String(payload.role), authAt: Number(payload.aat) };
    } catch {
      return null;
    }
  }

  jwks(): { keys: JWK[] } {
    return { keys: [this.publicJwk] };
  }
}

export async function exportPrivateJwk(key: KeyLike): Promise<JWK> {
  return { ...(await exportJWK(key)), kid: randomUUID(), alg: ALG };
}
