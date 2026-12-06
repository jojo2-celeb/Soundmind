const categoryImages = {
  'keyboards': {
    preview: 'keyboard.jpg',
    images: ['keyboard.jpg', 'keyboard-arranger.jpg', 'keyboard-stage.jpg', 'keyboard-synthesizer.jpg', 'keyboard-wasp-synth.jpg', 'keyboard-midi-controller.jpg', 'digital-piano.jpg', 'keyboard-organ.jpg', 'organ.jpg']
  },
  'church-keyboards-organs': {
    preview: 'keyboard.jpg',
    images: ['keyboard.jpg', 'keyboard-arranger.jpg', 'keyboard-stage.jpg', 'keyboard-synthesizer.jpg', 'keyboard-wasp-synth.jpg', 'keyboard-midi-controller.jpg', 'digital-piano.jpg', 'keyboard-organ.jpg', 'organ.jpg']
  },
  'drums-percussion': {
    preview: 'drums.jpg',
    images: ['drums.jpg', 'electronic-drums.jpg', 'cymbals.jpg', 'tambourine.jpg']
  },
  'church-drums-percussion': {
    preview: 'drums.jpg',
    images: ['drums.jpg', 'electronic-drums.jpg', 'cymbals.jpg', 'tambourine.jpg']
  },
  'guitars': {
    preview: 'guitar.jpg',
    images: ['guitar.jpg', 'electric-guitar.jpg', 'bass-guitar.jpg', 'electric-bass.jpg', 'guitar-amplifier.jpg', 'guitar-effects.jpg', 'guitar-stand.jpg']
  },
  'church-guitars-bass': {
    preview: 'guitar.jpg',
    images: ['guitar.jpg', 'electric-guitar.jpg', 'bass-guitar.jpg', 'electric-bass.jpg', 'guitar-amplifier.jpg', 'guitar-effects.jpg', 'guitar-stand.jpg']
  },
  'microphones': {
    preview: 'microphone.jpg',
    images: ['microphone.jpg', 'condenser-microphone.jpg', 'wireless-microphone.jpg']
  },
  'church-microphones': {
    preview: 'microphone.jpg',
    images: ['microphone.jpg', 'condenser-microphone.jpg', 'wireless-microphone.jpg']
  },
  'speakers-subwoofers': {
    preview: 'speaker-systems.jpg',
    images: ['pa-system.jpg', 'speaker-systems.jpg', 'speakers.jpg', 'subwoofer.jpg', 'powered-speakers.jpg', 'passive-speakers.jpg', 'stage-speakers.jpg', 'stage-speakers-2.jpg', 'power-amplifier.jpg']
  },
  'church-speakers-subwoofers': {
    preview: 'speaker-systems.jpg',
    images: ['pa-system.jpg', 'speaker-systems.jpg', 'speakers.jpg', 'subwoofer.jpg', 'powered-speakers.jpg', 'passive-speakers.jpg', 'stage-speakers.jpg', 'stage-speakers-2.jpg', 'power-amplifier.jpg']
  },
  'mixers-amplifiers': {
    preview: 'analog.jpg',
    images: ['mixer.jpg', 'analog.jpg', 'digital.jpg', 'compact.jpg', 'powered.jpg', 'monitor.jpg', 'power-amplifier.jpg']
  },
  'dj-equipment': {
    preview: 'dj-controller.jpg',
    images: ['dj-equipment.jpg', 'dj-controller.jpg', 'dj-turntable.jpg', 'dj-headphones.jpg']
  },
  'lighting-led': {
    preview: 'moving-head.jpg',
    images: ['moving-head.jpg', 'stage-lighting.jpg', 'lighting-truss.jpg', 'concert-lighting.jpg', 'led-par.jpg', 'wash-light.jpg', 'follow-spots.jpg', 'lighting-controller.jpg']
  },
  'stage-lighting-trussing': {
    preview: 'moving-head.jpg',
    images: ['moving-head.jpg', 'stage-lighting.jpg', 'lighting-truss.jpg', 'concert-lighting.jpg', 'led-par.jpg', 'wash-light.jpg', 'follow-spots.jpg', 'lighting-controller.jpg']
  },
  'led-screens-video-walls': {
    preview: 'indoor-led.jpg',
    images: ['indoor-led.jpg', 'outdoor-led.jpg', 'led-screen.jpg', 'led-processor.jpg', 'portable-led.jpg']
  },
  'accessories': {
    preview: 'guitar-stand.jpg',
    images: ['accessories.jpg', 'audio-accessories.jpg', 'audio-cables.jpg', 'guitar-stand.jpg', 'di-box.jpg', 'adapters-connectors.jpg']
  },
  'cables-audio-accessories': {
    preview: 'xlr-cables.jpg',
    images: ['xlr-cables.jpg', 'instrument-cables.jpg', 'patch-cables.jpg', 'audio-cables.jpg', 'audio-accessories.jpg', 'adapters-connectors.jpg', 'di-box.jpg']
  }
};

const imageDirectory = '../assets/images/shop-categories/';

document.addEventListener('DOMContentLoaded', async () => {
  const productGrid = document.getElementById('shop-products');
  const categoryFilter = document.getElementById('category-filter');
  const search = document.getElementById('product-search');
  const status = document.getElementById('shop-live-status');
  const categoryGrid = document.getElementById('shop-category-links');
  const categoryDetails = document.getElementById('category-details');
  let products = [];
  let categories = [];
  let refreshing = false;

  const selectedCategory = () => categoryFilter.value;

  const renderCategoryOptions = () => {
    const selected = selectedCategory();
    categoryFilter.innerHTML = '<option value="">All categories</option>' +
      categories.map(category => `<option value="${SM.escape(category.slug)}">${SM.escape(category.name)}</option>`).join('');
    categoryFilter.value = categories.some(category => category.slug === selected) ? selected : '';
  };

  const renderCategoryCards = () => {
    categoryGrid.innerHTML = categories.length
      ? categories.map(category => {
          const guide = categoryImages[category.slug] || { preview: 'speaker-systems.jpg', images: ['speaker-systems.jpg'] };
          const active = selectedCategory() === category.slug;
          return `<button class="shop-category-card${active ? ' is-active' : ''}" type="button" data-category="${SM.escape(category.slug)}" aria-pressed="${active}">
            <img class="shop-category-preview" src="${imageDirectory}${SM.escape(guide.preview)}" alt="${SM.escape(category.name)} category reference" loading="lazy">
            <span class="shop-category-icon" aria-hidden="true">♪</span>
            <strong>${SM.escape(category.name)}</strong>
            <span>View image references and matching live listings</span>
          </button>`;
        }).join('')
      : '<div class="empty-state">No product categories are configured yet.</div>';
  };

  const renderCategoryDetails = category => {
    const guide = categoryImages[category.slug] || { images: ['speaker-systems.jpg'] };
    categoryDetails.innerHTML = `<div class="category-details-heading">
      <div><p class="eyebrow">CATEGORY IMAGE REFERENCES</p><h2>${SM.escape(category.name)}</h2>
      <p>These images are visual references only; they do not represent current stock. Live listings are shown separately below.</p></div>
      <button class="category-details-close" type="button" aria-label="Close category images">×</button>
    </div>
    <div class="category-type-grid">${guide.images.map((image, index) => `<article class="category-type-card">
      <img src="${imageDirectory}${SM.escape(image)}" alt="${SM.escape(category.name)} visual reference ${index + 1}" loading="lazy">
      <div><h3>${SM.escape(category.name)}</h3><p>Visual reference ${index + 1}</p></div>
    </article>`).join('')}</div>`;
    categoryDetails.hidden = false;
  };

  const renderProducts = () => {
    const query = search.value.trim().toLowerCase();
    const category = selectedCategory();
    const visibleProducts = products.filter(product => {
      const matchesCategory = !category || product.category_slug === category;
      const searchable = [product.name, product.category, product.brand, product.description].join(' ').toLowerCase();
      return matchesCategory && (!query || searchable.includes(query));
    });

    productGrid.innerHTML = visibleProducts.length
      ? visibleProducts.map(product => `<article class="product-card">
        <a class="product-image" href="/pages/product-details.html?id=${encodeURIComponent(product.id)}">
          ${product.image_url ? `<img loading="lazy" src="${SM.escape(product.image_url)}" alt="${SM.escape(product.name)}">` : '<span>♪ SoundMind</span>'}
        </a>
        <div class="product-info">
          <h3>${SM.escape(product.name)}</h3>
          <p>${SM.escape(product.category || 'Sound equipment')}</p>
          <div class="product-meta"><span>${SM.money(product.price_ugx)}</span><span>${Number(product.stock_quantity) > 0 ? 'In stock' : 'Check availability'}</span></div>
          <div class="product-actions"><a class="btn btn-outline" href="/pages/product-details.html?id=${encodeURIComponent(product.id)}">Details</a></div>
        </div>
      </article>`).join('')
      : `<div class="empty-state">${products.length ? 'No live products match your search or category.' : 'No live products are available right now. Please check back soon.'}</div>`;
  };

  const refreshCatalogue = async (initialLoad = false) => {
    if (refreshing) return;
    refreshing = true;
    try {
      const [nextProducts, nextCategories] = await Promise.all([
        SM.request('/products'),
        SM.request('/categories')
      ]);
      products = nextProducts;
      categories = nextCategories;
      renderCategoryOptions();
      renderCategoryCards();
      renderProducts();
      status.className = 'form-note';
      status.textContent = 'Only active, non-demo products are shown. Listings refresh every 30 seconds while this page is open.';
    } catch (error) {
      status.className = 'notice error';
      status.textContent = initialLoad
        ? `Could not load the live catalogue: ${error.message}`
        : `Could not refresh the catalogue. Showing the last loaded listings. ${error.message}`;
      if (initialLoad) productGrid.innerHTML = '<div class="empty-state">The live catalogue is temporarily unavailable. Please try again shortly.</div>';
    } finally {
      refreshing = false;
    }
  };

  categoryFilter.addEventListener('change', () => {
    renderCategoryCards();
    renderProducts();
  });
  search.addEventListener('input', renderProducts);
  categoryGrid.addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    const category = categories.find(item => item.slug === button.dataset.category);
    if (!category) return;
    categoryFilter.value = category.slug;
    renderCategoryCards();
    renderProducts();
    renderCategoryDetails(category);
    categoryDetails.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  categoryDetails.addEventListener('click', event => {
    if (event.target.closest('.category-details-close')) categoryDetails.hidden = true;
  });

  await refreshCatalogue(true);
  window.setInterval(() => {
    if (document.visibilityState === 'visible') refreshCatalogue();
  }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshCatalogue();
  });
});
