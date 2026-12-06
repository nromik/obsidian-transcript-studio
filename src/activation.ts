export function activation(properties: Record<string, unknown> = {}): 'off' | 'on' | 'unsupported' {
  if (properties['transcript-studio'] !== true) return 'off';
  return properties['transcript-format-version'] === undefined ||
    properties['transcript-format-version'] === 1
    ? 'on'
    : 'unsupported';
}

export function setActivation(properties: Record<string, unknown>, enabled: boolean): void {
  properties['transcript-studio'] = enabled;
  if (enabled && properties['transcript-format-version'] === undefined) {
    properties['transcript-format-version'] = 1;
  }
}
