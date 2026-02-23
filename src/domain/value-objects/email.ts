import { DomainError } from '../errors/domain-error.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Email {
  private constructor(public readonly value: string) { }

  public static create(rawEmail: string): Email {
    const normalizedEmail = rawEmail.trim().toLowerCase();

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new DomainError('Invalid email format', 'INVALID_EMAIL');
    }

    return new Email(normalizedEmail);
  }
}
