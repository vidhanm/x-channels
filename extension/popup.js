// The toolbar button: choose a view, choose people, delete the saved posts.
const $ = (id) => document.getElementById(id), store = chrome.storage.local;
const VIEWS = ['Channels', 'Tabs', 'Columns', 'Day page', 'Stories'];

async function draw() {
  const { view = { v: 1, on: true }, my = [], posts = [] } = await store.get(['view', 'my', 'posts']);
  const option = (name, value, checked) => {
    const label = document.createElement('label'), input = document.createElement('input');
    label.className = 'view';
    Object.assign(input, { type: 'radio', name: 'view', value, checked });
    input.onchange = () => store.set({ view: value === 0 ? { ...view, on: false } : { v: value, on: true } });
    label.append(input, name);
    return label;
  };
  $('views').replaceChildren(...VIEWS.map((name, i) => option(name, i + 1, view.on && view.v === i + 1)), option('Normal X', 0, !view.on));
  $('people').replaceChildren(...my.map((name) => {
    const li = document.createElement('li'), remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove @${name}`);
    remove.onclick = () => store.set({ my: my.filter((n) => n !== name) });
    li.append(`@${name}`, remove);
    return li;
  }));
  $('count').textContent = `${posts.length.toLocaleString('en-US')} ${posts.length === 1 ? 'post' : 'posts'} saved here`;
}

document.querySelector('form').onsubmit = async (e) => {
  e.preventDefault();
  const typed = $('name').value.trim().replace(/^(https?:\/\/)?(www\.)?(x|twitter)\.com\//, '').replace(/^@/, '').replace(/[/?].*$/, '');
  if (!/^\w{1,15}$/.test(typed)) { $('wrong').textContent = 'Type an X name, for example @jack.'; return; }
  const { my = [], posts = [] } = await store.get(['my', 'posts']);
  // X names ignore capital letters, but the saved posts keep them.
  const name = posts.find((p) => p.h.toLowerCase() === typed.toLowerCase())?.h ?? typed;
  if (!my.some((n) => n.toLowerCase() === name.toLowerCase())) await store.set({ my: [...my, name] });
  $('name').value = ''; $('wrong').textContent = '';
};

let sure = false;
$('forget').onclick = async () => {
  if (!sure) { sure = true; $('forget').textContent = 'Click again to delete'; return; }
  sure = false; $('forget').textContent = 'Delete posts';
  await store.set({ forget: Date.now() });
  await store.remove(['posts', 'moved']);
};
store.onChanged.addListener(draw);
draw();
