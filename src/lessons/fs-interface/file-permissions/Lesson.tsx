import { useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { Metric, MetricGrid } from '@/components/Metric';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import {
  ACTORS,
  BITS,
  WANTS,
  aclCheck,
  applyUmask,
  canDelete,
  check,
  clampMode,
  effectiveIds,
  lsString,
  octal,
  parseOctal,
  rwx,
  toggle,
  type Acl,
  type FileKind,
  type Want,
} from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const CLASSES = [
  { id: 'owner', shift: 6 },
  { id: 'group', shift: 3 },
  { id: 'other', shift: 0 },
] as const;
const SPECIAL = [
  { id: 'setuid', bit: BITS.setuid },
  { id: 'setgid', bit: BITS.setgid },
  { id: 'sticky', bit: BITS.sticky },
] as const;

export default function FilePermissionsLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const init = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [active, setActive] = useState<string>(urlPreset);
  const [mode, setMode] = useState(init.mode);
  const [kind, setKind] = useState<FileKind>(init.kind);
  const [umask, setUmask] = useState(init.umask);
  const [aclMask, setAclMask] = useState(init.aclMask);
  const [draft, setDraft] = useState<string | null>(null);
  const [umaskDraft, setUmaskDraft] = useState<string | null>(null);
  const octalId = useId();
  const umaskId = useId();

  const custom = () => {
    setActive('');
    setUrlPreset(null);
  };
  const setModeCustom = (m: number) => {
    custom();
    setMode(clampMode(m));
  };

  const ls = lsString(mode, kind);
  const digit = (shift: number) => (mode >> shift) & 7;
  const special = (mode >> 9) & 7;

  const acl: Acl = useMemo(
    () => ({
      ownerPerm: 6,
      namedUsers: [{ uid: 1001, perm: 6 }],
      groupPerm: 4,
      mask: aclMask,
      otherPerm: 0,
    }),
    [aclMask],
  );

  const stage = (
    <div className="flex flex-col gap-4">
      <ScenarioTabs
        label={t('in.kind')}
        value={kind}
        onChange={(k) => {
          custom();
          setKind(k as FileKind);
        }}
        scenarios={(['file', 'dir'] as const).map((k) => ({
          id: k,
          label: t(`kind.${k}` as StringKey),
        }))}
      />
      <MetricGrid>
        <Metric label={t('m.ls')} value={<span className="font-mono text-base">{ls}</span>} />
        <Metric label={t('m.octal')} value={<span className="font-mono">{octal(mode)}</span>} />
      </MetricGrid>
      <div className="overflow-x-auto">
        <table className="border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-1 pr-3 font-medium" />
              {WANTS.map((w) => (
                <th key={w} className="px-2 py-1 font-medium">
                  {t(`bits.${w}` as StringKey)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CLASSES.map((c) => (
              <tr key={c.id} className="border-t border-border/60">
                <th scope="row" className="py-1.5 pr-3 text-left text-xs font-semibold">
                  {t(`bits.${c.id}` as StringKey)}
                </th>
                {WANTS.map((w) => {
                  const bitv = (w === 'r' ? 4 : w === 'w' ? 2 : 1) << c.shift;
                  return (
                    <td key={w} className="px-2 py-1.5">
                      <input
                        type="checkbox"
                        aria-label={`${t(`bits.${c.id}` as StringKey)} ${t(`bits.${w}` as StringKey)}`}
                        checked={(mode & bitv) !== 0}
                        onChange={() => setModeCustom(toggle(mode, bitv))}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <fieldset className="m-0 flex flex-wrap items-center gap-4 border-0 p-0">
        <legend className="label mb-1 p-0">{t('bits.special')}</legend>
        {SPECIAL.map((s) => (
          <label key={s.id} className="flex items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              checked={(mode & s.bit) !== 0}
              onChange={() => setModeCustom(toggle(mode, s.bit))}
            />
            {t(`bits.${s.id}` as StringKey)}
          </label>
        ))}
      </fieldset>
      <FormulaView
        caption={t('f.title')}
        lines={[
          { rhs: t('f.digit') },
          ...CLASSES.map((c) => {
            const parts = [4, 2, 1].map((v) => ((digit(c.shift) & v) !== 0 ? `${v}` : '0'));
            return {
              lhs: t(`bits.${c.id}` as StringKey),
              rhs: t('f.line', {
                label: rwx(digit(c.shift)),
                sum: parts.join(' + '),
                digit: digit(c.shift),
              }),
            };
          }),
          { rhs: t('f.special') },
          {
            lhs: t('bits.special'),
            rhs: t('f.line', {
              label: SPECIAL.map((b, i) => ((mode & b.bit) !== 0 ? 'sst'[i] : '-')).join(''),
              sum: SPECIAL.map((b, i) => ((mode & b.bit) !== 0 ? `${4 >> i}` : '0')).join(' + '),
              digit: special,
            }),
          },
          {
            lhs: octal(mode),
            op: '=',
            rhs: `${special}${digit(6)}${digit(3)}${digit(0)}`,
            result: true,
          },
        ]}
      />
      <section aria-label={t('who.title')} className="flex flex-col gap-2">
        <h3 className="label m-0">{t('who.title')}</h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 pr-2 font-medium">{t('who.user')}</th>
                <th className="py-1 pr-2 font-medium">{t('who.class')}</th>
                {WANTS.map((w) => (
                  <th key={w} className="py-1 pr-2 font-medium">
                    {t(`who.${kind}.${w}` as StringKey)}
                  </th>
                ))}
                {kind === 'dir' && <th className="py-1 font-medium">{t('who.delete')}</th>}
                {kind === 'file' && <th className="py-1 font-medium">{t('who.execHead')}</th>}
              </tr>
            </thead>
            <tbody>
              {ACTORS.map((a) => {
                const bits = WANTS.map((w: Want) => check(mode, a, w, kind));
                // creating or deleting an entry needs the directory's w AND x bits (POSIX)
                const decisions =
                  kind === 'dir'
                    ? bits.map((d, i) =>
                        WANTS[i] === 'w'
                          ? { ...d, allowed: d.allowed && bits[WANTS.indexOf('x')]!.allowed }
                          : d,
                      )
                    : bits;
                const canRun = bits[WANTS.indexOf('x')]!.allowed;
                const ids = effectiveIds(mode, a);
                return (
                  <tr key={a.id} className="border-t border-border/60">
                    <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                      {a.name} <span className="font-mono text-muted">({a.uid})</span>
                    </th>
                    <td className="py-1.5 pr-2">
                      {t(`who.class.${decisions[0]!.cls}` as StringKey)}
                    </td>
                    {decisions.map((d, i) => (
                      <td
                        key={i}
                        className={`py-1.5 pr-2 font-semibold ${d.allowed ? 'text-ok' : 'text-err'}`}
                      >
                        {d.allowed ? '✓ ' : '✗ '}
                        {t(d.allowed ? 'who.allowed' : 'who.denied')}
                      </td>
                    ))}
                    {kind === 'dir' && (
                      <td
                        className={`py-1.5 font-semibold ${canDelete(mode, a, 1001) ? 'text-ok' : 'text-err'}`}
                      >
                        {canDelete(mode, a, 1001) ? '✓ ' : '✗ '}
                        {t(canDelete(mode, a, 1001) ? 'who.allowed' : 'who.denied')}
                      </td>
                    )}
                    {kind === 'file' && (
                      <td className="py-1.5 font-mono">
                        {/* no execute permission: the program never runs, so it has no identity */}
                        {canRun
                          ? `uid ${ids.uid}${mode & BITS.setgid ? ` gid ${ids.gid}` : ''}`
                          : '—'}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="m-0 text-xs text-muted">
          {/* every hint that applies, side by side */}
          {[
            // group or others have a bit the owner lacks: the owner class still wins
            (digit(3) | digit(0)) & ~digit(6) ? t('who.note.owner') : '',
            kind === 'dir' && mode & BITS.sticky ? t('who.note.sticky') : '',
            // setuid only matters when a regular file is executed; Linux ignores it on directories
            kind === 'file' && mode & BITS.setuid ? t('who.note.setuid') : '',
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
      </section>
    </div>
  );

  const inputs = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('in.preset')}
        value={active}
        onChange={(id) => {
          const p = PRESETS.find((x) => x.id === id)!;
          setActive(id);
          setUrlPreset(id);
          setMode(p.mode);
          setKind(p.kind);
          setUmask(p.umask);
          setAclMask(p.aclMask);
          setDraft(null);
          setUmaskDraft(null);
        }}
        scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
      />
      <div className="flex flex-col gap-1">
        <label htmlFor={octalId} className="text-xs text-muted">
          {t('in.octal')}
        </label>
        <input
          id={octalId}
          className="input w-28 font-mono"
          inputMode="numeric"
          value={draft ?? octal(mode)}
          aria-describedby={`${octalId}-hint`}
          // Text that is not 1–4 octal digits is not applied: say so, as the umask box does.
          aria-invalid={
            draft !== null && draft.trim() !== '' && parseOctal(draft) === null ? true : undefined
          }
          onChange={(e) => {
            setDraft(e.target.value);
            const v = parseOctal(e.target.value);
            if (v !== null) setModeCustom(v);
          }}
          onBlur={() => setDraft(null)}
        />
        <span id={`${octalId}-hint`} className="text-xs text-muted">
          {t('in.octalHint')}
        </span>
      </div>
    </div>
  );

  const u = applyUmask(umask);
  const umaskPanel = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={umaskId} className="text-xs text-muted">
          {t('u.in')}
        </label>
        <input
          id={umaskId}
          className="input w-28 font-mono"
          inputMode="numeric"
          value={umaskDraft ?? umask.toString(8).padStart(4, '0')}
          // Text that is not a umask (above 0777, or not octal) is not applied: say so.
          aria-invalid={
            umaskDraft !== null &&
            umaskDraft.trim() !== '' &&
            !((parseOctal(umaskDraft) ?? Infinity) <= 0o777)
              ? true
              : undefined
          }
          onChange={(e) => {
            setUmaskDraft(e.target.value);
            const v = parseOctal(e.target.value);
            if (v !== null && v <= 0o777) {
              custom();
              setUmask(v);
            }
          }}
          onBlur={() => setUmaskDraft(null)}
        />
      </div>
      <FormulaView
        caption={t('u.title')}
        lines={[
          {
            lhs: t('u.file'),
            rhs: t('u.line', {
              base: '0666',
              umask: umask.toString(8).padStart(4, '0'),
              result: octal(u.file),
            }),
          },
          { rhs: lsString(u.file, 'file'), result: true },
          {
            lhs: t('u.dir'),
            rhs: t('u.line', {
              base: '0777',
              umask: umask.toString(8).padStart(4, '0'),
              result: octal(u.dir),
            }),
          },
          { rhs: lsString(u.dir, 'dir'), result: true },
        ]}
      />
      <p className="m-0 text-xs text-muted">{t('u.note')}</p>
    </div>
  );

  const aclPanel = (
    <div className="flex flex-col gap-3">
      <p className="m-0 font-mono text-xs">{t('acl.intro', { mask: rwx(aclMask) })}</p>
      <fieldset className="m-0 flex flex-wrap items-center gap-4 border-0 p-0">
        <legend className="label mb-1 p-0">{t('acl.mask')}</legend>
        {WANTS.map((w) => {
          const b = w === 'r' ? 4 : w === 'w' ? 2 : 1;
          return (
            <label key={w} className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={(aclMask & b) !== 0}
                onChange={() => {
                  custom();
                  setAclMask(aclMask ^ b);
                }}
              />
              {t(`bits.${w}` as StringKey)}
            </label>
          );
        })}
      </fieldset>
      <p className="m-0 text-xs">
        {t('acl.eff', { eff: rwx(6 & aclMask), geff: rwx(4 & aclMask) })}
      </p>
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 pr-2 font-medium">{t('who.user')}</th>
            {WANTS.map((w) => (
              <th key={w} className="py-1 pr-2 font-medium">
                {t(`bits.${w}` as StringKey)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ACTORS.map((a) => (
            <tr key={a.id} className="border-t border-border/60">
              <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                {a.name}
              </th>
              {WANTS.map((w) => {
                const d = aclCheck(acl, a, w);
                return (
                  <td
                    key={w}
                    className={`py-1.5 pr-2 font-semibold ${d.allowed ? 'text-ok' : 'text-err'}`}
                  >
                    {d.allowed ? '✓' : '✗'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="m-0 text-xs text-muted">{t('acl.note')}</p>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
        { id: 'umask', label: t('panel.umask'), content: umaskPanel },
        { id: 'acl', label: t('panel.acl'), content: aclPanel },
      ]}
    />
  );
}
