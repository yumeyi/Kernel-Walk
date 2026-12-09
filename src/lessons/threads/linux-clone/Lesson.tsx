import { useEffect, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { InlineCode } from '@/components/InlineCode';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { code } from './code';
import { Diagram } from './Diagram';
import {
  activeMarks,
  CLONE_FLAGS,
  decodeFlags,
  encodeFlags,
  evaluateClone,
  fixDependencies,
  FLAG_META,
  STRUCT_META,
  type CloneFlagId,
  type CloneFlags,
  type StructId,
} from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function LinuxCloneLesson() {
  const { t: tg, tl, locale, withColon } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  // a hand-picked combination that matches no preset is kept in ?flags= (S-threads-01)
  const [urlFlags, setUrlFlags] = useLessonParam<string>(
    'flags',
    '',
    (raw) => decodeFlags(raw) !== null,
  );
  const [flags, setFlags] = useState<CloneFlags>(
    () =>
      (urlFlags && decodeFlags(urlFlags)) || {
        ...(PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).flags,
      },
  );
  const [activePreset, setActivePreset] = useState<string>(
    () => PRESETS.find((p) => CLONE_FLAGS.every((k) => p.flags[k] === flags[k]))?.id ?? '',
  );
  const [selected, setSelected] = useSelectionParam(Object.keys(STRUCT_META) as StructId[]);
  // ?flags= wins over ?preset= when both are given: the URL then names only what is shown,
  // by the same rule as a flag toggle (L-U05-08).
  useEffect(() => {
    if (!urlFlags) return;
    const matched = PRESETS.find((p) => CLONE_FLAGS.every((k) => p.flags[k] === flags[k]));
    if (matched) {
      setUrlPreset(matched.id);
      setUrlFlags(null);
    } else setUrlPreset(null);
    // once, on mount: later changes go through updateFlags
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const evaluation = evaluateClone(flags);
  const marks = activeMarks(flags, selected);
  const info = selected ? STRUCT_META[selected] : null;

  const updateFlags = (next: CloneFlags) => {
    setFlags(next);
    const matched = PRESETS.find((p) => CLONE_FLAGS.every((k) => p.flags[k] === next[k]));
    if (matched) {
      setActivePreset(matched.id);
      setUrlPreset(matched.id);
      setUrlFlags(null);
    } else {
      setActivePreset('');
      setUrlPreset(null);
      setUrlFlags(encodeFlags(next));
    }
  };

  const toggleFlag = (id: CloneFlagId) => {
    updateFlags({ ...flags, [id]: !flags[id] });
  };

  const kindBadgeClass =
    evaluation.kind === 'invalid'
      ? 'border-err/60 bg-err/10 text-err'
      : evaluation.kind === 'thread'
        ? 'border-accent/60 bg-accent/10 text-accent'
        : evaluation.kind === 'process'
          ? 'border-ok/60 bg-ok/10 text-ok'
          : 'border-warn/60 bg-warn/10 text-warn';

  const stage = (
    <div className="flex flex-col gap-3">
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label={t('presets.label')}
      >
        {PRESETS.map((p) => {
          const on = activePreset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              className={`btn text-xs ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
              onClick={() => {
                setFlags({ ...p.flags });
                setActivePreset(p.id);
                setUrlPreset(p.id);
                setUrlFlags(null);
              }}
            >
              {tl(p.label)}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-surface-2 p-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="label">{t('flags.label')}</span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${kindBadgeClass}`}
          >
            {t(`kind.${evaluation.kind}` as StringKey)}
          </span>
        </div>
        <div className="grid gap-1.5 sm:grid-cols-5" role="group" aria-label={t('flags.label')}>
          {CLONE_FLAGS.map((id) => {
            const on = flags[id];
            const meta = FLAG_META[id];
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                title={tl(meta.summary)}
                className={`btn flex-col items-start gap-0.5 px-2.5 py-1.5 text-left ${
                  on ? 'border-accent bg-accent/10 text-accent' : ''
                }`}
                onClick={() => toggleFlag(id)}
              >
                <span className="font-mono text-xs font-semibold">{meta.cName}</span>
                <span className="text-[11px] text-muted">
                  {on ? t('flags.on') : t('flags.off')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {!evaluation.valid && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-err/60 bg-err/10 px-3 py-2 text-xs text-err"
        >
          <div>
            <p className="m-0 font-semibold">{t('einval.title')}</p>
            <ul className="m-0 mt-1 list-disc pl-4">
              {evaluation.einvalReasons.map((r) => (
                <li key={r}>{t(`einval.${r}` as StringKey)}</li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className="btn border-err/60 text-xs text-err"
            onClick={() => updateFlags(fixDependencies(flags))}
          >
            {t('einval.fix')}
          </button>
        </div>
      )}

      <ScrollArea label={t('diagram.label')} minWidth={minWidthFor(640, 10)}>
        <Diagram
          evaluation={evaluation}
          selected={selected}
          onSelect={(id) => setSelected((s) => (s === id ? null : id))}
          t={t}
          lang={locale}
        />
      </ScrollArea>

      <div
        className="min-h-[8rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {info ? (
          <>
            <p className="m-0 flex flex-wrap items-center gap-2">
              <strong className="text-base">{tl(info.title)}</strong>
              <code className="rounded bg-text/[0.08] px-1.5 py-0.5 font-mono text-xs">
                {info.kernelName}
              </code>
              <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-muted">
                {!evaluation.valid
                  ? t('diagram.einvalBadge')
                  : selected === 'private'
                    ? t('detail.privateTag')
                    : selected === 'mm'
                      ? evaluation.structs.mm === 'shared'
                        ? t('detail.sharedTag')
                        : t('detail.cowTag')
                      : selected === 'tgid'
                        ? evaluation.structs.tgid === 'shared'
                          ? t('detail.sameTgidTag') // a TGID is a number, not a pointer
                          : t('detail.newTag')
                        : evaluation.structs[selected!] === 'shared'
                          ? t('detail.sharedTag')
                          : t('detail.copyTag')}
              </span>
            </p>
            {!evaluation.valid && (
              <p className="m-0 mt-1.5 text-xs font-medium text-err">
                {t('behavior.invalid')} {t('detail.ifValid')}
              </p>
            )}
            <p className="m-0 mt-1.5">
              <InlineCode
                text={
                  selected === 'private'
                    ? tl(info.whenPrivate)
                    : (selected === 'mm' && evaluation.structs.mm === 'shared') ||
                        (selected === 'fs' && evaluation.structs.fs === 'shared') ||
                        (selected === 'files' && evaluation.structs.files === 'shared') ||
                        (selected === 'sighand' && evaluation.structs.sighand === 'shared') ||
                        (selected === 'tgid' && evaluation.structs.tgid === 'shared')
                      ? tl(info.whenShared)
                      : tl(info.whenPrivate)
                }
              />
            </p>
            <p className="m-0 mt-1 text-xs text-muted">
              <strong>{withColon(t('detail.note'))}</strong>
              <InlineCode text={tl(info.note)} />
            </p>
          </>
        ) : (
          <>
            <p className="m-0 text-xs text-muted">{t('detail.hint')}</p>
            {!evaluation.valid ? (
              <p className="m-0 mt-2 text-xs font-medium text-err">{t('behavior.invalid')}</p>
            ) : (
              <>
                <p className="m-0 mt-2 text-xs font-semibold">{t('behavior.title')}</p>
                <dl className="m-0 mt-1 grid gap-1 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold text-muted">
                      <InlineCode text={t('behavior.global')} />
                    </dt>
                    <dd className="m-0">
                      <InlineCode
                        text={
                          evaluation.behaviors.globalVarVisible
                            ? t('behavior.globalYes')
                            : t('behavior.globalNo')
                        }
                      />
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-muted">
                      <InlineCode text={t('behavior.chdir')} />
                    </dt>
                    <dd className="m-0">
                      <InlineCode
                        text={
                          evaluation.behaviors.chdirAffectsParent
                            ? t('behavior.chdirYes')
                            : t('behavior.chdirNo')
                        }
                      />
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-muted">
                      <InlineCode text={t('behavior.close')} />
                    </dt>
                    <dd className="m-0">
                      <InlineCode
                        text={
                          evaluation.behaviors.closeFdAffectsParent
                            ? t('behavior.closeYes')
                            : t('behavior.closeNo')
                        }
                      />
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-muted">
                      <InlineCode text={t('behavior.getpid')} />
                    </dt>
                    <dd className="m-0">
                      <InlineCode
                        text={
                          evaluation.behaviors.sameGetpid
                            ? t('behavior.getpidSame', { tgid: evaluation.childIds.tgid })
                            : t('behavior.getpidDiff', { tgid: evaluation.childIds.tgid })
                        }
                      />
                    </dd>
                  </div>
                </dl>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );

  const effects = (
    <div className="overflow-x-auto">
      {!evaluation.valid && (
        <p className="m-0 mb-2 text-xs font-medium text-err">{t('cmp.invalidNote')}</p>
      )}
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 pr-2 font-medium">{t('cmp.struct')}</th>
            <th className="py-1 pr-2 font-medium">{t('cmp.fork')}</th>
            <th className="py-1 pr-2 font-medium">{t('cmp.now')}</th>
            <th className="py-1 font-medium">{t('cmp.pthread')}</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-border/60">
            <th scope="row" className="py-1.5 pr-2 text-left font-medium">
              {t('cmp.row.mm')}
            </th>
            <td className="py-1.5 pr-2">{t('cmp.cow')}</td>
            <td className="py-1.5 pr-2 font-semibold text-accent">
              {evaluation.structs.mm === 'shared' ? t('cmp.shared') : t('cmp.cow')}
            </td>
            <td className="py-1.5">{t('cmp.shared')}</td>
          </tr>
          <tr className="border-t border-border/60">
            <th scope="row" className="py-1.5 pr-2 text-left font-medium">
              {t('cmp.row.fs')}
            </th>
            <td className="py-1.5 pr-2">{t('cmp.copy')}</td>
            <td className="py-1.5 pr-2 font-semibold text-accent">
              {evaluation.structs.fs === 'shared' ? t('cmp.shared') : t('cmp.copy')}
            </td>
            <td className="py-1.5">{t('cmp.shared')}</td>
          </tr>
          <tr className="border-t border-border/60">
            <th scope="row" className="py-1.5 pr-2 text-left font-medium">
              {t('cmp.row.files')}
            </th>
            <td className="py-1.5 pr-2">{t('cmp.copy')}</td>
            <td className="py-1.5 pr-2 font-semibold text-accent">
              {evaluation.structs.files === 'shared' ? t('cmp.shared') : t('cmp.copy')}
            </td>
            <td className="py-1.5">{t('cmp.shared')}</td>
          </tr>
          <tr className="border-t border-border/60">
            <th scope="row" className="py-1.5 pr-2 text-left font-medium">
              {t('cmp.row.sighand')}
            </th>
            <td className="py-1.5 pr-2">{t('cmp.copy')}</td>
            <td className="py-1.5 pr-2 font-semibold text-accent">
              {evaluation.structs.sighand === 'shared' ? t('cmp.shared') : t('cmp.copy')}
            </td>
            <td className="py-1.5">{t('cmp.shared')}</td>
          </tr>
          <tr className="border-t border-border/60">
            <th scope="row" className="py-1.5 pr-2 text-left font-medium">
              {t('cmp.row.tgid')}
            </th>
            <td className="py-1.5 pr-2">{t('cmp.no')}</td>
            <td className="py-1.5 pr-2 font-semibold text-accent">
              {evaluation.behaviors.sameGetpid ? t('cmp.yes') : t('cmp.no')}
            </td>
            <td className="py-1.5">{t('cmp.yes')}</td>
          </tr>
          <tr className="border-t border-border/60">
            <th scope="row" className="py-1.5 pr-2 text-left font-medium">
              {t('cmp.row.private')}
            </th>
            <td className="py-1.5 pr-2">{t('cmp.private')}</td>
            <td className="py-1.5 pr-2 font-semibold">{t('cmp.private')}</td>
            <td className="py-1.5">{t('cmp.private')}</td>
          </tr>
          <tr className="border-t border-border/60">
            <th scope="row" className="py-1.5 pr-2 text-left font-medium">
              {t('cmp.row.wait')}
            </th>
            <td className="py-1.5 pr-2">{t('cmp.yes')}</td>
            <td className="py-1.5 pr-2 font-semibold text-accent">
              {evaluation.behaviors.reapedByWait ? t('cmp.yes') : t('cmp.no')}
            </td>
            <td className="py-1.5">{t('cmp.no')}</td>
          </tr>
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
          content: <CodePanel code={code} active={marks} title="clone_demo.c" />,
        },
        { id: 'effects', label: t('panel.effects'), content: effects },
      ]}
    />
  );
}
