const pill = document.getElementById('pill');
const input = document.getElementById('edit');
let editing = null;
function show(isEditing) {
  input.hidden = !isEditing;
  pill.hidden = isEditing;
}
function done(value) {
  if (!editing) return;
  const id = editing;
  editing = null;
  show(false);
  window.accounts.rename(id, value);
}
window.accounts.onUpdate(state => {
  const active = state.accounts.find(a => a.id === state.active);
  document.getElementById('name').textContent = active.name;
  // Kropka: coś czeka na innym koncie.
  document.getElementById('dot').hidden = !state.accounts.some(a => a.id !== state.active && a.unread);
  if (state.editing) {
    editing = state.editing;
    input.value = state.accounts.find(a => a.id === editing).name;
    show(true);
    input.select();
  }
});
input.onkeydown = e => {
  if (e.key === 'Enter') done(input.value);
  if (e.key === 'Escape') done('');
};
input.onblur = () => done(input.value);
pill.onclick = () => window.accounts.menu();
