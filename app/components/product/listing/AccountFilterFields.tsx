import {
  useEffect,
  useEffectEvent,
  useId,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { KAMUI_EX_CHARACTERS, KAMUI_ICONS, kamuiExMini } from '../../home/kamui/kamuiAssets';
import {
  EX_TIERS,
  HYPER_RANGE,
  MINIMUMS,
  type AccountFilter,
  type MinimumKey,
} from './accountFilter';
import { charactersForQuery, rememberCharacter, usePickedCharacter } from './listingData';

const FIRST_CHARACTERS = 16;
const LABEL_ICONS: Partial<Record<MinimumKey, string>> = {
  gems: KAMUI_ICONS.diamond,
  stones: KAMUI_ICONS.fragment,
  hyper: KAMUI_ICONS.hyperBoost,
};

function Group({ label, icon, children }: { label: string; icon?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="kamui-af__group" role="group" aria-labelledby={id}>
      <span className="kamui-af__label" id={id}>
        {icon && <img src={icon} alt="" width={18} height={18} />}
        {label}
      </span>
      {children}
    </div>
  );
}

/** One choice out of a few; the first pill takes the choice back. */
function Pills<T extends string | number>({
  value,
  options,
  all,
  columns,
  onChange,
}: {
  value: T | '';
  options: { value: T; label: ReactNode }[];
  all: string;
  columns?: 3;
  onChange: (value: T | '') => void;
}) {
  return (
    <div className={`kamui-af__pills${columns ? ' is-three' : ''}`}>
      {[{ value: '' as const, label: all }, ...options].map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Accounts with at least this many Hyper Boosts. The list follows once the thumb rests. */
function HyperSlider({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<number | null>(null);
  const commit = useEffectEvent(onChange);

  useEffect(() => {
    if (draft === null) return;
    const timer = setTimeout(() => {
      commit(draft);
      setDraft(null);
    }, 150);
    return () => clearTimeout(timer);
  }, [draft]);

  const shown = draft ?? value;
  const text = shown ? `${shown} ${t('kamui.filter.or_more')}` : t('kamui.filter.all');
  return (
    <Group label={t('kamui.filter.hyper_label')} icon={LABEL_ICONS.hyper}>
      <div className="kamui-af__range">
        <output>{text}</output>
        <input
          type="range"
          min={0}
          max={HYPER_RANGE.max}
          step={HYPER_RANGE.step}
          value={shown}
          aria-label={t('kamui.filter.hyper_label')}
          aria-valuetext={text}
          style={{ '--kamui-fill': `${(shown / HYPER_RANGE.max) * 100}%` } as CSSProperties}
          onChange={(event) => setDraft(Number(event.target.value))}
        />
        <div aria-hidden="true">
          <span>0</span>
          <span>{HYPER_RANGE.max}</span>
        </div>
      </div>
    </Group>
  );
}

/** Each character opens the store's own search for its name, as the strip's do. */
function Characters({ query }: { query: string }) {
  const { t } = useTranslation();
  const picked = usePickedCharacter(query);
  const [word, setWord] = useState('');
  const [showAll, setShowAll] = useState(false);

  const needle = word.trim().toLowerCase();
  const matches = charactersForQuery(query);
  const active = picked && matches.includes(picked) ? [picked] : matches;
  const found = needle
    ? KAMUI_EX_CHARACTERS.filter(({ id, query: search }) =>
        `${t(`kamui.ex.${id}`)} ${search}`.toLowerCase().includes(needle)
      )
    : KAMUI_EX_CHARACTERS;
  const shown =
    needle || showAll
      ? found
      : found.filter(({ id }, index) => index < FIRST_CHARACTERS || active.includes(id));

  return (
    <Group label={t('kamui.filter.characters')}>
      <input
        type="search"
        className="kamui-af__input"
        value={word}
        placeholder={t('kamui.filter.character_search')}
        aria-label={t('kamui.filter.character_search')}
        onChange={(event) => setWord(event.target.value)}
      />
      <div className="kamui-af__characters">
        {shown.map(({ id, query: search }) => (
          <Link
            key={id}
            to={`/search?q=${encodeURIComponent(search)}`}
            className={active.includes(id) ? 'is-active' : undefined}
            aria-label={t(`kamui.ex.${id}`)}
            title={t(`kamui.ex.${id}`)}
            preload={false}
            onClick={() => rememberCharacter(id)}
          >
            <img
              src={kamuiExMini(id)}
              alt=""
              width={44}
              height={44}
              loading="lazy"
              decoding="async"
            />
          </Link>
        ))}
        {!shown.length && <p>{t('kamui.filter.character_none')}</p>}
      </div>
      {!needle && (
        <button
          type="button"
          className="kamui-af__more"
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}
        >
          {showAll
            ? t('kamui.filter.show_less')
            : `${t('kamui.filter.show_all')} (${KAMUI_EX_CHARACTERS.length})`}
        </button>
      )}
    </Group>
  );
}

/**
 * The Kamui filter: system, gems, gold stones, EX count, characters, Hyper Boost, price and stock. BF, rank
 * and support show once a product of the list mentions them (`known`).
 */
export function AccountFilterFields({
  filter,
  onChange,
  known,
  accounts,
  showOs,
  showCharacters,
  query = '',
}: {
  filter: AccountFilter;
  onChange: (filter: AccountFilter) => void;
  known: Set<MinimumKey>;
  /** False in the sections that sell no accounts: price and stock only. */
  accounts: boolean;
  showOs: boolean;
  showCharacters: boolean;
  /** The words of a search page. */
  query?: string;
}) {
  const { t } = useTranslation();
  const all = t('kamui.filter.all');

  const minimum = (key: keyof typeof MINIMUMS) => (
    <Group key={key} label={t(`kamui.filter.${key}_label`)} icon={LABEL_ICONS[key]}>
      <Pills<number>
        value={filter.min[key] ?? ''}
        all={all}
        options={MINIMUMS[key].map((value) => ({ value, label: <bdi dir="ltr">{value}+</bdi> }))}
        onChange={(value) =>
          onChange({ ...filter, min: { ...filter.min, [key]: value || undefined } })
        }
      />
    </Group>
  );

  const price = (key: 'priceFrom' | 'priceTo', label: string) => (
    <input
      type="text"
      inputMode="numeric"
      className="kamui-af__input"
      value={filter[key]}
      placeholder={label}
      aria-label={`${t('kamui.filter.price')}: ${label}`}
      onChange={(event) =>
        onChange({ ...filter, [key]: event.target.value.replace(/\D/g, '').slice(0, 7) })
      }
    />
  );

  return (
    <div className="kamui-af">
      {accounts && showOs && (
        <Group label={t('kamui.filter.os')}>
          <Pills
            columns={3}
            value={filter.os}
            all={all}
            options={[
              { value: 'android', label: t('kamui.filter.android') },
              { value: 'ios', label: t('kamui.filter.ios') },
            ]}
            onChange={(os) => onChange({ ...filter, os })}
          />
        </Group>
      )}
      {accounts && minimum('gems')}
      {accounts && minimum('stones')}
      {accounts && (
        <Group label={t('kamui.filter.ex_label')}>
          <Pills
            value={filter.tier}
            all={all}
            options={EX_TIERS.map((value) => ({
              value,
              label: <bdi dir="ltr">{value.replace('-', '–')} EX</bdi>,
            }))}
            onChange={(tier) => onChange({ ...filter, tier })}
          />
        </Group>
      )}
      {accounts && showCharacters && <Characters query={query} />}
      {accounts && (['bf', 'rank', 'support'] as const).filter((key) => known.has(key)).map(minimum)}
      {accounts && (
        <HyperSlider
          value={filter.min.hyper ?? 0}
          onChange={(hyper) =>
            onChange({ ...filter, min: { ...filter.min, hyper: hyper || undefined } })
          }
        />
      )}
      <Group label={t('kamui.filter.price')}>
        <div className="kamui-af__price">
          {price('priceFrom', t('kamui.filter.from'))}
          <span aria-hidden="true">—</span>
          {price('priceTo', t('kamui.filter.to'))}
        </div>
      </Group>
      <label className="kamui-af__switch">
        <input
          type="checkbox"
          checked={filter.available}
          onChange={(event) => onChange({ ...filter, available: event.target.checked })}
        />
        <span>{t('kamui.filter.available_only')}</span>
      </label>
    </div>
  );
}
