function cleanShareText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

export function buildShareMessage(title, text) {
  const cleanTitle = cleanShareText(title);
  const cleanText = cleanShareText(text);

  if (cleanTitle && cleanText && cleanText !== cleanTitle) {
    return `${cleanTitle}. ${cleanText}`;
  }

  return cleanTitle || cleanText;
}

export function normalizeSharePlatform(platform) {
  const normalized = String(platform || '').toLowerCase().trim();

  if (normalized === 'twitter') return 'x';
  if (normalized === 'link') return 'copy';

  return normalized;
}

export function buildShareUrl(platform, { url, title, text }) {
  const normalizedPlatform = normalizeSharePlatform(platform);
  const shareMessage = buildShareMessage(title, text);
  const shareUrl = encodeURIComponent(url || '');
  const shareTitle = encodeURIComponent(title || '');
  const shareText = encodeURIComponent(shareMessage);

  if (normalizedPlatform === 'facebook') {
    return `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}&quote=${shareText}`;
  }

  if (normalizedPlatform === 'linkedin') {
    return `https://www.linkedin.com/shareArticle?mini=true&url=${shareUrl}&title=${shareTitle}&summary=${shareText}&source=Company`;
  }

  if (normalizedPlatform === 'x') {
    return `https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}`;
  }

  return '';
}

export function getDefaultShareButtons() {
  return [
    { id: 'facebook', platform: 'facebook', url: '' },
    { id: 'linkedin', platform: 'linkedin', url: '' },
    { id: 'x', platform: 'x', url: '' },
    { id: 'copy', platform: 'copy', url: '' },
  ];
}

export function normalizeShareButtons(buttons, fallbackButtons = getDefaultShareButtons()) {
  const sourceButtons = Array.isArray(buttons) && buttons.length > 0 ? buttons : fallbackButtons;
  const usedPlatforms = new Set();

  return sourceButtons
    .map((button, index) => {
      const platform = normalizeSharePlatform(button?.platform);
      if (!platform || usedPlatforms.has(platform)) return null;
      usedPlatforms.add(platform);

      return {
        id: button?.id || button?.documentId || `${platform}-${index}`,
        platform,
        url: String(button?.url || '').trim(),
      };
    })
    .filter(Boolean);
}

export function isShareButtonVisible(platform) {
  const normalizedPlatform = normalizeSharePlatform(platform);
  return ['facebook', 'linkedin', 'x', 'copy'].includes(normalizedPlatform);
}

export async function runShareAction(platform, { url, title, text, customUrl }) {
  const normalizedPlatform = normalizeSharePlatform(platform);
  const targetUrl = customUrl || url;

  if (normalizedPlatform === 'copy') {
    await navigator.clipboard.writeText(targetUrl || '');
    return 'copied';
  }

  const shareUrl = customUrl || buildShareUrl(normalizedPlatform, { url: targetUrl, title, text });
  if (!shareUrl) return 'ignored';

  window.open(shareUrl, '_blank', 'noopener,noreferrer,width=600,height=500');
  return 'opened';
}