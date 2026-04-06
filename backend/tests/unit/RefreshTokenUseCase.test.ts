import { describe, it, expect, vi, beforeEach } from "vitest";
import { RefreshTokenUseCase } from "../../src/application/use-cases/auth/RefreshTokenUseCase";
import { IUserRepository } from "../../src/domain/ports/IUserRepository";
import { ITokenService } from "../../src/domain/ports/ITokenService";
import { UnauthorizedError } from "../../src/domain/errors/DomainError";

describe("RefreshTokenUseCase", () => {
  let useCase: RefreshTokenUseCase;
  let mockUserRepo: IUserRepository;
  let mockTokenService: ITokenService;

  const mockUser = {
    id: "user-1",
    email: "test@example.com",
    phone: "+94771111111",
    fullName: "Test User",
    passwordHash: "hashed_password",
    role: "customer" as const,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    mockUserRepo = {
      findByEmail: vi.fn(),
      findById: vi.fn().mockResolvedValue(mockUser),
      create: vi.fn(),
      existsByEmail: vi.fn(),
      updatePasswordHash: vi.fn(),
      setActive: vi.fn(),
    };
    mockTokenService = {
      signAccessToken: vi.fn().mockReturnValue("new_access_token"),
      verifyAccessToken: vi.fn(),
      generateRefreshToken: vi.fn().mockResolvedValue("new_refresh_token"),
      verifyRefreshToken: vi.fn().mockResolvedValue("user-1"),
      revokeRefreshToken: vi.fn(),
      revokeAllRefreshTokens: vi.fn(),
    };
    useCase = new RefreshTokenUseCase(mockUserRepo, mockTokenService);
  });

  it("issues new token pair and revokes old token", async () => {
    const result = await useCase.execute({ refreshToken: "old_refresh_token" });

    expect(result).toEqual({ accessToken: "new_access_token", refreshToken: "new_refresh_token" });
    expect(mockTokenService.revokeRefreshToken).toHaveBeenCalledWith("old_refresh_token");
    expect(mockTokenService.generateRefreshToken).toHaveBeenCalledWith("user-1");
  });

  it("throws UnauthorizedError for invalid refresh token", async () => {
    (mockTokenService.verifyRefreshToken as any).mockResolvedValue(null);

    await expect(
      useCase.execute({ refreshToken: "invalid_token" })
    ).rejects.toThrow(UnauthorizedError);
  });

  it("throws UnauthorizedError for deactivated user", async () => {
    (mockUserRepo.findById as any).mockResolvedValue({ ...mockUser, isActive: false });

    await expect(
      useCase.execute({ refreshToken: "valid_token" })
    ).rejects.toThrow(UnauthorizedError);
  });
});
