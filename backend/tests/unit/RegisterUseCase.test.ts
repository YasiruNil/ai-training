import { describe, it, expect, vi, beforeEach } from "vitest";
import { RegisterUseCase } from "../../src/application/use-cases/auth/RegisterUseCase";
import { IUserRepository } from "../../src/domain/ports/IUserRepository";
import { IPasswordHasher } from "../../src/domain/ports/IPasswordHasher";
import { ConflictError } from "../../src/domain/errors/DomainError";

describe("RegisterUseCase", () => {
  let useCase: RegisterUseCase;
  let mockUserRepo: IUserRepository;
  let mockHasher: IPasswordHasher;

  beforeEach(() => {
    mockUserRepo = {
      findByEmail: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      existsByEmail: vi.fn(),
      updatePasswordHash: vi.fn(),
      setActive: vi.fn(),
    };
    mockHasher = {
      hash: vi.fn().mockResolvedValue("hashed_password"),
      compare: vi.fn(),
    };
    useCase = new RegisterUseCase(mockUserRepo, mockHasher);
  });

  it("creates a new customer account", async () => {
    (mockUserRepo.existsByEmail as any).mockResolvedValue(false);
    (mockUserRepo.create as any).mockResolvedValue({
      id: "user-1",
      email: "test@example.com",
      role: "customer",
    });

    const result = await useCase.execute({
      email: "test@example.com",
      phone: "+94771111111",
      fullName: "Test User",
      password: "password123",
    });

    expect(result).toEqual({ id: "user-1", email: "test@example.com", role: "customer" });
    expect(mockHasher.hash).toHaveBeenCalledWith("password123");
    expect(mockUserRepo.create).toHaveBeenCalledWith({
      email: "test@example.com",
      phone: "+94771111111",
      fullName: "Test User",
      passwordHash: "hashed_password",
      role: "customer",
    });
  });

  it("throws ConflictError for duplicate email", async () => {
    (mockUserRepo.existsByEmail as any).mockResolvedValue(true);

    await expect(
      useCase.execute({
        email: "dup@example.com",
        phone: "+94771111111",
        fullName: "Dup User",
        password: "password123",
      })
    ).rejects.toThrow(ConflictError);
  });
});
