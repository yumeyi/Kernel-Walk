import { useI18n } from '@/i18n/I18nProvider';
import { localizeNote } from '@/system/notes';

const CJK = /([⺀-鿿豈-﫿︰-﹏＀-￯]+)/;

/**
 * A scenario value or label, with its plain-language notes translated. It usually sits in a
 * monospace span; Chinese runs switch to the sans font, since monospace spaces CJK too widely.
 */
export function NoteText({ text }: { text: string }) {
  const { locale } = useI18n();
  const parts = localizeNote(text, locale).split(CJK);
  if (parts.length === 1) return <>{parts[0]}</>;
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <span key={i} className="font-sans">
            {p}
          </span>
        ) : (
          p
        ),
      )}
    </>
  );
}
