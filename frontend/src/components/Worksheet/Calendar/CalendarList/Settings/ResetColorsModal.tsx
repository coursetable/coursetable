import { Button, Modal, Spinner } from 'react-bootstrap';

function ResetColorsModal({
  show,
  busy,
  savedLockCustomColors,
  onClose,
  onConfirm,
}: {
  readonly show: boolean;
  readonly busy: boolean;
  readonly savedLockCustomColors: boolean;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
}) {
  return (
    <Modal show={show} onHide={() => !busy && onClose()} centered>
      <Modal.Header closeButton>
        <Modal.Title>Reset Colors</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <p>
          Switch this worksheet to the <strong>Classic</strong> theme?{' '}
          {savedLockCustomColors
            ? 'Classes with custom colors keep them, since they’re locked.'
            : 'Every class, including ones with custom colors, will get a Classic color.'}
        </p>
        <p className="text-muted small mb-0">This action cannot be undone.</p>
      </Modal.Body>

      <Modal.Footer>
        <Button variant="secondary" onClick={() => onClose()} disabled={busy}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={onConfirm}
          disabled={busy}
          style={{ minWidth: '4rem' }}
        >
          {busy ? (
            <div className="ms-auto">
              <Spinner size="sm" />
            </div>
          ) : (
            'Reset'
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default ResetColorsModal;
