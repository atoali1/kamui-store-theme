import { useEffect, useEffectEvent, useId, useRef, type ReactNode, type RefObject } from 'react';
import { SallaFilters } from '@salla.sa/twilight-components-react/filters';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import type { Filter } from '@salla.sa/twilight-theme-engine/api/product';
import { CloseIcon } from '../../icons';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import { useScrollLock } from '../../../hooks/useScrollLock';
import type { AppliedFilter, FilterRef } from './listingData';

/** The parts of the `<salla-filters>` element the page calls. */
export interface SallaFiltersElement extends HTMLElement {
  removeFilter?: (filter: FilterRef) => void;
  resetFilters?: () => void;
}

/**
 * The frame of the filters: a card beside the products on desktop, a sheet from the bottom of
 * the screen below 1024px (`open`). One element for both, so the choices never get out of step.
 */
export function FilterPanel({
  open,
  onClose,
  onReset,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Shows "reset" in the heading. */
  onReset?: () => void;
  /** Stays at the end of the sheet; the card beside the products has none. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useScrollLock(open);
  useDialogFocus(panelRef, open);

  const close = useEffectEvent(onClose);
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onChange = () => desktop.matches && close();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
    desktop.addEventListener('change', onChange);
    document.addEventListener('keydown', onKey);
    return () => {
      desktop.removeEventListener('change', onChange);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <aside className={`kamui-filters${open ? ' is-open' : ''}`} aria-labelledby={titleId}>
      <div className="kamui-filters__backdrop" role="presentation" onClick={onClose} />
      <div
        ref={panelRef}
        className="kamui-filters__panel"
        tabIndex={-1}
        role={open ? 'dialog' : undefined}
        aria-modal={open || undefined}
        aria-labelledby={open ? titleId : undefined}
      >
        <div className="kamui-filters__head">
          <h2 id={titleId}>{t('kamui.listing.filter_panel', 'Filter accounts')}</h2>
          {onReset && (
            <button type="button" className="kamui-filters__reset" onClick={onReset}>
              {t('kamui.filter.reset')}
            </button>
          )}
          <button
            type="button"
            className="kamui-filters__close"
            aria-label={t('blocks.header.close', 'Close')}
            onClick={onClose}
          >
            <CloseIcon aria-hidden="true" />
          </button>
        </div>
        {children}
        {footer && <div className="kamui-filters__foot">{footer}</div>}
      </div>
    </aside>
  );
}

/** Salla's own filters; `elementRef` is the element the page's chips call. */
export function SallaFilterFields({
  filters,
  elementRef,
}: {
  filters: Filter[];
  elementRef: RefObject<SallaFiltersElement | null>;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    elementRef.current = boxRef.current?.querySelector('salla-filters') ?? null;
  });
  return (
    <div ref={boxRef}>
      <SallaFilters id="filters-menu" filters={filters as never} />
    </div>
  );
}

/** What is filtered now, each choice with its own way out. */
export function AppliedFilters({
  items,
  onRemove,
  onClear,
}: {
  items: AppliedFilter[];
  onRemove: (item: AppliedFilter) => void;
  onClear: () => void;
}) {
  const { t } = useTranslation();
  const remove = t('kamui.listing.remove_filter', 'Remove');

  return (
    <ul className="kamui-chips" aria-label={t('kamui.listing.applied_filters', 'Applied filters')}>
      {items.map((item) => (
        <li key={`${item.group}:${item.value}`}>
          <button
            type="button"
            className="kamui-chip"
            aria-label={`${remove} ${item.group}: ${item.value}`}
            onClick={() => onRemove(item)}
          >
            <span>
              {item.group}: <b>{item.value}</b>
            </span>
            <CloseIcon aria-hidden="true" />
          </button>
        </li>
      ))}
      <li>
        <button type="button" className="kamui-chip is-clear" onClick={onClear}>
          {t('kamui.listing.clear_filters', 'Clear filters')}
        </button>
      </li>
    </ul>
  );
}
