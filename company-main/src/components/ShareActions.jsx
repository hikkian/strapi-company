import React, { useMemo, useState } from 'react';
import { Check, Copy, Facebook, Linkedin, Share2 } from 'lucide-react';
import {
  isShareButtonVisible,
  normalizeShareButtons,
  normalizeSharePlatform,
  runShareAction,
} from '../lib/share';

function XIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.901 1.154h3.68l-8.041 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932 6.064-6.932zm-1.291 19.49h2.039L6.486 3.24H4.298z" />
    </svg>
  );
}

const ICONS = {
  facebook: Facebook,
  linkedin: Linkedin,
  x: XIcon,
  copy: Copy,
};

export default function ShareActions({
  title,
  buttons,
  shareData,
  copiedToast = 'Link copied',
  containerClassName = '',
  titleClassName = '',
  buttonsClassName = '',
  buttonClassName = '',
  toastClassName = '',
  iconClassName = 'w-[18px] h-[18px]',
}) {
  const [showToast, setShowToast] = useState(false);

  const visibleButtons = useMemo(
    () => normalizeShareButtons(buttons).filter((button) => isShareButtonVisible(button.platform)),
    [buttons],
  );

  const handleShare = async (button) => {
    try {
      const result = await runShareAction(button.platform, {
        ...shareData,
        customUrl: button.url,
      });

      if (result === 'copied') {
        setShowToast(true);
        window.setTimeout(() => setShowToast(false), 2000);
      }
    } catch (error) {
      if (error?.name !== 'AbortError') {
        console.error('[share] Failed to run share action', error);
      }
    }
  };

  if (visibleButtons.length === 0) return null;

  return (
    <div className={containerClassName}>
      {title ? <div className={titleClassName}>{title}</div> : null}

      <div className={buttonsClassName}>
        {visibleButtons.map((button) => {
          const platform = normalizeSharePlatform(button.platform);
          const Icon = ICONS[platform] || Share2;

          return (
            <button
              key={button.id}
              type="button"
              onClick={() => handleShare(button)}
              aria-label={platform}
              className={buttonClassName}
            >
              <Icon className={iconClassName} />
            </button>
          );
        })}

        {showToast ? (
          <div className={toastClassName}>
            <Check className="w-3.5 h-3.5" />
            <span>{copiedToast}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}