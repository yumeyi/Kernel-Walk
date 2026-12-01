import { useContext, type ReactNode } from 'react';
import { TryItJumpContext } from './tryItContext';
import { useI18n } from '@/i18n/I18nProvider';

const STYLES = {
  info: 'border-accent/50 bg-accent/5',
  tip: 'border-ok/50 bg-ok/5',
  warn: 'border-warn/60 bg-warn/5',
} as const;

/** Callout box for MDX content. */
export function Note({
  kind = 'info',
  title,
  children,
}: {
  kind?: keyof typeof STYLES;
  title?: string;
  children: ReactNode;
}) {
  const jump = useContext(TryItJumpContext);
  return (
    <aside className={`my-4 rounded-lg border-l-4 px-4 py-3 ${STYLES[kind]}`}>
      {title && <p className="m-0 mb-1 font-semibold">{title}</p>}
      <div className="[&>p:first-child]:mt-0 [&>p:last-child]:mb-0">{children}</div>
      {kind === 'tip' && jump && <JumpButton onClick={jump} />}
    </aside>
  );
}

function JumpButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button type="button" className="btn mt-2 py-1 text-xs" onClick={onClick}>
      {t('lesson.tryItJump')}
    </button>
  );
}
