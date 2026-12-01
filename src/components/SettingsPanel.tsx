import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Headset,
  Image as ImageIcon,
  MessageCircle,
  MessageSquare,
  Palette,
  Plus,
  Sparkles,
  Store,
  Trash2,
  Type,
  Upload,
  Users,
} from 'lucide-react';
import { COMMON_TIMEZONES, COUNTRY_CODES, PRESETS } from '../constants';
import { Agent, AvatarIconKey, AvatarMode, Config, PresetKey } from '../types';
import {
  buildWhatsAppUrl,
  compressImageFileToDataUrl,
  getBrowserTimezone,
  validatePhoneNumber,
} from '../utils/widgetUtils';

export type SettingsTab = 'quick' | 'content' | 'agents' | 'schedule' | 'style';

type Props = {
  config: Config;
  setConfig: React.Dispatch<React.SetStateAction<Config>>;
  activeTab: SettingsTab;
  setActiveTab: (tab: SettingsTab) => void;
  phoneInputRef?: React.RefObject<HTMLInputElement | null>;
};

const AVATAR_ICONS: {
  key: AvatarIconKey;
  label: string;
  icon: React.ReactNode;
}[] = [
  { key: 'headset', label: 'Support', icon: <Headset size={16} /> },
  { key: 'store', label: 'Shop', icon: <Store size={16} /> },
  { key: 'calendar', label: 'Booking', icon: <Calendar size={16} /> },
  { key: 'briefcase', label: 'Sales', icon: <Briefcase size={16} /> },
  { key: 'chat', label: 'Chat', icon: <MessageCircle size={16} /> },
];

const DAYS = [
  { short: 'S', label: 'Sunday' },
  { short: 'M', label: 'Monday' },
  { short: 'T', label: 'Tuesday' },
  { short: 'W', label: 'Wednesday' },
  { short: 'T', label: 'Thursday' },
  { short: 'F', label: 'Friday' },
  { short: 'S', label: 'Saturday' },
];

export function SettingsPanel({
  config,
  setConfig,
  activeTab,
  setActiveTab,
  phoneInputRef,
}: Props) {
  const [newQuickReply, setNewQuickReply] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

  const phoneStatus = validatePhoneNumber(config.phoneNumber);
  const browserTimezone = getBrowserTimezone();
  const timezoneOptions = COMMON_TIMEZONES.some(
    (tz) => tz.value === browserTimezone,
  )
    ? COMMON_TIMEZONES
    : [
        { value: browserTimezone, label: `Local (${browserTimezone})` },
        ...COMMON_TIMEZONES,
      ];

  const updateConfig = <K extends keyof Config>(key: K, value: Config[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (presetKey: PresetKey) => {
    const presetData = PRESETS[presetKey];
    if (presetData) {
      const builtInNames = new Set([
        'Customer Support',
        ...Object.values(PRESETS)
          .map((p) => p.name)
          .filter((n): n is string => Boolean(n)),
      ]);
      setConfig((prev) => ({
        ...prev,
        ...presetData,
        name:
          prev.name.trim() && !builtInNames.has(prev.name.trim())
            ? prev.name
            : presetData.name || prev.name,
        colors: {
          ...prev.colors,
          ...(presetData.colors || {}),
        },
        preset: presetKey,
      }));
    }
  };

  const updateColor = (key: keyof Config['colors'], value: string) => {
    setConfig((prev) => ({
      ...prev,
      preset: 'custom',
      colors: { ...prev.colors, [key]: value },
    }));
  };

  const handleCountryCodeSelect = (dialCode: string) => {
    if (!dialCode) return;
    const stripped = config.phoneNumber.trim();
    const withoutLeadingCode = stripped.replace(/^\+\d{1,3}[\s-]*/, '');
    updateConfig(
      'phoneNumber',
      withoutLeadingCode ? `${dialCode}${withoutLeadingCode}` : dialCode,
    );
  };

  const insertMessageToken = (token: string) => {
    const current = config.prefilledMessage || '';
    const separator = current.length > 0 && !current.endsWith(' ') ? ' ' : '';
    updateConfig('prefilledMessage', `${current}${separator}${token}`);
  };

  const handleAvatarUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setUploadError(null);
      const dataUrl = await compressImageFileToDataUrl(file, 96);
      setConfig((prev) => ({
        ...prev,
        avatarMode: 'image',
        profilePicture: dataUrl,
      }));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not process image.',
      );
    } finally {
      event.target.value = '';
    }
  };

  const handleAgentAvatarUpload = async (
    agentId: string,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 88);
      updateAgent(agentId, 'profilePicture', dataUrl);
    } catch {
      // Ignore invalid image files
    } finally {
      event.target.value = '';
    }
  };

  const addQuickReply = () => {
    const trimmed = newQuickReply.trim();
    if (!trimmed || config.quickReplies.length >= 4) return;
    updateConfig('quickReplies', [...config.quickReplies, trimmed]);
    setNewQuickReply('');
  };

  const updateQuickReply = (index: number, value: string) => {
    const next = config.quickReplies.map((item, i) =>
      i === index ? value : item,
    );
    updateConfig('quickReplies', next);
  };

  const removeQuickReply = (index: number) => {
    updateConfig(
      'quickReplies',
      config.quickReplies.filter((_, i) => i !== index),
    );
  };

  const addAgent = () => {
    const newAgent: Agent = {
      id: Date.now().toString(),
      name: 'New Team Member',
      role: 'Customer Support',
      phoneNumber: config.phoneNumber || '',
      profilePicture: '',
      isOnline: true,
    };
    setConfig((prev) => ({
      ...prev,
      agents: [...prev.agents, newAgent],
    }));
  };

  const updateAgent = (
    id: string,
    field: keyof Agent,
    value: string | boolean,
  ) => {
    setConfig((prev) => ({
      ...prev,
      agents: prev.agents.map((agent) =>
        agent.id === id ? { ...agent, [field]: value } : agent,
      ),
    }));
  };

  const removeAgent = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      agents: prev.agents.filter((a) => a.id !== id),
    }));
  };

  const toggleDay = (dayIndex: number) => {
    const currentDays = config.workingHours.days;
    const updated = currentDays.includes(dayIndex)
      ? currentDays.filter((d) => d !== dayIndex)
      : [...currentDays, dayIndex].sort();
    updateConfig('workingHours', { ...config.workingHours, days: updated });
  };

  const testWhatsAppHref = buildWhatsAppUrl(
    config.phoneNumber,
    config.prefilledMessage || 'Hi! Testing my new WhatsApp widget.',
    {
      pageTitle: config.name || 'My Website',
      pageUrl: 'https://yourbusiness.com',
    },
  );

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Compact, scannable horizontal tab bar */}
      <div
        role="tablist"
        aria-label="Widget customization sections"
        className="grid grid-cols-5 gap-1 border-b border-slate-200 bg-slate-50 px-2.5 py-2"
      >
        <TabButton
          id="tab-quick"
          icon={<Sparkles size={14} />}
          label="Setup"
          isActive={activeTab === 'quick'}
          onClick={() => setActiveTab('quick')}
        />
        <TabButton
          id="tab-content"
          icon={<MessageSquare size={14} />}
          label="Messages"
          isActive={activeTab === 'content'}
          onClick={() => setActiveTab('content')}
        />
        <TabButton
          id="tab-agents"
          icon={<Users size={14} />}
          label="Team"
          isActive={activeTab === 'agents'}
          onClick={() => setActiveTab('agents')}
        />
        <TabButton
          id="tab-schedule"
          icon={<Clock size={14} />}
          label="Hours"
          isActive={activeTab === 'schedule'}
          onClick={() => setActiveTab('schedule')}
        />
        <TabButton
          id="tab-style"
          icon={<Palette size={14} />}
          label="Style"
          isActive={activeTab === 'style'}
          onClick={() => setActiveTab('style')}
        />
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto px-5 py-5">
        {activeTab === 'quick' && (
          <div className="space-y-6">
            {/* Step 1: Phone Number */}
            <section className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  1. Your WhatsApp Number
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Include your country code so visitors reach you directly.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[138px_1fr]">
                <div>
                  <label htmlFor="wa-country-code" className="sr-only">
                    Country code helper
                  </label>
                  <select
                    id="wa-country-code"
                    defaultValue=""
                    onChange={(e) => {
                      handleCountryCodeSelect(e.target.value);
                      e.target.value = '';
                    }}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  >
                    <option value="">Country code…</option>
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="wa-phone-input" className="sr-only">
                    WhatsApp Phone Number
                  </label>
                  <input
                    ref={phoneInputRef}
                    id="wa-phone-input"
                    type="tel"
                    value={config.phoneNumber}
                    onChange={(e) =>
                      updateConfig('phoneNumber', e.target.value)
                    }
                    placeholder="+1 415 555 0199"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>

              {/* Validation & One-Click Test */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                {!phoneStatus.isValid ? (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-red-700">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{phoneStatus.message}</span>
                  </p>
                ) : phoneStatus.isDemo ? (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
                    <AlertTriangle size={14} aria-hidden="true" />
                    <span>Sample number active — replace with yours</span>
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>Valid WhatsApp number</span>
                  </p>
                )}

                {phoneStatus.isValid && (
                  <a
                    href={testWhatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 underline-offset-4 hover:text-emerald-900 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  >
                    <span>Test in WhatsApp</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                )}
              </div>
            </section>

            <hr className="border-slate-200" />

            {/* Step 2: Business Identity & Avatar */}
            <section className="space-y-3.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  2. Business Name &amp; Avatar
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Shown at the top of the chat window.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label
                    htmlFor="wa-business-name"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Business or team name
                  </label>
                  <input
                    id="wa-business-name"
                    type="text"
                    value={config.name}
                    onChange={(e) => updateConfig('name', e.target.value)}
                    placeholder="e.g. Sunrise Bakery"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wa-status-caption"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Reply time note
                  </label>
                  <input
                    id="wa-status-caption"
                    type="text"
                    value={config.caption}
                    onChange={(e) => updateConfig('caption', e.target.value)}
                    placeholder="Typically replies in minutes"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-slate-700">
                    Avatar style
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                    {(
                      [
                        {
                          mode: 'initials',
                          label: 'Initials',
                          icon: <Type size={14} />,
                        },
                        {
                          mode: 'icon',
                          label: 'Icon',
                          icon: <Store size={14} />,
                        },
                        {
                          mode: 'image',
                          label: 'Photo',
                          icon: <ImageIcon size={14} />,
                        },
                      ] as {
                        mode: AvatarMode;
                        label: string;
                        icon: React.ReactNode;
                      }[]
                    ).map((opt) => (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() => updateConfig('avatarMode', opt.mode)}
                        className={`flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          config.avatarMode === opt.mode
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.icon}
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>

                  {config.avatarMode === 'icon' && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {AVATAR_ICONS.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => updateConfig('avatarIcon', item.key)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            config.avatarIcon === item.key
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {config.avatarMode === 'image' && (
                    <div className="mt-2.5 space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          ref={avatarFileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => avatarFileInputRef.current?.click()}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                        >
                          <Upload size={14} aria-hidden="true" />
                          Upload logo or photo
                        </button>
                        {config.profilePicture && (
                          <button
                            type="button"
                            onClick={() => updateConfig('profilePicture', '')}
                            className="text-xs font-medium text-slate-500 hover:text-red-600"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Auto-resized to a tiny embeddable thumbnail — no image
                        hosting needed. Or paste an image URL below:
                      </p>
                      <input
                        type="url"
                        aria-label="Profile Picture URL"
                        value={
                          config.profilePicture.startsWith('data:')
                            ? ''
                            : config.profilePicture
                        }
                        onChange={(e) =>
                          updateConfig('profilePicture', e.target.value)
                        }
                        placeholder="https://yourbusiness.com/logo.png"
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                      />
                      {uploadError && (
                        <p className="text-xs text-red-600">{uploadError}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>

            <hr className="border-slate-200" />

            {/* Step 3: Greeting & Page-Context Pre-filled Message */}
            <section className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  3. Greeting &amp; Starter Message
                </h2>
              </div>

              <div>
                <label
                  htmlFor="wa-welcome-msg"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Welcome message inside widget
                </label>
                <textarea
                  id="wa-welcome-msg"
                  value={config.welcomeMessage}
                  onChange={(e) =>
                    updateConfig('welcomeMessage', e.target.value)
                  }
                  rows={2}
                  className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="wa-prefilled-msg"
                    className="text-xs font-medium text-slate-700"
                  >
                    Pre-filled WhatsApp message
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => insertMessageToken('{{page_title}}')}
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 whitespace-nowrap"
                    >
                      + Page title
                    </button>
                    <button
                      type="button"
                      onClick={() => insertMessageToken('{{page_url}}')}
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 whitespace-nowrap"
                    >
                      + Page URL
                    </button>
                  </div>
                </div>
                <input
                  id="wa-prefilled-msg"
                  type="text"
                  value={config.prefilledMessage}
                  onChange={(e) =>
                    updateConfig('prefilledMessage', e.target.value)
                  }
                  placeholder="Hi! I have a question about {{page_title}}"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Tokens automatically insert the page your visitor is viewing
                  so you know what they are asking about.
                </p>
              </div>
            </section>

            <hr className="border-slate-200" />

            {/* Step 4: Ready-made Templates */}
            <section className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  4. Ready-made Templates
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Pick a look and starter copy that fits your business.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {(
                  [
                    'support',
                    'sales',
                    'booking',
                    'minimal',
                    'dark',
                  ] as PresetKey[]
                ).map((key) => {
                  const preset = PRESETS[key];
                  const isSelected = config.preset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => applyPreset(key)}
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 pr-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <span className="truncate">{preset.name}</span>
                          {isSelected && (
                            <span className="text-xs font-medium text-emerald-700">
                              · Active
                            </span>
                          )}
                        </div>
                        <div className="truncate text-xs text-slate-500">
                          {preset.caption}
                        </div>
                      </div>
                      <div className="flex flex-shrink-0 items-center gap-1">
                        <span
                          className="h-4 w-4 rounded-full border border-black/10"
                          style={{
                            backgroundColor: preset.colors?.headerBackground,
                          }}
                        />
                        <span
                          className="h-4 w-4 rounded-full border border-black/10"
                          style={{
                            backgroundColor: preset.colors?.bubbleBackground,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'content' && (
          <div className="space-y-6">
            {/* Quick-reply starter prompts */}
            <section className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Quick-Reply Prompts
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Clickable buttons inside the chat window so visitors can start
                  a conversation in one tap (up to 4).
                </p>
              </div>

              <div className="space-y-2">
                {config.quickReplies.map((prompt, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Quick reply ${index + 1}`}
                      value={prompt}
                      onChange={(e) => updateQuickReply(index, e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={`Remove quick reply ${prompt || index + 1}`}
                      onClick={() => removeQuickReply(index)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                ))}

                {config.quickReplies.length < 4 && (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      aria-label="New quick reply prompt"
                      value={newQuickReply}
                      onChange={(e) => setNewQuickReply(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addQuickReply();
                        }
                      }}
                      placeholder="e.g. Request a free estimate"
                      className="h-9 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addQuickReply}
                      disabled={!newQuickReply.trim()}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                    >
                      <Plus size={14} aria-hidden="true" />
                      Add
                    </button>
                  </div>
                )}
              </div>
            </section>

            <hr className="border-slate-200" />

            {/* Floating Bubble Label */}
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Launcher Button
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_110px]">
                <div>
                  <label
                    htmlFor="wa-bubble-label"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Button label (optional)
                  </label>
                  <input
                    id="wa-bubble-label"
                    type="text"
                    value={config.bubbleText}
                    onChange={(e) => updateConfig('bubbleText', e.target.value)}
                    placeholder="Chat with us"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="wa-badge-text"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Badge text
                  </label>
                  <input
                    id="wa-badge-text"
                    type="text"
                    value={config.badgeText}
                    onChange={(e) => updateConfig('badgeText', e.target.value)}
                    placeholder="1"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>
            </section>

            <hr className="border-slate-200" />

            {/* Start Chat Action */}
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Start Chat Action
              </h2>
              <div className="space-y-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50">
                  <input
                    type="radio"
                    name="startChatMethod"
                    value="message"
                    checked={config.startChatMethod === 'message'}
                    onChange={() => updateConfig('startChatMethod', 'message')}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      Interactive Input Box
                    </div>
                    <div className="text-xs text-slate-500">
                      Visitors can type or edit their message before opening
                      WhatsApp.
                    </div>
                  </div>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50">
                  <input
                    type="radio"
                    name="startChatMethod"
                    value="button"
                    checked={config.startChatMethod === 'button'}
                    onChange={() => updateConfig('startChatMethod', 'button')}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      Direct Start Button
                    </div>
                    <div className="text-xs text-slate-500">
                      Single click launches WhatsApp right away with your
                      pre-filled message.
                    </div>
                  </div>
                </label>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'agents' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Enable Multi-Agent List
                </div>
                <div className="text-xs text-slate-500">
                  Let visitors choose which department or team member to
                  message.
                </div>
              </div>
              <ToggleSwitch
                label="Enable Multi-Agent List"
                checked={config.enableMultiAgent}
                onChange={(val) => updateConfig('enableMultiAgent', val)}
              />
            </div>

            {config.enableMultiAgent && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 tabular-nums">
                    Team Members ({config.agents.length})
                  </span>
                  <button
                    type="button"
                    onClick={addAgent}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
                  >
                    <Plus size={14} aria-hidden="true" />
                    Add Agent
                  </button>
                </div>

                {config.agents.map((agent) => (
                  <div
                    key={agent.id}
                    className="space-y-3 rounded-lg border border-slate-200 bg-white p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800">
                        {agent.name || 'Unnamed Agent'}
                      </span>
                      <div className="flex items-center gap-3">
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600">
                          <input
                            type="checkbox"
                            checked={agent.isOnline}
                            onChange={(e) =>
                              updateAgent(
                                agent.id,
                                'isOnline',
                                e.target.checked,
                              )
                            }
                            className="accent-emerald-600"
                          />
                          Online
                        </label>
                        <button
                          type="button"
                          onClick={() => removeAgent(agent.id)}
                          aria-label={`Remove ${agent.name}`}
                          className="rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Name
                        </label>
                        <input
                          type="text"
                          value={agent.name}
                          onChange={(e) =>
                            updateAgent(agent.id, 'name', e.target.value)
                          }
                          className="h-9 w-full rounded-md border border-slate-300 px-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Role / Department
                        </label>
                        <input
                          type="text"
                          value={agent.role}
                          onChange={(e) =>
                            updateAgent(agent.id, 'role', e.target.value)
                          }
                          className="h-9 w-full rounded-md border border-slate-300 px-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        WhatsApp Number
                      </label>
                      <input
                        type="tel"
                        value={agent.phoneNumber}
                        onChange={(e) =>
                          updateAgent(agent.id, 'phoneNumber', e.target.value)
                        }
                        className="h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                        <Upload size={13} aria-hidden="true" />
                        <span>
                          {agent.profilePicture
                            ? 'Change photo'
                            : 'Upload photo (optional)'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => handleAgentAvatarUpload(agent.id, e)}
                          className="hidden"
                        />
                      </label>
                      {agent.profilePicture && (
                        <button
                          type="button"
                          onClick={() =>
                            updateAgent(agent.id, 'profilePicture', '')
                          }
                          className="text-xs text-slate-500 hover:text-red-600"
                        >
                          Use initials
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'schedule' && (
          <div className="space-y-6">
            {/* Business Hours */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Business Operating Hours
                  </div>
                  <div className="text-xs text-slate-500">
                    Show an offline note outside your business hours.
                  </div>
                </div>
                <ToggleSwitch
                  label="Enable Business Operating Hours"
                  checked={config.workingHours.enabled}
                  onChange={(val) =>
                    updateConfig('workingHours', {
                      ...config.workingHours,
                      enabled: val,
                    })
                  }
                />
              </div>

              {config.workingHours.enabled && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="wa-timezone"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Business timezone
                    </label>
                    <select
                      id="wa-timezone"
                      value={config.workingHours.timezone}
                      onChange={(e) =>
                        updateConfig('workingHours', {
                          ...config.workingHours,
                          timezone: e.target.value,
                        })
                      }
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    >
                      {timezoneOptions.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Evaluated in your business timezone even when customers
                      browse from another region.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="wa-start-time"
                        className="mb-1 block text-xs font-medium text-slate-700"
                      >
                        Opens at
                      </label>
                      <input
                        id="wa-start-time"
                        type="time"
                        value={config.workingHours.startTime}
                        onChange={(e) =>
                          updateConfig('workingHours', {
                            ...config.workingHours,
                            startTime: e.target.value,
                          })
                        }
                        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="wa-end-time"
                        className="mb-1 block text-xs font-medium text-slate-700"
                      >
                        Closes at
                      </label>
                      <input
                        id="wa-end-time"
                        type="time"
                        value={config.workingHours.endTime}
                        onChange={(e) =>
                          updateConfig('workingHours', {
                            ...config.workingHours,
                            endTime: e.target.value,
                          })
                        }
                        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-slate-700">
                      Open days
                    </span>
                    <div className="grid grid-cols-7 gap-1">
                      {DAYS.map((day, idx) => {
                        const isActive = config.workingHours.days.includes(idx);
                        return (
                          <button
                            key={day.label}
                            type="button"
                            aria-label={day.label}
                            aria-pressed={isActive}
                            onClick={() => toggleDay(idx)}
                            className={`h-9 rounded-md border text-xs font-semibold transition-colors ${
                              isActive
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            {day.short}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="wa-offline-msg"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Offline message
                    </label>
                    <textarea
                      id="wa-offline-msg"
                      value={config.workingHours.offlineMessage}
                      onChange={(e) =>
                        updateConfig('workingHours', {
                          ...config.workingHours,
                          offlineMessage: e.target.value,
                        })
                      }
                      rows={2}
                      className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </section>

            <hr className="border-slate-200" />

            {/* Auto-open Trigger */}
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="wa-auto-open"
                  className="text-sm font-semibold text-slate-900"
                >
                  Auto-Open Chat Window
                </label>
                <span className="font-mono text-xs font-semibold tabular-nums text-emerald-700">
                  {config.autoOpenDelay === 0
                    ? 'Off'
                    : `${config.autoOpenDelay}s`}
                </span>
              </div>
              <input
                id="wa-auto-open"
                type="range"
                min="0"
                max="30"
                value={config.autoOpenDelay}
                onChange={(e) =>
                  updateConfig('autoOpenDelay', parseInt(e.target.value, 10))
                }
                className="w-full accent-emerald-600"
              />
              <p className="text-xs text-slate-500">
                Opens the chat window automatically after a visitor spends the
                selected seconds on a page.
              </p>

              {config.autoOpenDelay > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Remember if visitor closes it
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Prevents auto-opening again during the same browser
                      session.
                    </div>
                  </div>
                  <ToggleSwitch
                    label="Remember auto-open dismissal"
                    checked={config.rememberAutoOpenDismiss}
                    onChange={(val) =>
                      updateConfig('rememberAutoOpenDismiss', val)
                    }
                  />
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'style' && (
          <div className="space-y-6">
            {/* Placement */}
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Placement &amp; Layout
              </h2>
              <div className="space-y-2">
                {(
                  [
                    {
                      value: 'floating',
                      title: 'Floating Corner Bubble',
                      desc: 'Stays visible in the corner as visitors scroll.',
                    },
                    {
                      value: 'embed_bubble',
                      title: 'Inline Button',
                      desc: 'Places a WhatsApp button right where you paste the code.',
                    },
                    {
                      value: 'embed_window',
                      title: 'Inline Chat Card',
                      desc: 'Embeds an always-open chat card on a Contact page.',
                    },
                  ] as const
                ).map((mode) => (
                  <label
                    key={mode.value}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50"
                  >
                    <input
                      type="radio"
                      name="position"
                      value={mode.value}
                      checked={config.position === mode.value}
                      onChange={() => updateConfig('position', mode.value)}
                      className="mt-0.5 accent-emerald-600"
                    />
                    <div>
                      <div className="text-sm font-medium text-slate-900">
                        {mode.title}
                      </div>
                      <div className="text-xs text-slate-500">{mode.desc}</div>
                    </div>
                  </label>
                ))}
              </div>

              {config.position === 'floating' && (
                <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-slate-700">
                      Corner alignment
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-md bg-slate-200/70 p-1">
                      {(['left', 'center', 'right'] as const).map((align) => (
                        <button
                          key={align}
                          type="button"
                          onClick={() => updateConfig('alignment', align)}
                          className={`rounded py-1.5 text-xs font-semibold capitalize transition-colors ${
                            config.alignment === align
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {align}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="mb-1 flex justify-between text-xs">
                        <label
                          htmlFor="wa-offset-y"
                          className="font-medium text-slate-700"
                        >
                          Bottom gap
                        </label>
                        <span className="font-mono tabular-nums text-emerald-700">
                          {config.verticalOffset}px
                        </span>
                      </div>
                      <input
                        id="wa-offset-y"
                        type="range"
                        min="0"
                        max="100"
                        value={config.verticalOffset}
                        onChange={(e) =>
                          updateConfig(
                            'verticalOffset',
                            parseInt(e.target.value, 10),
                          )
                        }
                        className="w-full accent-emerald-600"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-xs">
                        <label
                          htmlFor="wa-offset-x"
                          className="font-medium text-slate-700"
                        >
                          Side gap
                        </label>
                        <span className="font-mono tabular-nums text-emerald-700">
                          {config.horizontalOffset}px
                        </span>
                      </div>
                      <input
                        id="wa-offset-x"
                        type="range"
                        min="0"
                        max="100"
                        value={config.horizontalOffset}
                        onChange={(e) =>
                          updateConfig(
                            'horizontalOffset',
                            parseInt(e.target.value, 10),
                          )
                        }
                        className="w-full accent-emerald-600"
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>

            <hr className="border-slate-200" />

            {/* Experience Toggles */}
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Behavior &amp; Mobile Polish
              </h2>

              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center justify-between gap-3 p-3.5">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Compact bubble on phones
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Hides text label on narrow screens so it won&apos;t cover
                      checkout or menu buttons.
                    </div>
                  </div>
                  <ToggleSwitch
                    label="Compact bubble on phones"
                    checked={config.mobileCompactBubble}
                    onChange={(val) => updateConfig('mobileCompactBubble', val)}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 p-3.5">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Show QR Code on desktop
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Adds a QR scan button in the header for desktop visitors.
                    </div>
                  </div>
                  <ToggleSwitch
                    label="Show QR Code on desktop"
                    checked={config.showQrCode}
                    onChange={(val) => updateConfig('showQrCode', val)}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 p-3.5">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Subtle bounce animation
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Gently draws attention to the floating chat bubble.
                    </div>
                  </div>
                  <ToggleSwitch
                    label="Subtle bounce animation"
                    checked={config.animationEnabled}
                    onChange={(val) => updateConfig('animationEnabled', val)}
                  />
                </div>
              </div>
            </section>

            <hr className="border-slate-200" />

            {/* Typography & Colors */}
            <section className="space-y-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Typography &amp; Colors
              </h2>

              <div>
                <label
                  htmlFor="wa-font-select"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Widget font
                </label>
                <select
                  id="wa-font-select"
                  value={config.font}
                  onChange={(e) => updateConfig('font', e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                >
                  <option value="inherit">Match my website font</option>
                  <option value="system-ui, -apple-system, sans-serif">
                    System Sans
                  </option>
                  <option value="'Plus Jakarta Sans', sans-serif">
                    Plus Jakarta Sans
                  </option>
                  <option value="'DM Sans', sans-serif">DM Sans</option>
                  <option value="Arial, sans-serif">Arial</option>
                  <option value="Georgia, serif">Georgia Serif</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <ColorPickerTile
                  label="Bubble"
                  value={config.colors.bubbleBackground}
                  onChange={(v) => updateColor('bubbleBackground', v)}
                />
                <ColorPickerTile
                  label="Bubble Icon"
                  value={config.colors.bubbleIcon}
                  onChange={(v) => updateColor('bubbleIcon', v)}
                />
                <ColorPickerTile
                  label="Header"
                  value={config.colors.headerBackground}
                  onChange={(v) => updateColor('headerBackground', v)}
                />
                <ColorPickerTile
                  label="Send Accent"
                  value={config.colors.sendMessageButton}
                  onChange={(v) => updateColor('sendMessageButton', v)}
                />
                <ColorPickerTile
                  label="Chat Canvas"
                  value={config.colors.chatWallpaper}
                  onChange={(v) => updateColor('chatWallpaper', v)}
                />
                <ColorPickerTile
                  label="Message Card"
                  value={config.colors.messageBackground}
                  onChange={(v) => updateColor('messageBackground', v)}
                />
                <ColorPickerTile
                  label="Input Field"
                  value={config.colors.messageField}
                  onChange={(v) => updateColor('messageField', v)}
                />
                <ColorPickerTile
                  label="Badge"
                  value={config.colors.bubbleNotificationBadge}
                  onChange={(v) => updateColor('bubbleNotificationBadge', v)}
                />
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

function TabButton({
  id,
  icon,
  label,
  isActive,
  onClick,
}: {
  id: string;
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="tab"
      aria-selected={isActive}
      onClick={onClick}
      className={`flex min-h-9 items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
        isActive
          ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-200'
          : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
      }`}
    >
      <span aria-hidden="true" className="hidden sm:inline-flex">
        {icon}
      </span>
      <span>{label}</span>
    </button>
  );
}

function ToggleSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 ${
        checked ? 'bg-emerald-600' : 'bg-slate-300'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

function ColorPickerTile({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 transition-colors hover:border-slate-300">
      <span className="truncate text-xs font-medium text-slate-700">
        {label}
      </span>
      <span className="relative h-6 w-6 flex-shrink-0 overflow-hidden rounded-full border border-slate-300">
        <input
          type="color"
          aria-label={`${label} color`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute -top-2 -left-2 h-10 w-10 cursor-pointer"
        />
      </span>
    </label>
  );
}
