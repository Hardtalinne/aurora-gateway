export interface HashService {
  hash(plainValue: string): Promise<string>;
  compare(plainValue: string, hash: string): Promise<boolean>;
}
