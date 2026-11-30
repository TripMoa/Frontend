interface CustomAlertProps {
  show: boolean;
  message: string;
  onClose: () => void;
}

// 알림창
function CustomAlert({ show, message, onClose }: CustomAlertProps) {
  if (!show || !message) return null;

  return (
    <div className="tm-overlay" onClick={onClose}>
      <div
        className="tm-modal tm-modal--narrow"
        role="alertdialog"
        aria-modal="true"
        aria-label="알림"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tm-modal__body">
          <div className="tm-confirm">
            <p className="tm-confirm__headline" style={{ whiteSpace: 'pre-line' }}>{message}</p>
          </div>
        </div>

        <div className="tm-modal__foot">
          <button type="button" className="tm-btn tm-btn--primary" onClick={onClose}>확인</button>
        </div>
      </div>
    </div>
  );
}

export default CustomAlert;
