export const BRIDGE_PROTOCOL_VERSION = 1;

export type BridgeCommand =
  | { type: 'seek'; value: number }
  | { type: 'volume'; value: number }
  | { type: 'play' | 'pause' | 'mute' | 'unmute' | 'destroy' };

export type BridgeEvent =
  | { type: 'ready'; protocolVersion?: number }
  | { type: 'blocked' | 'failed' }
  | { type: 'state' | 'error'; value: number }
  | { type: 'snapshot'; seconds: number; volume: number; muted: boolean };

export function bridgeCommand(value: unknown): value is BridgeCommand {
  if (!value || typeof value !== 'object' || !('type' in value)) return false;
  switch (value.type) {
    case 'seek':
    case 'volume':
      return (
        'value' in value &&
        typeof value.value === 'number' &&
        Number.isFinite(value.value) &&
        value.value >= 0 &&
        (value.type !== 'volume' || value.value <= 100)
      );
    default:
      return ['play', 'pause', 'mute', 'unmute', 'destroy'].includes(String(value.type));
  }
}

export function bridgeEvent(value: unknown): value is BridgeEvent {
  if (!value || typeof value !== 'object' || !('type' in value)) return false;
  switch (value.type) {
    case 'ready':
      return (
        !('protocolVersion' in value) ||
        (typeof value.protocolVersion === 'number' && Number.isSafeInteger(value.protocolVersion))
      );
    case 'blocked':
    case 'failed':
      return true;
    case 'state':
    case 'error':
      return (
        'value' in value && typeof value.value === 'number' && Number.isSafeInteger(value.value)
      );
    case 'snapshot':
      return (
        'seconds' in value &&
        typeof value.seconds === 'number' &&
        Number.isFinite(value.seconds) &&
        value.seconds >= 0 &&
        'volume' in value &&
        typeof value.volume === 'number' &&
        Number.isFinite(value.volume) &&
        value.volume >= 0 &&
        value.volume <= 100 &&
        'muted' in value &&
        typeof value.muted === 'boolean'
      );
    default:
      return false;
  }
}
