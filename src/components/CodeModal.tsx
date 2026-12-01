import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Copy, X } from 'lucide-react';
import { Config, InstallPlatform } from '../types';
import { formatSnippetSize, validatePhoneNumber } from '../utils/widgetUtils';

const INSTALL_GUIDES: Record<
  InstallPlatform,
  { label: string; steps: string[] }
> = {
  html: {
    label: 'HTML',
    steps: [
      'Click "Copy Code" below to copy the standalone snippet.',
      'Open your website HTML file or template and scroll to the closing </body> tag.',
      'Paste the snippet right before </body>, save, and refresh your site.',
    ],
  },
  wordpress: {
    label: 'WordPress',
    steps: [
      'In WordPress Admin, open Plugins -> Add New and install "WPCode" (or open Appearance -> Theme File Editor -> footer.php).',
      'Go to Code Snippets -> Header & Footer and scroll to the Footer box.',
      'Paste the snippet below into Footer, click Save Changes, and clear your cache.',
    ],
  },
  shopify: {
    label: 'Shopify',
    steps: [
      'In Shopify Admin, go to Online Store -> Themes -> click the "..." menu -> Edit code.',
      'Open Layout -> theme.liquid and scroll to the closing </body> tag near the bottom.',
      'Paste the snippet right above </body> and click Save.',
    ],
  },
  wix: {
    label: 'Wix / Squarespace',
    steps: [
      'Wix: Open Settings -> Custom Code -> Add Custom Code -> set placement to "Body - end" on All Pages.',
      'Squarespace: Open Website -> Pages -> Website Tools -> Code Injection -> Footer box.',
      'Paste the snippet below and save or publish your site.',
    ],
  },
  gtm: {
    label: 'Google Tag Manager',
    steps: [
      'Create a new Tag -> choose "Custom HTML" and paste the full snippet including <script> tags.',
      'Under Triggering, select "DOM Ready" (All Pages) and use Floating layout for best results.',
      'Test in GTM Preview mode, then click Submit to publish.',
    ],
  },
};

export function CodeModal({
  config,
  onClose,
  onFixPhone,
}: {
  config: Config;
  onClose: () => void;
  onFixPhone?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>('html');

  const phoneStatus = validatePhoneNumber(config.phoneNumber);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const generateCode = () => {
    const configJson = JSON.stringify(config).replace(/</g, '\\u003c');

    return `<script>
(function() {
  var currentScript = document.currentScript;
  function init() {
  if (document.getElementById('whatsapp-widget-container')) return;
  const config = ${configJson};

  const escHtml = (str) => String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const resolveTokens = (str) => String(str || '')
    .replace(/\\{\\{\\s*page_title\\s*\\}\\}/gi, document.title || '')
    .replace(/\\{\\{\\s*page_url\\s*\\}\\}/gi, window.location.href || '');

  const getInitials = (name) => {
    const clean = String(name || '').trim();
    if (!clean) return 'WA';
    const parts = clean.split(/\\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const isDarkHex = (hex) => {
    const raw = String(hex || '').replace('#', '').trim();
    const norm = raw.length === 3 ? raw[0]+raw[0]+raw[1]+raw[1]+raw[2]+raw[2] : raw;
    if (!/^[0-9a-fA-F]{6}$/.test(norm)) return false;
    const r = parseInt(norm.slice(0, 2), 16);
    const g = parseInt(norm.slice(2, 4), 16);
    const b = parseInt(norm.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.52;
  };

  const isDarkChat = isDarkHex(config.colors.chatWallpaper);
  const msgTextColor = isDarkHex(config.colors.messageBackground) ? '#f8fafc' : '#111827';
  const inputTextColor = isDarkHex(config.colors.messageField) ? '#f8fafc' : '#111827';

  // Mount container (inline embeds mount next to the <script> tag when possible)
  const container = document.createElement('div');
  container.id = 'whatsapp-widget-container';
  if ((config.position === 'embed_bubble' || config.position === 'embed_window') && currentScript && currentScript.parentNode) {
    currentScript.parentNode.insertBefore(container, currentScript.nextSibling);
  } else {
    document.body.appendChild(container);
  }

  // Inject isolated styles
  const style = document.createElement('style');
  style.textContent = \`
    #whatsapp-widget-container {
      font-family: \${config.font || 'inherit'}, system-ui, -apple-system, sans-serif;
      z-index: 2147483647;
      line-height: 1.4;
      text-align: left;
    }
    #whatsapp-widget-container *, #whatsapp-widget-container *::before, #whatsapp-widget-container *::after {
      box-sizing: border-box;
    }
    #whatsapp-widget-container button, #whatsapp-widget-container input {
      font-family: inherit;
      margin: 0;
    }
    .wa-widget-bubble {
      background-color: \${config.colors.bubbleBackground};
      color: \${config.colors.bubbleIcon};
      border-radius: \${config.bubbleText ? '999px' : '50%'};
      padding: \${config.bubbleText ? '12px 20px' : '14px'};
      display: flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 6px 18px rgba(0,0,0,0.2);
      border: none;
      cursor: pointer;
      transition: transform 0.2s;
      z-index: 2147483646;
      position: \${config.position === 'embed_bubble' ? 'relative' : 'fixed'};
      \${config.position === 'embed_bubble' ? 'margin: 16px auto;' : ''}
      \${config.position === 'floating' ? \`bottom: \${config.verticalOffset}px;\` : ''}
      \${config.position === 'floating' && config.alignment === 'left' ? \`left: \${config.horizontalOffset}px;\` : ''}
      \${config.position === 'floating' && config.alignment === 'right' ? \`right: \${config.horizontalOffset}px;\` : ''}
      \${config.position === 'floating' && config.alignment === 'center' ? \`left: 50%; transform: translateX(-50%);\` : ''}
      \${config.animationEnabled ? 'animation: wa-bounce 2s infinite;' : ''}
      \${config.position === 'embed_window' ? 'display: none;' : ''}
    }
    .wa-widget-bubble:hover {
      transform: \${config.position === 'floating' && config.alignment === 'center' ? 'translateX(-50%) scale(1.05)' : 'scale(1.05)'};
    }
    @keyframes wa-bounce {
      0%, 100% { transform: \${config.position === 'floating' && config.alignment === 'center' ? 'translateX(-50%) translateY(0)' : 'translateY(0)'}; }
      50% { transform: \${config.position === 'floating' && config.alignment === 'center' ? 'translateX(-50%) translateY(-8px)' : 'translateY(-8px)'}; }
    }
    \${config.mobileCompactBubble ? \`
    @media (max-width: 640px) {
      .wa-bubble-label { display: none !important; }
      .wa-widget-bubble { border-radius: 50% !important; padding: 14px !important; }
    }
    \` : ''}
    .wa-widget-window {
      width: 356px;
      max-width: calc(100vw - 24px);
      background-color: #fff;
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 14px 32px rgba(0,0,0,0.2);
      display: \${config.position === 'embed_window' ? 'flex' : 'none'};
      flex-direction: column;
      z-index: 2147483647;
      position: \${config.position === 'embed_window' ? 'relative' : 'fixed'};
      \${config.position === 'embed_window' ? 'margin: 16px auto;' : ''}
      \${config.position === 'floating' ? \`bottom: \${config.verticalOffset + 72}px;\` : ''}
      \${config.position === 'floating' && config.alignment === 'left' ? \`left: \${config.horizontalOffset}px;\` : ''}
      \${config.position === 'floating' && config.alignment === 'right' ? \`right: \${config.horizontalOffset}px;\` : ''}
      \${config.position === 'floating' && config.alignment === 'center' ? \`left: 50%; transform: translateX(-50%);\` : ''}
    }
    .wa-widget-window.wa-open {
      display: flex;
    }
    .wa-header {
      background-color: \${config.colors.headerBackground};
      padding: 14px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #fff;
    }
    .wa-avatar {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      border: 2px solid rgba(255,255,255,0.25);
      background: rgba(255,255,255,0.16);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 14px;
      overflow: hidden;
    }
    .wa-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .wa-icon-btn {
      background: none;
      border: none;
      color: rgba(255,255,255,0.85);
      cursor: pointer;
      padding: 6px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .wa-icon-btn:hover {
      background: rgba(255,255,255,0.12);
      color: #fff;
    }
    .wa-chat-area {
      background-color: \${config.colors.chatWallpaper};
      padding: 16px;
      min-height: 185px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
    }
    .wa-welcome-msg {
      background-color: \${config.colors.messageBackground};
      color: \${msgTextColor};
      padding: 12px 14px;
      border-radius: 2px 12px 12px 12px;
      max-width: 88%;
      align-self: flex-start;
      box-shadow: 0 1px 2px rgba(0,0,0,0.1);
      font-size: 14px;
      line-height: 1.45;
      white-space: pre-wrap;
    }
    .wa-offline-msg {
      background-color: #fef2f2;
      color: #991b1b;
      border: 1px solid #fecaca;
      padding: 12px 14px;
      border-radius: 10px;
      font-size: 13px;
      line-height: 1.45;
    }
    .wa-quick-replies {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .wa-quick-btn {
      background-color: \${config.colors.messageBackground};
      color: \${msgTextColor};
      border: 1px solid \${config.colors.sendMessageButton};
      border-radius: 8px;
      padding: 6px 10px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      text-align: left;
    }
    .wa-quick-btn:hover {
      opacity: 0.9;
    }
    .wa-qr-panel {
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      background: #fff;
      text-align: center;
      gap: 10px;
    }
    .wa-qr-panel.wa-qr-visible {
      display: flex;
    }
    .wa-agent-item {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      margin-bottom: 8px;
      text-align: left;
    }
    .wa-agent-item:hover {
      border-color: \${config.colors.sendMessageButton};
    }
    .wa-input-area {
      padding: 12px;
      background-color: \${isDarkChat ? '#0f172a' : '#fff'};
      border-top: 1px solid \${isDarkChat ? '#334155' : '#f1f5f9'};
    }
    .wa-input-container {
      background-color: \${config.colors.messageField};
      border-radius: 24px;
      display: flex;
      align-items: center;
      padding: 8px 14px;
      gap: 10px;
    }
    .wa-input {
      flex: 1;
      border: none;
      background: transparent;
      outline: none;
      font-size: 14px;
      color: \${inputTextColor};
    }
    .wa-send-btn {
      color: \${config.colors.sendMessageButton};
      background: none;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 4px;
    }
    .wa-start-btn {
      background-color: \${config.colors.sendMessageButton};
      color: #fff;
      width: 100%;
      padding: 11px 16px;
      border-radius: 24px;
      font-weight: 600;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      border: none;
      cursor: pointer;
    }
  \`;
  document.head.appendChild(style);

  // SVG Icons
  const waIcon = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>';
  const closeIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  const sendIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>';
  const qrIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect><path d="M14 14h3v3h-3zM20 14h1v1h-1zM14 20h1v1h-1zM18 18h3v3h-3z"></path></svg>';

  const avatarIconMap = {
    store: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 9l2-5h14l2 5"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/></svg>',
    calendar: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    briefcase: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>',
    chat: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    headset: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>',
  };

  // Timezone-aware working hours check
  let isOnline = true;
  if (config.workingHours && config.workingHours.enabled) {
    const now = new Date();
    let day = now.getDay();
    let hours = now.getHours();
    let minutes = now.getMinutes();
    if (config.workingHours.timezone && typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
      try {
        const fmt = new Intl.DateTimeFormat('en-US', {
          timeZone: config.workingHours.timezone,
          weekday: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });
        const parts = fmt.formatToParts(now);
        const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
        for (let i = 0; i < parts.length; i++) {
          if (parts[i].type === 'weekday' && dayMap[parts[i].value] !== undefined) {
            day = dayMap[parts[i].value];
          }
          if (parts[i].type === 'hour') {
            const parsedH = parseInt(parts[i].value, 10);
            hours = parsedH === 24 ? 0 : parsedH;
          }
          if (parts[i].type === 'minute') {
            minutes = parseInt(parts[i].value, 10);
          }
        }
      } catch (e) {
        // Fallback to local clock
      }
    }
    if (config.workingHours.days.indexOf(day) === -1) {
      isOnline = false;
    } else {
      const partsStart = config.workingHours.startTime.split(':').map(Number);
      const partsEnd = config.workingHours.endTime.split(':').map(Number);
      const nowMin = hours * 60 + minutes;
      const startMin = partsStart[0] * 60 + partsStart[1];
      const endMin = partsEnd[0] * 60 + partsEnd[1];
      if (endMin >= startMin) {
        if (nowMin < startMin || nowMin > endMin) isOnline = false;
      } else {
        if (nowMin < startMin && nowMin > endMin) isOnline = false;
      }
    }
  }

  const renderHeaderAvatar = () => {
    const initials = escHtml(getInitials(config.name));
    if (config.avatarMode === 'image' && config.profilePicture) {
      return \`<img id="wa-header-avatar" src="\${escHtml(config.profilePicture)}" alt="\${escHtml(config.name)}" onerror="this.style.display='none';this.parentNode.textContent='\${initials}'">\`;
    }
    if (config.avatarMode === 'icon') {
      return avatarIconMap[config.avatarIcon] || avatarIconMap.headset;
    }
    return initials;
  };

  let agentsHtml = '';
  if (config.enableMultiAgent && config.agents && config.agents.length > 0) {
    agentsHtml = config.agents.map((a) => {
      const aInitials = escHtml(getInitials(a.name));
      const aAvatar = a.profilePicture
        ? \`<img src="\${escHtml(a.profilePicture)}" alt="\${escHtml(a.name)}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover;" onerror="this.style.display='none'">\`
        : \`<div style="width: 36px; height: 36px; border-radius: 50%; background: \${config.colors.headerBackground}; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600;">\${aInitials}</div>\`;
      return \`
      <button type="button" class="wa-agent-item" data-phone="\${escHtml(a.phoneNumber)}">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="position: relative;">
            \${aAvatar}
            <div style="position: absolute; bottom: 0; right: 0; width: 9px; height: 9px; border-radius: 50%; border: 1.5px solid #fff; background-color: \${a.isOnline && isOnline ? config.colors.userOnlineStatus : '#94a3b8'};"></div>
          </div>
          <div>
            <div style="font-weight: 600; font-size: 13px; color: #0f172a;">\${escHtml(a.name)}</div>
            <div style="font-size: 11px; color: #64748b;">\${escHtml(a.role)}</div>
          </div>
        </div>
        <span style="font-size: 12px; font-weight: 600; color: \${config.colors.sendMessageButton};">Chat &rarr;</span>
      </button>
    \`;
    }).join('');
  }

  let quickRepliesHtml = '';
  if (isOnline && config.quickReplies && config.quickReplies.length > 0) {
    const validReplies = config.quickReplies.filter((q) => String(q || '').trim().length > 0);
    if (validReplies.length > 0) {
      quickRepliesHtml = '<div class="wa-quick-replies">' + validReplies.map((q) => \`<button type="button" class="wa-quick-btn" data-msg="\${escHtml(q)}">\${escHtml(q)}</button>\`).join('') + '</div>';
    }
  }

  const cleanPhone = String(config.phoneNumber || '').replace(/[^0-9]/g, '');
  const resolvedPrefill = resolveTokens(config.prefilledMessage || '');
  const qrDataUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=' + encodeURIComponent('https://api.whatsapp.com/send/?phone=' + cleanPhone);

  container.innerHTML = \`
    <div class="wa-widget-window" id="wa-window" role="dialog" aria-label="\${escHtml(config.name)} WhatsApp chat">
      <div class="wa-header">
        <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
          <div style="position: relative; flex-shrink: 0;">
            <div class="wa-avatar">\${renderHeaderAvatar()}</div>
            <div style="position: absolute; bottom: 0; right: 0; width: 11px; height: 11px; border-radius: 50%; border: 2px solid #fff; background-color: \${isOnline ? config.colors.userOnlineStatus : '#94a3b8'};"></div>
          </div>
          <div style="min-width: 0;">
            <div id="wa-header-name" style="font-weight: 600; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">\${escHtml(config.name)}</div>
            <div id="wa-header-caption" style="font-size: 12px; opacity: 0.9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">\${escHtml(isOnline ? config.caption : 'Currently offline')}</div>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 2px; flex-shrink: 0;">
          \${config.showQrCode ? \`<button type="button" id="wa-qr-btn" class="wa-icon-btn" aria-label="Show QR code">\${qrIcon}</button>\` : ''}
          \${config.position !== 'embed_window' ? \`<button type="button" id="wa-close-btn" class="wa-icon-btn" aria-label="Close chat">\${closeIcon}</button>\` : ''}
        </div>
      </div>

      \${config.showQrCode ? \`
        <div id="wa-qr-panel" class="wa-qr-panel">
          <div style="font-weight: 600; font-size: 14px; color: #0f172a;">Scan to Chat on Mobile</div>
          <img src="\${qrDataUrl}" alt="WhatsApp QR Code" style="width: 164px; height: 164px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px; background: #fff;">
          <div style="font-size: 12px; color: #64748b;">Point your phone camera at this code to message us on WhatsApp.</div>
          <button type="button" id="wa-qr-back" style="background: none; border: none; color: \${config.colors.sendMessageButton}; font-size: 12px; font-weight: 600; cursor: pointer; text-decoration: underline;">Back to chat</button>
        </div>
      \` : ''}

      <div id="wa-body-panel">
      \${config.enableMultiAgent ? \`
        <div style="padding: 14px; background: #f8fafc; min-height: 185px;">
          <div style="font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 10px;">Choose a team member</div>
          \${agentsHtml}
        </div>
      \` : \`
        <div class="wa-chat-area">
          \${!isOnline ? \`
            <div class="wa-offline-msg">\${escHtml(config.workingHours ? config.workingHours.offlineMessage : 'Currently offline')}</div>
          \` : \`
            <div class="wa-welcome-msg">\${escHtml(config.welcomeMessage)}</div>
          \`}
          \${quickRepliesHtml}
        </div>
        <div class="wa-input-area">
          \${config.startChatMethod === 'message' ? \`
            <div class="wa-input-container">
              <input type="text" id="wa-input" class="wa-input" aria-label="Type your WhatsApp message" placeholder="Type a message..." value="\${escHtml(resolvedPrefill)}">
              <button type="button" id="wa-send-btn" class="wa-send-btn" aria-label="Send WhatsApp message">\${sendIcon}</button>
            </div>
          \` : \`
            <button type="button" id="wa-start-btn" class="wa-start-btn">\${waIcon}<span>Start Chat</span></button>
          \`}
        </div>
      \`}
      </div>
    </div>

    \${config.position !== 'embed_window' ? \`
    <button type="button" class="wa-widget-bubble" id="wa-bubble" aria-label="Chat on WhatsApp">
      <div style="position: relative; display: flex; align-items: center;">
        \${waIcon}
        \${config.badgeText ? \`<div style="position: absolute; top: -7px; right: -7px; min-width: 18px; text-align: center; font-size: 10px; font-weight: 700; color: #fff; background-color: \${config.colors.bubbleNotificationBadge}; border: 2px solid #fff; border-radius: 10px; padding: 1px 4px; line-height: 1.1;">\${escHtml(config.badgeText)}</div>\` : ''}
      </div>
      \${config.bubbleText ? \`<span class="wa-bubble-label" style="font-weight: 600; font-size: 14px; white-space: nowrap;">\${escHtml(config.bubbleText)}</span>\` : ''}
    </button>
    \` : ''}
  \`;

  const bubble = document.getElementById('wa-bubble');
  const win = document.getElementById('wa-window');
  const closeBtn = document.getElementById('wa-close-btn');
  const qrBtn = document.getElementById('wa-qr-btn');
  const qrPanel = document.getElementById('wa-qr-panel');
  const qrBack = document.getElementById('wa-qr-back');
  const bodyPanel = document.getElementById('wa-body-panel');
  const sendBtn = document.getElementById('wa-send-btn');
  const startBtn = document.getElementById('wa-start-btn');
  const input = document.getElementById('wa-input');

  const DISMISS_KEY = 'whatswidget:dismissed';

  const openWhatsApp = (phoneNum, text) => {
    const phone = String(phoneNum || config.phoneNumber || '').replace(/[^0-9]/g, '');
    const rawMsg = text !== undefined ? text : (config.prefilledMessage || '');
    const msgText = resolveTokens(rawMsg);
    const url = \`https://api.whatsapp.com/send/?phone=\${phone}&text=\${encodeURIComponent(msgText)}&type=phone_number&app_absent=0\`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const setQrVisible = (visible) => {
    if (!qrPanel || !bodyPanel) return;
    if (visible) {
      qrPanel.classList.add('wa-qr-visible');
      bodyPanel.style.display = 'none';
    } else {
      qrPanel.classList.remove('wa-qr-visible');
      bodyPanel.style.display = '';
    }
  };

  const toggleWindow = () => {
    if (config.position === 'embed_bubble') {
      openWhatsApp(config.phoneNumber, config.prefilledMessage);
      return;
    }
    const willOpen = !win.classList.contains('wa-open');
    win.classList.toggle('wa-open');
    if (!willOpen && config.rememberAutoOpenDismiss) {
      try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch (e) { /* ignore */ }
    }
    if (!willOpen) setQrVisible(false);
  };

  if (bubble) bubble.addEventListener('click', toggleWindow);
  if (closeBtn) closeBtn.addEventListener('click', toggleWindow);
  if (qrBtn) qrBtn.addEventListener('click', () => {
    setQrVisible(!(qrPanel && qrPanel.classList.contains('wa-qr-visible')));
  });
  if (qrBack) qrBack.addEventListener('click', () => setQrVisible(false));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && win && win.classList.contains('wa-open') && config.position === 'floating') {
      toggleWindow();
    }
  });

  if (config.autoOpenDelay > 0 && config.position === 'floating') {
    let wasDismissed = false;
    if (config.rememberAutoOpenDismiss) {
      try { wasDismissed = sessionStorage.getItem(DISMISS_KEY) === '1'; } catch (e) { /* ignore */ }
    }
    if (!wasDismissed) {
      setTimeout(() => {
        if (win && !win.classList.contains('wa-open')) {
          win.classList.add('wa-open');
        }
      }, config.autoOpenDelay * 1000);
    }
  }

  if (sendBtn && input) {
    const handleSend = () => {
      openWhatsApp(config.phoneNumber, input.value);
    };
    sendBtn.addEventListener('click', handleSend);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSend();
    });
  }

  if (startBtn) {
    startBtn.addEventListener('click', () => openWhatsApp(config.phoneNumber, config.prefilledMessage));
  }

  const quickBtns = container.querySelectorAll('.wa-quick-btn');
  for (let i = 0; i < quickBtns.length; i++) {
    quickBtns[i].addEventListener('click', (e) => {
      const msg = e.currentTarget.getAttribute('data-msg') || '';
      openWhatsApp(config.phoneNumber, msg);
    });
  }

  const agentItems = container.querySelectorAll('.wa-agent-item');
  for (let j = 0; j < agentItems.length; j++) {
    agentItems[j].addEventListener('click', (e) => {
      const phone = e.currentTarget.getAttribute('data-phone');
      openWhatsApp(phone, config.prefilledMessage);
    });
  }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
</script>`;
  };

  const code = generateCode();
  const snippetSize = formatSnippetSize(code);
  const activeGuide = INSTALL_GUIDES[platform];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyError(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-xs sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="widget-code-title"
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90vh]"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="widget-code-title"
              className="text-lg font-semibold text-slate-900 sm:text-xl"
            >
              Your Custom Widget Code
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {snippetSize} · Standalone ES5 script · Zero external dependencies
            </p>
          </div>
          <button
            type="button"
            aria-label="Close code dialog"
            onClick={onClose}
            className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Phone number safety check */}
          {(!phoneStatus.isValid || phoneStatus.isDemo) && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  size={18}
                  className="mt-0.5 flex-shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                <div>
                  <span className="font-semibold">
                    {phoneStatus.isDemo
                      ? 'Still using the sample phone number.'
                      : 'Phone number needs attention.'}
                  </span>{' '}
                  <span>{phoneStatus.message}</span>
                </div>
              </div>
              {onFixPhone && (
                <button
                  type="button"
                  onClick={onFixPhone}
                  className="rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 whitespace-nowrap"
                >
                  Update number
                </button>
              )}
            </div>
          )}

          {/* Platform-specific install steps */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Where are you installing this?
              </span>
              <div
                role="tablist"
                aria-label="Installation platform guides"
                className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1"
              >
                {(Object.keys(INSTALL_GUIDES) as InstallPlatform[]).map(
                  (key) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={platform === key}
                      onClick={() => setPlatform(key)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                        platform === key
                          ? 'bg-white font-semibold text-emerald-800 shadow-xs ring-1 ring-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {INSTALL_GUIDES[key].label}
                    </button>
                  ),
                )}
              </div>
            </div>

            <ol className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-700">
              {activeGuide.steps.map((step, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-mono font-semibold tabular-nums text-emerald-700">
                    {i + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Code block + Copy action */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">
                Embed snippet (replace previous snippets when updating)
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 whitespace-nowrap"
              >
                {copied ? (
                  <Check
                    size={15}
                    className="text-emerald-400"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy size={15} aria-hidden="true" />
                )}
                <span>{copied ? 'Copied!' : 'Copy Code'}</span>
              </button>
            </div>

            <pre className="max-h-[340px] overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              <code>{code}</code>
            </pre>

            <p className="min-h-5 text-xs" aria-live="polite">
              {copied && (
                <span className="font-medium text-emerald-700">
                  Code copied to your clipboard.
                </span>
              )}
              {copyError && (
                <span className="font-medium text-red-700">
                  Copy was blocked by your browser. Select the code and copy it
                  manually.
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
