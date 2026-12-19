const dock = document.querySelector('.dock');
const shopBar = document.querySelector('.shop-bar');
const hero = document.querySelector('.hero');
const searchDialog = document.querySelector('#search');
const searchInput = searchDialog.querySelector('input[type="search"]');
const results = searchDialog.querySelector('.search__results');
const caption = searchDialog.querySelector('.search__caption');
const menu = document.querySelector('#dock-menu');
const menuToggle = dock.querySelector('.dock__toggle');
const currentLabel = dock.querySelector('.dock__current');
const quote = document.querySelector('#quote');
const quoteForm = document.querySelector('#quote-form');
const productList = document.querySelector('#product-list');
const productControls = document.querySelector('.products__controls');
const previousProduct = productControls.querySelector('[data-slide="-1"]');
const nextProduct = productControls.querySelector('[data-slide="1"]');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const motion = window.gsap;
const sections = [
  ['home', 'Главная'],
  ['catalog', 'Каталог'],
  ['products', 'Продукция'],
  ['about', 'О компании'],
  ['contact', 'Контакты'],
].map(([id, label]) => ({ element: document.getElementById(id), label }));

function normalizeSearch(text) {
  return text.toLowerCase().replaceAll('пир', 'pir').replaceAll('ё', 'е').replace(/[-×•]/g, ' ').trim();
}

const suggestions = Array.from(document.querySelectorAll('.category__link, .product__link'), link => {
  const image = link.querySelector('img');
  const label = link.querySelector('h3, .product__name').textContent.trim();
  const keywords = image ? link.parentElement.textContent : 'PIR-плита ' + link.textContent;
  return { label, image, href: link.href, keywords: normalizeSearch(keywords) };
});

function showSuggestions() {
  const query = normalizeSearch(searchInput.value);
  const words = query.split(/\s+/);
  const matches = suggestions.filter(item => query
    ? words.every(word => item.keywords.includes(word))
    : item.image);
  caption.textContent = query ? 'Быстрые ссылки' : 'Разделы каталога';
  if (!matches.length) caption.textContent = 'Нет подсказок. Нажмите Enter для поиска во всём каталоге.';
  results.replaceChildren();
  for (const item of matches) {
    const row = document.createElement('a');
    row.className = 'search__result';
    row.href = item.href;
    const arrow = document.createElement('span');
    arrow.className = 'arrow arrow--diagonal';
    arrow.setAttribute('aria-hidden', 'true');
    if (item.image) row.append(item.image.cloneNode());
    row.append(item.label, arrow);
    results.append(row);
  }
}

shopBar.querySelector('[aria-controls="search"]').addEventListener('click', () => {
  showSuggestions();
  searchDialog.showModal();
  searchInput.select();
});
searchInput.addEventListener('input', showSuggestions);
searchInput.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault();
    searchDialog.close();
  }
});
searchDialog.addEventListener('click', event => {
  if (event.target === searchDialog) searchDialog.close();
});

function updateShopBar() {
  const visible = hero.getBoundingClientRect().bottom <= shopBar.offsetHeight;
  shopBar.classList.toggle('is-visible', visible);
  const inactive = !visible || !menu.hidden;
  if (shopBar.inert !== inactive) shopBar.inert = inactive;
}

function setMenu(open) {
  if (open === !menu.hidden) return;
  if (!open && menu.contains(document.activeElement)) menuToggle.focus({ preventScroll: true });
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.querySelector('.dock__label').textContent = open ? 'Закрыть' : 'Меню';
  dock.classList.toggle('is-open', open);
  document.querySelectorAll('body > :is(.skip-link, header, main, footer)').forEach(element => {
    element.inert = open;
  });
  menu.inert = !open;
  menu.hidden = !open;
  updateShopBar();
  if (open) menu.scrollTop = 0;
}

function updateCurrentSection() {
  updateShopBar();
  const readingLine = Math.min(window.innerHeight * 0.4, 340);
  const section = sections.findLast(({ element }) => element.getBoundingClientRect().top <= readingLine);
  currentLabel.textContent = section?.label ?? sections[0].label;
}

function updateProductControls() {
  const remaining = productList.scrollWidth - productList.clientWidth - productList.scrollLeft;
  previousProduct.disabled = productList.scrollLeft < 2;
  nextProduct.disabled = remaining < 2;
}

menuToggle.addEventListener('click', () => {
  setMenu(menu.hidden);
  if (!menu.hidden) menu.querySelector('a').focus({ preventScroll: true });
});

document.addEventListener('click', event => {
  const quoteLink = event.target.closest('[data-quote]');
  if (quoteLink && quote.showModal && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    setMenu(false);
    quote.showModal();
    if (motion && !reduceMotion.matches) {
      motion.fromTo(quote, { x: 24, opacity: .82 }, {
        x: 0, opacity: 1, duration: .38, ease: 'power3.out', overwrite: true,
        clearProps: 'transform,opacity',
      });
    }
    return;
  }

  if (!dock.contains(event.target) || event.target === menu || event.target.closest('.dock__menu a, .dock__bar a')) {
    setMenu(false);
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden && !quote.open) setMenu(false);
});

quote.addEventListener('click', event => {
  if (event.target !== quote) return;
  const rect = quote.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right) quote.close();
});

quoteForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(quoteForm);
  const subject = `Запрос расчёта: ${data.get('category')}`;
  const message = [
    'Добрый день!',
    '',
    `Прошу рассчитать поставку: ${data.get('category')}.`,
    `Имя: ${data.get('name')}.`,
  ];
  if (data.get('city').trim()) message.push(`Город: ${data.get('city').trim()}.`);
  if (data.get('project').trim()) message.push('', data.get('project').trim());

  window.location.href = `mailto:info@pir-panel.ru?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message.join('\r\n'))}`;
});

productControls.addEventListener('click', event => {
  const button = event.target.closest('[data-slide]');
  if (!button) return;
  const [first, second] = productList.children;
  productList.scrollBy({
    left: (second.offsetLeft - first.offsetLeft) * Number(button.dataset.slide),
    behavior: reduceMotion.matches ? 'instant' : 'smooth',
  });
});

window.addEventListener('scroll', updateCurrentSection, { passive: true });
window.addEventListener('resize', updateCurrentSection);
productList.addEventListener('scroll', updateProductControls, { passive: true });
new ResizeObserver(updateProductControls).observe(productList);

dock.hidden = false;
productControls.hidden = false;
updateCurrentSection();
updateProductControls();

document.querySelectorAll('.button, .dock__menu > a, .footer nav a, .contact__details a, .masthead__phone, .partners a').forEach(link => {
  const label = link.firstChild;
  if (label.nodeType !== Node.TEXT_NODE) return;
  const mask = document.createElement('span');
  const text = document.createElement('span');
  mask.className = 'roll';
  text.className = 'roll__text';
  text.textContent = label.textContent.trim();
  mask.append(text);
  label.replaceWith(mask);
});

if (motion) {
  const responsiveMotion = motion.matchMedia();
  let introPlayed = false;

  responsiveMotion.add('(prefers-reduced-motion: no-preference)', () => {
    if (introPlayed || window.scrollY > 40) return;
    introPlayed = true;

    motion.timeline({ defaults: { ease: 'power4.out' } })
      .from('.hero__media', {
        scale: 1.08, duration: 1.65, clearProps: 'transform',
      })
      .from('.hero__line > span', {
        yPercent: 106, duration: .72, stagger: .1, clearProps: 'transform',
      }, .05)
      .from('.hero__content > p, .hero__catalog', {
        opacity: .2, duration: .44, stagger: .08, clearProps: 'opacity',
      }, .26);
  });

  if (window.ScrollTrigger) {
    motion.registerPlugin(window.ScrollTrigger);
    responsiveMotion.add('(prefers-reduced-motion: no-preference)', () => {
      document.querySelectorAll('main .display, .category__media, .about__media').forEach(element => {
        const isImage = element.matches('.category__media, .about__media');
        motion.fromTo(element, {
          clipPath: isImage ? 'inset(0% 0% 28% 0%)' : 'inset(0% 0% 100% 0%)',
          y: isImage ? 0 : 24,
        }, {
          clipPath: 'inset(0% 0% 0% 0%)', y: 0,
          duration: isImage ? 1.15 : .85, ease: 'power3.out',
          clearProps: 'clipPath,transform',
          scrollTrigger: { trigger: element, start: 'top 94%', once: true },
        });
      });

      motion.fromTo('.feature__media', { clipPath: 'inset(0% 6% 0% 6%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
        scrollTrigger: { trigger: '.feature', start: 'top bottom', end: 'top 40%', scrub: .35 },
      });
    });

    responsiveMotion.add('(min-width: 760px) and (prefers-reduced-motion: no-preference)', () => {
      document.querySelectorAll('.category__media img').forEach(image => {
        motion.fromTo(image, { scale: 1.14, yPercent: -6 }, {
          scale: 1.14, yPercent: 6, ease: 'none',
          scrollTrigger: { trigger: image.parentElement, start: 'top bottom', end: 'bottom top', scrub: .5 },
        });
      });

      motion.fromTo('.about__detail', { yPercent: 10 }, {
        yPercent: -12, ease: 'none',
        scrollTrigger: { trigger: '.about__media', start: 'top bottom', end: 'bottom top', scrub: .55 },
      });

      motion.to('.hero__media img', {
        yPercent: 11,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .45 },
      });

      motion.fromTo('.feature__image', { scale: 1.12, yPercent: -5 }, {
        scale: 1.12, yPercent: 5, ease: 'none',
        scrollTrigger: { trigger: '.feature', start: 'top bottom', end: 'bottom top', scrub: .45 },
      });
    });
  }
}
