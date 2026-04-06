import { describe, it, expect, vi, beforeEach } from "vitest";
import { LoginUseCase } from "../../src/application/use-cases/auth/LoginUseCase";
import { IUserRepository } from "../../src/domain/ports/IUserRepository";
import { IPasswordHasher } from "../../src/domain/ports/IPasswordHasher";
import { ITokenService } from "../../src/domain/ports/ITokenService";
import { UnauthorizedError } from "../../src/domain/errors/DomainError";

describe("LoginUseCase", () => {
  let useCase: LoginUseCase;
  let mockUserRepo: IUserRepository;
  let mockHasher: IPasswordHasher;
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
      findByEmail: vi.fn().mockResolvedValue(mockUser),
      findById: vi.fn(),
      create: vi.fn(),
      existsByEmail: vi.fn(),
      updatePasswordHash: vi.fn(),
      setActive: vi.fn(),
    };
    mockHasher = {
      hash: vi.fn(),
      compare: vi.fn().mockResolvedValue(true),
    };
    mockTokenService = {
      signAccessToken: vi.fn().mockReturnValue("access_token_123"),
      verifyAccessToken: vi.fn(),
      generateRefreshToken: vi.fn().mockResolvedValue("refresh_token_123"),
      verifyRefreshToken: vi.fn(),
      revokeRefreshToken: vi.fn(),
      revokeAllRefreshTokens: vi.fn(),
    };
    useCase = new LoginUseCase(mockUserRepo, mockHasher, mockTokenService);
  });

  it("returns tokens for valid credentials", async () => {
    const result = await useCase.execute({ email: "test@example.com", password: "password123" });

    expect(result).toEqual({
      accessToken: "access_token_123",
      refreshToken: "refresh_token_123",
      role: "customer",
    });
    expect(mockTokenService.signAccessToken).toHaveBeenCalledWith({
      sub: "user-1",
      role: "customer",
      email: "test@example.com",
    });
  });

  it("throws UnauthorizedError for non-existent email", async () => {
    (mockUserRepo.findByEmail as any).mockResolvedValue(null);

    await expect(
      useCase.execute({ email: "noone@example.com", password: "password123" })
    ).rejects.toThrow(UnauthorizedError);
  });

  it("throws UnauthorizedError for wrong password", async () => {
    (mockHasher.compare as any).mockResolvedValue(false);

    await expect(
      useCase.execute({ email: "test@example.com", password: "wrongpass" })
    ).rejects.toThrow(UnauthorizedError);
  });

  it("throws UnauthorizedError for deactivated account", async () => {
    (mockUserRepo.findByEmail as any).mockResolvedValue({ ...mockUser, isActive: false });

    await expect(
      useCase.execute({ email: "test@example.com", password: "password123" })
    ).rejects.toThrow(UnauthorizedError);
  });
});
