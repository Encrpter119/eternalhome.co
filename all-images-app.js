// Ensure image metadata is loaded
const images = typeof IMAGES_DATA !== 'undefined' ? IMAGES_DATA : [];

// State variables
let activeCategory = 'all';
let activeFormat = 'all';
let searchQuery = '';
let currentSort = 'name-asc';
let filteredImages = [...images];
let currentLightboxIndex = -1;

// DOM Elements
const galleryGrid = document.getElementById('gallery-grid');
const searchInput = document.getElementById('search-input');
const categoryFilters = document.getElementById('category-filters');
const formatFilters = document.getElementById('format-filters');
const sortSelect = document.getElementById('sort-select');
const assetCountBadge = document.getElementById('asset-count');
const toastContainer = document.getElementById('toast-container');

// Lightbox DOM Elements
const lightbox = document.getElementById('lightbox');
const lightboxClose = document.getElementById('lightbox-close');
const lightboxPrev = document.getElementById('lightbox-prev');
const lightboxNext = document.getElementById('lightbox-next');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCategory = document.getElementById('lightbox-category');
const lightboxTitle = document.getElementById('lightbox-title');
const valFlatPath = document.getElementById('val-flat-path');
const valOriginalPath = document.getElementById('val-original-path');
const valFileDetails = document.getElementById('val-file-details');
const copyFlatPathBtn = document.getElementById('copy-flat-path-btn');
const copyOrigPathBtn = document.getElementById('copy-orig-path-btn');
const modalCopyFlatBtn = document.getElementById('modal-copy-flat-btn');
const modalDownloadBtn = document.getElementById('modal-download-btn');

// Format file size
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

// Build category & format chips dynamically
function initFilters() {
  const categories = new Set();
  const formats = new Set();

  images.forEach(img => {
    if (img.category) categories.add(img.category);
    if (img.format) formats.add(img.format.toUpperCase());
  });

  // Render category chips
  categories.forEach(cat => {
    const chip = document.createElement('button');
    chip.className = 'filter-chip';
    chip.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
    chip.dataset.category = cat;
    chip.addEventListener('click', () => {
      setActiveChip(categoryFilters, chip);
      activeCategory = cat;
      filterAndRender();
    });
    categoryFilters.appendChild(chip);
  });

  // Render format chips
  formats.forEach(fmt => {
    const chip = document.createElement('button');
    chip.className = 'filter-chip';
    chip.textContent = fmt;
    chip.dataset.format = fmt;
    chip.addEventListener('click', () => {
      setActiveChip(formatFilters, chip);
      activeFormat = fmt;
      filterAndRender();
    });
    formatFilters.appendChild(chip);
  });

  // Set initial listener for "All" chips
  categoryFilters.querySelector('[data-category="all"]').addEventListener('click', (e) => {
    setActiveChip(categoryFilters, e.target);
    activeCategory = 'all';
    filterAndRender();
  });

  formatFilters.querySelector('[data-format="all"]').addEventListener('click', (e) => {
    setActiveChip(formatFilters, e.target);
    activeFormat = 'all';
    filterAndRender();
  });
}

function setActiveChip(container, activeChip) {
  container.querySelectorAll('.filter-chip').forEach(chip => {
    chip.classList.remove('active');
  });
  activeChip.classList.add('active');
}

// Filter, Sort, and Render Gallery Grid
function filterAndRender() {
  // 1. Filtering
  filteredImages = images.filter(img => {
    const matchesCategory = activeCategory === 'all' || img.category === activeCategory;
    const matchesFormat = activeFormat === 'all' || img.format.toUpperCase() === activeFormat;
    const matchesSearch = img.filename.toLowerCase().includes(searchQuery) ||
                          img.category.toLowerCase().includes(searchQuery);
    return matchesCategory && matchesFormat && matchesSearch;
  });

  // 2. Sorting
  filteredImages.sort((a, b) => {
    if (currentSort === 'name-asc') {
      return a.filename.localeCompare(b.filename);
    } else if (currentSort === 'name-desc') {
      return b.filename.localeCompare(a.filename);
    } else if (currentSort === 'size-desc') {
      return b.sizeBytes - a.sizeBytes;
    } else if (currentSort === 'size-asc') {
      return a.sizeBytes - b.sizeBytes;
    }
    return 0;
  });

  // Update Badge Count
  assetCountBadge.textContent = `${filteredImages.length} of ${images.length} assets visible`;

  // 3. Rendering
  galleryGrid.innerHTML = '';
  
  if (filteredImages.length === 0) {
    galleryGrid.innerHTML = `
      <div class="empty-state">
        <i class="fa-regular fa-folder-open"></i>
        <h3>No assets found</h3>
        <p>Try adjusting your search terms or filters to find what you are looking for.</p>
      </div>
    `;
    return;
  }

  filteredImages.forEach((img, idx) => {
    const card = document.createElement('div');
    card.className = 'image-card';
    
    // Category label human readable
    const catLabel = img.category.charAt(0).toUpperCase() + img.category.slice(1);
    
    card.innerHTML = `
      <div class="card-preview-container">
        <span class="card-badge badge-${img.category}">${catLabel}</span>
        <span class="card-format-badge">${img.format}</span>
        <img src="${img.filename}" alt="${img.filename}" loading="lazy">
        <div class="card-hover-overlay">
          <div class="overlay-btn"><i class="fa-solid fa-expand"></i></div>
        </div>
      </div>
      <div class="card-info">
        <div class="card-name" title="${img.filename}">${img.filename}</div>
        <div class="card-meta-line">
          <span>${formatBytes(img.sizeBytes)}</span>
          <span style="font-family: monospace;">${img.format}</span>
        </div>
        <div class="card-actions">
          <button class="action-btn btn-primary btn-copy-path" data-path="${img.filename}">
            <i class="fa-regular fa-copy"></i> Path
          </button>
          <button class="action-btn btn-view-asset">
            <i class="fa-regular fa-eye"></i> View
          </button>
        </div>
      </div>
    `;

    // Click events
    card.querySelector('.card-preview-container').addEventListener('click', () => openLightbox(idx));
    card.querySelector('.btn-view-asset').addEventListener('click', () => openLightbox(idx));
    
    card.querySelector('.btn-copy-path').addEventListener('click', (e) => {
      e.stopPropagation();
      copyToClipboard(`${img.filename}`, 'Vercel path copied!');
    });

    galleryGrid.appendChild(card);
  });
}

// Clipboard copy helper
function copyToClipboard(text, message = 'Copied to clipboard!') {
  navigator.clipboard.writeText(text).then(() => {
    showToast(message);
  }).catch(err => {
    console.error('Could not copy text: ', err);
    // Fallback copy method
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      showToast(message);
    } catch (e) {
      showToast('Failed to copy.');
    }
    document.body.removeChild(textArea);
  });
}

// Custom Premium Toast
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <i class="fa-solid fa-circle-check"></i>
    <span>${message}</span>
  `;
  toastContainer.appendChild(toast);
  
  // Slide in
  setTimeout(() => toast.classList.add('show'), 50);
  
  // Remove after 3 seconds
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

// Lightbox controls
function openLightbox(index) {
  currentLightboxIndex = index;
  updateLightboxContent();
  lightbox.classList.add('active');
}

function closeLightbox() {
  lightbox.classList.remove('active');
}

function updateLightboxContent() {
  if (currentLightboxIndex < 0 || currentLightboxIndex >= filteredImages.length) return;
  const img = filteredImages[currentLightboxIndex];
  
  lightboxImg.src = img.filename;
  lightboxImg.alt = img.filename;
  lightboxCategory.textContent = img.category.toUpperCase();
  lightboxTitle.textContent = img.filename;
  
  valFlatPath.textContent = `${img.filename}`;
  valOriginalPath.textContent = img.originalPath;
  valFileDetails.textContent = `${img.format} Format • ${formatBytes(img.sizeBytes)}`;
  
  modalDownloadBtn.href = img.filename;
  modalDownloadBtn.setAttribute('download', img.filename);

  // Setup copied actions inside modal
  copyFlatPathBtn.onclick = () => copyToClipboard(`${img.filename}`, 'Vercel path copied!');
  copyOrigPathBtn.onclick = () => copyToClipboard(img.originalPath, 'Original path copied!');
  modalCopyFlatBtn.onclick = () => copyToClipboard(`${img.filename}`, 'Vercel path copied!');
}

function navigateLightbox(dir) {
  if (filteredImages.length === 0) return;
  currentLightboxIndex = (currentLightboxIndex + dir + filteredImages.length) % filteredImages.length;
  updateLightboxContent();
}

// Event Listeners
searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value.toLowerCase().trim();
  filterAndRender();
});

sortSelect.addEventListener('change', (e) => {
  currentSort = e.target.value;
  filterAndRender();
});

lightboxClose.addEventListener('click', closeLightbox);
lightboxPrev.addEventListener('click', () => navigateLightbox(-1));
lightboxNext.addEventListener('click', () => navigateLightbox(1));

// Close lightbox on click outside the content box
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) {
    closeLightbox();
  }
});

// Keyboard Navigation
document.addEventListener('keydown', (e) => {
  if (!lightbox.classList.contains('active')) return;
  
  if (e.key === 'Escape') {
    closeLightbox();
  } else if (e.key === 'ArrowLeft') {
    navigateLightbox(-1);
  } else if (e.key === 'ArrowRight') {
    navigateLightbox(1);
  }
});

// Initialize on page load
initFilters();
filterAndRender();
