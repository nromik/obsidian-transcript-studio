export function allowScreenshotRequest(scenario, address) {
  if (scenario !== 'meaning-of-life') return false;
  const url = new URL(address);
  const domains = [
    'youtube.com',
    'youtube-nocookie.com',
    'googlevideo.com',
    'ytimg.com',
    'gstatic.com',
    'google.com',
    'ggpht.com',
    'googleusercontent.com',
  ];
  return (
    url.protocol === 'https:' &&
    domains.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))
  );
}
