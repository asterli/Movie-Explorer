const POSTER_BASE = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w1280';

const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const errorMsg = document.getElementById('error-msg');
const spinner = document.getElementById('spinner');
const resultsSection = document.getElementById('results-section');
const resultsGrid = document.getElementById('results-grid');
const detailSection = document.getElementById('detail-section');
const detailContent = document.getElementById('detail-content');
const backBtn = document.getElementById('back-btn');
const clearBtn = document.getElementById('clear-btn');

// ── Search ────────────────────────────────────────────────────────────────────

searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();

  if (!query) {
    showError('Please enter a movie name to search.');
    return;
  }

  clearError();
  showSpinner();
  hideResults();
  hideDetail();

  try {
    const resp = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
    const data = await resp.json();

    if (!resp.ok) {
      showError(data.error || 'Search failed. Please try again.');
      return;
    }

    renderResults(data.movies);
    clearBtn.classList.remove('hidden');
  } catch {
    showError('Network error. Please try again.');
  } finally {
    hideSpinner();
  }
});

function renderResults(movies) {
  resultsGrid.innerHTML = '';

  if (!movies || movies.length === 0) {
    resultsGrid.innerHTML = '<p class="no-results">No movies found. Try a different search term.</p>';
    showResults();
    return;
  }

  for (const movie of movies) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.dataset.id = movie.id;

    const posterSrc = movie.poster_path
      ? `${POSTER_BASE}${movie.poster_path}`
      : 'https://via.placeholder.com/180x270?text=No+Image';

    card.innerHTML = `
      <img src="${posterSrc}" alt="${escapeHtml(movie.title)}" loading="lazy" />
      <div class="card-info">
        <div class="card-title">${escapeHtml(movie.title)}</div>
        <div class="card-meta">
          <span>${movie.release_year || 'N/A'}</span>
          <span class="card-rating">&#9733; ${movie.rating ? movie.rating.toFixed(1) : 'N/A'}/10</span>
        </div>
      </div>
    `;

    card.addEventListener('click', () => loadDetail(movie.id));
    resultsGrid.appendChild(card);
  }

  showResults();
}

// ── Detail ────────────────────────────────────────────────────────────────────

async function loadDetail(movieId) {
  hideResults();
  showSpinner();

  try {
    const resp = await fetch(`/api/movie/${movieId}`);
    const movie = await resp.json();

    if (!resp.ok) {
      showError(movie.error || 'Failed to load movie details.');
      showResults();
      return;
    }

    renderDetail(movie);
  } catch {
    showError('Network error. Please try again.');
    showResults();
  } finally {
    hideSpinner();
  }
}

function renderDetail(movie) {
  const backdropSrc = movie.backdrop_path
    ? `${BACKDROP_BASE}${movie.backdrop_path}`
    : '';

  const backdropHtml = backdropSrc
    ? `<img class="detail-backdrop" src="${backdropSrc}" alt="${escapeHtml(movie.title)}" />`
    : '';

  const taglineHtml = movie.tagline
    ? `<p class="detail-tagline">"${escapeHtml(movie.tagline)}"</p>`
    : '';

  const trailerHtml = movie.trailer_id
    ? `<iframe
         src="https://www.youtube.com/embed/${movie.trailer_id}"
         allowfullscreen
         title="${escapeHtml(movie.title)} Trailer"
       ></iframe>`
    : '<p class="no-trailer">Trailer not available.</p>';

  const castHtml = movie.cast && movie.cast.length > 0
    ? movie.cast.map(name => `<span class="pill pill-cast">${escapeHtml(name)}</span>`).join('')
    : 'N/A';

  const posterSrc = movie.poster_path
    ? `${POSTER_BASE}${movie.poster_path}`
    : '';

  const posterHtml = posterSrc
    ? `<img class="detail-poster" src="${posterSrc}" alt="${escapeHtml(movie.title)} poster" />`
    : '';

  const ratingPill = movie.rating
    ? `<span class="pill pill-rating">&#9733; ${movie.rating.toFixed(1)}/10</span>`
    : '';

  const runtimePill = movie.runtime && movie.runtime !== 'N/A'
    ? `<span class="pill pill-runtime">&#9201; ${escapeHtml(movie.runtime)}</span>`
    : '';

  const genrePills = movie.genres
    ? movie.genres.split(', ').map(g => `<span class="pill pill-genre">${escapeHtml(g)}</span>`).join('')
    : '';

  detailContent.innerHTML = `
    ${backdropHtml}
    <div class="detail-body">
      ${posterHtml}
      <div class="detail-info">
        <h2>${escapeHtml(movie.title)}</h2>
        ${taglineHtml}
        <div class="detail-pills">
          ${ratingPill}
          ${runtimePill}
          ${genrePills}
        </div>
        <p class="section-title">Overview</p>
        <p class="detail-overview">${escapeHtml(movie.overview || '')}</p>
        <div class="detail-cast"><p class="section-title">Top Cast</p><div class="cast-pills">${castHtml}</div></div>
      </div>
    </div>
    <div class="detail-trailer">
      <p class="section-title">Trailer</p>
      ${trailerHtml}
    </div>
  `;

  showDetail();
}

backBtn.addEventListener('click', () => {
  hideDetail();
  showResults();
});

clearBtn.addEventListener('click', () => {
  searchInput.value = '';
  clearError();
  hideResults();
  hideDetail();
  clearBtn.classList.add('hidden');
  searchInput.focus();
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function showSpinner()  { spinner.classList.remove('hidden'); }
function hideSpinner()  { spinner.classList.add('hidden'); }
function showResults()  { resultsSection.classList.remove('hidden'); }
function hideResults()  { resultsSection.classList.add('hidden'); }
function showDetail()   { detailSection.classList.remove('hidden'); }
function hideDetail()   { detailSection.classList.add('hidden'); }

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.remove('hidden');
}

function clearError() {
  errorMsg.textContent = '';
  errorMsg.classList.add('hidden');
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
