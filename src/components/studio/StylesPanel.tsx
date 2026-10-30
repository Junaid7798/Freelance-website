import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import type { CreatorProfile, ThemeConfig } from '@/lib/types';
import { FONT_OPTIONS, getBackgroundStyle, getButtonInlineStyle } from '@/lib/themePresets';
import { hasPaidAddons } from '@/lib/planGrant';
import { appearanceScope } from '@/lib/studio/appearanceScope';
import { resetAppearanceSection } from '@/lib/studio/themeReset';
import type { PreviewEditRequest } from '@/lib/studio/previewEditing';
import {
  STYLE_GROUPS, groupResetKeys, hasAdvanced, hasEssential, isStyleVisible, searchStyleSettings, settingAvailability, settingsOf, styleGroup, styleSetting, unavailableRows,
  type StyleContext, type StyleGroup, type StyleGroupId, type StyleSetting,
} from '@/lib/studio/styleRegistry';
import { groupPreviewText, settingCount } from '@/lib/studio/styleSummary';
import { HARMONY_LABELS, randomizeColors, type Harmony, type LockKey, type RandomizeLocks } from '@/lib/studio/randomizeColors';
import { GroupBody } from './StyleGroupBodies';
import type { ColorTools } from './RandomizeColors';
import './styles-panel.css';

const RESULT_LIMIT = 12;
const SECTION_RESET_HINT = "Restores this section's styling. Your uploaded pictures are kept.";

interface PanelState { group: StyleGroupId | null; expanded: boolean; handled: number | null; found: { id: string; turn: number } | null }

/** Scrolls to a control, focuses it and flags it briefly so the eye finds it. Runs a frame later so the open group has rendered. */
function revealControl(root: HTMLElement | null, id: string): void {
  if (!root) return;
  window.requestAnimationFrame(() => {
    const target = root.querySelector<HTMLElement>(`[data-style-id="${id}"]`);
    if (!target) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    target.querySelector<HTMLElement>('input, select, button, textarea')?.focus({ preventScroll: true });
    target.classList.remove('is-found');
    void target.offsetWidth;
    target.classList.add('is-found');
    window.setTimeout(() => target.classList.remove('is-found'), 1300);
  });
}

function GroupPreview({ group, theme, scope, archetypeId }: { group: StyleGroup; theme: ThemeConfig; scope: ReturnType<typeof appearanceScope>; archetypeId?: string }): ReactElement {
  const text = groupPreviewText(group.id, theme, scope, archetypeId);
  const heading = FONT_OPTIONS.find(font => font.id === (theme.titleFontFamily || theme.fontFamily || 'geist'))?.cssFamily;
  return <span className="studio-style-preview">
    {group.id === 'colors' && <span className="studio-style-swatches" aria-hidden="true">{[theme.bgColor, theme.titleColor, theme.bioColor, theme.accentColor].map((color, index) => <i key={index} style={{ background: color || 'transparent' }} />)}</span>}
    {group.id === 'background' && <span className="studio-style-chip" aria-hidden="true" style={getBackgroundStyle(theme, { swatch: true })} />}
    {group.id === 'buttons' && scope.buttons && <span className="studio-style-mini-button" aria-hidden="true" style={getButtonInlineStyle(theme)}>Aa</span>}
    <span className="studio-style-preview-text" style={group.id === 'fonts' ? { fontFamily: heading } : undefined}>{text}</span>
  </span>;
}

interface StylesPanelProps {
  layoutControls?: ReactNode;
  profile: CreatorProfile; applyTheme: (theme: ThemeConfig) => void;
  beginAppearanceEdit: () => void; endAppearanceEdit: () => void; editRequest?: PreviewEditRequest | null; onNotice?: (message: string) => void;
}

/** Randomize locks are interface state for one profile: never saved, and dropped when another profile opens. */
interface ToolsState { profileId: string; locks: RandomizeLocks; harmony: Harmony | null }

/** Find a setting, or open one of eight groups. Essentials first, depth one tap away, nothing removed. */
export function StylesPanel({ profile, applyTheme, beginAppearanceEdit, endAppearanceEdit, editRequest, onNotice, layoutControls }: StylesPanelProps): ReactElement {
  const [state, setState] = useState<PanelState>({ group: null, expanded: false, handled: null, found: null });
  const [query, setQuery] = useState('');
  const [showAllResults, setShowAllResults] = useState(false);
  const [toolState, setToolState] = useState<ToolsState>({ profileId: profile.id, locks: {}, harmony: null });
  const root = useRef<HTMLDivElement>(null);
  const focusedRequest = useRef<number | null>(null);
  const theme = profile.themeConfig;
  const scope = appearanceScope(theme, { blocks: profile.blocks, avatarUrl: profile.avatarUrl, pageLayout: profile.pageLayout });
  const ctx: StyleContext = { canHideBadge: hasPaidAddons({ planStatus: profile.planStatus ?? 'free', planGrant: profile.planGrant }), planGrant: profile.planGrant };
  const coverRequestId = editRequest?.profileId === profile.id && editRequest.target.kind === 'cover' ? editRequest.requestId : null;
  // A click on the cover in the preview opens Header once; after that the creator's own choice wins.
  const openGroup = coverRequestId !== null && state.handled !== coverRequestId ? 'header' : state.group;
  const expanded = coverRequestId !== null && state.handled !== coverRequestId ? false : state.expanded;

  useEffect(() => {
    if (coverRequestId === null || focusedRequest.current === coverRequestId || openGroup !== 'header') return;
    focusedRequest.current = coverRequestId;
    revealControl(root.current, 'header-cover');
  }, [coverRequestId, openGroup]);
  useEffect(() => {
    if (state.found) revealControl(root.current, state.found.id);
  }, [state.found]);

  const current = toolState.profileId === profile.id ? toolState : { profileId: profile.id, locks: {} as RandomizeLocks, harmony: null };
  // One applyTheme per click, so Randomize is one undo step.
  const randomize = (): void => {
    const result = randomizeColors(theme, current.locks, scope);
    applyTheme(result.theme);
    setToolState({ ...current, harmony: result.harmony });
    onNotice?.(`New ${HARMONY_LABELS[result.harmony].toLowerCase()} colors. Undo is available.`);
  };
  const tools: ColorTools = {
    locks: current.locks, harmony: current.harmony, onRandomize: randomize,
    onToggleLock: (key: LockKey) => setToolState({ ...current, locks: { ...current.locks, [key]: !current.locks[key] } }),
    onToggleMeshLock: index => setToolState(() => {
      const mesh = Array.from({ length: Math.max(index + 1, current.locks.mesh?.length ?? 0) }, (_, position) => Boolean(current.locks.mesh?.[position]));
      mesh[index] = !mesh[index];
      return { ...current, locks: { ...current.locks, mesh } };
    }),
    // Mesh locks are by position, so removing a colour must take its lock with it or the rest would shift onto the wrong colours.
    onRemoveMeshLock: index => setToolState(() => ({ ...current, locks: { ...current.locks, mesh: (current.locks.mesh ?? []).filter((_, position) => position !== index) } })),
  };
  const toggle = (group: StyleGroupId): void => setState(previous => ({ group: openGroup === group ? null : group, expanded: false, handled: coverRequestId, found: previous.found }));
  const choose = (item: StyleSetting): void => {
    const available = settingAvailability(item, scope, theme, ctx);
    const target = available === true ? item : item.focusInstead ? styleSetting(item.focusInstead) : undefined;
    if (!target) return;
    setQuery('');
    setShowAllResults(false);
    setState(previous => ({ group: target.group, expanded: target.depth === 'advanced', handled: coverRequestId, found: { id: target.id, turn: (previous.found?.turn ?? 0) + 1 } }));
  };
  const clear = (): void => { setQuery(''); setShowAllResults(false); };
  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape' && query) { event.preventDefault(); clear(); }
  };

  const trimmed = query.trim();
  const matches = trimmed ? searchStyleSettings(trimmed) : [];
  const shown = showAllResults ? matches : matches.slice(0, RESULT_LIMIT);
  const status = !trimmed ? '' : matches.length
    ? `${matches.length} ${matches.length === 1 ? 'setting matches' : 'settings match'} "${trimmed}"`
    : `No settings match "${trimmed}". Try color, font, cover or buttons.`;
  const reset = (group: StyleGroupId): void => applyTheme(resetAppearanceSection(theme, groupResetKeys(group)));

  return <div className="studio-styles" ref={root}>
    <div className="studio-style-search">
      <label htmlFor="studio-style-search-input">Find a setting</label>
      <input id="studio-style-search-input" type="search" value={query} placeholder="Color, font, cover, buttons…" autoComplete="off" spellCheck={false} aria-controls={trimmed ? 'studio-style-results' : undefined}
        onChange={event => { setQuery(event.target.value); setShowAllResults(false); }} onKeyDown={onSearchKey} />
    </div>
    <p className="studio-style-status" role="status">{status}</p>
    {trimmed ? <div className="studio-style-found">
      {matches.length === 0 && <button type="button" className="studio-style-clear" onClick={clear}>Clear search</button>}
      {matches.length > 0 && <ul id="studio-style-results" className="studio-style-results">{shown.map(match => {
        const item = match.setting;
        const result = settingAvailability(item, scope, theme, ctx);
        const reason = result === true ? null : result;
        const inert = reason !== null && !item.focusInstead;
        const reasonId = `studio-style-reason-${item.id}`;
        return <li key={item.id}><button type="button" className="studio-style-result" data-result-id={item.id} aria-disabled={inert || undefined} aria-describedby={reason ? reasonId : undefined} onClick={() => choose(item)}>
          <span className="studio-style-result-label">{item.label}</span>
          <span className="studio-style-crumb">{styleGroup(item.group).name}{item.depth === 'advanced' ? ' · More options' : ''}</span>
          {reason && <span id={reasonId} className="studio-style-reason">{reason}</span>}
        </button></li>;
      })}</ul>}
      {!showAllResults && matches.length > RESULT_LIMIT && <button type="button" className="studio-style-more-results" onClick={() => setShowAllResults(true)}>Show all {matches.length} results</button>}
    </div> : <div className="studio-style-groups">
      {STYLE_GROUPS.map(group => {
        const open = openGroup === group.id;
        const bodyId = `studio-style-group-${group.id}`;
        const visible = (id: string): boolean => isStyleVisible(id, group.id, expanded, scope, theme, ctx);
        const rows = open ? unavailableRows(group.id, expanded, scope, theme, ctx) : [];
        const deep = hasAdvanced(group.id) && hasEssential(group.id);
        const total = settingsOf(group.id).length;
        return <section key={group.id} className="studio-style-group" data-open={open || undefined}>
          <h3><button type="button" className="studio-style-summary" id={`studio-style-summary-${group.id}`} data-style-group={group.id} aria-expanded={open} aria-controls={bodyId} onClick={() => toggle(group.id)}>
            <span className="studio-style-name">{group.name}</span>
            <GroupPreview group={group} theme={theme} scope={scope} archetypeId={profile.archetypeId} />
            <span className="studio-style-count">{settingCount(total)}</span>
            <span className="studio-style-chevron" aria-hidden="true" />
          </button></h3>
          {open && <div id={bodyId} className="studio-style-body" role="region" aria-labelledby={`studio-style-summary-${group.id}`}>
            <GroupBody group={group.id} profile={profile} scope={scope} visible={visible} applyTheme={applyTheme} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit}
              tools={tools} onOpenColors={() => toggle('colors')} layoutControls={layoutControls} />
            {rows.length > 0 && <ul className="studio-style-unavailable-list">{rows.map(row => <li key={row.reason} className="studio-style-unavailable">
              <strong>{row.labels.map((label, index) => <span key={row.ids[index]} data-style-id={row.ids[index]}>{label}{index < row.labels.length - 1 ? ', ' : ''}</span>)}</strong>
              <span>{row.reason}</span></li>)}</ul>}
            {(deep || group.resettable) && <div className="studio-style-footer">
              {deep && <button type="button" className="studio-style-depth" aria-expanded={expanded} onClick={() => setState(previous => ({ ...previous, group: group.id, expanded: !expanded, handled: coverRequestId }))}>{expanded ? 'Show fewer' : `Show all (${total})`}</button>}
              {group.resettable && <button type="button" className="studio-style-reset" title={SECTION_RESET_HINT} onClick={() => reset(group.id)}>Reset section</button>}
            </div>}
          </div>}
        </section>;
      })}
    </div>}
  </div>;
}
