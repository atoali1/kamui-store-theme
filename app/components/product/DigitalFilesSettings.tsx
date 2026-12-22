import type { ReactNode } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

export interface DigitalFilesSettingsProps {
  /** Number of digital files included */
  count?: number;
  /** Allowed file formats (array or comma-separated string) */
  formats?: string | string[];
  /** Download expiration period */
  download_period?: string;
  /** Whether customer has access to future files */
  access_new_files?: boolean;
}

export function DigitalFilesSettings({
  count,
  formats,
  download_period,
  access_new_files,
}: DigitalFilesSettingsProps) {
  const { t } = useTranslation();

  // Return null if no settings provided
  const hasSettings = count || formats || download_period || access_new_files;
  if (!hasSettings) {
    return null;
  }

  const formatsDisplay = Array.isArray(formats) ? formats.join(', ') : formats || '-';

  const rows: { icon: string; label: string; value: ReactNode }[] = [
    {
      icon: 'sicon-page',
      label: t('pages.products.number_of_files', 'Number of Files'),
      value: count || '-',
    },
    {
      icon: 'sicon-file-archive',
      label: t('pages.products.file_formats', 'File Formats'),
      value: formatsDisplay,
    },
    {
      icon: 'sicon-calendar',
      label: t('pages.products.file_expiration_period', 'File Expiration Period'),
      value: download_period || '-',
    },
  ];
  if (access_new_files) {
    rows.push({
      icon: 'sicon-rotate',
      label: t('pages.products.free_access_to_new_files', 'Free Access to New Files'),
      value: <i className="sicon-check-circle" />,
    });
  }

  return (
    <section className="product-panel">
      <ul className="product-panel__rows">
        {rows.map((row) => (
          <li key={row.icon} className="product-panel__row">
            <span className="product-panel__label">
              <i className={row.icon} aria-hidden="true" />
              {row.label}
            </span>
            <span>{row.value}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
