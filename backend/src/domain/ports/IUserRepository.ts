import { User, UserRole } from "../entities/User";

export interface CreateUserData {
  email: string;
  phone: string;
  fullName: string;
  passwordHash: string;
  role: UserRole;
}

export interface IUserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(data: CreateUserData): Promise<User>;
  existsByEmail(email: string): Promise<boolean>;
  updatePasswordHash(userId: string, passwordHash: string): Promise<void>;
  setActive(userId: string, isActive: boolean): Promise<void>;
}
