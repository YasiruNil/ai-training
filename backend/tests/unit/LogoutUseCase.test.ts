import { describe, it, expect, vi, beforeEach } from "vitest";
import { LogoutUseCase } from "../../src/application/use-cases/auth/LogoutUseCase";
import { ITokenService } from "../../src/domain/ports/ITokenService";

describe("LogoutUseCase", () => {
  let useCase: LogoutUseCase;
  let mockTokenService: ITokenService;

  beforeEach(() => {
    mockTokenService = {
      signAccessToken: vi.fn(),
      verifyAccessToken: vi.fn(),
      generateRefreshToken: vi.fn(),
      verifyRefreshToken: vi.fn(),
      revokeRefreshToken: vi.fn(),
      revokeAllRefreshTokens: vi.fn(),
    };
    useCase = new LogoutUseCase(mockTokenService);
  });

  it("revokes the refresh token", async () => {
    await useCase.execute({ refreshToken: "some_token" });
    expect(mockTokenService.revokeRefreshToken).toHaveBeenCalledWith("some_token");
  });

  it("does not throw when revoking non-existent token", async () => {
    await expect(useCase.execute({ refreshToken: "non_existent" })).resolves.not.toThrow();
  });
});
