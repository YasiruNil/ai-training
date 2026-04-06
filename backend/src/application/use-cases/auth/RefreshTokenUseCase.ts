import { UnauthorizedError } from "../../../domain/errors/DomainError";
import { IUserRepository } from "../../../domain/ports/IUserRepository";
import { ITokenService, TokenPair } from "../../../domain/ports/ITokenService";

interface RefreshInput {
  refreshToken: string;
}

export class RefreshTokenUseCase {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly tokenService: ITokenService
  ) {}

  async execute(input: RefreshInput): Promise<TokenPair> {
    const userId = await this.tokenService.verifyRefreshToken(input.refreshToken);
    if (!userId) {
      throw new UnauthorizedError("Invalid or expired refresh token");
    }

    // Revoke old token (rotation)
    await this.tokenService.revokeRefreshToken(input.refreshToken);

    const user = await this.userRepo.findById(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedError("Account not found or deactivated");
    }

    const accessToken = this.tokenService.signAccessToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    const refreshToken = await this.tokenService.generateRefreshToken(user.id);

    return { accessToken, refreshToken };
  }
}
