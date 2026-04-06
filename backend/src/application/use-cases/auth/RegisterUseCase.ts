import { User } from "../../../domain/entities/User";
import { ConflictError } from "../../../domain/errors/DomainError";
import { IUserRepository } from "../../../domain/ports/IUserRepository";
import { IPasswordHasher } from "../../../domain/ports/IPasswordHasher";

interface RegisterInput {
  email: string;
  phone: string;
  fullName: string;
  password: string;
}

interface RegisterOutput {
  id: string;
  email: string;
  role: string;
}

export class RegisterUseCase {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly hasher: IPasswordHasher
  ) {}

  async execute(input: RegisterInput): Promise<RegisterOutput> {
    const exists = await this.userRepo.existsByEmail(input.email);
    if (exists) {
      throw new ConflictError("EMAIL_ALREADY_EXISTS", "An account with this email already exists");
    }

    const passwordHash = await this.hasher.hash(input.password);

    const user = await this.userRepo.create({
      email: input.email,
      phone: input.phone,
      fullName: input.fullName,
      passwordHash,
      role: "customer",
    });

    return { id: user.id, email: user.email, role: user.role };
  }
}
