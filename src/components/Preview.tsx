import React, { useState } from 'react';
import {
  ArrowLeft,
  Grid2x2,
  LayoutTemplate,
  Monitor,
  QrCode,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import { Agent, Config } from '../types';
import {
  buildWhatsAppUrl,
  getContrastingTextColor,
  isColorDark,
  isWithinWorkingHours,
  normalizePhoneDigits,
  resolveMessageTokens,
} from '../utils/widgetUtils';
import { WidgetAvatar } from './WidgetAvatar';

const SAMPLE_PAGE_CONTEXT = {
  pageTitle: 'Same-Day Bouquet Delivery',
  pageUrl: 'https://sunrise-florals.example/delivery',
};

const WA_SVG_PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z';

export function Preview({ config }: { config: Config }) {
  const [isOpen, setIsOpen] = useState(true);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [backdrop, setBackdrop] = useState<'site' | 'grid'>('site');
  const [statusOverride, setStatusOverride] = useState<
    'auto' | 'online' | 'offline'
  >('auto');
  const [message, setMessage] = useState(
    resolveMessageTokens(config.prefilledMessage || '', SAMPLE_PAGE_CONTEXT),
  );
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);
  const [lastPreviewNotice, setLastPreviewNotice] = useState<string | null>(
    null,
  );
  const [prevPrefilledMessage, setPrevPrefilledMessage] = useState(
    config.prefilledMessage,
  );

  if (config.prefilledMessage !== prevPrefilledMessage) {
    setPrevPrefilledMessage(config.prefilledMessage);
    setMessage(
      resolveMessageTokens(config.prefilledMessage || '', SAMPLE_PAGE_CONTEXT),
    );
  }

  const computedOnline = isWithinWorkingHours(config.workingHours);
  const isOnline =
    statusOverride === 'auto' ? computedOnline : statusOverride === 'online';

  const activeNumber = selectedAgent
    ? selectedAgent.phoneNumber
    : config.phoneNumber;
  const activeName = selectedAgent ? selectedAgent.name : config.name;
  const activeRole = selectedAgent ? selectedAgent.role : config.caption;
  const activeAvatar = selectedAgent
    ? selectedAgent.profilePicture
    : config.profilePicture;

  const isCompactMobileBubble =
    viewport === 'mobile' && config.mobileCompactBubble;
  const showBubbleLabel = Boolean(config.bubbleText) && !isCompactMobileBubble;

  const triggerWhatsAppPreview = (text: string) => {
    const resolved = resolveMessageTokens(text, SAMPLE_PAGE_CONTEXT);
    const digits = normalizePhoneDigits(activeNumber);
    setLastPreviewNotice(
      `Opens WhatsApp for +${digits || '—'} with: "${resolved || '(empty message)'}"`,
    );
  };

  const handleSend = () => {
    const textToSend = message.trim() || config.prefilledMessage || '';
    triggerWhatsAppPreview(textToSend);
  };

  const handleStartChat = () => {
    triggerWhatsAppPreview(config.prefilledMessage || '');
  };

  const getPositionStyles = (): React.CSSProperties => {
    if (config.position === 'embed_bubble') {
      return {
        position: 'relative',
        margin: '0 auto',
      };
    }

    const styles: React.CSSProperties = {
      position: 'absolute',
      bottom: `${config.verticalOffset}px`,
    };

    if (config.alignment === 'left') {
      styles.left = `${config.horizontalOffset}px`;
    } else if (config.alignment === 'right') {
      styles.right = `${config.horizontalOffset}px`;
    } else {
      styles.left = '50%';
      styles.transform = 'translateX(-50%)';
    }

    return styles;
  };

  const getWindowPositionStyles = (): React.CSSProperties => {
    if (config.position === 'embed_window') {
      return {
        position: 'relative',
        margin: '0 auto',
      };
    }

    const styles: React.CSSProperties = {
      position: 'absolute',
      bottom: `${config.verticalOffset + 72}px`,
    };

    if (viewport === 'mobile') {
      styles.left = '12px';
      styles.right = '12px';
      return styles;
    }

    if (config.alignment === 'left') {
      styles.left = `${config.horizontalOffset}px`;
    } else if (config.alignment === 'right') {
      styles.right = `${config.horizontalOffset}px`;
    } else {
      styles.left = '50%';
      styles.transform = 'translateX(-50%)';
    }

    return styles;
  };

  const isWindowVisible =
    config.position === 'embed_window' ||
    (isOpen && config.position !== 'embed_bubble');
  const isBubbleVisible =
    config.position === 'embed_bubble' || config.position === 'floating';

  const messageTextColor = getContrastingTextColor(
    config.colors.messageBackground,
  );
  const inputTextColor = getContrastingTextColor(config.colors.messageField);
  const isDarkInput = inputTextColor === '#f8fafc';
  const isDarkChat = isColorDark(config.colors.chatWallpaper);

  const directWaUrl = buildWhatsAppUrl(
    activeNumber,
    message.trim() || config.prefilledMessage || '',
    SAMPLE_PAGE_CONTEXT,
  );
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    `https://api.whatsapp.com/send/?phone=${normalizePhoneDigits(activeNumber)}`,
  )}`;

  const widgetLayer = (
    <div
      className={`relative h-full w-full ${
        config.position !== 'floating'
          ? 'flex items-center justify-center p-4'
          : ''
      }`}
    >
      {/* Mock small-business website backdrop */}
      {backdrop === 'site' && config.position === 'floating' && (
        <div
          aria-hidden="true"
          className="pointer-events-none flex h-full w-full flex-col overflow-hidden bg-white select-none"
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="h-5 w-5 flex-shrink-0 rounded bg-slate-900" />
              <span className="truncate text-sm font-semibold text-slate-800 whitespace-nowrap">
                {config.name || 'Your Business'}
              </span>
            </div>
            {viewport === 'desktop' && (
              <div className="hidden items-center gap-5 text-xs font-medium text-slate-400 md:flex">
                <span>Services</span>
                <span>Pricing</span>
                <span>Reviews</span>
                <span>Contact</span>
              </div>
            )}
          </div>

          <div
            className={`flex-1 px-6 ${viewport === 'mobile' ? 'py-6' : 'py-10'}`}
          >
            <div className="max-w-lg space-y-3">
              <div className="text-xs font-medium text-emerald-700">
                Sample website preview · {SAMPLE_PAGE_CONTEXT.pageTitle}
              </div>
              <div
                className={`${viewport === 'mobile' ? 'text-xl' : 'text-3xl'} font-semibold tracking-tight text-slate-900`}
              >
                Your customers can message you in one tap.
              </div>
              <p className="text-sm leading-relaxed text-slate-500">
                Preview how the chat bubble and window sit over real website
                content before copying your snippet.
              </p>
              <div className="flex gap-2.5 pt-2">
                <div className="h-9 w-28 rounded-lg bg-slate-900/90" />
                <div className="h-9 w-24 rounded-lg border border-slate-200 bg-slate-50" />
              </div>
            </div>

            {viewport === 'desktop' && (
              <div className="mt-10 grid max-w-2xl grid-cols-3 gap-4">
                {[1, 2, 3].map((card) => (
                  <div
                    key={card}
                    className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="h-20 rounded-lg bg-slate-200/70" />
                    <div className="h-3 w-2/3 rounded bg-slate-200" />
                    <div className="h-2.5 w-full rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Chat Window */}
      {isWindowVisible && (
        <div
          style={{
            ...getWindowPositionStyles(),
            width: viewport === 'mobile' ? 'auto' : '356px',
            maxWidth: 'calc(100% - 24px)',
            backgroundColor: '#fff',
            borderRadius: '14px',
            overflow: 'hidden',
            boxShadow: '0 16px 36px rgba(15, 23, 42, 0.18)',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: config.font,
            zIndex: 50,
          }}
        >
          {/* Header */}
          <div
            style={{
              backgroundColor: config.colors.headerBackground,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: '#fff',
            }}
          >
            <div className="flex min-w-0 items-center gap-3">
              {selectedAgent && (
                <button
                  type="button"
                  aria-label="Back to team list"
                  onClick={() => setSelectedAgent(null)}
                  className="rounded-full p-1 text-white/90 hover:bg-white/10"
                >
                  <ArrowLeft size={18} aria-hidden="true" />
                </button>
              )}
              <div className="relative flex-shrink-0">
                <WidgetAvatar
                  mode={
                    selectedAgent
                      ? selectedAgent.profilePicture
                        ? 'image'
                        : 'initials'
                      : config.avatarMode
                  }
                  icon={config.avatarIcon}
                  name={activeName}
                  imageUrl={activeAvatar}
                  accentColor={config.colors.bubbleBackground}
                />
                <div
                  className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white"
                  style={{
                    backgroundColor: isOnline
                      ? config.colors.userOnlineStatus
                      : '#94a3b8',
                  }}
                />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold leading-tight">
                  {activeName || 'Customer Support'}
                </div>
                <div className="truncate text-xs opacity-90">
                  {isOnline ? activeRole : 'Currently offline'}
                </div>
              </div>
            </div>

            <div className="flex flex-shrink-0 items-center gap-1">
              {config.showQrCode && (
                <button
                  type="button"
                  onClick={() => {
                    setQrFailed(false);
                    setShowQr(!showQr);
                  }}
                  aria-label="Toggle QR code"
                  className="rounded p-1.5 text-white/85 transition-colors hover:bg-white/10 hover:text-white"
                  title="Scan QR Code"
                >
                  <QrCode size={17} aria-hidden="true" />
                </button>
              )}
              {config.position !== 'embed_window' && (
                <button
                  type="button"
                  aria-label="Close chat preview"
                  onClick={() => setIsOpen(false)}
                  className="rounded p-1.5 text-white/85 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X size={17} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* QR Code Overlay */}
          {showQr ? (
            <div className="flex flex-col items-center justify-center space-y-3 bg-white p-6 text-center">
              <div className="text-sm font-semibold text-slate-900">
                Scan to Chat on Mobile
              </div>
              {!qrFailed ? (
                <img
                  src={qrUrl}
                  alt="WhatsApp QR Code"
                  referrerPolicy="no-referrer"
                  onError={() => setQrFailed(true)}
                  className="h-40 w-40 rounded-lg border border-slate-200 bg-white p-2"
                />
              ) : (
                <div className="flex h-40 w-40 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-600">
                  <QrCode size={32} className="mb-2 text-slate-400" />
                  QR preview loads on live sites
                </div>
              )}
              <p className="text-xs text-slate-500">
                Point your phone camera at the QR code to start chatting.
              </p>
              <div className="flex items-center gap-4 pt-1">
                <a
                  href={directWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-emerald-700 underline underline-offset-4"
                >
                  Open WhatsApp Web
                </a>
                <button
                  type="button"
                  onClick={() => setShowQr(false)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Back to chat
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Multi-Agent List */}
              {config.enableMultiAgent && !selectedAgent ? (
                <div className="flex min-h-[210px] flex-col gap-3 bg-slate-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">
                    Choose a team member to message
                  </div>
                  <div className="max-h-[240px] space-y-2 overflow-y-auto">
                    {config.agents.map((agent) => (
                      <button
                        key={agent.id}
                        type="button"
                        onClick={() => setSelectedAgent(agent)}
                        className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white p-2.5 text-left transition-colors hover:border-emerald-500"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative flex-shrink-0">
                            <div
                              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full text-xs font-semibold text-white"
                              style={{
                                backgroundColor: config.colors.headerBackground,
                              }}
                            >
                              <WidgetAvatar
                                mode={
                                  agent.profilePicture ? 'image' : 'initials'
                                }
                                icon={config.avatarIcon}
                                name={agent.name}
                                imageUrl={agent.profilePicture}
                                accentColor={config.colors.bubbleBackground}
                                size="sm"
                              />
                            </div>
                            <div
                              className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border border-white"
                              style={{
                                backgroundColor:
                                  agent.isOnline && isOnline
                                    ? config.colors.userOnlineStatus
                                    : '#94a3b8',
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-slate-900">
                              {agent.name}
                            </div>
                            <div className="truncate text-xs text-slate-500">
                              {agent.role}
                            </div>
                          </div>
                        </div>
                        <span className="flex-shrink-0 text-xs font-semibold text-emerald-700">
                          Chat →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {/* Chat Canvas */}
                  <div
                    style={{
                      backgroundColor: config.colors.chatWallpaper,
                      padding: '16px',
                      minHeight: '185px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '14px',
                    }}
                  >
                    {!isOnline ? (
                      <div
                        style={{
                          backgroundColor: '#fef2f2',
                          color: '#991b1b',
                          border: '1px solid #fecaca',
                          padding: '12px 14px',
                          borderRadius: '10px',
                          fontSize: '13px',
                          lineHeight: '1.45',
                        }}
                      >
                        {config.workingHours.offlineMessage}
                      </div>
                    ) : (
                      <div
                        style={{
                          backgroundColor: config.colors.messageBackground,
                          color: messageTextColor,
                          padding: '12px 14px',
                          borderRadius: '2px 12px 12px 12px',
                          maxWidth: '88%',
                          alignSelf: 'flex-start',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                          fontSize: '14px',
                          lineHeight: '1.45',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {config.welcomeMessage}
                      </div>
                    )}

                    {/* Clickable Quick-Reply Starter Prompts */}
                    {isOnline && config.quickReplies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {config.quickReplies
                          .filter((q) => q.trim().length > 0)
                          .map((prompt, idx) => (
                            <button
                              key={`${prompt}-${idx}`}
                              type="button"
                              onClick={() => {
                                setMessage(prompt);
                                triggerWhatsAppPreview(prompt);
                              }}
                              style={{
                                backgroundColor:
                                  config.colors.messageBackground,
                                color: messageTextColor,
                                borderColor: `${config.colors.sendMessageButton}55`,
                              }}
                              className="rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium shadow-xs transition-transform hover:-translate-y-0.5"
                            >
                              {prompt}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>

                  {/* Input or Direct Start CTA */}
                  <div
                    className="p-3"
                    style={{
                      backgroundColor: isDarkChat ? '#0f172a' : '#ffffff',
                      borderTop: isDarkChat
                        ? '1px solid #334155'
                        : '1px solid #f1f5f9',
                    }}
                  >
                    {config.startChatMethod === 'message' ? (
                      <div
                        style={{
                          backgroundColor: config.colors.messageField,
                          borderRadius: '24px',
                          display: 'flex',
                          alignItems: 'center',
                          padding: '8px 14px',
                          gap: '10px',
                        }}
                      >
                        <input
                          type="text"
                          aria-label="Preview chat message"
                          placeholder="Type a message..."
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                          className={`flex-1 border-none bg-transparent text-sm focus:outline-none ${
                            isDarkInput
                              ? 'placeholder:text-slate-300'
                              : 'placeholder:text-slate-500'
                          }`}
                          style={{ color: inputTextColor }}
                        />
                        <button
                          type="button"
                          aria-label="Send message in preview"
                          onClick={handleSend}
                          style={{ color: config.colors.sendMessageButton }}
                          className="p-1 transition-opacity hover:opacity-80"
                        >
                          <Send size={18} aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStartChat}
                        style={{
                          backgroundColor: config.colors.sendMessageButton,
                          color: '#fff',
                          width: '100%',
                          padding: '11px 16px',
                          borderRadius: '24px',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                        }}
                        className="text-sm transition-opacity hover:opacity-90"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          width="18"
                          height="18"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d={WA_SVG_PATH} />
                        </svg>
                        <span>Start Chat with {activeName}</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* Launcher Bubble */}
      {isBubbleVisible && (
        <button
          type="button"
          aria-label={isOpen ? 'Minimize chat window' : 'Open WhatsApp chat'}
          onClick={() => {
            if (config.position === 'embed_bubble') {
              handleStartChat();
            } else {
              setIsOpen(!isOpen);
            }
          }}
          style={{
            ...getPositionStyles(),
            backgroundColor: config.colors.bubbleBackground,
            color: config.colors.bubbleIcon,
            borderRadius: showBubbleLabel ? '999px' : '50%',
            padding: showBubbleLabel ? '12px 20px' : '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 6px 18px rgba(15, 23, 42, 0.2)',
            border: 'none',
            cursor: 'pointer',
            zIndex: 40,
            animation: config.animationEnabled
              ? 'wa-preview-bounce 2s infinite'
              : 'none',
          }}
          className="transition-transform hover:scale-105"
        >
          <div className="relative">
            <svg
              viewBox="0 0 24 24"
              width="26"
              height="26"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d={WA_SVG_PATH} />
            </svg>
            {config.badgeText && (
              <div
                className="absolute -top-2 -right-2 min-w-[18px] rounded-full border-2 border-white px-1 py-0.5 text-center text-[10px] font-bold leading-none text-white"
                style={{
                  backgroundColor: config.colors.bubbleNotificationBadge,
                }}
              >
                {config.badgeText}
              </div>
            )}
          </div>
          {showBubbleLabel && (
            <span className="text-sm font-semibold whitespace-nowrap">
              {config.bubbleText}
            </span>
          )}
        </button>
      )}
    </div>
  );

  return (
    <div className="flex h-full w-full flex-col">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-xs">
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Preview viewport"
            className="hidden items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 lg:flex"
          >
            <button
              type="button"
              aria-pressed={viewport === 'desktop'}
              onClick={() => setViewport('desktop')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewport === 'desktop'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor size={14} aria-hidden="true" />
              Desktop
            </button>
            <button
              type="button"
              aria-pressed={viewport === 'mobile'}
              onClick={() => setViewport('mobile')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewport === 'mobile'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone size={14} aria-hidden="true" />
              Mobile
            </button>
          </div>

          <div
            role="group"
            aria-label="Preview backdrop"
            className="hidden items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 sm:flex"
          >
            <button
              type="button"
              aria-pressed={backdrop === 'site'}
              onClick={() => setBackdrop('site')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                backdrop === 'site'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutTemplate size={14} aria-hidden="true" />
              Sample Site
            </button>
            <button
              type="button"
              aria-pressed={backdrop === 'grid'}
              onClick={() => setBackdrop('grid')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                backdrop === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid2x2 size={14} aria-hidden="true" />
              Clean Grid
            </button>
          </div>
        </div>

        {/* Online / Offline state simulator */}
        <div
          role="group"
          aria-label="Preview hours state"
          className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
        >
          {(
            [
              { value: 'online', label: 'Online' },
              { value: 'offline', label: 'Offline' },
            ] as const
          ).map((mode) => {
            const active =
              (mode.value === 'online' && isOnline) ||
              (mode.value === 'offline' && !isOnline);
            return (
              <button
                key={mode.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusOverride(mode.value)}
                className={`h-8 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-6">
        {viewport === 'desktop' ? (
          <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-200 bg-transparent shadow-xs">
            {widgetLayer}
          </div>
        ) : (
          <div className="relative flex h-full max-h-[680px] w-[390px] max-w-full flex-col overflow-hidden rounded-[28px] border-[6px] border-slate-900 bg-white shadow-xl">
            <div className="flex items-center justify-center border-b border-slate-200 bg-slate-50 py-2">
              <div className="h-1.5 w-16 rounded-full bg-slate-300" />
            </div>
            <div className="relative flex-1 overflow-hidden">{widgetLayer}</div>
          </div>
        )}

        {/* Lightweight toast feedback when testing chat inside preview */}
        {lastPreviewNotice && (
          <div
            role="status"
            className="absolute top-6 left-1/2 z-50 flex max-w-md -translate-x-1/2 items-center gap-3 rounded-lg border border-slate-200 bg-slate-900 px-3.5 py-2 text-xs text-white shadow-lg"
          >
            <span className="truncate">{lastPreviewNotice}</span>
            <a
              href={directWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0 font-semibold text-emerald-400 underline underline-offset-2"
            >
              Open
            </a>
            <button
              type="button"
              aria-label="Dismiss preview notice"
              onClick={() => setLastPreviewNotice(null)}
              className="text-slate-400 hover:text-white"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes wa-preview-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>
    </div>
  );
}
