import { addTask } from '../models/task.js';

export function quickAddForm() {
  return `
    <form class="quick-add" data-quick-add>
      <input name="title" id="quick-add-input" class="input quick-add__input"
             placeholder="할 일 추가 — #태그 로 분류할 수 있어요" autocomplete="off" required>
      <input name="due" type="date" class="input quick-add__date" aria-label="마감일">
      <button class="btn btn--primary">추가</button>
    </form>`;
}

export function bindQuickAdd(root) {
  const form = root.querySelector('[data-quick-add]');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const task = await addTask(form.elements.title.value, { due_date: form.elements.due.value || null });
    // 추가하면 화면이 다시 그려지므로, 새로 그려진 입력칸에 포커스를 돌려준다
    if (task) document.getElementById('quick-add-input')?.focus();
  });
}
