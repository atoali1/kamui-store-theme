import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { CartItem } from '@salla.sa/twilight-theme-engine/types';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { trackCartEdit } from './cartEdits';

/** What Salla's own cart page accepts. */
const ACCEPTED_FILES =
  'image/png, image/jpeg, image/jpg, image/gif, video/*, application/pdf';

interface CartItemExtrasProps {
  item: CartItem;
  /** Sends the item's form, and the note in it, to Salla. */
  onSaveNote: () => Promise<void>;
}

/**
 * The shopper's note and files for one cart item, when the product accepts them. The note is
 * saved on leaving the box, as on Salla's own cart page. A file is uploaded as soon as it is
 * picked, by `<salla-file-upload>` itself.
 */
export function CartItemExtras({ item, onSaveNote }: CartItemExtrasProps) {
  const { t } = useTranslation();
  const id = useId();
  const [noteOpen, setNoteOpen] = useState(!!item.notes);
  const [filesOpen, setFilesOpen] = useState(!!item.attachments?.length);
  const [status, setStatus] = useState<'saved' | 'failed' | null>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const savedNote = useRef(item.notes ?? '');

  if (!item.can_add_note && !item.can_upload_file) return null;

  const toggleNote = () => {
    flushSync(() => setNoteOpen(!noteOpen));
    if (!noteOpen) noteRef.current?.focus();
  };

  const saveNote = async (note: string) => {
    const before = savedNote.current;
    if (note.trim() === before.trim()) return;
    savedNote.current = note;
    setStatus(null);
    try {
      const saving = onSaveNote();
      trackCartEdit(saving);
      await saving;
      setStatus('saved');
    } catch {
      savedNote.current = before;
      setStatus('failed');
    }
  };

  return (
    <div className="cart-item__extras">
      <div className="cart-item__extras-head">
        <span className="cart-item__extras-title">{t('pages.products.attachments')}</span>
        {item.can_add_note && (
          <button
            type="button"
            className="cart-item__extras-button"
            aria-expanded={noteOpen}
            aria-controls={`${id}-note`}
            onClick={toggleNote}
          >
            <i className="sicon-chat-conversation-alt" aria-hidden="true" />
            {t('pages.products.add_note')}
          </button>
        )}
        {item.can_upload_file && (
          <button
            type="button"
            className="cart-item__extras-button"
            aria-expanded={filesOpen}
            aria-controls={`${id}-files`}
            onClick={() => setFilesOpen(!filesOpen)}
          >
            <i className="sicon-paperclip" aria-hidden="true" />
            {t('pages.products.add_file')}
          </button>
        )}
      </div>

      {item.can_add_note && (
        <div id={`${id}-note`} className="cart-item__extras-panel" hidden={!noteOpen}>
          <textarea
            ref={noteRef}
            name="notes"
            rows={3}
            className="cart-item__note"
            aria-label={t('pages.products.notes_placeholder')}
            placeholder={t('pages.products.notes_placeholder')}
            defaultValue={item.notes ?? ''}
            onInput={() => setStatus(null)}
            onBlur={(e) => void saveNote(e.target.value)}
          />
          <p className={`cart-item__note-status${status ? ` is-${status}` : ''}`} role="status">
            {status && t(`kamui.cart.note_${status}`)}
          </p>
        </div>
      )}

      {item.can_upload_file && (
        <div id={`${id}-files`} className="cart-item__extras-panel" hidden={!filesOpen}>
          {/* Raw element, like the options: the wrapper sets its values after the element has
              started, too late for the files the item already has. */}
          <salla-file-upload
            accept={ACCEPTED_FILES}
            className="product-option-uploader"
            cart-item-id={item.id}
            files={JSON.stringify(item.attachments ?? [])}
          >
            <div className="product-option-uploader-placholder">
              <span className="product-option-uploader-placholder-icon">
                <i className="sicon-camera" />
              </span>
              <p className="profile-filepond-placholder-text">
                {t('common.uploader.drag_and_drop')}
              </p>
              <span className="filepond--label-action">{t('common.uploader.browse')}</span>
            </div>
          </salla-file-upload>
        </div>
      )}
    </div>
  );
}
