import type { RuntimeMessage } from '@grape/core';
import type { WalletBridgeExecuteResponse, WalletBridgeQuoteResponse } from '../shared/models';
type QuoteMessage = Extract<RuntimeMessage, { type: 'wallet_get_bridge_quote' }>;
type ExecuteMessage = Extract<RuntimeMessage, { type: 'wallet_execute_bridge' }>;
/** Forward the validated message intact so asset selection cannot be dropped. */
export function dispatchBridgeMessage(controller: {
  getBridgeQuote(input: QuoteMessage): Promise<WalletBridgeQuoteResponse>;
  executeBridge(input: ExecuteMessage): Promise<WalletBridgeExecuteResponse>;
}, message: QuoteMessage | ExecuteMessage) {
  return message.type === 'wallet_get_bridge_quote' ? controller.getBridgeQuote(message) : controller.executeBridge(message);
}
