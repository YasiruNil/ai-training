import { UserRole } from "../entities/User";

export interface TokenPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface ITokenService {
  signAccessToken(payload: TokenPayload): string;
  verifyAccessToken(token: string): TokenPayload;
  generateRefreshToken(userId: string): Promise<string>;
  verifyRefreshToken(token: string): Promise<string | null>;
  revokeRefreshToken(token: string): Promise<void>;
  revokeAllRefreshTokens(userId: string): Promise<void>;
}
