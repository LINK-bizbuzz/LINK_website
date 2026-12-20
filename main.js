'use strict';
const $ = q => document.querySelector(q);
const all = q => [...document.querySelectorAll(q)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.menu');
const nav = $('#nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open',open);
}
menu.onclick = () => setMenu(!nav.classList.contains('open'));
document.addEventListener('click',event => {
  if (!menu.contains(event.target) && !event.target.closest('[data-lang]')) setMenu(false);
});
document.addEventListener('keydown',event => {
  if(event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
const texts = all('[data-en]').map(el => [el,el.innerHTML,el.dataset.en]);
const labels = all('[data-aria],[data-alt]').map(el => {
  const key = el.hasAttribute('data-aria') ? 'aria-label' : 'alt';
  return [el,key,el.getAttribute(key),el.dataset.aria || el.dataset.alt];
});
function language(lang) {
  document.documentElement.lang = lang;
  texts.forEach(([el,ko,en]) => el.innerHTML = lang === 'ko' ? ko : en);
  labels.forEach(([el,key,ko,en]) => el.setAttribute(key,lang === 'ko' ? ko : en));
  all('[data-lang]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.lang === lang)));
  $('#copied').textContent = '';
  try { localStorage.setItem('link-language',lang); } catch {}
}
all('[data-lang]').forEach(b => b.onclick = () => language(b.dataset.lang));
try { if (localStorage.getItem('link-language') === 'en') language('en'); } catch {}

const links = all('nav a');
const sections = links.map(a => $(a.hash));
const progress = $('.progress');
function onScroll(){
  const max = document.documentElement.scrollHeight - innerHeight;
  const current = scrollY >= max - 2 ? sections.length - 1 :
    sections.findLastIndex(el => el.getBoundingClientRect().top < innerHeight * .4);
  links.forEach((a,i) => {
    if(i === current) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  progress.style.transform = 'scaleX(' + Math.max(0,Math.min(1,(scrollY-sections[0].offsetTop)/(max-sections[0].offsetTop))) + ')';
}
addEventListener('scroll',onScroll,{passive:true});
addEventListener('resize',onScroll);
onScroll();
const machine = $('.machine');
$('#team').onpointermove = e => {
  if(e.pointerType !== 'mouse' || reduced.matches) return;
  machine.style.setProperty('--dx',(e.clientX/innerWidth-.5)*18+'px');
  machine.style.setProperty('--dy',(e.clientY/innerHeight-.5)*14+'px');
};
$('#team').onpointerleave = () => machine.removeAttribute('style');
const reveal = new IntersectionObserver(entries => entries.forEach(({target,isIntersecting}) => {
  if(!isIntersecting) return;
  if (!reduced.matches) target.animate([{transform:'translateY(24px)',opacity:0}, {transform:'translateY(0)',opacity:1}],{duration:640,easing:'cubic-bezier(.18,.8,.22,1)'});
  reveal.unobserve(target);
}));
all('.reveal').forEach(el => reveal.observe(el));

// Keep the native disclosure open until the closing animation has finished.
// On reversal, start from the current frame rather than the previous endpoint.
function setExpanded(item, expand) {
  const title = item.querySelector('summary');
  if (title.getAttribute('aria-expanded') === String(expand)) return;
  const body = title.nextElementSibling;
  const fromHeight = item.getBoundingClientRect().height;
  const fromOpacity = item.open ? Number(getComputedStyle(body).opacity) : 0;
  const fromTransform = item.open ? getComputedStyle(body).transform : 'translateY(-6px)';
  const titleWasVisible = title.getBoundingClientRect().bottom > 0 && title.getBoundingClientRect().top < innerHeight;
  const startingScroll = scrollY;
  function settle() {
    if (expand && titleWasVisible && Math.abs(scrollY - startingScroll) < 3 &&
        title.getBoundingClientRect().top < $('header').getBoundingClientRect().bottom) {
      title.scrollIntoView({block:'start',behavior:reduced.matches ? 'instant' : 'smooth'});
    }
    onScroll();
  }
  item.getAnimations().forEach(animation => animation.cancel());
  body.getAnimations().forEach(animation => animation.cancel());
  title.setAttribute('aria-expanded',String(expand));
  body.inert = !expand;
  item.open = expand;
  const toHeight = item.getBoundingClientRect().height;
  if (reduced.matches || Math.abs(fromHeight - toHeight) < 1) {
    settle();
    return;
  }
  item.open = true;
  const duration = expand ? 410 : 310;
  const slide = item.animate([{height:fromHeight+'px'},{height:toHeight+'px'}],
    {duration,easing:'cubic-bezier(.22,.75,.25,1)'});
  body.animate([
    {opacity:fromOpacity,transform:fromTransform},
    {opacity:expand ? 1 : 0,transform:expand ? 'none' : 'translateY(-6px)'}
  ],{delay:expand ? 55 : 0,duration:expand ? 285 : 155,easing:'ease-out',fill:'both'});
  slide.onfinish = () => {
    if (title.getAttribute('aria-expanded') !== String(expand)) return;
    item.open = expand;
    body.getAnimations().forEach(animation => animation.cancel());
    settle();
  };
}
all('.rows').forEach(group => {
  const items = [...group.querySelectorAll('details')];
  const pins = group.closest('.parts') ? all('.pin') : [];
  let selected = items.find(item => item.open);
  function select(next) {
    selected = next;
    items.forEach(item => setExpanded(item,item === next));
    pins.forEach(pin => pin.setAttribute('aria-pressed',String(pin.dataset.part === next?.id)));
  }
  items.forEach(item => {
    const title = item.querySelector('summary');
    title.setAttribute('aria-expanded',String(item.open));
    title.onclick = event => {
      event.preventDefault();
      select(selected === item ? null : item);
    };
  });
  pins.forEach(pin => pin.onclick = () => select(document.getElementById(pin.dataset.part)));
});

const sim = $('.simulation');
const bot = $('.bot');
let motion;
function play(mode){
  motion?.cancel();
  const short = mode === 'leave';
  sim.dataset.current = mode;
  all('[data-mode]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.mode === mode)));
  $('#route').setAttribute('d',short ? 'M129 217V80' : 'M129 217V80H394V165');
  if(reduced.matches) return;
  const points = short ? [[129,217,0],[129,80,1]] :
    [[129,217,0],[129,80,.275],[129,80,.32],[394,80,.78],[394,80,.83],[394,165,1]];
  motion = bot.animate(points.map(([x,y,offset]) => ({
    transform:'translate('+x+'px,'+y+'px)',offset,easing:'ease-in-out'
  })),{duration:short ? 550 : 3200});
}
const demo = new IntersectionObserver(([entry]) => {
  if(entry.isIntersecting) { play(sim.dataset.current || 'park'); demo.disconnect(); }
},{threshold:.48});
demo.observe(sim);
all('[data-mode]').forEach(b => b.onclick = () => play(b.dataset.mode));
$('#replay').onclick = () => play(sim.dataset.current || 'park');
const dialog = $('dialog');
$('#open').onclick = () => dialog.showModal();
dialog.onclick = e => {
  const box = dialog.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
};
let timer;
$('#copy').onclick = async () => {
  const ko = document.documentElement.lang === 'ko';
  try {
    await navigator.clipboard.writeText($('#mail').textContent);
    $('#copied').textContent = ko ? '이메일 주소를 복사했어요.' : 'Email copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('#mail'));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $('#copied').textContent = ko ? '선택된 주소를 복사해 주세요.' : 'Copy the selected address.';
  }
  clearTimeout(timer);
  timer = setTimeout(() => $('#copied').textContent = '',3000);
};
