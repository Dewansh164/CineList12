/* ===========================
   CineList — app.js
   TMDB API Integration
   =========================== */

const TMDB_IMG = 'https://image.tmdb.org/t/p/';
const TMDB_BASE = 'https://api.tmdb.org/3';

// ─── State ───
const apiKey = '82736a35d5bfb9f7a5263030d9f4fa5c'; // Add your TMDB API key here
let watchlist = JSON.parse(localStorage.getItem('cinelist_watchlist') || '[]');
let searchType = 'both';

// ─── Utils ───
function $(id) { return document.getElementById(id); }
function toast(msg, type = '') {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  setTimeout(() => t.className = 'toast', 2800);
}

async function tmdbFetch(endpoint, params = {}, retries = 2) {
  if (!apiKey) return null;
  const url = new URL(TMDB_BASE + endpoint);
  url.searchParams.set('api_key', apiKey);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  
  for (let i = 0; i < retries; i++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.status === 429) {
        const wait = Math.pow(2, i + 1) * 1000;
        console.warn(`TMDB rate limit hit, waiting ${wait/1000}s...`);
        await new Promise(r => setTimeout(r, wait));
        continue;
      }
      if (!res.ok) throw new Error(`TMDB Error: ${res.status}`);
      return res.json();
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  throw new Error('TMDB Rate Limit Exceeded');
}

// ─── Fallback Data (shown when TMDB is unreachable) ───
const FALLBACK_MOVIES = [
  { id: 27205, title: 'Inception', overview: 'A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.', poster_path: '/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg', backdrop_path: '/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg', release_date: '2010-07-16', vote_average: 8.4, media_type: 'movie' },
  { id: 155, title: 'The Dark Knight', overview: 'Batman raises the stakes in his war on crime and sets out to dismantle the remaining criminal organizations that plague Gotham.', poster_path: '/qJ2tW6WMUDux911BTUgMe1nNaD3.jpg', backdrop_path: '/nMKdUUepR0i5zn0y1T4CsSB5ez.jpg', release_date: '2008-07-18', vote_average: 8.5, media_type: 'movie' },
  { id: 550, title: 'Fight Club', overview: 'An insomniac office worker and a devil-may-care soap maker form an underground fight club that evolves into much more.', poster_path: '/pB8BM7pdSp6B6Ih7QI4S2t0POsFj.jpg', backdrop_path: '/hZkgoQYus5dXo3H8T7CYV25UMxN.jpg', release_date: '1999-10-15', vote_average: 8.4, media_type: 'movie' },
  { id: 238, title: 'The Godfather', overview: 'The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant youngest son.', poster_path: '/3bhkrj58Vtu7enYsRolD1fZdja1.jpg', backdrop_path: '/tmU7GeKVybMWFButWEGl2M4GeiP.jpg', release_date: '1972-03-14', vote_average: 8.7, media_type: 'movie' },
  { id: 680, title: 'Pulp Fiction', overview: 'The lives of two mob hitmen, a boxer, a gangster and his wife intertwine in four tales of violence and redemption.', poster_path: '/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg', backdrop_path: '/suaEOtk1N1sgg2MTM7oZd2cfVp3.jpg', release_date: '1994-09-10', vote_average: 8.5, media_type: 'movie' },
  { id: 278, title: 'The Shawshank Redemption', overview: 'Framed in the 1940s for the double murder of his wife and her lover, upstanding banker Andy Dufresne begins a new life at the Shawshank prison.', poster_path: '/9cjIGRKChiJqIKXR10P9A4JghYM.jpg', backdrop_path: '/kXfqcdQKsToO0OUXHcrrNCHDBzO.jpg', release_date: '1994-09-23', vote_average: 8.7, media_type: 'movie' },
  { id: 13, title: 'Forrest Gump', overview: 'A man with a low IQ has accomplished great things in his life and been present during significant historic events.', poster_path: '/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg', backdrop_path: '/ghgfzbEV7kbpbi1O3uyejpkPH13.jpg', release_date: '1994-07-06', vote_average: 8.5, media_type: 'movie' },
  { id: 120, title: 'The Lord of the Rings: The Fellowship of the Ring', overview: 'Young hobbit Frodo Baggins must destroy the One Ring and end Sauron\'s reign.', poster_path: '/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg', backdrop_path: '/pIUvQ9Ed35wlWhY2oU6OmwEgzjh.jpg', release_date: '2001-12-18', vote_average: 8.4, media_type: 'movie' },
  { id: 603, title: 'The Matrix', overview: 'A computer programmer discovers that reality as he knows it is a simulation created by machines.', poster_path: '/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg', backdrop_path: '/fNG7i7RqMErkcqhohV2a6cV1Ehy.jpg', release_date: '1999-03-30', vote_average: 8.2, media_type: 'movie' },
  { id: 569094, title: 'Spider-Man: Across the Spider-Verse', overview: 'Miles Morales catapults across the Multiverse, where he encounters a team of Spider-People.', poster_path: '/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg', backdrop_path: '/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg', release_date: '2023-05-31', vote_average: 8.4, media_type: 'movie' },
  { id: 157336, title: 'Interstellar', overview: 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity\'s survival.', poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', backdrop_path: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg', release_date: '2014-11-05', vote_average: 8.4, media_type: 'movie' },
  { id: 244786, title: 'Whiplash', overview: 'A promising young drummer enrolls at a cut-throat music conservatory where his dreams of greatness are mentored by an instructor who will stop at nothing.', poster_path: '/7fn624j544p6DxDqpa9SoRTSWbO.jpg', backdrop_path: '/fRGxZuo7jJUWQsVzSmyyFOxYKUE.jpg', release_date: '2014-10-10', vote_average: 8.4, media_type: 'movie' },
];

const FALLBACK_TV = [
  { id: 1396, name: 'Breaking Bad', overview: 'A high school chemistry teacher diagnosed with lung cancer turns to manufacturing methamphetamine to secure his family\'s future.', poster_path: '/ztkUQFLlC19CCMYHW73UjDSbE35.jpg', backdrop_path: '/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg', first_air_date: '2008-01-20', vote_average: 8.9, media_type: 'tv' },
  { id: 1399, name: 'Game of Thrones', overview: 'Seven noble families fight for control of the mythical land of Westeros.', poster_path: '/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg', backdrop_path: '/suopoADq0k8YZr4dQXcU6pToj6s.jpg', first_air_date: '2011-04-17', vote_average: 8.4, media_type: 'tv' },
  { id: 66732, name: 'Stranger Things', overview: 'When a young boy disappears, his mother, a police chief and his friends must confront terrifying supernatural forces.', poster_path: '/uOOtwVbSr4QDjAGIifLDwpb2Pdl.jpg', backdrop_path: '/56v2KjBlYj3Tz2zOg6z2N17PGB.jpg', first_air_date: '2016-07-15', vote_average: 8.6, media_type: 'tv' },
  { id: 94997, name: 'House of the Dragon', overview: 'The Targaryen civil war that tore apart the greatest dynasty the world had ever seen.', poster_path: '/z2yahl2uefxDCl0nogcRBstwruJ.jpg', backdrop_path: '/etj8E2o0Bud0HkONVQPjyCkIvpv.jpg', first_air_date: '2022-08-21', vote_average: 8.4, media_type: 'tv' },
  { id: 100088, name: 'The Last of Us', overview: 'Joel and Ellie struggle to survive in a world ravaged by a fungal pandemic that has turned most of humanity into zombie-like creatures.', poster_path: '/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg', backdrop_path: '/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg', first_air_date: '2023-01-15', vote_average: 8.6, media_type: 'tv' },
  { id: 63174, name: 'Lucifer', overview: 'Bored and unhappy as the Lord of Hell, Lucifer Morningstar abandoned his throne and retired to Los Angeles.', poster_path: '/ekZobS8isE6mA53RAiGDG93hBxL.jpg', backdrop_path: '/ta5oblpMlEcIPIS2YGcq9XEkWK2.jpg', first_air_date: '2016-01-25', vote_average: 8.5, media_type: 'tv' },
  { id: 84958, name: 'Loki', overview: 'After stealing the Tesseract during the events of Avengers: Endgame, an alternate version of Loki is brought to the mysterious Time Variance Authority.', poster_path: '/voHUmluYmKyleFkTu3lOXQG702u.jpg', backdrop_path: '/q3jHCb4dMfYF6ojikKuHd6LscxC.jpg', first_air_date: '2021-06-09', vote_average: 8.2, media_type: 'tv' },
  { id: 71712, name: 'The Good Doctor', overview: 'A young surgeon with autism and Savant syndrome is recruited into the surgical unit of a prestigious hospital.', poster_path: '/53P8oHo9EhLA1OmcNUJmGxXDMCD.jpg', backdrop_path: '/iDbIEpCM9nhoayUDTwqFL1iVwzb.jpg', first_air_date: '2017-09-25', vote_average: 8.5, media_type: 'tv' },
];

function posterURL(path, size = 'w342') {
  return path ? TMDB_IMG + size + path : '';
}

function getYear(item) {
  const d = item.release_date || item.first_air_date || '';
  return d.split('-')[0] || '—';
}

function getTitle(item) {
  return item.title || item.name || 'Unknown';
}

function getMediaType(item) {
  if (item.media_type) return item.media_type;
  if (item.first_air_date) return 'tv';
  return 'movie';
}

// ─── Skeleton Loader ───
function showSkeletons(container, count = 8) {
  container.innerHTML = '';
  for (let i = 0; i < count; i++) {
    container.innerHTML += `
      <div class="skeleton-card">
        <div class="skeleton-img"></div>
        <div class="skeleton-text"></div>
        <div class="skeleton-text short"></div>
      </div>`;
  }
}

// ─── Animation Observer ───
const animationObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { rootMargin: '50px' });

// ─── Poster Card ───
function escapeHTML(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function createPosterCard(item, mediaType) {
  const card = document.createElement('div');
  card.className = 'poster-card';
  const type = mediaType || getMediaType(item);
  const rating = item.vote_average ? item.vote_average.toFixed(1) : '';
  const poster = posterURL(item.poster_path);
  const safeTitle = escapeHTML(getTitle(item));

  card.innerHTML = `
    ${poster ? `<img class="poster-img" src="${poster}" alt="${safeTitle}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div class="poster-img poster-fallback" style="display:none;align-items:center;justify-content:center;color:var(--text-muted);font-size:0.8rem;text-align:center;padding:10px;">No Image</div>` :
      `<div class="poster-img" style="display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:0.8rem;text-align:center;padding:10px;">No Image</div>`}
    ${rating ? `<span class="poster-badge">IMDb ${rating}</span>` : ''}
    ${item.matchScore ? `<span class="poster-badge" style="right:auto;left:8px;background:rgba(52, 199, 89, 0.2);color:#34c759;border-color:rgba(52, 199, 89, 0.4);">${item.matchScore}% Match</span>` : ''}
    <div class="poster-overlay">
      <div class="poster-overlay-rating">${rating ? `★ ${rating}` : ''}</div>
      <div class="poster-overlay-title">${safeTitle}</div>
      <div class="poster-overlay-genres">${type === 'tv' ? 'TV Show' : 'Movie'} • ${getYear(item)}</div>
      <div class="poster-overlay-btn">View Details →</div>
    </div>
    <div class="poster-info">
      <div class="poster-title">${safeTitle}</div>
      <div class="poster-meta">
        <span class="poster-year">${getYear(item)}</span>
        <span class="poster-rating">${type === 'tv' ? 'TV' : 'Movie'}</span>
      </div>
    </div>`;

  card.addEventListener('click', () => openDetail(item.id, type));
  animationObserver.observe(card);
  return card;
}

// ─── Genre Definitions ───
const GENRE_ROWS = [
  { id: 28,    name: 'Action',      sub: 'Adrenaline-pumping blockbusters', mediaType: 'movie' },
  { id: 35,    name: 'Comedy',      sub: 'Laugh-out-loud picks', mediaType: 'movie' },
  { id: 27,    name: 'Horror',      sub: 'Spine-chilling terror', mediaType: 'movie' },
  { id: 10749, name: 'Romance',     sub: 'Love stories that captivate', mediaType: 'movie' },
  { id: 878,   name: 'Sci-Fi',      sub: 'Mind-bending futures', mediaType: 'movie' },
  { id: 53,    name: 'Thriller',    sub: 'Edge-of-your-seat suspense', mediaType: 'movie' },
  { id: 16,    name: 'Animation',   sub: 'Animated masterpieces', mediaType: 'movie' },
  { id: 18,    name: 'Drama',       sub: 'Powerful storytelling', mediaType: 'movie' },
  { id: 99,    name: 'Documentary', sub: 'True stories that inspire', mediaType: 'movie' },
];

const TV_GENRE_ROWS = [
  { id: 10759, name: 'Action & Adventure', sub: 'Epic TV adventures', mediaType: 'tv' },
  { id: 35,    name: 'Comedy Shows',       sub: 'Binge-worthy laughs', mediaType: 'tv' },
  { id: 9648,  name: 'Mystery',            sub: 'Whodunit TV series', mediaType: 'tv' },
  { id: 18,    name: 'Drama Series',       sub: 'Critically acclaimed shows', mediaType: 'tv' },
  { id: 10765, name: 'Sci-Fi & Fantasy',   sub: 'Other worlds on screen', mediaType: 'tv' },
];

// ─── Homepage Cache ───
const CACHE_VERSION = 2;
let homepageLoaded = false;
let cachedCarouselData = {};
try {
  const savedCache = JSON.parse(localStorage.getItem('cinelist_home_cache'));
  // Cache is valid for 12 hours and must match current version
  if (savedCache && savedCache.version === CACHE_VERSION && savedCache.timestamp > Date.now() - 12 * 60 * 60 * 1000) {
    cachedCarouselData = savedCache.data;
    homepageLoaded = Object.keys(cachedCarouselData).length > 5;
  } else {
    // Clear stale cache
    localStorage.removeItem('cinelist_home_cache');
  }
} catch (e) {
  console.error('Cache read error:', e);
  localStorage.removeItem('cinelist_home_cache');
}

function saveHomeCache() {
  localStorage.setItem('cinelist_home_cache', JSON.stringify({
    version: CACHE_VERSION,
    timestamp: Date.now(),
    data: cachedCarouselData
  }));
}

function createCarouselSection(id, title, subtitle) {
  const section = document.createElement('div');
  section.className = 'carousel-section';
  section.dataset.carouselType = id;
  section.innerHTML = `
    <div class="carousel-header">
      <h2 class="carousel-title">${title}</h2>
      <span class="carousel-subtitle">${subtitle}</span>
    </div>
    <div class="carousel-wrap">
      <button class="carousel-btn left" onclick="document.getElementById('carousel-${id}').scrollBy({left: -600, behavior: 'smooth'})">‹</button>
      <div class="carousel-track" id="carousel-${id}"></div>
      <button class="carousel-btn right" onclick="document.getElementById('carousel-${id}').scrollBy({left: 600, behavior: 'smooth'})">›</button>
    </div>`;
  return section;
}

function filterHomepage() {
  const container = $('homepage-carousels');
  if (!container) return;
  const sections = container.querySelectorAll('.carousel-section');
  sections.forEach(s => {
    const type = s.dataset.carouselType;
    if (searchType === 'series') {
      s.style.display = type?.startsWith('tv') ? '' : 'none';
    } else if (searchType === 'movie') {
      s.style.display = type?.startsWith('tv') ? 'none' : '';
    } else {
      s.style.display = '';
    }
  });
}

let heroInterval;
window.heroIndex = 0;

function renderHeroBanner(items) {
  const container = $('hero-banner-container');
  if (!container || !items || !items.length) return;
  
  const topItems = items.slice(0, 5);
  
  function updateHero(index) {
    const item = topItems[index];
    const backdrop = item.backdrop_path ? `https://image.tmdb.org/t/p/original${item.backdrop_path}` : '';
    if (!backdrop) return;
    
    const title = getTitle(item);
    const type = getMediaType(item) || 'movie';
    
    const dotsHtml = topItems.map((_, i) => 
      `<div class="hero-dot ${i === index ? 'active' : ''}" onclick="window.setHeroIndex(${i})"></div>`
    ).join('');

    // Remove animation class to restart it
    container.classList.remove('hero-animating');
    void container.offsetWidth; // trigger reflow
    container.classList.add('hero-animating');

    container.innerHTML = `
      <div class="hero-banner">
        <img class="hero-backdrop" src="${backdrop}" alt="${escapeHTML(title)}" />
        <div class="hero-overlay"></div>
        <div class="hero-content">
          <h2 class="hero-title">${escapeHTML(title)}</h2>
          <div class="detail-meta-row" style="margin-bottom:12px;">
            ${item.vote_average ? `<span style="color:var(--text);font-weight:600;margin-right:12px;">⭐ ${item.vote_average.toFixed(1)} IMDb</span>` : ''}
            <span style="color:#ccc;margin-right:12px;">${type === 'tv' ? 'TV Series' : 'Movie'}</span>
            <span style="color:#ccc;">${getYear(item)}</span>
          </div>
          <p class="hero-overview">${escapeHTML(item.overview || '')}</p>
          <div class="hero-actions">
            <button class="btn-primary" onclick="openDetail(${item.id}, '${type}')">
              <span style="margin-right:6px;">▶</span> Play Trailer
            </button>
            <button class="btn-secondary" onclick="openDetail(${item.id}, '${type}')">
              More Info
            </button>
          </div>
        </div>
        <div class="hero-dots">
          ${dotsHtml}
        </div>
      </div>`;
    container.style.display = 'block';
    const stats = $('hero-stats-row');
    if (stats) stats.style.display = 'flex';
  }

  window.setHeroIndex = (idx) => {
    window.heroIndex = idx;
    updateHero(idx);
    resetHeroInterval();
  };

  const resetHeroInterval = () => {
    clearInterval(heroInterval);
    heroInterval = setInterval(() => {
      window.heroIndex = (window.heroIndex + 1) % topItems.length;
      updateHero(window.heroIndex);
    }, 6000);
  };

  window.heroIndex = 0;
  updateHero(0);
  resetHeroInterval();
}

async function loadHomepage() {
  const banner = $('no-api-banner');
  const container = $('homepage-carousels');

  if (!apiKey) {
    banner.classList.remove('hidden');
    container.innerHTML = '';
    return;
  }

  banner.classList.add('hidden');

  if (homepageLoaded) {
    if (cachedCarouselData['movie-trending']?.items?.length) {
      renderHeroBanner(cachedCarouselData['movie-trending'].items);
    }
    rebuildFromCache(container);
    filterHomepage();
    return;
  }

  container.innerHTML = '';
  const heroContainer = $('hero-banner-container');
  if (heroContainer) heroContainer.style.display = 'none';

  // Build all carousel section shells first
  const trendingMovies = createCarouselSection('movie-trending', 'Trending Movies', "This week's hottest films");
  const trendingTv = createCarouselSection('tv-trending', 'Trending TV Shows', 'Series everyone is watching');
  const topRated = createCarouselSection('movie-toprated', 'Top Rated', 'Highest rated films of all time');
  container.appendChild(trendingMovies);
  container.appendChild(trendingTv);
  container.appendChild(topRated);

  // FEATURED COLLECTIONS
  container.appendChild(createCarouselSection('feat-nolan', 'Christopher Nolan Essentials', 'Mind-bending cinematic masterpieces'));
  container.appendChild(createCarouselSection('feat-scifi', 'Best Sci-Fi Ever Made', 'Explore the unknown'));
  container.appendChild(createCarouselSection('feat-binge', 'Weekend Binge Shows', 'Highly rated TV series'));

  GENRE_ROWS.forEach(g => {
    container.appendChild(createCarouselSection('movie-genre-' + g.id, g.name, g.sub));
  });
  TV_GENRE_ROWS.forEach(g => {
    container.appendChild(createCarouselSection('tv-genre-' + g.id, g.name, g.sub));
  });

  container.querySelectorAll('.carousel-track').forEach(t => showSkeletons(t, 10));
  filterHomepage();

  const delay = ms => new Promise(res => setTimeout(res, ms));

  // ─── SEQUENTIAL FETCHING (one request at a time) ───
  // Fetch trending movies first
  try {
    const trendMData = await tmdbFetch('/trending/movie/week');
    const items = trendMData?.results || [];
    cachedCarouselData['movie-trending'] = { items, type: 'movie' };
    const track = $('carousel-movie-trending');
    if (track) renderCarousel(track, items, 'movie');
    if (items.length > 0) renderHeroBanner(items);
  } catch (err) {
    console.error('Trending movies fetch error:', err);
    const track = $('carousel-movie-trending');
    if (track) track.innerHTML = '<div style="padding:20px;color:var(--text-muted);font-size:0.85rem">Failed to load. Check API key or try refreshing.</div>';
    if (err.message?.includes('401')) {
      toast('Invalid API Key! Please update it in Settings.', 'error');
      return; // Stop fetching if the key is invalid
    }
  }

  await delay(400);

  // Fetch trending TV
  try {
    const trendTData = await tmdbFetch('/trending/tv/week');
    cachedCarouselData['tv-trending'] = { items: trendTData?.results || [], type: 'tv' };
    const track = $('carousel-tv-trending');
    if (track) renderCarousel(track, cachedCarouselData['tv-trending'].items, 'tv');
  } catch (err) {
    console.error('Trending TV fetch error:', err);
    const track = $('carousel-tv-trending');
    if (track) track.innerHTML = '<div style="padding:20px;color:var(--text-muted);font-size:0.85rem">Failed to load</div>';
  }

  await delay(400);

  // Fetch top rated
  try {
    const topData = await tmdbFetch('/movie/top_rated');
    cachedCarouselData['movie-toprated'] = { items: topData?.results || [], type: 'movie' };
    const track = $('carousel-movie-toprated');
    if (track) renderCarousel(track, cachedCarouselData['movie-toprated'].items, 'movie');
  } catch (err) {
    console.error('Top rated fetch error:', err);
    const track = $('carousel-movie-toprated');
    if (track) track.innerHTML = '<div style="padding:20px;color:var(--text-muted);font-size:0.85rem">Failed to load</div>';
  }

  saveHomeCache();
  await delay(400);

  // ─── LAZY LOAD GENRE ROWS (only fetch when scrolled into view) ───
  const allGenres = [
    { type: 'movie', endpoint: '/discover/movie', key: 'feat-nolan', name: 'Christopher Nolan Essentials', sub: 'Mind-bending cinematic masterpieces', params: { with_crew: '525', sort_by: 'vote_count.desc' } },
    { type: 'movie', endpoint: '/discover/movie', key: 'feat-scifi', name: 'Best Sci-Fi Ever Made', sub: 'Explore the unknown', params: { with_genres: '878', sort_by: 'vote_count.desc' } },
    { type: 'tv', endpoint: '/discover/tv', key: 'feat-binge', name: 'Weekend Binge Shows', sub: 'Highly rated TV series', params: { with_networks: '213', sort_by: 'vote_count.desc' } },
    ...GENRE_ROWS.map(g => ({ ...g, type: 'movie', endpoint: '/discover/movie', key: 'movie-genre-' + g.id, params: { with_genres: g.id.toString(), sort_by: 'popularity.desc', 'vote_count.gte': '100' }})),
    ...TV_GENRE_ROWS.map(g => ({ ...g, type: 'tv', endpoint: '/discover/tv', key: 'tv-genre-' + g.id, params: { with_genres: g.id.toString(), sort_by: 'popularity.desc', 'vote_count.gte': '50' }})),
  ];

  // Queue for sequential lazy fetching
  let fetchQueue = [];
  let isFetching = false;

  async function processQueue() {
    if (isFetching || fetchQueue.length === 0) return;
    isFetching = true;
    
    while (fetchQueue.length > 0) {
      const g = fetchQueue.shift();
      const track = $('carousel-' + g.key);
      try {
        const data = await tmdbFetch(g.endpoint, g.params);
        cachedCarouselData[g.key] = { items: data?.results || [], type: g.type };
        if (track) renderCarousel(track, cachedCarouselData[g.key].items, g.type);
      } catch (err) {
        console.error('Genre fetch error:', g.name, err);
        if (track) track.innerHTML = '<div style="padding:20px;color:var(--text-muted);font-size:0.85rem">Failed to load</div>';
      }
      saveHomeCache();
      await delay(400);
    }
    
    isFetching = false;
  }

  // Use IntersectionObserver to trigger fetching only when genre rows are visible
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const sectionId = entry.target.dataset.carouselType;
          const genre = allGenres.find(g => g.key === sectionId);
          if (genre && !cachedCarouselData[genre.key]) {
            fetchQueue.push(genre);
            processQueue();
          }
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '300px' }); // Start loading 300px before visible

    allGenres.forEach(g => {
      const section = container.querySelector(`[data-carousel-type="${g.key}"]`);
      if (section) observer.observe(section);
    });
  } else {
    // Fallback: fetch all sequentially
    for (const g of allGenres) {
      fetchQueue.push(g);
    }
    processQueue();
  }

  homepageLoaded = true;
}

function rebuildFromCache(container) {
  container.innerHTML = '';
  const order = [
    { key: 'movie-trending', name: 'Trending Movies', sub: "This week's hottest films" },
    { key: 'tv-trending', name: 'Trending TV Shows', sub: 'Series everyone is watching' },
    { key: 'movie-toprated', name: 'Top Rated', sub: 'Highest rated films of all time' },
    { key: 'feat-nolan', name: 'Christopher Nolan Essentials', sub: 'Mind-bending cinematic masterpieces' },
    { key: 'feat-scifi', name: 'Best Sci-Fi Ever Made', sub: 'Explore the unknown' },
    { key: 'feat-binge', name: 'Weekend Binge Shows', sub: 'Highly rated TV series' },
    ...GENRE_ROWS.map(g => ({ key: 'movie-genre-' + g.id, name: g.name, sub: g.sub })),
    ...TV_GENRE_ROWS.map(g => ({ key: 'tv-genre-' + g.id, name: g.name, sub: g.sub })),
  ];
  order.forEach(row => {
    const cached = cachedCarouselData[row.key];
    if (cached && cached.items.length > 0) {
      const section = createCarouselSection(row.key, row.name, row.sub);
      container.appendChild(section);
      renderCarousel(section.querySelector('.carousel-track'), cached.items, cached.type);
    }
  });
}

function renderCarousel(track, items, type) {
  if (!track) return;
  track.innerHTML = '';
  (items || []).forEach(item => {
    track.appendChild(createPosterCard(item, type));
  });
}

// ─── Open Detail Modal ───
async function openDetail(id, type) {
  const overlay = $('modal-overlay');
  const title = $('modal-title');
  const body = $('modal-body');

  title.textContent = 'Loading...';
  body.innerHTML = '<div class="loader-film" style="padding:40px 0;text-align:center"><div class="film-strip"><span></span><span></span><span></span><span></span></div><p>Loading details...</p></div>';
  overlay.classList.add('open');

  try {
    const detail = await tmdbFetch(`/${type}/${id}`, { append_to_response: 'videos,credits,watch/providers' });
    await new Promise(r => setTimeout(r, 300));
    const similar = await tmdbFetch(`/${type}/${id}/similar`);

    title.textContent = getTitle(detail);

    const genres = (detail.genres || []).map(g => `<span class="detail-chip">${g.name}</span>`).join('');
    
    // Cast profiles
    const castData = detail.credits?.cast || [];
    const castHtml = castData.slice(0, 8).map(actor => `
      <div class="cast-card">
        ${actor.profile_path ? `<img src="https://image.tmdb.org/t/p/w185${actor.profile_path}" alt="${escapeHTML(actor.name)}" />` : `<div class="cast-placeholder"></div>`}
        <div class="cast-name">${escapeHTML(actor.name)}</div>
        <div class="cast-char">${escapeHTML(actor.character)}</div>
      </div>
    `).join('');

    // Trailer
    const videos = detail.videos?.results || [];
    const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube') || videos.find(v => v.site === 'YouTube');

    const similarCards = (similar?.results || []).slice(0, 10).map(s => `
      <div class="similar-mini" onclick="openDetail(${s.id}, '${type}')">
        ${s.poster_path ? `<img src="${posterURL(s.poster_path, 'w185')}" alt="${getTitle(s)}" loading="lazy" />` :
        `<div style="width:100%;aspect-ratio:2/3;background:var(--card);border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:0.8rem;text-align:center;padding:10px;">No Image</div>`}
        <span>${getTitle(s)}</span>
      </div>`).join('');

    const isInWatchlist = watchlist.some(w => w.id === detail.id && w.type === type);

    // Providers
    const providersData = detail['watch/providers']?.results || {};
    // Prioritize IN, fallback to US, or first available
    const region = providersData.IN ? 'IN' : (providersData.US ? 'US' : Object.keys(providersData)[0]);
    const providers = region && providersData[region]?.flatrate ? providersData[region].flatrate : [];
    const watchLink = region && providersData[region]?.link ? providersData[region].link : `https://www.themoviedb.org/${type}/${id}/watch`;
    
    const providersHtml = providers.length > 0 ? `
      <div class="providers-container">
        <span class="providers-label" style="display:block;margin-bottom:8px;">Available In:</span>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          ${providers.slice(0, 5).map(p => `
            <a href="${watchLink}" target="_blank" class="provider-pill" title="Watch on ${escapeHTML(p.provider_name)}">
              <img src="https://image.tmdb.org/t/p/w92${p.logo_path}" alt="${escapeHTML(p.provider_name)}" />
              ${escapeHTML(p.provider_name)}
            </a>
          `).join('')}
        </div>
      </div>
    ` : '';

    body.innerHTML = `
      <div class="detail-hero">
        ${detail.poster_path ?
        `<img class="detail-poster" src="${posterURL(detail.poster_path)}" alt="${getTitle(detail)}" />` :
        `<div class="detail-poster" style="background:var(--card);display:flex;align-items:center;justify-content:center;color:var(--text-muted);">No Image</div>`}
        <div class="detail-info">
          <div class="detail-meta-row">
            <span class="detail-chip">${type === 'tv' ? 'TV Show' : 'Movie'}</span>
            <span class="detail-chip">${getYear(detail)}</span>
            ${detail.vote_average ? `<span class="detail-chip">IMDb ${detail.vote_average.toFixed(1)}</span>` : ''}
            ${detail.runtime ? `<span class="detail-chip">${detail.runtime} min</span>` : ''}
            ${detail.number_of_seasons ? `<span class="detail-chip">${detail.number_of_seasons} Season${detail.number_of_seasons > 1 ? 's' : ''}</span>` : ''}
          </div>
          <div class="detail-meta-row">${genres}</div>
          <div class="detail-actions">
            <button class="btn-primary small" id="watch-now-btn">
              ▶ Watch Free
            </button>
            <button class="btn-secondary small" id="detail-add-watchlist" ${isInWatchlist ? 'disabled style="opacity:0.5"' : ''}>
              ${isInWatchlist ? '✓ In Bucket List' : '+ Add to Bucket List'}
            </button>
            <button class="btn-secondary small" onclick="shareMovie('${escapeHTML(getTitle(detail).replace(/'/g, "\\'"))}', '${escapeHTML((detail.overview || '').replace(/'/g, "\\'"))}')">🔗 Share</button>
          </div>
          ${providersHtml}
        </div>
      </div>
      <p class="detail-overview">${detail.overview || 'No overview available.'}</p>
      <div id="media-container-wrap" style="margin-top:20px">
        ${trailer ? `<div class="trailer-wrap"><iframe class="trailer-iframe" src="https://www.youtube.com/embed/${trailer.key}" frameborder="0" allowfullscreen style="width:100%; aspect-ratio:16/9; border-radius:8px;"></iframe></div>` : ''}
      </div>
      
      ${castHtml ? `
        <div class="similar-section">
          <h3>Top Cast</h3>
          <div class="cast-scroll">${castHtml}</div>
        </div>` : ''}
        
      ${similarCards.length > 0 ? `
        <div class="similar-section">
          <h3>You Might Also Like</h3>
          <div class="similar-scroll">${similarCards}</div>
        </div>` : ''}`;

    // Add to watchlist button
    const addBtn = $('detail-add-watchlist');
    if (addBtn && !isInWatchlist) {
      addBtn.addEventListener('click', () => {
        watchlist.push({
          id: detail.id,
          type,
          title: getTitle(detail),
          poster: detail.poster_path,
          year: getYear(detail),
          rating: detail.vote_average,
          genres: (detail.genres || []).map(g => g.name),
          overview: detail.overview,
          watched: false,
          addedAt: Date.now()
        });
        saveWatchlist();
        addBtn.textContent = '✓ In Bucket List';
        addBtn.disabled = true;
        addBtn.style.opacity = '0.5';
        toast(`"${getTitle(detail)}" added to bucket list!`, 'success');
      });
    }

    // Watch Now logic
    const watchBtn = $('watch-now-btn');
    if (watchBtn) {
      watchBtn.addEventListener('click', () => {
        const trailerWrap = document.getElementById('media-container-wrap');
        
        function getIframeUrl(server) {
          if (type === 'tv') {
            if (server === 'vidsrc.in') return `https://vidsrc.in/embed/tv?tmdb=${detail.id}`;
            if (server === 'vidsrc.pm') return `https://vidsrc.pm/embed/tv?tmdb=${detail.id}`;
            if (server === 'smashystream') return `https://embed.smashystream.com/playere.php?tmdb=${detail.id}`;
            if (server === 'moviesapi') return `https://moviesapi.club/tv/${detail.id}-1-1`;
          } else {
            if (server === 'vidsrc.in') return `https://vidsrc.in/embed/movie?tmdb=${detail.id}`;
            if (server === 'vidsrc.pm') return `https://vidsrc.pm/embed/movie?tmdb=${detail.id}`;
            if (server === 'smashystream') return `https://embed.smashystream.com/playere.php?tmdb=${detail.id}`;
            if (server === 'moviesapi') return `https://moviesapi.club/movie/${detail.id}`;
          }
          return `https://vidsrc.in/embed/${type}?tmdb=${detail.id}`;
        }

        if (trailerWrap) {
          trailerWrap.innerHTML = `
            <div style="margin-bottom:10px;text-align:right;display:flex;align-items:center;justify-content:flex-end;gap:8px;">
              <span style="font-size:0.8rem;color:var(--text-muted);">If the player is blank, change server:</span>
              <select id="server-select" style="background:var(--card);color:var(--text);border:1px solid var(--border);border-radius:4px;padding:4px 8px;outline:none;">
                <option value="vidsrc.in">Server 1 (Vidsrc IN)</option>
                <option value="vidsrc.pm">Server 2 (Vidsrc PM)</option>
                <option value="smashystream">Server 3 (SmashyStream)</option>
                <option value="moviesapi">Server 4 (MoviesAPI)</option>
              </select>
            </div>
            <div class="trailer-wrap"><iframe id="watch-iframe" class="trailer-iframe" src="${getIframeUrl('vidsrc.in')}" frameborder="0" allowfullscreen style="width:100%; aspect-ratio:16/9; border-radius:8px;"></iframe></div>
          `;
          
          document.getElementById('server-select').addEventListener('change', (e) => {
            document.getElementById('watch-iframe').src = getIframeUrl(e.target.value);
          });
          
          trailerWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }

  } catch (err) {
    console.error(err);
    body.innerHTML = '<p style="color:var(--accent);text-align:center;padding:40px">Failed to load details. Check your API key.</p>';
  }
}

// ─── Search (title lookup) ───
async function performSearch(query) {
  if (!query.trim()) return;
  if (!apiKey) { toast('Set your TMDB API key in Settings first!', 'error'); return; }

  const resultsArea = $('results-area');
  const container = $('homepage-carousels');

  $('loading').style.display = 'flex';
  $('loading-text').textContent = 'Searching...';
  container.style.display = 'none';
  $('no-api-banner').classList.add('hidden');

  try {
    let data;
    if (searchType === 'movie') {
      data = await tmdbFetch('/search/movie', { query });
      data.results = (data.results || []).map(r => ({ ...r, media_type: 'movie' }));
    } else if (searchType === 'series') {
      data = await tmdbFetch('/search/tv', { query });
      data.results = (data.results || []).map(r => ({ ...r, media_type: 'tv' }));
    } else {
      data = await tmdbFetch('/search/multi', { query });
      data.results = (data.results || []).filter(r => r.media_type === 'movie' || r.media_type === 'tv');
    }

    $('loading').style.display = 'none';
    resultsArea.style.display = '';
    resultsArea.innerHTML = `
      <div class="results-header">
        <h2>Search results for "${query}"</h2>
        <button class="results-back" id="results-back-btn">✕ Clear</button>
      </div>
      <div class="results-grid" id="search-results-grid"></div>`;

    const grid = $('search-results-grid');

    if (!data.results || data.results.length === 0) {
      grid.innerHTML = '<div class="empty-state"><h3>No results found</h3><p>Try a different search term</p></div>';
    } else {
      data.results.forEach(item => {
        const type = getMediaType(item);
        grid.appendChild(createPosterCard(item, type));
      });
    }

    $('results-back-btn').addEventListener('click', clearSearch);

  } catch (err) {
    console.error(err);
    $('loading').style.display = 'none';
    container.style.display = '';
    toast('Search failed. Check your API key.', 'error');
  }
}

/**
 * Calculates a match score (out of 100) for a recommended movie/TV show.
 * 
 * @param {Array<number>} srcGenres - Array of genre IDs from the source/reference movie.
 * @param {Object} rec - The recommendation object from the TMDB API.
 * @param {number} rank - The index/rank of this recommendation in the TMDB response (0-indexed).
 * @returns {Object} An object containing the total score and the breakdown of points.
 */
function calcScore(srcGenres, rec, rank) {
  const sg = new Set(srcGenres);
  const rg = rec.genre_ids || [];

  // Genre overlap: 0–42 pts
  const overlap = rg.filter(g => sg.has(g)).length;
  const gScore = sg.size > 0 ? (overlap / sg.size) * 42 : 0;

  // TMDB recommendation rank (earlier = more similar): 0–28 pts
  const rScore = Math.max(0, 28 - rank * 1.6);

  // Vote average quality signal: 0–18 pts
  const vScore = ((rec.vote_average || 0) / 10) * 18;

  // Vote count credibility: 0–12 pts
  const cnt = rec.vote_count || 0;
  const cScore = Math.min(12, (Math.log10(cnt + 1) / Math.log10(5000)) * 12);

  const raw = gScore + rScore + vScore + cScore;
  
  return {
    total: Math.min(98, Math.max(62, Math.round(62 + (raw / 100) * 36))),
    genre: Math.round(gScore),
    rank: Math.round(rScore),
    quality: Math.round(vScore),
    cred: Math.round(cScore)
  };
}

// ─── Find Similar (vibes & recommendations) ───
async function findSimilar(query) {
  if (!query.trim()) return;
  if (!apiKey) { toast('Set your TMDB API key in Settings first!', 'error'); return; }

  const resultsArea = $('results-area');
  const container = $('homepage-carousels');

  $('loading').style.display = 'flex';
  $('loading-text').textContent = 'Finding movies with the same vibe as "' + query + '"...';
  container.style.display = 'none';
  $('no-api-banner').classList.add('hidden');

  try {
    // Step 1: Search for the title to find the best match
    let searchData;
    if (searchType === 'series') {
      searchData = await tmdbFetch('/search/tv', { query });
    } else if (searchType === 'movie') {
      searchData = await tmdbFetch('/search/movie', { query });
    } else {
      searchData = await tmdbFetch('/search/multi', { query });
      searchData.results = (searchData.results || []).filter(r => r.media_type === 'movie' || r.media_type === 'tv');
    }

    const bestMatch = (searchData?.results || [])[0];
    if (!bestMatch) {
      $('loading').style.display = 'none';
      resultsArea.style.display = '';
      resultsArea.innerHTML = `
        <div class="results-header">
          <h2>Similar to "${query}"</h2>
          <button class="results-back" id="results-back-btn">✕ Clear</button>
        </div>
        <div class="empty-state"><h3>Couldn't find "${query}"</h3><p>Try a more specific title</p></div>`;
      $('results-back-btn').addEventListener('click', clearSearch);
      return;
    }

    const matchType = bestMatch.media_type || (bestMatch.first_air_date ? 'tv' : 'movie');
    const matchId = bestMatch.id;
    const matchTitle = getTitle(bestMatch);

    // Step 2: Fetch recommendations (user behavior/vibes) then similar (genre-based) - SEQUENTIALLY
    const recommendations = await tmdbFetch('/' + matchType + '/' + matchId + '/recommendations');
    await new Promise(r => setTimeout(r, 300));
    const similar = await tmdbFetch('/' + matchType + '/' + matchId + '/similar');

    const srcGenres = bestMatch.genre_ids || [];

    // Merge and deduplicate, prioritizing 'similar' (genre/keyword match) over 'recommendations' (user behavior)
    const seenIds = new Set();
    const allResults = [];
    
    const similarResults = similar?.results || [];
    for (let i = 0; i < similarResults.length; i++) {
      const item = similarResults[i];
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        const scoreData = calcScore(srcGenres, item, i);
        allResults.push({ ...item, media_type: matchType, matchScore: scoreData.total });
      }
    }
    
    const recResults = recommendations?.results || [];
    for (let i = 0; i < recResults.length; i++) {
      const item = recResults[i];
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        const scoreData = calcScore(srcGenres, item, i);
        allResults.push({ ...item, media_type: matchType, matchScore: scoreData.total });
      }
    }

    // Sort allResults by matchScore descending
    allResults.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

    $('loading').style.display = 'none';
    resultsArea.style.display = '';

    const matchPoster = bestMatch.poster_path ? posterURL(bestMatch.poster_path, 'w92') : '';
    resultsArea.innerHTML = `
      <div class="results-header">
        <h2>If you liked "${matchTitle}", you'll love these</h2>
        <button class="results-back" id="results-back-btn">✕ Clear</button>
      </div>
      ${matchPoster ? '<div style="display:flex;align-items:center;gap:12px;margin:0 4vw 20px;padding:12px 16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius);backdrop-filter:blur(8px);">' +
        '<img src="' + matchPoster + '" style="width:50px;border-radius:8px;" alt="' + matchTitle + '" />' +
        '<div><div style="font-weight:600;font-size:0.9rem;">' + matchTitle + '</div>' +
        '<div style="font-size:0.78rem;color:var(--text-muted);">Based on — ' + (matchType === 'tv' ? 'TV Show' : 'Movie') + ' • ' + getYear(bestMatch) + (bestMatch.vote_average ? ' • IMDb ' + bestMatch.vote_average.toFixed(1) : '') + '</div></div></div>' : ''}
      <div class="results-grid" id="search-results-grid"></div>`;

    const grid = $('search-results-grid');

    if (allResults.length === 0) {
      grid.innerHTML = '<div class="empty-state"><h3>No similar titles found</h3><p>This title might be too niche. Try something more popular.</p></div>';
    } else {
      allResults.forEach(item => {
        grid.appendChild(createPosterCard(item, item.media_type || matchType));
      });
    }

    $('results-back-btn').addEventListener('click', clearSearch);

  } catch (err) {
    console.error(err);
    $('loading').style.display = 'none';
    container.style.display = '';
    toast('Failed to find similar titles. Check your API key.', 'error');
  }
}

function clearSearch() {
  $('results-area').style.display = 'none';
  $('results-area').innerHTML = '';
  $('search-input').value = '';
  $('search-clear').classList.remove('visible');
  const container = $('homepage-carousels');
  if (container) container.style.display = '';
  // Reset toggle to All
  searchType = 'both';
  document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
  const allBtn = document.querySelector('.toggle-btn[data-type="both"]');
  if (allBtn) allBtn.classList.add('active');
  loadHomepage();
}

// ─── Surprise Me ───
async function surpriseMe() {
  if (!apiKey) { toast('Set your TMDB API key in Settings first!', 'error'); return; }

  try {
    const page = Math.floor(Math.random() * 5) + 1;
    const data = await tmdbFetch('/movie/popular', { page: page.toString() });
    const results = data?.results || [];
    if (results.length > 0) {
      const pick = results[Math.floor(Math.random() * results.length)];
      openDetail(pick.id, 'movie');
    }
  } catch (err) {
    toast('Could not find a surprise. Try again!', 'error');
  }
}

// ─── Watchlist ───
function saveWatchlist() {
  localStorage.setItem('cinelist_watchlist', JSON.stringify(watchlist));
  updateWatchlistUI();
  updateStats();
}

function updateWatchlistUI() {
  const container = $('watchlist-cards');
  const badge = $('watchlist-count');
  badge.textContent = watchlist.length;

  if (watchlist.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📽</div>
        <h3>No titles yet</h3>
        <p>Discover movies & series to add to your watchlist</p>
      </div>`;
    $('watch-progress-text').textContent = '0 / 0 watched';
    $('watch-progress-pct').textContent = '0%';
    $('watch-progress-fill').style.width = '0%';
    return;
  }

  const watchedCount = watchlist.filter(w => w.watched).length;
  const pct = Math.round((watchedCount / watchlist.length) * 100);
  $('watch-progress-text').textContent = `${watchedCount} / ${watchlist.length} watched`;
  $('watch-progress-pct').textContent = `${pct}%`;
  $('watch-progress-fill').style.width = `${pct}%`;

  container.innerHTML = '';
  const query = ($('watch-search')?.value || '').toLowerCase();
  const filter = $('watch-filter')?.value || 'all';
  const sort = $('watch-sort')?.value || 'newest';

  let filtered = watchlist.filter(item => {
    if (query && !item.title.toLowerCase().includes(query)) return false;
    if (filter === 'movie' && item.type !== 'movie') return false;
    if (filter === 'series' && item.type !== 'tv') return false;
    if (filter === 'watched' && !item.watched) return false;
    if (filter === 'unwatched' && item.watched) return false;
    return true;
  });

  if (sort === 'oldest') filtered.sort((a, b) => a.addedAt - b.addedAt);
  else if (sort === 'alpha') filtered.sort((a, b) => a.title.localeCompare(b.title));
  else filtered.sort((a, b) => b.addedAt - a.addedAt);

  filtered.forEach(item => {
    const card = document.createElement('div');
    card.className = `watch-card ${item.watched ? 'is-watched' : ''}`;
    card.innerHTML = `
      <div class="watch-card-header">
        <button class="watch-check ${item.watched ? 'checked' : ''}" data-id="${item.id}">
          ${item.watched ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
        </button>
        <div class="watch-card-info">
          <div class="watch-card-title">${item.title}</div>
          <div class="watch-card-meta">
            <span class="rec-card-type ${item.type === 'tv' ? 'series' : 'movie'}">${item.type === 'tv' ? 'TV' : 'Movie'}</span>
            <span class="poster-year">${item.year}</span>
            ${item.rating ? `<span class="poster-rating">⭐ ${item.rating.toFixed(1)}</span>` : ''}
          </div>
        </div>
      </div>
      ${item.genres?.length ? `<div class="watch-card-genres">${item.genres.map(g => `<span class="genre-tag">${g}</span>`).join('')}</div>` : ''}
      <div class="watch-card-actions">
        <button class="btn-icon" title="View Details" data-view="${item.id}" data-type="${item.type}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg></button>
        <button class="btn-icon delete" title="Remove" data-remove="${item.id}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>`;
    container.appendChild(card);
  });

  // Event delegation for watchlist cards
  container.querySelectorAll('.watch-check').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      const item = watchlist.find(w => w.id === id);
      if (item) {
        item.watched = !item.watched;
        saveWatchlist();
        if (item.watched) toast(`"${item.title}" marked as watched! 🎉`, 'success');
      }
    });
  });

  container.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => openDetail(parseInt(btn.dataset.view), btn.dataset.type));
  });

  container.querySelectorAll('[data-remove]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.remove);
      const item = watchlist.find(w => w.id === id);
      watchlist = watchlist.filter(w => w.id !== id);
      saveWatchlist();
      if (item) toast(`"${item.title}" removed from watchlist`, '');
    });
  });
}

// ─── Stats ───
function updateStats() {
  const watched = watchlist.filter(w => w.watched).length;

  // Settings stats
  const sfWatchTotal = $('sf-watch-total');
  const sfWatched = $('sf-watched');
  if (sfWatchTotal) sfWatchTotal.textContent = watchlist.length;
  if (sfWatched) sfWatched.textContent = watched;
}

// ─── Share ───
window.shareMovie = function(title, overview) {
  const text = `Check out this title: ${title}\n\n${overview}`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => {
      toast('Copied to clipboard!', 'success');
    }).catch(() => {
      toast('Failed to copy', 'error');
    });
  } else {
    toast('Clipboard not supported', 'error');
  }
};

// ─── Modals ───
function openAddWatchModal() {
  const overlay = $('modal-overlay');
  const title = $('modal-title');
  const body = $('modal-body');
  title.textContent = 'Add to Bucket List';
  body.innerHTML = `
    <div class="form-group">
      <label class="form-label">Title</label>
      <input class="form-input" id="manual-title" placeholder="Movie or series name..." />
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Type</label>
        <select class="form-select" id="manual-type">
          <option value="movie">Movie</option>
          <option value="tv">TV Series</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Year</label>
        <input class="form-input" id="manual-year" placeholder="2024" />
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn-secondary" id="manual-cancel">Cancel</button>
      <button class="btn-primary" id="manual-save">Add</button>
    </div>`;
  overlay.classList.add('open');

  $('manual-cancel').addEventListener('click', () => overlay.classList.remove('open'));
  $('manual-save').addEventListener('click', () => {
    const t = $('manual-title').value.trim();
    if (!t) { toast('Title is required', 'error'); return; }
    watchlist.push({
      id: Date.now(),
      type: $('manual-type').value,
      title: t,
      year: $('manual-year').value || '—',
      poster: null,
      rating: null,
      genres: [],
      overview: '',
      watched: false,
      addedAt: Date.now()
    });
    saveWatchlist();
    overlay.classList.remove('open');
    toast(`"${t}" added to bucket list!`, 'success');
  });
}



// ─── Settings ───
function initSettings() {


  // Data management
  $('export-btn')?.addEventListener('click', () => {
    const data = {
      watchlist,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cinelist-backup.json';
    a.click();
    toast('Data exported!', 'success');
  });

  $('import-file')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (data.watchlist) { watchlist = data.watchlist; saveWatchlist(); }
        toast('Data imported successfully!', 'success');
      } catch { toast('Invalid file format', 'error'); }
    };
    reader.readAsText(file);
  });

  // Danger zone
  $('clear-watchlist-btn')?.addEventListener('click', () => {
    if (confirm('Clear entire bucket list?')) {
      watchlist = [];
      saveWatchlist();
      toast('Bucket list cleared', '');
    }
  });
  $('clear-all-btn')?.addEventListener('click', () => {
    if (confirm('Clear ALL data? This cannot be undone.')) {
      watchlist = [];
      saveWatchlist();

      loadHomepage();
      toast('All data cleared', '');
    }
  });
}

// ─── Init ───
document.addEventListener('DOMContentLoaded', () => {

  // Tab Navigation
  const navButtons = document.querySelectorAll('.nav-btn, .mnav-btn');
  const tabSections = document.querySelectorAll('.tab-section');
  navButtons.forEach(button => {
    button.addEventListener('click', () => {
      const targetTab = button.getAttribute('data-tab');
      if (!targetTab) return;
      navButtons.forEach(btn => btn.classList.remove('active'));
      tabSections.forEach(section => section.classList.remove('active'));
      document.querySelectorAll(`[data-tab="${targetTab}"]`).forEach(btn => btn.classList.add('active'));
      const targetSection = document.getElementById(`tab-${targetTab}`);
      if (targetSection) {
        targetSection.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });

  // Search
  const searchInput = $('search-input');
  const searchClear = $('search-clear');

  searchInput.addEventListener('input', () => {
    searchClear.classList.toggle('visible', searchInput.value.length > 0);
  });
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') performSearch(searchInput.value);
  });
  $('search-btn').addEventListener('click', () => performSearch(searchInput.value));
  $('similar-btn').addEventListener('click', () => findSimilar(searchInput.value));
  searchClear.addEventListener('click', clearSearch);

  // Type toggle — also filters homepage carousels
  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const type = btn.dataset.type;
      if (type === 'series') searchType = 'series';
      else if (type === 'movie') searchType = 'movie';
      else searchType = 'both';
      // Filter the homepage carousels immediately
      filterHomepage();
    });
  });

  // Logo click → navigate to Discover (home)
  const logoBtn = $('logo-home-btn');
  if (logoBtn) {
    logoBtn.addEventListener('click', () => {
      // Switch to Discover tab
      const navButtons = document.querySelectorAll('.nav-btn, .mnav-btn');
      const tabSections = document.querySelectorAll('.tab-section');
      navButtons.forEach(btn => btn.classList.remove('active'));
      tabSections.forEach(section => section.classList.remove('active'));
      document.querySelectorAll('[data-tab="discover"]').forEach(btn => btn.classList.add('active'));
      const discoverSection = document.getElementById('tab-discover');
      if (discoverSection) discoverSection.classList.add('active');
      // Clear any search results and show homepage
      clearSearch();
    });
  }

  // Surprise Me
  $('surprise-btn').addEventListener('click', surpriseMe);

  // Watchlist Buttons
  $('add-watch-btn').addEventListener('click', openAddWatchModal);
  $('watch-search')?.addEventListener('input', updateWatchlistUI);
  $('watch-filter')?.addEventListener('change', updateWatchlistUI);
  $('watch-sort')?.addEventListener('change', updateWatchlistUI);

  // Modal close
  $('modal-close').addEventListener('click', () => $('modal-overlay').classList.remove('open'));
  $('modal-overlay').addEventListener('click', (e) => {
    if (e.target === $('modal-overlay')) $('modal-overlay').classList.remove('open');
  });

  // Settings
  initSettings();

  // Initial render
  updateWatchlistUI();
  updateStats();
  loadHomepage();
});
