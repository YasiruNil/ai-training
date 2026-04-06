import { UnauthorizedError } from "../../../domain/errors/DomainError";
import { IUserRepository } from "../../../domain/ports/IUserRepository";
import { IPasswordHasher } from "../../../domain/ports/IPasswordHasher";
import { ITokenService, TokenPair } from "../../../domain/ports/ITokenService";

interface LoginInput {
  email: string;
  password: string;
}

interface LoginOutput extends TokenPair {
  role: string;
}

export class LoginUseCase {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokenService: ITokenService
  ) {}

  async execute(input: LoginInput): Promise<LoginOutput> {
    const user = await this.userRepo.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError("Incorrect email or password");
    }

    if (!user.isActive) {
      throw new UnauthorizedError("Account deactivated");
    }

    const valid = await this.hasher.compare(input.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError("Incorrect email or password");
    }

    const accessToken = this.tokenService.signAccessToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    const refreshToken = await this.tokenService.generateRefreshToken(user.id);

    return { accessToken, refreshToken, role: user.role };
  }
}
