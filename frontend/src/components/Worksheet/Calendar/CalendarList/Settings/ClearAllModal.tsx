import { Button, Modal, Spinner } from 'react-bootstrap';

function ClearAllModal({
  show,
  busy,
  courseCount,
  onClose,
  onConfirm,
}: {
  readonly show: boolean;
  readonly busy: boolean;
  readonly courseCount: number;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
}) {
  return (
    <Modal show={show} onHide={() => !busy && onClose()} centered>
      <Modal.Header closeButton>
        <Modal.Title>Clear All Classes</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <p>
          Are you sure you want to{' '}
          {courseCount === 1 ? (
            <>remove this class</>
          ) : (
            <>
              remove all <strong>{courseCount} classes</strong>
            </>
          )}{' '}
          from this worksheet?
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
            'Clear All'
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default ClearAllModal;
