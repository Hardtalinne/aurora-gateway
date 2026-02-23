import { DomainError } from '../errors/domain-error.js';

export const allowedRoles = ['user', 'admin', 'service'] as const;

export type RoleValue = (typeof allowedRoles)[number];

export class Role {
  private constructor(public readonly value: RoleValue) { }

  public static create(rawRole: string): Role {
    if (!allowedRoles.includes(rawRole as RoleValue)) {
      throw new DomainError('Invalid role', 'INVALID_ROLE');
    }

    return new Role(rawRole as RoleValue);
  }
}
