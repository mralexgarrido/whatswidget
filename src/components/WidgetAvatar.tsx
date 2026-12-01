import { useState } from 'react';
import {
  Briefcase,
  Calendar,
  Headset,
  MessageCircle,
  Store,
} from 'lucide-react';
import { AvatarIconKey, AvatarMode } from '../types';
import { getInitials } from '../utils/widgetUtils';

type WidgetAvatarProps = {
  mode: AvatarMode;
  icon: AvatarIconKey;
  name: string;
  imageUrl?: string;
  accentColor: string;
  size?: 'sm' | 'md';
};

export function WidgetAvatar({
  mode,
  icon,
  name,
  imageUrl,
  accentColor,
  size = 'md',
}: WidgetAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const dimension = size === 'sm' ? 'h-10 w-10 text-xs' : 'h-11 w-11 text-sm';
  const iconSize = size === 'sm' ? 18 : 20;

  const canShowImage =
    mode === 'image' && Boolean(imageUrl?.trim()) && failedSrc !== imageUrl;

  if (canShowImage) {
    return (
      <img
        src={imageUrl}
        alt={`${name} avatar`}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(imageUrl || null)}
        className={`${dimension} rounded-full border-2 border-white/25 object-cover`}
      />
    );
  }

  const renderIcon = () => {
    switch (icon) {
      case 'store':
        return <Store size={iconSize} aria-hidden="true" />;
      case 'calendar':
        return <Calendar size={iconSize} aria-hidden="true" />;
      case 'chat':
        return <MessageCircle size={iconSize} aria-hidden="true" />;
      case 'briefcase':
        return <Briefcase size={iconSize} aria-hidden="true" />;
      case 'headset':
      default:
        return <Headset size={iconSize} aria-hidden="true" />;
    }
  };

  return (
    <div
      className={`${dimension} flex items-center justify-center rounded-full border-2 border-white/25 font-semibold text-white select-none`}
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.16)',
        boxShadow: `inset 0 0 0 1px ${accentColor}33`,
      }}
      aria-hidden="true"
    >
      {mode === 'icon' ? renderIcon() : getInitials(name)}
    </div>
  );
}
