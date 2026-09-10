// CONFIG
const API_BASE = '/api/tmdb';
const POSTER_BASE_SMALL = 'https://image.tmdb.org/t/p/w342';
const POSTER_BASE_LARGE = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE = 'https://image.tmdb.org/t/p/original';

// DOM ELEMENTS
const navbar = document.getElementById('navbar');
const searchInput = document.getElementById('search-input');
const mainContent = document.getElementById('main-content');
const searchResultsSection = document.getElementById('search-results-section');
const searchGrid = document.getElementById('search-grid');
const searchLoading = document.getElementById('search-loading');

const heroSlides = document.getElementById('hero-slides');
const heroDots = document.getElementById('hero-dots');

const modal = document.getElementById('media-modal');
const modalClose = document.getElementById('modal-close');
const playerSection = document.getElementById('player-section');
const backBtn = document.getElementById('back-btn');

const downloadPanel = document.getElementById('download-panel');
const downloadToggleBtn = document.getElementById('download-toggle-btn');
const closeDownloadPanel = document.getElementById('close-download-panel');
const downloadList = document.getElementById('download-list');

// PLAYER
let player;
let activeDownloads = {};

// CACHE
function getCache(key) {
    const item = sessionStorage.getItem(key);
    if (!item) return null;
    const data = JSON.parse(item);
    if (Date.now() > data.expiry) {
        sessionStorage.removeItem(key);
        return null;
    }
    return data.value;
}

function setCache(key, value) {
    const item = {
        value,
        expiry: Date.now() + 30 * 60 * 1000 // 30 mins TTL
    };
    sessionStorage.setItem(key, JSON.stringify(item));
}

async function fetchAPI(endpoint) {
    const cacheKey = `cache_${endpoint}`;
    const cached = getCache(cacheKey);
    if (cached) return cached;

    try {
        const res = await fetch(endpoint);
        if (!res.ok) throw new Error('API Error');
        const data = await res.json();
        setCache(cacheKey, data);
        return data;
    } catch (err) {
        console.error('Fetch error:', err);
        return null;
    }
}

// CAROUSEL & LAZY LOADING
const sectionsState = new Map();

function createSkeletonCard() {
    const div = document.createElement('div');
    div.className = 'skeleton-card';
    return div;
}

function createMediaCard(item, type, index = 0) {
    const div = document.createElement('div');
    div.className = 'media-card card-animate';
    div.style.animationDelay = `${index * 0.05}s`;
    
    const mediaType = item.media_type || type || 'movie';
    const title = item.title || item.name;
    const date = item.release_date || item.first_air_date || '';
    const year = date ? date.substring(0, 4) : '';
    
    const imgUrl = item.poster_path ? `${POSTER_BASE_SMALL}${item.poster_path}` : 'placeholder.jpg';
    
    div.innerHTML = `
        <img src="${imgUrl}" alt="${title}" loading="lazy">
        <div class="availability-badge badge-loading" data-tmdbid="${item.id}" data-type="${mediaType}">...</div>
        <div class="card-overlay">
            <h4 style="font-size: 0.9rem; margin-bottom: 5px;">${title}</h4>
            <div class="card-info">${year} • ⭐ ${item.vote_average?.toFixed(1) || 'N/A'}</div>
        </div>
    `;
    
    div.addEventListener('click', () => openModal(item.id, mediaType));
    
    // Add to observer for availability batch checking
    availabilityObserver.observe(div);
    return div;
}

async function loadSectionData(section) {
    if (section.dataset.loaded === 'true') return;
    
    const endpoint = section.dataset.endpoint;
    const type = section.dataset.type;
    const track = section.querySelector('.carousel-track');
    
    if (!endpoint) return;

    // Show skeletons
    track.innerHTML = '';
    for(let i=0; i<6; i++) track.appendChild(createSkeletonCard());

    const data = await fetchAPI(endpoint);
    track.innerHTML = '';
    
    if (data && data.results) {
        sectionsState.set(section, { page: 1, maxPages: Math.min(5, data.total_pages || 5), endpoint, type });
        
        data.results.forEach((item, index) => {
            track.appendChild(createMediaCard(item, type, index));
        });
        
        section.dataset.loaded = 'true';
        setupCarouselScroll(section, track);
    }
}

function setupCarouselScroll(section, track) {
    track.addEventListener('scroll', async () => {
        const state = sectionsState.get(section);
        if (!state || state.loading || state.page >= state.maxPages) return;
        
        // If near end
        if (track.scrollWidth - track.scrollLeft - track.clientWidth < 200) {
            state.loading = true;
            state.page += 1;
            
            const sep = state.endpoint.includes('?') ? '&' : '?';
            const data = await fetchAPI(`${state.endpoint}${sep}page=${state.page}`);
            
            if (data && data.results) {
                data.results.forEach(item => {
                    track.appendChild(createMediaCard(item, state.type));
                });
            }
            state.loading = false;
        }
    });
}

// INTERSECTION OBSERVER FOR SECTIONS
const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            loadSectionData(entry.target);
            sectionObserver.unobserve(entry.target);
        }
    });
}, { rootMargin: '200px' });

document.querySelectorAll('.catalog-section[data-endpoint]').forEach(sec => {
    sectionObserver.observe(sec);
});

// AVAILABILITY BATCHING
let availabilityQueue = [];
let batchTimeout = null;

async function processAvailabilityBatch() {
    if (availabilityQueue.length === 0) return;
    
    const itemsToProcess = [...availabilityQueue];
    availabilityQueue = [];
    
    const reqBody = {
        items: itemsToProcess.map(el => ({
            type: el.dataset.type,
            tmdbId: el.dataset.tmdbid
        }))
    };
    
    try {
        const res = await fetch('/api/check-availability-batch', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(reqBody)
        });
        const data = await res.json();
        
        data.results.forEach(result => {
            const el = itemsToProcess.find(e => e.dataset.tmdbid == result.tmdbId && e.dataset.type == result.type);
            if (el) {
                const badge = el.querySelector('.availability-badge');
                if (result.available) {
                    badge.textContent = result.lang === 'dub' ? '🎙️ Dub' : '🇺🇸 Leg';
                    badge.className = `availability-badge ${result.lang === 'dub' ? 'badge-dub' : 'badge-leg'}`;
                } else {
                    badge.textContent = 'Indisp.';
                    badge.className = 'availability-badge badge-indisp';
                }
            }
        });
    } catch (err) {
        console.error('Batch error', err);
    }
}

const availabilityObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            availabilityQueue.push(entry.target);
            availabilityObserver.unobserve(entry.target);
            
            if (!batchTimeout) {
                batchTimeout = setTimeout(() => {
                    processAvailabilityBatch();
                    batchTimeout = null;
                }, 300);
            }
        }
    });
}, { rootMargin: '100px' });

// HERO CAROUSEL
let currentHeroIndex = 0;
let heroInterval;

async function loadHero() {
    const data = await fetchAPI(`${API_BASE}/trending/day`);
    if (!data || !data.results) return;
    
    const items = data.results.slice(0, 5);
    heroSlides.innerHTML = '';
    heroDots.innerHTML = '';
    
    items.forEach((item, index) => {
        const title = item.title || item.name;
        const desc = item.overview;
        const type = item.media_type || 'movie';
        
        const slide = document.createElement('div');
        slide.className = `hero-slide ${index === 0 ? 'active' : ''}`;
        slide.style.backgroundImage = `url('${BACKDROP_BASE}${item.backdrop_path}')`;
        
        slide.innerHTML = `
            <div class="hero-info">
                <h1>${title}</h1>
                <p>${desc}</p>
                <button class="btn-primary" onclick="openModal(${item.id}, '${type}')">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                    Assistir Agora
                </button>
            </div>
        `;
        heroSlides.appendChild(slide);
        
        const dot = document.createElement('div');
        dot.className = `dot-indicator ${index === 0 ? 'active' : ''}`;
        dot.onclick = () => goToHeroSlide(index);
        heroDots.appendChild(dot);
    });
    
    startHeroRotation();
}

function goToHeroSlide(index) {
    const slides = heroSlides.querySelectorAll('.hero-slide');
    const dots = heroDots.querySelectorAll('.dot-indicator');
    
    slides[currentHeroIndex].classList.remove('active');
    dots[currentHeroIndex].classList.remove('active');
    
    currentHeroIndex = index;
    
    slides[currentHeroIndex].classList.add('active');
    dots[currentHeroIndex].classList.add('active');
}

function startHeroRotation() {
    clearInterval(heroInterval);
    heroInterval = setInterval(() => {
        const next = (currentHeroIndex + 1) % 5;
        goToHeroSlide(next);
    }, 8000);
}

document.getElementById('hero-carousel').addEventListener('mouseenter', () => clearInterval(heroInterval));
document.getElementById('hero-carousel').addEventListener('mouseleave', startHeroRotation);

// CAROUSEL NAVIGATION
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('carousel-nav')) {
        const track = e.target.parentElement.querySelector('.carousel-track');
        const direction = e.target.classList.contains('next') ? 1 : -1;
        const scrollAmount = track.clientWidth * 0.8;
        track.scrollBy({ left: scrollAmount * direction, behavior: 'smooth' });
    }
});

// NAVBAR SCROLL
window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        navbar.classList.add('header-scrolled');
    } else {
        navbar.classList.remove('header-scrolled');
    }
});

// SEARCH
let searchTimeout;
let searchPage = 1;
let currentSearchQuery = '';

searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    const query = e.target.value.trim();
    
    if (query.length < 3) {
        if (query.length === 0) {
            mainContent.querySelector('#catalog-container').style.display = 'block';
            document.getElementById('hero-carousel').style.display = 'block';
            searchResultsSection.style.display = 'none';
        }
        return;
    }
    
    searchTimeout = setTimeout(() => {
        currentSearchQuery = query;
        searchPage = 1;
        performSearch();
    }, 500);
});

async function performSearch() {
    mainContent.querySelector('#catalog-container').style.display = 'none';
    document.getElementById('hero-carousel').style.display = 'none';
    searchResultsSection.style.display = 'block';
    
    if (searchPage === 1) searchGrid.innerHTML = '';
    searchLoading.style.display = 'block';
    
    const data = await fetchAPI(`${API_BASE}/search?q=${encodeURIComponent(currentSearchQuery)}&page=${searchPage}`);
    searchLoading.style.display = 'none';
    
    if (data && data.results) {
        data.results.forEach((item, index) => {
            if (item.media_type !== 'person') {
                searchGrid.appendChild(createMediaCard(item, item.media_type, index));
            }
        });
    }
}

// Infinite scroll for search
window.addEventListener('scroll', () => {
    if (searchResultsSection.style.display === 'block') {
        if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 500) {
            if (searchLoading.style.display === 'none') {
                searchPage++;
                performSearch();
            }
        }
    }
});

// MODAL
async function openModal(id, type) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    
    // reset UI
    document.getElementById('modal-poster').src = '';
    document.getElementById('modal-title').textContent = 'Carregando...';
    document.getElementById('modal-genres').innerHTML = '';
    document.getElementById('modal-cast').innerHTML = '';
    document.getElementById('modal-trailer-btn').style.display = 'none';
    document.getElementById('tv-controls').style.display = 'none';
    
    const endpoint = type === 'movie' ? `/movie/${id}` : `/tv/${id}`;
    const data = await fetchAPI(`${API_BASE}${endpoint}`);
    if (!data) return;
    
    const title = data.title || data.name;
    const year = (data.release_date || data.first_air_date || '').substring(0, 4);
    
    document.getElementById('modal-poster').src = `${POSTER_BASE_LARGE}${data.poster_path}`;
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-year').textContent = year;
    document.getElementById('modal-rating').textContent = `⭐ ${data.vote_average.toFixed(1)}`;
    document.getElementById('modal-description').textContent = data.overview;
    
    if (type === 'movie' && data.runtime) {
        const h = Math.floor(data.runtime / 60);
        const m = data.runtime % 60;
        document.getElementById('modal-duration').textContent = `${h}h ${m}m`;
    } else {
        document.getElementById('modal-duration').textContent = `${data.number_of_seasons} Temporadas`;
    }
    
    document.getElementById('modal-genres').innerHTML = data.genres.map(g => `<span class="genre-chip">${g.name}</span>`).join('');
    
    if (data.credits && data.credits.cast) {
        const castHtml = data.credits.cast.slice(0, 6).map(c => `
            <div class="cast-member">
                <img class="cast-img" src="${c.profile_path ? POSTER_BASE_SMALL+c.profile_path : 'placeholder.jpg'}" alt="${c.name}">
                <div class="cast-name">${c.name}</div>
            </div>
        `).join('');
        document.getElementById('modal-cast').innerHTML = castHtml;
    }
    
    const trailer = data.videos?.results?.find(v => v.type === 'Trailer' && v.site === 'YouTube');
    if (trailer) {
        const tBtn = document.getElementById('modal-trailer-btn');
        tBtn.style.display = 'inline-flex';
        tBtn.onclick = () => window.open(`https://youtube.com/watch?v=${trailer.key}`, '_blank');
    }
    
    if (type === 'tv') {
        document.getElementById('tv-controls').style.display = 'block';
        const seasonSelect = document.getElementById('season-selector');
        seasonSelect.innerHTML = data.seasons.filter(s => s.season_number > 0).map(s => 
            `<option value="${s.season_number}">Temporada ${s.season_number}</option>`
        ).join('');
        
        seasonSelect.onchange = () => loadEpisodes(id, seasonSelect.value, title, data.poster_path);
        if (data.seasons.length > 0) seasonSelect.dispatchEvent(new Event('change'));
    }
    
    // Setup Play/Download buttons
    document.getElementById('modal-play-btn').onclick = () => {
        saveHistory(id, type, title, data.poster_path);
        if (type === 'movie') {
            startPlayback(id, type);
        } else {
            // Pick selected episode
            const ep = document.querySelector('.episode-card.selected');
            if(ep) startPlayback(id, type, ep.dataset.s, ep.dataset.e, title);
            else alert('Selecione um episódio');
        }
    };
    
    document.getElementById('modal-download-btn').onclick = () => {
        const q = document.getElementById('quality-selector').value;
        startDownload(id, q, type);
    };
}

modalClose.addEventListener('click', () => {
    modal.classList.remove('open');
    document.body.style.overflow = '';
});

async function loadEpisodes(tvId, seasonNum, tvTitle, poster) {
    const list = document.getElementById('episode-list');
    list.innerHTML = 'Carregando episódios...';
    
    const data = await fetchAPI(`${API_BASE}/tv/${tvId}/season/${seasonNum}`);
    if (!data || !data.episodes) return;
    
    list.innerHTML = data.episodes.map((ep, idx) => `
        <div class="episode-card ${idx===0?'selected':''}" data-s="${seasonNum}" data-e="${ep.episode_number}" onclick="selectEpisode(this)">
            <img class="episode-thumb" src="${ep.still_path ? POSTER_BASE_SMALL+ep.still_path : POSTER_BASE_SMALL+poster}">
            <div>
                <div style="font-weight:600;font-size:0.9rem">E${ep.episode_number} - ${ep.name}</div>
                <div style="font-size:0.8rem;color:var(--text-secondary);margin-top:5px">${ep.overview.substring(0,100)}...</div>
            </div>
        </div>
    `).join('');
}

window.selectEpisode = function(el) {
    document.querySelectorAll('.episode-card').forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
};

// HISTORY
function saveHistory(id, type, title, poster_path) {
    let history = JSON.parse(localStorage.getItem('cnpjoto_history') || '[]');
    history = history.filter(h => h.id !== id);
    history.unshift({ id, type, title, poster_path, timestamp: Date.now() });
    if (history.length > 20) history.pop();
    localStorage.setItem('cnpjoto_history', JSON.stringify(history));
    renderHistory();
}

function renderHistory() {
    const history = JSON.parse(localStorage.getItem('cnpjoto_history') || '[]');
    const sec = document.getElementById('continue-watching-section');
    if (history.length === 0) {
        sec.style.display = 'none';
        return;
    }
    
    sec.style.display = 'block';
    const track = document.getElementById('continue-watching-track');
    track.innerHTML = '';
    
    history.forEach((item, i) => {
        track.appendChild(createMediaCard({
            id: item.id,
            title: item.title,
            poster_path: item.poster_path,
            vote_average: 0
        }, item.type, i));
    });
}

// PLAYER LOGIC
function initPlayer() {
    if (!player) {
        player = new Plyr('#video-player', {
            controls: ['play-large', 'rewind', 'play', 'fast-forward', 'progress', 'current-time', 'duration', 'mute', 'volume', 'settings', 'pip', 'airplay', 'fullscreen'],
            settings: ['quality', 'speed'],
            speed: { selected: 1, options: [0.5, 0.75, 1, 1.25, 1.5, 2] },
            keyboard: { focused: true, global: true },
            tooltips: { controls: true, seek: true },
            invertTime: false,
        });
    }
}

async function startPlayback(tmdbId, type, season, episode, title) {
    modal.classList.remove('open');
    playerSection.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    
    const lang = document.getElementById('lang-selector').value;
    const quality = document.getElementById('quality-selector').value;
    
    document.getElementById('player-title').textContent = title || 'Reproduzindo';
    document.getElementById('buffering-overlay').style.display = 'flex';
    document.getElementById('torrent-status-text').textContent = 'Buscando fontes e conectando...';
    
    initPlayer();
    
    let streamUrl;
    if (type === 'movie') {
        streamUrl = `/play/${tmdbId}?quality=${quality}&lang=${lang}`;
    } else {
        streamUrl = `/play-series?seriesName=${encodeURIComponent(title)}&season=${season}&episode=${episode}&quality=${quality}&lang=${lang}`;
    }
    
    const videoObj = document.getElementById('video-player');
    videoObj.src = streamUrl;
    player.play().catch(e => console.log('Autoplay prevented'));
    
    // Simulated stream stats update
    const statsInterval = setInterval(() => {
        if(videoObj.readyState >= 3) {
            document.getElementById('buffering-overlay').style.display = 'none';
            clearInterval(statsInterval);
        } else {
            document.getElementById('torrent-stats').textContent = `Peers: ${Math.floor(Math.random()*50)+10} | ${Math.floor(Math.random()*5)+1} MB/s`;
        }
    }, 1000);
}

backBtn.addEventListener('click', () => {
    if(player) {
        player.stop();
        document.getElementById('video-player').src = '';
    }
    playerSection.style.display = 'none';
    document.body.style.overflow = '';
});

// Custom Magnet Play
document.getElementById('play-magnet-btn').addEventListener('click', () => {
    const mag = document.getElementById('magnet-input').value;
    if(!mag) return;
    
    playerSection.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    document.getElementById('player-title').textContent = 'Stream Magnet';
    document.getElementById('buffering-overlay').style.display = 'flex';
    
    initPlayer();
    document.getElementById('video-player').src = `/stream?magnet=${encodeURIComponent(mag)}`;
    player.play();
});

// DOWNLOADS
downloadToggleBtn.addEventListener('click', () => {
    downloadPanel.classList.toggle('open');
});
closeDownloadPanel.addEventListener('click', () => {
    downloadPanel.classList.remove('open');
});

async function startDownload(tmdbId, quality, type) {
    try {
        const res = await fetch('/api/download/start', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({tmdbId, quality, type})
        });
        const data = await res.json();
        
        if (data.hash) {
            monitorDownload(data.hash, data.title || `Download ${tmdbId}`);
            downloadPanel.classList.add('open');
        }
    } catch (e) {
        console.error('Download failed to start', e);
    }
}

function monitorDownload(hash, title) {
    if (activeDownloads[hash]) return;
    
    const itemHtml = document.createElement('div');
    itemHtml.className = 'download-item';
    itemHtml.id = `dl-${hash}`;
    itemHtml.innerHTML = `
        <div class="download-title">${title}</div>
        <div class="progress-bar-container">
            <div class="progress-bar" id="pb-${hash}"></div>
        </div>
        <div class="download-meta">
            <span id="stat-${hash}">Conectando...</span>
            <button class="icon-btn" onclick="cancelDownload('${hash}')" style="color:var(--text-secondary)">✕</button>
        </div>
    `;
    downloadList.prepend(itemHtml);
    
    const evtSource = new EventSource(`/api/download/status/${hash}`);
    activeDownloads[hash] = evtSource;
    
    evtSource.onmessage = function(event) {
        const data = JSON.parse(event.data);
        const pb = document.getElementById(`pb-${hash}`);
        const stat = document.getElementById(`stat-${hash}`);
        
        if(pb && stat) {
            pb.style.width = `${data.progress}%`;
            stat.textContent = `${data.progress.toFixed(1)}% - ${data.speed || '0 B/s'}`;
            
            if (data.status === 'completed') {
                stat.innerHTML = `<a href="/api/download/file/${hash}" style="color:var(--accent-color);text-decoration:none">⬇️ Baixar Arquivo</a>`;
                evtSource.close();
                delete activeDownloads[hash];
            }
        }
    };
}

async function cancelDownload(hash) {
    if(activeDownloads[hash]) {
        activeDownloads[hash].close();
        delete activeDownloads[hash];
    }
    document.getElementById(`dl-${hash}`)?.remove();
    try {
        await fetch(`/api/download/${hash}`, { method: 'DELETE' });
    } catch(e){}
}

// INITIALIZATION
window.addEventListener('DOMContentLoaded', () => {
    loadHero();
    renderHistory();
});
