import React, { useEffect, useState } from 'react';
import { Check, Loader2, Plus, RotateCcw, Smile, Sparkles, Trash2 } from 'lucide-react';
import {
  DEFAULT_AVATARS,
  DEFAULT_CUSTOM_FRAME,
  FRAME_BASE_SHAPES,
  FRAME_DECOR_TYPES,
  FRAME_POSITIONS,
  FRAME_TEXTURES,
  parseCustomFrame,
  serializeCustomFrame,
  type CustomFrameConfig,
  type FrameDecorItem,
  type FrameDecorPosition,
  type FrameDecorType,
  type FrameTextureId,
  type PlayerProfile,
} from '../types/noomi';
import { AvatarBox } from './AvatarBox';

interface FrameCreatorViewProps {
  currentUser: PlayerProfile | null;
  onSaveCustomFrame: (json: string, equipNow: boolean) => Promise<void>;
  onSignInPrompt: () => void;
}

const COLOR_SWATCHES = [
  '#ffffff',
  '#f97316', // оранжевый
  '#facc15', // золотой
  '#ef4444', // красный
  '#ec4899', // розовый
  '#a855f7', // фиолетовый
  '#3b82f6', // синий
  '#38bdf8', // голубой
  '#7dd3fc', // ледяной
  '#10b981', // изумрудный
  '#84cc16', // лайм
  '#94a3b8', // серебро
  '#1e293b', // тёмный металл
];

const QUICK_EMOJIS = [
  '🔥', '🧊', '❄️', '👑', '⚡', '💎', '⭐', '✨',
  '🏆', '🎯', '💀', '😎', '🐉', '🌈', '❤️', '🍀',
  '🚀', '🦋', '🌙', '☀️', '🎭', '👻', '🎉', '🧨',
  '🍓', '🍒', '⚔️', '🛡️', '🎵', '🐱', '🐺', '🦅',
];

const STARTER_PRESETS: Array<{ label: string; config: CustomFrameConfig }> = [
  {
    label: 'Пустая (стандарт)',
    config: { ...DEFAULT_CUSTOM_FRAME, items: [] },
  },
  {
    label: 'Блестящий оранжевый',
    config: {
      name: 'Блестящий оранжевый',
      baseShape: 'rounded',
      borderColor: '#f97316',
      secondaryColor: '#facc15',
      texture: 'fire_shiny',
      thickness: 4,
      items: [
        { id: 'p1', type: 'diamond', position: 'top-left', color: '#f97316', texture: 'shiny', size: 'md' },
        { id: 'p2', type: 'diamond', position: 'bottom-right', color: '#facc15', texture: 'shiny', size: 'md' },
      ],
    },
  },
  {
    label: 'Светящийся лёд',
    config: {
      name: 'Светящийся лёд',
      baseShape: 'rounded',
      borderColor: '#7dd3fc',
      secondaryColor: '#0ea5e9',
      texture: 'ice_glow',
      thickness: 4,
      items: [
        { id: 'i1', type: 'emoji', position: 'top-left', color: '#7dd3fc', texture: 'ice_glow', emoji: '❄️', size: 'md' },
        { id: 'i2', type: 'triangle', position: 'top-right', color: '#bae6fd', texture: 'ice_glow', size: 'sm' },
        { id: 'i3', type: 'emoji', position: 'bottom-right', color: '#38bdf8', texture: 'ice_glow', emoji: '🧊', size: 'md' },
      ],
    },
  },
  {
    label: 'Корона лидера',
    config: {
      name: 'Корона лидера',
      baseShape: 'circle',
      borderColor: '#facc15',
      secondaryColor: '#f97316',
      texture: 'metallic',
      thickness: 4,
      items: [
        { id: 'c1', type: 'crown', position: 'top', color: '#facc15', texture: 'shiny', size: 'lg' },
        { id: 'c2', type: 'star', position: 'bottom-left', color: '#facc15', texture: 'sparkle', size: 'sm' },
        { id: 'c3', type: 'star', position: 'bottom-right', color: '#facc15', texture: 'sparkle', size: 'sm' },
      ],
    },
  },
];

export const FrameCreatorView: React.FC<FrameCreatorViewProps> = ({
  currentUser,
  onSaveCustomFrame,
  onSignInPrompt,
}) => {
  const [config, setConfig] = useState<CustomFrameConfig>(() => {
    const parsed = parseCustomFrame(currentUser?.customFrameJson);
    return parsed || { ...DEFAULT_CUSTOM_FRAME, items: [] };
  });
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [newDecorType, setNewDecorType] = useState<FrameDecorType>('star');
  const [newDecorEmoji, setNewDecorEmoji] = useState('🔥');
  const [customEmojiInput, setCustomEmojiInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const parsed = parseCustomFrame(currentUser?.customFrameJson);
    if (parsed) {
      setConfig(parsed);
    }
  }, [currentUser?.uid, currentUser?.customFrameJson]);

  const avatarSrc = currentUser?.avatarUrl || DEFAULT_AVATARS[0];
  const selectedItem = config.items.find((it) => it.id === selectedItemId) || null;
  const isEquipped = currentUser?.activeFrame === 'custom';

  const addDecorItem = (type: FrameDecorType, emoji?: string) => {
    if (config.items.length >= 8) {
      setFeedback({ type: 'err', text: 'Можно добавить максимум 8 фигур или смайликов на одну рамку.' });
      return;
    }
    const usedPositions = new Set(config.items.map((it) => it.position));
    const freePos: FrameDecorPosition =
      FRAME_POSITIONS.find((p) => !usedPositions.has(p.id))?.id || 'top-right';
    const nextItem: FrameDecorItem = {
      id: `f${Date.now().toString(36).slice(-5)}${Math.floor(Math.random() * 90)}`,
      type,
      position: freePos,
      color: config.borderColor === '#ffffff' ? '#f97316' : config.borderColor,
      texture: config.texture === 'solid' ? 'shiny' : config.texture,
      ...(type === 'emoji' ? { emoji: emoji || newDecorEmoji || '🔥' } : {}),
      size: 'md',
    };
    setConfig((prev) => ({ ...prev, items: [...prev.items, nextItem] }));
    setSelectedItemId(nextItem.id);
    setFeedback(null);
  };

  const updateSelectedItem = (patch: Partial<FrameDecorItem>) => {
    if (!selectedItemId) return;
    setConfig((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === selectedItemId ? { ...it, ...patch } : it)),
    }));
  };

  const removeItem = (id: string) => {
    setConfig((prev) => ({ ...prev, items: prev.items.filter((it) => it.id !== id) }));
    if (selectedItemId === id) setSelectedItemId(null);
  };

  const handleSave = async () => {
    if (!currentUser) {
      onSignInPrompt();
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const json = serializeCustomFrame(config);
      await onSaveCustomFrame(json, true);
      setFeedback({
        type: 'ok',
        text: 'Рамка сохранена и надета на ваш аватар! Теперь её видят все игроки в тир-листе, чате и дуэлях.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Не удалось сохранить рамку.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="nr-panel-glow rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[var(--nr-accent-bright)]" />
            Создание рамок
          </h2>
          <p className="text-xs text-[var(--nr-text-muted)]">
            Начни со стандартной пустой рамки со своей аватаркой: выбери цвет, текстуру (например, блестящий оранжевый или светящийся лёд), а затем добавь фигуры и смайлики.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setConfig({ ...DEFAULT_CUSTOM_FRAME, items: [] });
            setSelectedItemId(null);
            setFeedback(null);
          }}
          className="px-3.5 py-2 rounded-lg border border-white/15 bg-black/40 text-xs font-medium text-neutral-300 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Сбросить к пустой
        </button>
      </div>

      {/* Starter Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-neutral-400 mr-1">Быстрые примеры:</span>
        {STARTER_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setConfig({
                ...preset.config,
                items: preset.config.items.map((it) => ({ ...it })),
              });
              setSelectedItemId(preset.config.items[0]?.id || null);
              setFeedback(null);
            }}
            className="px-3 py-1.5 rounded-lg border border-white/10 bg-[var(--nr-surface)] text-xs font-medium text-neutral-200 hover:border-[var(--nr-accent-bright)] hover:text-white transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Preview & Save */}
        <div className="lg:col-span-5 nr-panel-glow rounded-2xl p-6 space-y-6 lg:sticky lg:top-20">
          <div className="flex flex-col items-center justify-center gap-6 py-6 rounded-xl bg-black/45 border border-white/10">
            <AvatarBox
              src={avatarSrc}
              alt={currentUser?.nickname || 'Аватар'}
              frame="custom"
              customFrame={config}
              size="2xl"
            />
            <div className="text-center space-y-1">
              <div className="text-base font-display font-bold text-white">
                {currentUser?.nickname || 'Твой ник'}
              </div>
              <div className="text-xs text-neutral-400">
                {config.name || 'Моя рамка'} · {config.items.length} / 8 элементов
              </div>
            </div>
          </div>

          {/* Preview in all real site sizes */}
          <div className="space-y-2">
            <div className="text-xs text-neutral-400">Как смотрится в тир-листе, чате и шапке:</div>
            <div className="flex items-center justify-around py-3 px-2 rounded-xl bg-black/30 border border-white/5">
              <div className="flex flex-col items-center gap-1.5">
                <AvatarBox src={avatarSrc} alt="Крупный" frame="custom" customFrame={config} size="lg" />
                <span className="text-[11px] text-neutral-500">Подиум</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <AvatarBox src={avatarSrc} alt="Средний" frame="custom" customFrame={config} size="md" />
                <span className="text-[11px] text-neutral-500">Профиль</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <AvatarBox src={avatarSrc} alt="Чат" frame="custom" customFrame={config} size="sm" />
                <span className="text-[11px] text-neutral-500">Чат</span>
              </div>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-lg px-3.5 py-2.5 text-xs border ${
                feedback.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-red-500/40 bg-red-950/40 text-red-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="nr-btn-primary w-full py-3 px-5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Сохраняем...
              </>
            ) : currentUser ? (
              <>
                <Check className="w-4 h-4" />
                {isEquipped ? 'Сохранить изменения рамки' : 'Сохранить и надеть на аватар'}
              </>
            ) : (
              'Войти через Google, чтобы сохранить'
            )}
          </button>
        </div>

        {/* Right: Controls */}
        <div className="lg:col-span-7 space-y-5">
          {/* Step 1: Base frame */}
          <section className="nr-panel rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-display font-bold">1. Основа рамки (форма, цвет, текстура)</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-neutral-300 mb-1.5">Название рамки</label>
                <input
                  type="text"
                  maxLength={32}
                  value={config.name}
                  onChange={(e) => setConfig((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Моя супер-рамка"
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[var(--nr-accent-bright)]"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-300 mb-1.5">
                  Толщина контура: <span className="font-mono-num text-white">{config.thickness} px</span>
                </label>
                <input
                  type="range"
                  min={2}
                  max={6}
                  step={1}
                  value={config.thickness}
                  onChange={(e) => setConfig((p) => ({ ...p, thickness: Number(e.target.value) }))}
                  className="w-full accent-[var(--nr-accent-bright)] mt-2"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-neutral-300">Форма рамки</div>
              <div className="flex flex-wrap gap-2">
                {FRAME_BASE_SHAPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setConfig((p) => ({ ...p, baseShape: s.id }))}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                      config.baseShape === s.id
                        ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent-soft)] text-white'
                        : 'border-white/10 bg-black/35 text-neutral-300 hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-300">
                <span>Основной цвет</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-neutral-400">Свой цвет:</span>
                  <input
                    type="color"
                    value={config.borderColor}
                    onChange={(e) => setConfig((p) => ({ ...p, borderColor: e.target.value }))}
                    className="w-7 h-7 rounded cursor-pointer bg-transparent border border-white/20"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Цвет ${hex}`}
                    onClick={() => setConfig((p) => ({ ...p, borderColor: hex }))}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      config.borderColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-white scale-110'
                        : 'border-white/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {(config.texture === 'gradient' || config.texture === 'sparkle') && (
              <div className="flex items-center gap-3 text-xs text-neutral-300">
                <span>Второй цвет (для градиента / искр):</span>
                <input
                  type="color"
                  value={config.secondaryColor}
                  onChange={(e) => setConfig((p) => ({ ...p, secondaryColor: e.target.value }))}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border border-white/20"
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs text-neutral-300">Текстура рамки</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {FRAME_TEXTURES.map((tex) => (
                  <button
                    key={tex.id}
                    type="button"
                    onClick={() => setConfig((p) => ({ ...p, texture: tex.id }))}
                    className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                      config.texture === tex.id
                        ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent-soft)] text-white'
                        : 'border-white/10 bg-black/35 text-neutral-300 hover:text-white hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-semibold leading-tight">{tex.label}</div>
                    <div className="text-[10px] text-neutral-400 mt-0.5 leading-tight">
                      {tex.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Step 2: Add shapes & emojis */}
          <section className="nr-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-display font-bold">2. Добавить геометрические фигуры и смайлики</h3>
              <span className="text-xs font-mono-num text-neutral-400">{config.items.length} / 8</span>
            </div>

            <div className="space-y-2">
              <div className="text-xs text-neutral-300">Выбери фигуру и нажми «Добавить»:</div>
              <div className="flex flex-wrap gap-2">
                {FRAME_DECOR_TYPES.filter((d) => d.id !== 'emoji').map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setNewDecorType(d.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                      newDecorType === d.id
                        ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent-soft)] text-white'
                        : 'border-white/10 bg-black/35 text-neutral-300 hover:text-white'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => addDecorItem(newDecorType)}
                  className="nr-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Добавить фигуру
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-white/10">
              <div className="text-xs text-neutral-300 flex items-center gap-1.5">
                <Smile className="w-3.5 h-3.5 text-amber-300" />
                Добавить смайлик (кликни на любой):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      setNewDecorEmoji(em);
                      addDecorItem('emoji', em);
                    }}
                    className="w-9 h-9 rounded-lg bg-black/40 border border-white/10 hover:border-[var(--nr-accent-bright)] hover:bg-white/10 text-lg flex items-center justify-center transition-colors"
                  >
                    {em}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  maxLength={4}
                  value={customEmojiInput}
                  onChange={(e) => setCustomEmojiInput(e.target.value)}
                  placeholder="Или введи свой смайлик..."
                  className="w-48 px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const em = customEmojiInput.trim();
                    if (!em) return;
                    addDecorItem('emoji', em);
                    setCustomEmojiInput('');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-white/15 bg-black/40 text-xs font-medium text-white hover:border-[var(--nr-accent-bright)]"
                >
                  Добавить
                </button>
              </div>
            </div>
          </section>

          {/* Step 3: Customize added shapes */}
          <section className="nr-panel rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-display font-bold">3. Настройка добавленных элементов</h3>

            {config.items.length === 0 ? (
              <p className="text-xs text-neutral-400">
                Сейчас у тебя чистая стандартная рамка. Добавь фигуру или смайлик выше — здесь можно будет менять её цвет, текстуру, размер и место!
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {config.items.map((it, idx) => {
                    const label =
                      it.type === 'emoji'
                        ? `${it.emoji || '🔥'} Смайл`
                        : `${FRAME_DECOR_TYPES.find((d) => d.id === it.type)?.label || it.type} #${idx + 1}`;
                    const active = it.id === selectedItemId;
                    return (
                      <div
                        key={it.id}
                        className={`inline-flex items-center gap-1 rounded-lg border pl-2.5 pr-1 py-1 text-xs ${
                          active
                            ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent-soft)] text-white'
                            : 'border-white/10 bg-black/35 text-neutral-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedItemId(it.id)}
                          className="font-medium flex items-center gap-1.5"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/30"
                            style={{ backgroundColor: it.color }}
                          />
                          {label}
                        </button>
                        <button
                          type="button"
                          aria-label="Удалить элемент"
                          onClick={() => removeItem(it.id)}
                          className="p-1 text-neutral-400 hover:text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {selectedItem && (
                  <div className="pt-4 border-t border-white/10 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="text-xs text-neutral-300">Позиция на рамке</div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {FRAME_POSITIONS.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => updateSelectedItem({ position: p.id })}
                              className={`px-2 py-1.5 rounded-md border text-[11px] font-medium ${
                                selectedItem.position === p.id
                                  ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent-soft)] text-white'
                                  : 'border-white/10 bg-black/35 text-neutral-300 hover:text-white'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-xs text-neutral-300">Размер элемента</div>
                        <div className="flex gap-2">
                          {(
                            [
                              { id: 'sm', label: 'Малый' },
                              { id: 'md', label: 'Средний' },
                              { id: 'lg', label: 'Большой' },
                            ] as const
                          ).map((sz) => (
                            <button
                              key={sz.id}
                              type="button"
                              onClick={() => updateSelectedItem({ size: sz.id })}
                              className={`flex-1 px-3 py-1.5 rounded-md border text-xs font-medium ${
                                selectedItem.size === sz.id
                                  ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent-soft)] text-white'
                                  : 'border-white/10 bg-black/35 text-neutral-300 hover:text-white'
                              }`}
                            >
                              {sz.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {selectedItem.type !== 'emoji' && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-neutral-300">
                          <span>Цвет фигуры</span>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <span className="text-neutral-400">Свой:</span>
                            <input
                              type="color"
                              value={selectedItem.color}
                              onChange={(e) => updateSelectedItem({ color: e.target.value })}
                              className="w-7 h-7 rounded cursor-pointer bg-transparent border border-white/20"
                            />
                          </label>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {COLOR_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => updateSelectedItem({ color: hex })}
                              className={`w-6 h-6 rounded-full border-2 ${
                                selectedItem.color.toLowerCase() === hex.toLowerCase()
                                  ? 'border-white scale-110'
                                  : 'border-white/20'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="text-xs text-neutral-300">Текстура фигуры / эффекта</div>
                      <div className="flex flex-wrap gap-1.5">
                        {FRAME_TEXTURES.map((tex) => (
                          <button
                            key={tex.id}
                            type="button"
                            onClick={() => updateSelectedItem({ texture: tex.id as FrameTextureId })}
                            className={`px-2.5 py-1.5 rounded-md border text-xs font-medium ${
                              selectedItem.texture === tex.id
                                ? 'border-[var(--nr-accent-bright)] bg-[var(--nr-accent-soft)] text-white'
                                : 'border-white/10 bg-black/35 text-neutral-300 hover:text-white'
                            }`}
                          >
                            {tex.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
