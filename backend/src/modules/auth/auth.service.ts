import type { Logger } from 'pino';
import { ConflictError, NotFoundError, UnauthorizedError } from '../../lib/errors.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import type {
  AuthResult,
  AuthUser,
  PasswordHasher,
  TokenService,
  UserRecord,
  UserRepository,
} from './auth.types.js';

const toAuthUser = ({ id, name, email }: UserRecord): AuthUser => ({ id, name, email });

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly logger: Logger,
  ) {}

  async register({ name, email, password }: RegisterInput): Promise<AuthResult> {
    if (await this.users.findByEmail(email)) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await this.hasher.hash(password);
    const user = toAuthUser(await this.users.create({ name, email, passwordHash }));
    this.logger.info({ userId: user.id }, 'User registered');

    return { token: this.tokens.sign(user), user };
  }

  async login({ email, password }: LoginInput): Promise<AuthResult> {
    const record = await this.users.findByEmail(email);

    // Same error for "no such user" and "wrong password" so we don't leak which emails exist
    const valid = record ? await this.hasher.verify(password, record.passwordHash) : false;
    if (!record || !valid) {
      this.logger.warn({ email }, 'Failed login attempt');
      throw new UnauthorizedError('Invalid email or password');
    }

    const user = toAuthUser(record);
    return { token: this.tokens.sign(user), user };
  }

  async me(userId: string): Promise<AuthUser> {
    const record = await this.users.findById(userId);
    if (!record) throw new NotFoundError('User');
    return toAuthUser(record);
  }
}
