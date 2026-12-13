import { chronicle, vaultMemory, paintPortrait } from './chronicle.js';
import './memory-gallery.css';

export function createGallery(card) {
  const portrait = document.createElement('div');
  portrait.className = 'memory-art';
  card.prepend(portrait);
  const book = document.createElement('button');
  book.id = 'memory-book';
  book.title = 'Recovered memories (L)';
  book.setAttribute('aria-label', book.title);
  book.hidden = true;
  book.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"/></svg>';
  const gallery = document.createElement('dialog');
  gallery.id = 'memory-gallery';
  gallery.setAttribute('aria-label','Recovered memories');
  gallery.innerHTML = '<div class="memory-art"></div><section><header></header><h2></h2><p></p><div class="sources"></div><footer><button aria-label="Previous memory">‹</button><span></span><button aria-label="Next memory">›</button></footer></section><button class="close-book" aria-label="Close memories">×</button>';
  document.body.append(book,gallery);
  const find = sel => gallery.querySelector(sel);
  let pages = [], index = 0, lastKey, lastCard;
  const render = n => {
    index = (n + pages.length) % pages.length;
    const story = pages[index];
    paintPortrait(find('.memory-art'),story);
    find('header').textContent = 'Recovered memory   ·   ' + story.era;
    find('h2').textContent = story.title;
    find('p').textContent = story.text;
    find('footer span').textContent = (index+1)+' / '+pages.length;
    find('footer').hidden = pages.length < 2;
    find('.sources').replaceChildren();
    for (const [label,url] of [[story.credit,story.source],story.extra].filter(Boolean)) {
      const a = document.createElement('a');
      a.href=url; a.target='_blank'; a.rel='noopener noreferrer'; a.textContent=label+' ↗';
      find('.sources').append(a);
    }
  };
  function open() {
    if (!pages.length || document.body.dataset.ui !== 'walk' || document.querySelector('dialog[open]')) return;
    if (document.pointerLockElement) document.exitPointerLock();
    render(lastCard && pages.includes(lastCard) ? pages.indexOf(lastCard) : pages.length-1);
    gallery.showModal();
    find('.close-book').focus({preventScroll:true});
  }
  book.onclick = open;
  find('.close-book').onclick = () => gallery.close();
  find('footer button').onclick = () => render(index-1);
  find('footer button:last-child').onclick = () => render(index+1);
  addEventListener('keydown',e=>{
    if (gallery.open) {
      e.stopImmediatePropagation();
      if (e.code==='ArrowRight') render(index+1);
      if (e.code==='ArrowLeft') render(index-1);
      if (!e.repeat && ['Escape','KeyL'].includes(e.code)) {e.preventDefault();gallery.close();}
    } else if (e.code==='KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) open();
  },true);
  return (count, state) => {
    const hasVault = count>3 || (count===3 && state.vaultSeen);
    const key = count*2+Number(hasVault);
    if (key !== lastKey) {
      lastKey = key;
      pages = chronicle.slice(0,count);
      if (hasVault) pages.splice(3,0,vaultMemory);
      book.hidden = !pages.length;
    }
    if (lastCard!==state.memory) {
      lastCard=state.memory;
      if (lastCard) paintPortrait(portrait,lastCard);
    }
  };
}
