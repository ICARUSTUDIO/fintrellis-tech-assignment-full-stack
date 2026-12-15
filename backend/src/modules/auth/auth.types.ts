export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface UserRecord extends AuthUser {
  passwordHash: string;
  createdAt: Date;
}

export interface AuthResult {
  token: string;
  user: AuthUser;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(user: { name: string; email: string; passwordHash: string }): Promise<UserRecord>;
}

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}

export interface TokenService {
  sign(user: AuthUser): string;
  verify(token: string): AuthUser;
}
