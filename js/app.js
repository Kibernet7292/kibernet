/* Main JS: renders products, handles simple cart, animations, hero particles, and reviews slider */
(function(){
  // Preloader: show rotating image for a fixed duration then hide.
  (function(){
    const DURATION = 5000; // 5 seconds
    let hideTimer = null;
    let fallbackTimer = null;
    let initialized = false;

    function hidePreloaderImmediate(){
      const pre = document.getElementById('preloader');
      if(!pre) return;
      // clear pending timers
      if(hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      if(fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
      try{
        pre.classList.add('preloader-hidden');
        pre.style.pointerEvents = 'none';
        setTimeout(()=>{ try{ pre.remove(); }catch(e){} }, 600);
      }catch(e){ try{ pre.remove(); }catch(_){ } }
    }

    function initPreloader(){
      if(initialized) return; initialized = true;
      const pre = document.getElementById('preloader');
      if(!pre) return;
      // schedule hide after DURATION
      hideTimer = setTimeout(()=>{ hidePreloaderImmediate(); }, DURATION);
      // fallback removal in case of problems
      fallbackTimer = setTimeout(()=>{ hidePreloaderImmediate(); }, DURATION + 2000);
    }

    // Try to initialize on DOM ready or on load (covers Live Server behavior)
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initPreloader);
    } else {
      initPreloader();
    }
    window.addEventListener('load', ()=>{ initPreloader(); });
  })();

  // continue with rest of app
  (()=>{
  // Theme management: initialize from localStorage or system, apply to <html>
  const themeToggleBtn = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  function getStoredTheme(){
    try { return localStorage.getItem('site-theme'); } catch(e){return null}
  }
  function storeTheme(t){ try{ localStorage.setItem('site-theme', t); }catch(e){} }
  function systemPrefersLight(){ return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches }
  function applyTheme(t){
    document.documentElement.setAttribute('data-theme', t);
    if(themeIcon) themeIcon.textContent = t === 'light' ? '☀️' : '🌙';
    // small tween for icon
    if(themeIcon && window.gsap){ gsap.fromTo(themeIcon, {scale:0.8, rotate: -10}, {scale:1, rotate:0, duration:0.35, ease:'power2.out'}); }
  }
  // init
  (function initTheme(){
    const stored = getStoredTheme();
    const theme = stored ? stored : (systemPrefersLight() ? 'light' : 'dark');
    applyTheme(theme);
  })();
  if(themeToggleBtn){
    themeToggleBtn.addEventListener('click', ()=>{
      const cur = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = cur === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      storeTheme(next);
    });
  }

  const productsEl = document.getElementById('products');
  const cartCountEl = document.getElementById('cartCount');
  const catButtons = document.querySelectorAll('.cat-btn');
  const slidesEl = document.getElementById('slides');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');

  let cartCount = 0;

  function formatPrice(n){
    return n.toLocaleString('ru-RU') + ' ₽';
  }

  function createCard(p){
    const el = document.createElement('article');
    el.className = 'product-card';
    el.dataset.cat = p.category;
    el.innerHTML = `
      <div class="product-media"><img src="${p.img}" alt="${p.title}"></div>
      <div class="product-info">
        <div>
          <div class="product-title">${p.title}</div>
          <div class="product-price">${formatPrice(p.price)}</div>
        </div>
      </div>
      <button class="to-cart">В корзину</button>
    `;

    const btn = el.querySelector('.to-cart');
    btn.addEventListener('click', () => {
      cartCount++;
      cartCountEl.textContent = cartCount;
      // small animation
      gsap.fromTo(cartCountEl, {scale:0.6}, {scale:1.05, duration:0.35, ease:'elastic.out(1,0.5)'});
    });

    // entry animation (simple)
    if(window.gsap) gsap.from(el, {y:20, opacity:0, duration:0.7, ease:'power3.out'});
    return el;
  }

  function renderProducts(filter='all'){
    productsEl.innerHTML='';
    const list = (window.PRODUCTS||[]).filter(p => filter==='all' ? true : p.category===filter);
    list.forEach(p => productsEl.appendChild(createCard(p)));
    // attach interactions for newly rendered cards
    window.requestAnimationFrame(()=>{
      attachCardInteractions();
    });
  }

  // Add interactive tilt and modal open to product cards
  function attachCardInteractions(){
    const cards = document.querySelectorAll('.product-card');
    cards.forEach(card=>{
      // avoid double-binding
      if(card._interactive) return; card._interactive = true;
      const media = card.querySelector('.product-media');
      card.addEventListener('mousemove', (e)=>{
        const rect = card.getBoundingClientRect();
        const cx = rect.left + rect.width/2; const cy = rect.top + rect.height/2;
        const dx = e.clientX - cx; const dy = e.clientY - cy;
        const tiltX = (dy / rect.height) * -8; const tiltY = (dx / rect.width) * 10;
        card.style.transform = `perspective(900px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateZ(0)`;
        if(media) media.style.transform = `translateZ(20px)`;
      });
      card.addEventListener('mouseleave', ()=>{
        card.style.transform = '';
        if(media) media.style.transform = '';
      });

      // modal open on click
      card.addEventListener('click', (ev)=>{
        // find product id by title matching (simple)
        const title = card.querySelector('.product-title')?.textContent || '';
        const product = (window.PRODUCTS||[]).find(p=>p.title===title);
        if(product) openProductModal(product);
      });
    });
  }

  // Modal logic
  const productModal = document.getElementById('productModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalClose = document.getElementById('modalClose');
  const modalImg = document.getElementById('modalImg');
  const modalTitle = document.getElementById('modalTitle');
  const modalPrice = document.getElementById('modalPrice');
  const modalDesc = document.getElementById('modalDesc');
  const modalAdd = document.getElementById('modalAdd');

  function openProductModal(product){
    if(!productModal) return;
    modalImg.src = product.img;
    modalTitle.textContent = product.title;
    modalPrice.textContent = formatPrice(product.price);
    modalDesc.textContent = product.description || 'Краткое описание товара.';
    productModal.classList.remove('hidden');
    productModal.setAttribute('aria-hidden','false');
    if(window.gsap){
      gsap.fromTo('.modal-card',{y:40, opacity:0},{y:0, opacity:1, duration:0.45, ease:'power3.out'});
    }
    modalAdd.onclick = ()=>{ cartCount++; cartCountEl.textContent = cartCount; }; 
  }
  function closeProductModal(){
    if(!productModal) return;
    if(window.gsap){ gsap.to('.modal-card',{y:20, opacity:0, duration:0.25, onComplete:()=>{ productModal.classList.add('hidden'); productModal.setAttribute('aria-hidden','true'); }}); }
    else { productModal.classList.add('hidden'); productModal.setAttribute('aria-hidden','true'); }
  }
  if(modalBackdrop) modalBackdrop.addEventListener('click', closeProductModal);
  if(modalClose) modalClose.addEventListener('click', closeProductModal);


  catButtons.forEach(b => b.addEventListener('click', (ev)=>{
    catButtons.forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    renderProducts(b.dataset.cat==='all' ? 'all' : b.dataset.cat);
  }));

  // initial render
  renderProducts('all');

  // HERO canvas particles (lightweight)
  function startHeroParticles(){
    const canvas = document.getElementById('heroCanvas');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    let w,h,particles=[];
    function resize(){w=canvas.width=canvas.offsetWidth;h=canvas.height=canvas.offsetHeight}
    window.addEventListener('resize', resize);
    resize();

    function create(){
      particles = [];
      for(let i=0;i<40;i++){
        particles.push({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.8+0.4,vx:(Math.random()-0.5)*0.4,vy:(Math.random()-0.5)*0.4,alpha:Math.random()*0.6+0.15});
      }
    }
    create();

    function tick(){
      ctx.clearRect(0,0,w,h);
      // read accent color from CSS variable and convert to rgba
      const cs = getComputedStyle(document.documentElement).getPropertyValue('--accent1').trim() || '#6fffb1';
      const accent = hexToRgba(cs, 1);
      particles.forEach(p=>{
        p.x+=p.vx; p.y+=p.vy;
        if(p.x<0)p.x=w; if(p.x>w)p.x=0; if(p.y<0)p.y=h; if(p.y>h)p.y=0;
        ctx.beginPath();
        const grad = ctx.createRadialGradient(p.x,p.y,p.r*0.1,p.x,p.y,p.r*4);
        grad.addColorStop(0, `rgba(${accent.r},${accent.g},${accent.b},${p.alpha})`);
        grad.addColorStop(1, `rgba(${accent.r},${accent.g},${accent.b},0)`);
        ctx.fillStyle = grad;
        ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
        ctx.fill();
      });
      requestAnimationFrame(tick);
    }
    tick();
  }
  startHeroParticles();

  // helper: hex (#rgb/#rrggbb) to rgba components
  function hexToRgba(hex, a){
    if(!hex) hex = '#6fffb1';
    hex = hex.replace('#','').trim();
    if(hex.length===3) hex = hex.split('').map(c=>c+c).join('');
    const num = parseInt(hex,16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return {r,g,b,a};
  }

  // Reviews slider (simple)
  const REVIEWS = [
    {text:'Отличный сервис и быстрая сборка. Рекомендую!', name:'Алексей'},
    {text:'Поддержка помогла настроить систему — большое спасибо!', name:'Мария'},
    {text:'Качественные комплектующие, сборка на высоте.', name:'Игорь'}
  ];
  let slideIndex = 0;
  function renderSlides(){
    slidesEl.innerHTML='';
    const s = REVIEWS[slideIndex];
    const el = document.createElement('div'); el.className='slide';
    el.innerHTML = `<p>“${s.text}”</p><p style="margin-top:8px;font-weight:700">— ${s.name}</p>`;
    slidesEl.appendChild(el);
    gsap.from(el, {opacity:0, y:8, duration:0.6});
  }
  prevBtn.addEventListener('click', ()=>{ slideIndex = (slideIndex-1+REVIEWS.length)%REVIEWS.length; renderSlides(); });
  nextBtn.addEventListener('click', ()=>{ slideIndex = (slideIndex+1)%REVIEWS.length; renderSlides(); });
  renderSlides();

  // Newsletter handler
  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterMsg = document.getElementById('newsletterMsg');
  if(newsletterForm){
    newsletterForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const email = document.getElementById('newsletterEmail').value;
      newsletterMsg.classList.remove('hidden');
      newsletterMsg.textContent = `Спасибо! Подписка подтверждена: ${email}`;
      gsap.fromTo(newsletterMsg, {opacity:0, y:8}, {opacity:1, y:0, duration:0.5});
      newsletterForm.reset();
    });
  }

  // FAQ accordion
  document.querySelectorAll('.faq-q').forEach(q=>{
    q.addEventListener('click', ()=>{
      const a = q.nextElementSibling;
      const open = a.style.display !== 'none' && a.style.display !== '';
      document.querySelectorAll('.faq-a').forEach(x=>x.style.display='none');
      if(!open) a.style.display='block';
    });
  });

  // Offers animation
  const offerCards = document.querySelectorAll('.offer-card');
  if(window.gsap && offerCards.length) gsap.from(offerCards, {y:16, opacity:0, stagger:0.12, duration:0.7, ease:'power2.out'});


  // small entrance animations for hero and header
  gsap.from('.hero-title', {y:20, opacity:0, duration:0.9, delay:0.1});
  gsap.from('.hero-sub', {y:8, opacity:0, duration:0.8, delay:0.2});
  gsap.from('.neon-card', {scale:0.98, opacity:0, duration:0.9, delay:0.15});
  gsap.from('.product-card', {opacity:0, stagger:0.06, duration:0.6});

  // small parallax on scroll for hero visual
  window.addEventListener('scroll', ()=>{
      const s = window.scrollY; const hv = document.querySelector('.hero-visual');
      if(hv) hv.style.transform = `translateY(${s*0.05}px)`;
    });

  })();

  })();
