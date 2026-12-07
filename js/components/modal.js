import { escapeHtml } from '../utils/dom.js';

// 확인 창. await confirmDialog('삭제할까요?') → true / false
export function confirmDialog(message, { okText = '삭제', cancelText = '취소', danger = true } = {}) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'modal';
    dialog.innerHTML = `
      <form method="dialog" class="modal__box">
        <p>${escapeHtml(message)}</p>
        <div class="modal__actions">
          <button class="btn btn--ghost" value="cancel">${escapeHtml(cancelText)}</button>
          <button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" value="ok">${escapeHtml(okText)}</button>
        </div>
      </form>`;

    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'ok');
      dialog.remove();
    });

    document.body.append(dialog);
    dialog.showModal();
  });
}
