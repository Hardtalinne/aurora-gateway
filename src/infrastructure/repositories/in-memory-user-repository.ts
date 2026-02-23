import type { UserRepository } from '../../application/ports/user-repository.js';
import type { User } from '../../domain/entities/user.js';

export class InMemoryUserRepository implements UserRepository {
  private readonly usersById = new Map<string, User>();
  private readonly usersByEmail = new Map<string, User>();

  constructor(seedUsers: User[] = []) {
    for (const user of seedUsers) {
      this.usersById.set(user.id, user);
      this.usersByEmail.set(user.email, user);
    }
  }

  public findByEmail(email: string): Promise<User | null> {
    return Promise.resolve(this.usersByEmail.get(email.toLowerCase()) ?? null);
  }

  public findById(id: string): Promise<User | null> {
    return Promise.resolve(this.usersById.get(id) ?? null);
  }

  public save(user: User): Promise<void> {
    this.usersById.set(user.id, user);
    this.usersByEmail.set(user.email, user);

    return Promise.resolve();
  }
}
