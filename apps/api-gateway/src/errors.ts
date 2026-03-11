/**
 * Кастомные ошибки API Gateway
 *
 * @module errors
 */

/**
 * Ошибка проксирования через Gateway.
 * Содержит HTTP-статус и код ошибки для структурированного ответа.
 */
export class GatewayError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = "GatewayError";
    this.statusCode = statusCode;
    this.code = code;
  }
}
