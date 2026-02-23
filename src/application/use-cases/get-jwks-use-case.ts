import type { TokenService } from '../ports/token-service.js';

export class GetJwksUseCase {
  constructor(private readonly tokenService: TokenService) { }

  public async execute(): Promise<{ keys: Array<Record<string, unknown>> }> {
    return this.tokenService.getJwks();
  }
}
