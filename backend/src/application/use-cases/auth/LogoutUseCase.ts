import { ITokenService } from "../../../domain/ports/ITokenService";

interface LogoutInput {
  refreshToken: string;
}

export class LogoutUseCase {
  constructor(private readonly tokenService: ITokenService) {}

  async execute(input: LogoutInput): Promise<void> {
    await this.tokenService.revokeRefreshToken(input.refreshToken);
  }
}
