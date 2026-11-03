import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Lock } from '@phosphor-icons/react/dist/csr/Lock';
import type { CreatorProfile, ThemeConfig } from '@/lib/types';
import { hasPaidAddons } from '@/lib/planGrant';
import { appearanceScope } from '@/lib/studio/appearanceScope';
import { hasProductBlocks } from '@/lib/studio/layoutOptions';
import { resetAppearanceSection } from '@/lib/studio/themeReset';
import { labelInSentence, labelSeparator } from '@/lib/studio/labelList';
import type { PreviewEditRequest } from '@/lib/studio/previewEditing';
import {
  groupResetKeys, hasAdvanced, hasEssential, isStyleVisible, searchStyleSettings, settingAvailability, settingsOf, styleGroup, styleSetting, unavailableRows,
  type StyleContext, type StyleGroupId, type StyleSetting,
} from '@/lib/studio/styleRegistry';
import { HARMONY_LABELS, randomizeColors, type Harmony, type LockKey, type RandomizeLocks } from '@/lib/studio/randomizeColors';
import { GroupBody } from '../StyleGroupBodies';
import type { ColorTools } from '../RandomizeColors';
import { useInspectorFocusRequest } from './InspectorFocus';
import { ColourRoles } from './ColourRoles';
import { PhotoPalette } from './PhotoPalette';
import { InspectorNav } from './InspectorNav';
import { InspectorBackground, InspectorButtons, InspectorColour, InspectorLayout, InspectorStyle, InspectorType, type InspectorSectionProps } from './InspectorSections';
import { calmMotion, isScrolledToEnd, openSettingControl, revealControl, scrollingParent, scrollToSection, syncStickyOffsets } from './reveal';
import { INSPECTOR_SECTIONS, inspectorSectionDomId, pickActiveSection, type InspectorSectionId } from './sections';
import '../styles-panel.css';
import './inspector.css';

const RESULT_LIMIT = 12;
const SECTION_RESET_HINT = "Restores this section's styling. Your uploaded pictures are kept.";
/** After a nav tap the page scrolls on its own; scroll-driven updates wait so the chip does not flicker through the sections in between. */
const NAV_SETTLE_MS = 700;

interface PanelState { expanded: Partial<Record<StyleGroupId, boolean>>; found: { id: string; turn: number } | null }

interface InspectorPanelProps {
  layoutControls?: ReactNode;
  /** The template card, which opens the Template section. */
  styleSlot?: ReactNode;
  /** The Readability card. It sits in the Colour section, right under the role row, because that is where a colour is fixed. */
  readabilitySlot?: ReactNode;
  /** Steps the theme back one change; the colour popover offers it after Fix for me. */
  onUndo?: () => void;
  profile: CreatorProfile; applyTheme: (theme: ThemeConfig) => void;
  beginAppearanceEdit: () => void; endAppearanceEdit: () => void; editRequest?: PreviewEditRequest | null; onNotice?: (message: string) => void;
}

/** The setting a search result opens: itself when it can be used here, otherwise the setting that stands in for it. */
function settingTarget(item: StyleSetting, available: boolean): StyleSetting | undefined {
  if (available) return item;
  return item.focusInstead ? styleSetting(item.focusInstead) : undefined;
}

function resultsStatus(count: number, query: string): string {
  if (!count) return `No settings match "${query}". Try colour, font, cover or buttons.`;
  return `${count} ${count === 1 ? 'setting matches' : 'settings match'} "${query}"`;
}

/** Randomize locks are interface state for one profile: never saved, and dropped when another profile opens. */
interface ToolsState { profileId: string; locks: RandomizeLocks; harmony: Harmony | null }

/**
 * The Design tab as an inspector: find a setting, then six always-open sections (Template, Colour, Type, Background, Layout, Links & icons)
 * under a sticky chip nav. Every control of the former accordion is still here, in the section named for it.
 */
export function InspectorPanel({ profile, applyTheme, beginAppearanceEdit, endAppearanceEdit, editRequest, onNotice, layoutControls, styleSlot, readabilitySlot, onUndo }: Readonly<InspectorPanelProps>): ReactElement {
  const [state, setState] = useState<PanelState>({ expanded: {}, found: null });
  const [query, setQuery] = useState('');
  const [showAllResults, setShowAllResults] = useState(false);
  const [toolState, setToolState] = useState<ToolsState>({ profileId: profile.id, locks: {}, harmony: null });
  const [active, setActive] = useState<InspectorSectionId>('style');
  const root = useRef<HTMLDivElement>(null);
  const handledCover = useRef<number | null>(null);
  const settleUntil = useRef(0);
  const openRoleTimer = useRef(0);
  const { pending, acknowledge } = useInspectorFocusRequest();
  const theme = profile.themeConfig;
  const openRolePicker = (role: string): void => {
    window.clearTimeout(openRoleTimer.current);
    openRoleTimer.current = window.setTimeout(() => root.current?.querySelector<HTMLButtonElement>(`.studio-role[data-role="${role}"]`)?.click(), calmMotion() ? 80 : 520);
  };
  const scope = appearanceScope(theme, { blocks: profile.blocks, avatarUrl: profile.avatarUrl, pageLayout: profile.pageLayout });
  const ctx: StyleContext = { canHideBadge: hasPaidAddons({ planStatus: profile.planStatus ?? 'free', planGrant: profile.planGrant }), planGrant: profile.planGrant, hasProducts: hasProductBlocks(profile.blocks) };
  const coverRequestId = editRequest?.profileId === profile.id && editRequest.target.kind === 'cover' ? editRequest.requestId : null;
  const trimmed = query.trim();
  const searching = trimmed !== '';

  // A click on the cover in the preview scrolls to the cover control, once; after that the creator's own place wins.
  useEffect(() => {
    if (coverRequestId === null || handledCover.current === coverRequestId) return;
    handledCover.current = coverRequestId;
    revealControl(root.current, 'header-cover');
  }, [coverRequestId]);
  useEffect(() => {
    if (state.found) revealControl(root.current, state.found.id);
  }, [state.found]);
  // Other Studio code asks for a section through useInspectorFocus(); the request waits for this panel to mount, then is cleared so reopening the tab never replays it.
  useEffect(() => {
    if (!pending || searching) return;
    acknowledge(pending.turn);
    settleUntil.current = Date.now() + (calmMotion() ? 0 : NAV_SETTLE_MS);
    // A named control is opened, scrolled to and focused; without one (or when it cannot be used on this page) the section itself is shown.
    if (!pending.control || !openSettingControl(root.current, pending.control)) scrollToSection(root.current, pending.section, { focus: true });
    // A role (a click on the page background asks for Background) opens its picker once the section has landed. The timer outlives this effect on purpose: acknowledging the request re-runs it.
    if (pending.role) openRolePicker(pending.role);
  }, [pending, searching, acknowledge]);
  useEffect(() => () => window.clearTimeout(openRoleTimer.current), []);
  // The chip follows the scroll. Scroll events do not bubble, so one capturing listener hears the editor column and the page alike.
  useEffect(() => {
    const host = root.current;
    if (!host || searching || typeof window === 'undefined') return;
    let frame = 0;
    let timer = 0;
    const measure = (): void => {
      frame = 0;
      syncStickyOffsets(host);
      // Mid-jump: look again once the page has settled, so the chip lands on the section that was asked for.
      const wait = settleUntil.current - Date.now();
      if (wait > 0) { window.clearTimeout(timer); timer = window.setTimeout(onScroll, wait + 30); return; }
      const nav = host.querySelector<HTMLElement>('.studio-inspector-nav');
      const offsets = INSPECTOR_SECTIONS.flatMap(section => {
        const element = host.querySelector<HTMLElement>(`#${inspectorSectionDomId(section.id)}`);
        return element ? [{ id: section.id, top: element.getBoundingClientRect().top }] : [];
      });
      setActive(pickActiveSection(offsets, (nav ? nav.getBoundingClientRect().bottom : 0) + 24, isScrolledToEnd(scrollingParent(host))));
    };
    const onScroll = (): void => { if (!frame) frame = window.requestAnimationFrame(measure); };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onScroll);
    // Fonts and pictures that load after mount move the sections without a scroll event.
    const resized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onScroll);
    resized?.observe(host);
    measure();
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
      resized?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [searching]);

  const current = toolState.profileId === profile.id ? toolState : { profileId: profile.id, locks: {} as RandomizeLocks, harmony: null };
  // One applyTheme per click, so Randomize is one undo step.
  const randomize = (): void => {
    const result = randomizeColors(theme, current.locks, scope);
    applyTheme(result.theme);
    setToolState({ ...current, harmony: result.harmony });
    onNotice?.(`New ${HARMONY_LABELS[result.harmony].toLowerCase()} colours. Undo is available.`);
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
  const goTo = (id: InspectorSectionId): void => {
    setActive(id);
    settleUntil.current = Date.now() + (calmMotion() ? 0 : NAV_SETTLE_MS);
    scrollToSection(root.current, id);
  };
  const choose = (item: StyleSetting): void => {
    const available = settingAvailability(item, scope, theme, ctx);
    const target = settingTarget(item, available === true);
    if (!target) return;
    setQuery('');
    setShowAllResults(false);
    setState(previous => ({ expanded: target.depth === 'advanced' ? { ...previous.expanded, [target.group]: true } : previous.expanded, found: { id: target.id, turn: (previous.found?.turn ?? 0) + 1 } }));
  };
  const clear = (): void => { setQuery(''); setShowAllResults(false); };
  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape' && query) { event.preventDefault(); clear(); }
  };

  const matches = searching ? searchStyleSettings(trimmed) : [];
  const shown = showAllResults ? matches : matches.slice(0, RESULT_LIMIT);
  const status = searching ? resultsStatus(matches.length, trimmed) : '';
  const reset = (group: StyleGroupId): void => applyTheme(resetAppearanceSection(theme, groupResetKeys(group)));

  /** One registry group inside its section: the controls, what this template cannot use, and the depth toggle and reset. */
  const group = (id: StyleGroupId, heading?: string): ReactNode => {
    if (id === 'start-over' && scope.updated) return null;
    const def = styleGroup(id);
    // Without featured links or a sign-up form every link-button setting is off, so the one essential control has nothing to show. The rest (social icons) are
    // then shown straight away instead of sitting behind a Show all that opens onto settings that do nothing.
    const noLinkButtons = id === 'buttons' && !scope.buttons;
    const expanded = Boolean(state.expanded[id]) || noLinkButtons;
    const visible = (settingId: string): boolean => isStyleVisible(settingId, id, expanded, scope, theme, ctx);
    // The Links & icons section already says once why link-button settings are off (and offers the Button colour), so no second box repeats it.
    const rows = noLinkButtons ? [] : unavailableRows(id, expanded, scope, theme, ctx);
    const deep = hasAdvanced(id) && hasEssential(id) && !noLinkButtons;
    const total = settingsOf(id).length;
    return <div key={id} className="studio-inspector-group" id={`studio-style-group-${id}`} data-style-group={id}>
      {heading && <h4 className="studio-inspector-subhead">{heading}</h4>}
      <GroupBody group={id} profile={profile} scope={scope} visible={visible} applyTheme={applyTheme} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit}
        tools={tools} onOpenColors={() => goTo('colour')} layoutControls={layoutControls} />
      {rows.length > 0 && <ul className="studio-style-unavailable-list">{rows.map(row => <li key={row.reason} className="studio-style-unavailable">
        <Lock size={14} weight="bold" aria-hidden="true" className="studio-style-unavailable-icon" />
        <strong>{row.labels.map((label, index) => <span key={row.ids[index]} data-style-id={row.ids[index]}>{labelInSentence(label, index)}{labelSeparator(index, row.labels.length)}</span>)}</strong>
        <span>{row.reason}</span></li>)}</ul>}
      {(deep || def.resettable) && <div className="studio-style-footer">
        {deep && <button type="button" className="studio-style-depth" aria-expanded={expanded} onClick={() => setState(previous => ({ ...previous, expanded: { ...previous.expanded, [id]: !expanded } }))}>{expanded ? 'Show fewer' : `Show all (${total})`}</button>}
        {def.resettable && <button type="button" className="studio-style-reset" title={heading ? `Restores the ${heading.toLowerCase()} settings. Your uploaded pictures are kept.` : SECTION_RESET_HINT}
          aria-label={heading ? `Reset section, ${heading.toLowerCase()} settings` : undefined} onClick={() => reset(id)}>Reset section</button>}
      </div>}
    </div>;
  };
  const colourVisual = <ColourRoles theme={theme} applyTheme={applyTheme} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} linkButtons={scope.buttons} onUndo={onUndo} />;
  const colourSlot = <PhotoPalette theme={theme} avatarUrl={profile.avatarUrl} applyTheme={applyTheme} onNotice={onNotice} />;
  const openButtonColour = (): void => { goTo('colour'); openRolePicker('buttonColor'); };
  const section: InspectorSectionProps = { theme, scope, archetypeId: profile.archetypeId, avatarUrl: profile.avatarUrl, group, styleSlot, colourVisual, colourSlot, readabilitySlot };

  return <div className="studio-styles studio-inspector" ref={root}>
    <div className="studio-style-search">
      <label htmlFor="studio-style-search-input">Find a setting</label>
      <input id="studio-style-search-input" type="search" value={query} placeholder="Colour, font, cover, buttons…" autoComplete="off" spellCheck={false} aria-controls={searching ? 'studio-style-results' : undefined}
        onChange={event => { setQuery(event.target.value); setShowAllResults(false); }} onKeyDown={onSearchKey} />
    </div>
    <p className="studio-style-status" role="status">{status}</p>
    {searching ? <div className="studio-style-found">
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
    </div> : <>
      <InspectorNav active={active} onSelect={goTo} />
      <div className="studio-inspector-sections">
        <InspectorStyle {...section} />
        <InspectorColour {...section} />
        <InspectorType {...section} />
        <InspectorBackground {...section} />
        <InspectorLayout {...section} />
        <InspectorButtons {...section} onOpenButtonColour={openButtonColour} />
      </div>
    </>}
  </div>;
}
