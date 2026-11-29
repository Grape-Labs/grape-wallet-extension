import { describe, expect, it, vi } from 'vitest';
import { runtimeMessageSchema } from '@grape/core';
import { dispatchBridgeMessage } from './bridge-messages';
const destinationAddress = '0x1111111111111111111111111111111111111111';
const controller = () => ({
  getBridgeQuote: vi.fn(async () => ({ fromChain: 'solana' as const, toChain: 'ethereum' as const, selectedRouteId: 'best', routes: [] })),
  executeBridge: vi.fn(async () => ({ signature: 'signature', fromChain: 'solana' as const, toChain: 'ethereum' as const, fromAmountUi: '100', toAmountUi: '99', fromSymbol: 'USDC', toSymbol: 'USDC', destinationAddress }))
});
describe('bridge runtime dispatch', () => {
  it('forwards the USDC selector from the validated popup request into quote creation', async () => {
    const target = controller();
    const message = runtimeMessageSchema.parse({ type: 'wallet_get_bridge_quote', asset: 'USDC', amount: '100', toChain: 'ethereum', destinationAddress });
    if (message.type !== 'wallet_get_bridge_quote') throw new Error('Invalid fixture');
    await dispatchBridgeMessage(target, message);
    expect(target.getBridgeQuote).toHaveBeenCalledWith(expect.objectContaining({ asset: 'USDC', amount: '100', toChain: 'ethereum', destinationAddress }));
  });
  it('forwards the USDC selector through execution as well', async () => {
    const target = controller();
    const message = runtimeMessageSchema.parse({ type: 'wallet_execute_bridge', asset: 'USDC', quoteResponse: {}, toChain: 'ethereum', destinationAddress });
    if (message.type !== 'wallet_execute_bridge') throw new Error('Invalid fixture');
    await dispatchBridgeMessage(target, message);
    expect(target.executeBridge).toHaveBeenCalledWith(expect.objectContaining({ asset: 'USDC', quoteResponse: {}, toChain: 'ethereum', destinationAddress }));
    expect(target.getBridgeQuote).not.toHaveBeenCalled();
  });
});
