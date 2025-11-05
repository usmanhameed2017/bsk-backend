import { Modal } from 'react-bootstrap';
import styles from './style.module.css';
import { webLogo } from '../../constants';

function ModalBS({ children, showModal, handleCloseModal, modalTitle, modalSize = "md" }) 
{
  return (
        <>
            {/* Modal */}
            <Modal animation backdrop="static" scrollable size={modalSize} show={showModal} onHide={handleCloseModal} className={styles.modal}>
                {/* Modal Header */}
                <Modal.Header closeButton className={styles.modalHeader}>
                    <img src={webLogo} alt="SnapFresh Logo" className="brand-logo" style={{ width:"120px" }}></img>
                    <Modal.Title className="ms-auto">
                        <h4 className={styles.modalTitle}> { modalTitle } </h4>
                    </Modal.Title>
                </Modal.Header>

                {/* Modal Body */}
                <Modal.Body className={styles.modalBody}> { children } </Modal.Body>
            </Modal>
        </>
    );
}

export default ModalBS;