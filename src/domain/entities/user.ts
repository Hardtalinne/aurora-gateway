import { Email } from '../value-objects/email.js';
import { PasswordHash } from '../value-objects/password-hash.js';
import { Role } from '../value-objects/role.js';
import { UserId } from '../value-objects/user-id.js';

export interface UserProps {
  id: UserId;
  email: Email;
  passwordHash: PasswordHash;
  roles: Role[];
  createdAt: Date;
  updatedAt: Date;
}

export class User {
  private constructor(private props: UserProps) { }

  public static create(params: { email: string; passwordHash: string; roles?: string[] }): User {
    const now = new Date();

    return new User({
      id: UserId.generate(),
      email: Email.create(params.email),
      passwordHash: PasswordHash.create(params.passwordHash),
      roles: (params.roles ?? ['user']).map((role) => Role.create(role)),
      createdAt: now,
      updatedAt: now,
    });
  }

  public static rehydrate(props: UserProps): User {
    return new User(props);
  }

  public get id(): string {
    return this.props.id.value;
  }

  public get email(): string {
    return this.props.email.value;
  }

  public get roles(): string[] {
    return this.props.roles.map((role) => role.value);
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }

  public get passwordHash(): string {
    return this.props.passwordHash.value;
  }

  public updatePasswordHash(newPasswordHash: string): void {
    this.props.passwordHash = PasswordHash.create(newPasswordHash);
    this.props.updatedAt = new Date();
  }

  public setRoles(roles: string[]): void {
    this.props.roles = roles.map((role) => Role.create(role));
    this.props.updatedAt = new Date();
  }
}
