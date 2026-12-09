import { useId, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { InlineCode } from '@/components/InlineCode';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useLessonParam } from '@/components/useLessonParam';
import { useSelectionParam } from '@/components/useSelectionParam';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { Diagram } from './Diagram';
import {
  applyWindowsEvent,
  BANDS,
  MODES,
  SOLARIS_TS_TABLE,
  solarisBandFor,
  solarisTableRows,
  stepSolarisPrio,
  WIN32_BASE,
  WIN_CLASSES,
  WIN_RELATIVES,
  windowsEventMark,
  type CaseOs,
  type WinClass,
  type WinEvent,
  type WinRelative,
} from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const COMPARE = ['levels', 'normal', 'io', 'rt'] as const;
const BAND_IDS = BANDS.map((b) => b.id);
// any time-sharing priority 0–59 (an event can land between the table's listed rows)
const SOL_PRIOS = (raw: string) => /^(?:[0-9]|[1-5][0-9])$/.test(raw);
const DEFAULT_SOL_PRIO = String(SOLARIS_TS_TABLE[8]!.prio);

export default function SchedulerCaseStudiesLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [os, setOs] = useLessonParam<CaseOs>('os', 'windows', MODES);
  // a deep link (?os=solaris) starts on that system's default band, as switching tabs does
  // The band, Windows class / relative level and Solaris row are in the URL, so a reload or a
  // shared link opens the same state (M-U08-01).
  const [selected, setSelected] = useSelectionParam(
    BAND_IDS,
    os === 'solaris' ? 'ts-ia' : 'variable',
  );
  /** The guided question last opened; cleared by any manual change of system, band or row. */
  const [tourId, setTourId] = useState<string | null>(null);
  const [winClass, setWinClass] = useLessonParam<WinClass>('cls', 'normal', WIN_CLASSES);
  const [winRel, setWinRel] = useLessonParam<WinRelative>('rel', 'normal', WIN_RELATIVES);
  // the current priority is free play (not in the URL), but it starts at the URL's base
  const [winCurr, setWinCurr] = useState<number>(() => WIN32_BASE[winClass][winRel]);
  const [solPrioRaw, setSolPrioRaw] = useLessonParam('prio', DEFAULT_SOL_PRIO, SOL_PRIOS);
  const solPrio = Number(solPrioRaw);
  const setSolPrio = (next: number | ((p: number) => number)) =>
    setSolPrioRaw(String(typeof next === 'function' ? next(solPrio) : next));
  const [extraMark, setExtraMark] = useState<string | null>(null);

  const clsSelectId = useId();
  const relSelectId = useId();

  const winBase = WIN32_BASE[winClass][winRel];
  const solBand = solarisBandFor(solPrio);
  const solInfo = solBand.row;
  const activePrio = os === 'windows' ? winCurr : solPrio;
  const bandMeta = BANDS.find((b) => b.id === selected && b.os === os) ?? null;

  // Nothing selected: no highlighted code, like the detail card's hint.
  const activeMarks = extraMark ? [extraMark] : bandMeta ? bandMeta.marks : [];

  const pickSolRow = (prio: number) => {
    setSolPrio(prio);
    setSelected('ts-ia');
    setTourId(null);
    setExtraMark(null);
  };

  /** A Windows event: new current priority, the code line it runs, and the band it acts on. */
  const winEvent = (ev: WinEvent) => {
    setExtraMark(windowsEventMark(winBase, winCurr, ev));
    setWinCurr(applyWindowsEvent(winBase, winCurr, ev));
    // the card describes the thread the event happened to, as the Solaris buttons do (L-U08-05)
    setSelected(winBase >= 16 ? 'realtime' : 'variable');
  };

  const setWinPair = (cls: WinClass, rel: WinRelative) => {
    const nextBase = WIN32_BASE[cls][rel];
    setWinClass(cls);
    setWinRel(rel);
    setWinCurr(nextBase);
    setExtraMark(null);
    setSelected(nextBase >= 16 ? 'realtime' : 'variable');
  };

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('os.label')}
        value={os}
        onChange={(next) => {
          const nextOs = next as CaseOs;
          setOs(nextOs);
          setTourId(null);
          setExtraMark(null);
          setSelected(nextOs === 'windows' ? 'variable' : 'ts-ia');
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`os.${m}` as StringKey) }))}
      />

      <ScrollArea label={t('diagram.label')} minWidth={minWidthFor(560, 10.5)}>
        <Diagram
          os={os}
          selected={bandMeta ? bandMeta.id : null}
          activePrio={activePrio}
          onSelect={(id) => {
            setExtraMark(null);
            setTourId(null);
            setSelected((s) => (s === id ? null : id));
          }}
          t={t}
          lang={locale}
        />
      </ScrollArea>

      {os === 'windows' ? (
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface-2 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="label">{t('win.title')}</span>
            <span className="font-semibold tabular-nums text-accent">
              {t('win.baseCurr', { base: winBase, curr: winCurr })}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label htmlFor={clsSelectId} className="flex flex-col gap-1 text-muted">
              {t('win.class')}
              <select
                id={clsSelectId}
                className="input text-xs"
                value={winClass}
                onChange={(e) => {
                  setTourId(null);
                  setWinPair(e.target.value as WinClass, winRel);
                }}
              >
                {WIN_CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {t(`win.cls.${c}` as StringKey)}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor={relSelectId} className="flex flex-col gap-1 text-muted">
              {t('win.rel')}
              <select
                id={relSelectId}
                className="input text-xs"
                value={winRel}
                onChange={(e) => {
                  setTourId(null);
                  setWinPair(winClass, e.target.value as WinRelative);
                }}
              >
                {WIN_RELATIVES.map((r) => (
                  <option key={r} value={r}>
                    {t(`win.rel.${r}` as StringKey)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className="btn py-1 text-xs"
              onClick={() => {
                winEvent('io-keyboard');
              }}
            >
              {t('win.btnKey')}
            </button>
            <button
              type="button"
              className="btn py-1 text-xs"
              onClick={() => {
                winEvent('io-disk');
              }}
            >
              {t('win.btnDisk')}
            </button>
            <button
              type="button"
              className="btn py-1 text-xs"
              onClick={() => {
                winEvent('quantum-expire');
              }}
            >
              {t('win.btnDecay')}
            </button>
            <button
              type="button"
              className="btn py-1 text-xs"
              onClick={() => {
                setWinCurr(winBase);
                setExtraMark(null);
              }}
            >
              {t('win.btnReset')}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface-2 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="label">{t('sol.title')}</span>
            <span className="font-semibold tabular-nums text-accent">
              {t('sol.current', { p: solPrio, q: solInfo.quantum })}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs tabular-nums">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="py-1 pr-2 font-medium">{t('sol.prio')}</th>
                  <th className="px-2 font-medium">{t('sol.q')}</th>
                  <th className="px-2 font-medium">{t('sol.onExpire')}</th>
                  <th className="px-2 font-medium">{t('sol.onSleep')}</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {solarisTableRows(solPrio).map((row) => (
                  <tr
                    key={row.prio}
                    onClick={() => pickSolRow(row.prio)}
                    className={`cursor-pointer border-b border-border/60 ${
                      row.current ? 'bg-accent/15 font-semibold text-accent' : 'hover:bg-surface'
                    }`}
                  >
                    <td className="py-1 pr-2">
                      <button
                        type="button"
                        className="rounded px-1 font-mono tabular-nums"
                        aria-pressed={row.current}
                        aria-label={t('sol.rowLabel', { p: row.prio })}
                        onClick={(e) => {
                          e.stopPropagation();
                          pickSolRow(row.prio);
                        }}
                      >
                        {row.prio}
                      </button>
                    </td>
                    <td className="px-2">{row.quantum}</td>
                    <td className="px-2">{row.onExpire}</td>
                    <td className="px-2">{row.onSleep}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="m-0 text-[11px] text-muted">{t('sol.note')}</p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className="btn py-1 text-xs"
              onClick={() => {
                setSolPrio((p) => stepSolarisPrio(p, 'expire').prio);
                setSelected('ts-ia');
                setExtraMark('sol-expire');
              }}
            >
              {t('sol.btnExpire')}
            </button>
            <button
              type="button"
              className="btn py-1 text-xs"
              onClick={() => {
                setSolPrio((p) => stepSolarisPrio(p, 'sleep').prio);
                setSelected('ts-ia');
                setExtraMark('sol-sleep');
              }}
            >
              {t('sol.btnSleep')}
            </button>
          </div>
        </div>
      )}

      <div
        className="min-h-[7rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {bandMeta ? (
          <>
            <p className="m-0 flex flex-wrap items-center gap-2">
              <strong className="text-base">{tl(bandMeta.title)}</strong>
              <span className="rounded-full border border-accent/50 px-2 py-0.5 text-[11px] font-medium text-accent">
                {tl(bandMeta.policy)}
              </span>
            </p>
            <p className="m-0 mt-1.5">
              <InlineCode text={tl(bandMeta.detail)} />
            </p>
          </>
        ) : (
          <p className="m-0 text-muted">{t('detail.hint')}</p>
        )}
      </div>
    </div>
  );

  const tour = (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
      {PRESETS.map((p) => {
        // pressed only while this question is the one last opened; the event buttons it
        // invites (boost, decay, expire, sleep) keep it pressed
        const active = tourId === p.id && os === p.os && selected === p.band;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={active}
            className={`btn justify-start text-left text-sm font-normal ${
              active ? 'border-accent bg-accent/10 text-accent' : ''
            }`}
            onClick={() => {
              setOs(p.os);
              setSelected(p.band);
              setTourId(p.id);
              setExtraMark(null);
              if (p.winClass && p.winRel) {
                setWinPair(p.winClass, p.winRel);
              }
              if (p.solRow !== undefined) {
                setSolPrio(SOLARIS_TS_TABLE[p.solRow]!.prio);
              }
            }}
          >
            {tl(p.question)}
          </button>
        );
      })}
    </div>
  );

  const compare = (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
            <th className="py-1 pr-2 font-medium">{t('cmp.linux')}</th>
            <th className="py-1 pr-2 font-medium">{t('cmp.windows')}</th>
            <th className="py-1 font-medium">{t('cmp.solaris')}</th>
          </tr>
        </thead>
        <tbody>
          {COMPARE.map((k) => (
            <tr key={k} className="border-t border-border/60 align-top">
              <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                {t(`cmp.${k}` as StringKey)}
              </th>
              <td className="py-1.5 pr-2">{t(`cmp.${k}.l` as StringKey)}</td>
              <td className="py-1.5 pr-2">{t(`cmp.${k}.w` as StringKey)}</td>
              <td className="py-1.5">{t(`cmp.${k}.s` as StringKey)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={activeMarks} title="sched_cases.c" />,
        },
        { id: 'tour', label: t('panel.tour'), content: tour },
        { id: 'compare', label: t('panel.compare'), content: compare },
      ]}
    />
  );
}
