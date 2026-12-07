// 화면 아래에 잠깐 떴다가 사라지는 알림
let stack = null;

export function showToast(message) {
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    stack.setAttribute('role', 'status');
    document.body.append(stack);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  stack.append(toast);

  setTimeout(() => toast.classList.add('toast--leave'), 2200);
  setTimeout(() => toast.remove(), 2600);
}
