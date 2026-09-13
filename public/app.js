// =============================================
// CNPJOTO - Plataforma de Streaming
// Frontend App - Versão Corrigida
// =============================================

const API_BASE = '/api/tmdb';
const POSTER_SM = 'https://image.tmdb.org/t/p/w342';
const POSTER_LG = 'https://image.tmdb.org/t/p/w500';
const BACKDROP = 'https://image.tmdb.org/t/p/original';

// =============================================
// SESSION CACHE
// =============================================
function cacheGet(key) {
    try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (Date.now() > obj.exp) { sessionStorage.removeItem(key); return null; }
        return obj.val;
    } catch { return null; }
}

function cacheSet(key, val) {
    try {
        sessionStorage.setItem(key, JSON.stringify({ val, exp: Date.now() + 30 * 60000 }));
    } catch { /* storage full */ }
}

async function api(endpoint) {
    const k = 'c_' + endpoint;
    const cached = cacheGet(k);
    if (cached) return cached;
    try {
        const r = await fetch(endpoint);
        if (!r.ok) throw new Error(r.status);
        const d = await r.json();
        if (d && (d.results || d.id || d.episodes)) cacheSet(k, d);
        return d;
    } catch (e) {
        console.error('API error:', endpoint, e);
        return null;
    }
}

// =============================================
// DOM READY
// =============================================
document.addEventListener('DOMContentLoaded', () => {

    // ---- NAVBAR SCROLL ----
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        navbar.classList.toggle('header-scrolled', window.scrollY > 50);
    });

    // =============================================
    // HERO CAROUSEL
    // =============================================
    let heroItems = [];
    let heroIdx = 0;
    let heroTimer = null;

    async function loadHero() {
        const data = await api(API_BASE + '/trending/day');
        if (!data || !data.results) return;
        heroItems = data.results.slice(0, 5).filter(i => i.backdrop_path);
        if (heroItems.length === 0) return;
        renderHero();
        startHeroTimer();
    }

    function renderHero() {
        const container = document.getElementById('hero-slides');
        const dots = document.getElementById('hero-dots');
        container.innerHTML = '';
        dots.innerHTML = '';

        heroItems.forEach((item, i) => {
            const slide = document.createElement('div');
            slide.className = 'hero-slide' + (i === 0 ? ' active' : '');
            slide.style.backgroundImage = "url('" + BACKDROP + item.backdrop_path + "')";

            const type = item.media_type || 'movie';
            const title = item.title || item.name || '';
            const desc = item.overview || '';

            slide.innerHTML = '<div class="hero-overlay"></div>' +
                '<div class="hero-info">' +
                '<span class="hero-badge">Em Alta</span>' +
                '<h1>' + title + '</h1>' +
                '<p>' + desc + '</p>' +
                '<div class="hero-tags">' +
                '<span>' + (type === 'tv' ? 'Série' : 'Filme') + '</span> • <span>⭐ ' + (item.vote_average ? item.vote_average.toFixed(1) : 'N/A') + '</span>' +
                '</div>' +
                '<div class="hero-actions">' +
                '<button class="hero-btn-icon hero-info-btn" data-id="' + item.id + '" data-type="' + type + '">' +
                '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>' +
                '<span>Detalhes</span></button>' +
                '<button class="hero-btn-play hero-play-btn" data-id="' + item.id + '" data-type="' + type + '">' +
                '<svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg> Assistir</button>' +
                '<button class="hero-btn-icon hero-dl-btn" data-id="' + item.id + '" data-type="' + type + '">' +
                '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>' +
                '<span>Baixar</span></button>' +
                '</div>' +
                '</div>';

            container.appendChild(slide);

            const dot = document.createElement('div');
            dot.className = 'dot-indicator' + (i === 0 ? ' active' : '');
            dot.addEventListener('click', () => goHero(i));
            dots.appendChild(dot);
        });

        // Button events
        container.querySelectorAll('.hero-play-btn, .hero-info-btn, .hero-dl-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                openModal(parseInt(btn.dataset.id), btn.dataset.type);
                if (btn.classList.contains('hero-dl-btn')) {
                    // Slight delay to let modal open then trigger download tab if we had one
                    // Currently modal handles downloads, so opening it is enough.
                }
            });
        });
    }

    function goHero(idx) {
        const slides = document.querySelectorAll('.hero-slide');
        const dots = document.querySelectorAll('.dot-indicator');
        if (!slides.length) return;
        slides[heroIdx]?.classList.remove('active');
        dots[heroIdx]?.classList.remove('active');
        heroIdx = idx % slides.length;
        slides[heroIdx]?.classList.add('active');
        dots[heroIdx]?.classList.add('active');
    }

    function startHeroTimer() {
        clearInterval(heroTimer);
        heroTimer = setInterval(() => goHero(heroIdx + 1), 8000);
    }

    const heroEl = document.getElementById('hero-carousel');
    heroEl.addEventListener('mouseenter', () => clearInterval(heroTimer));
    heroEl.addEventListener('mouseleave', startHeroTimer);

    // =============================================
    // CARD RENDERING
    // =============================================
    function createCard(item, type, idx) {
        const card = document.createElement('div');
        card.className = 'media-card card-animate';
        card.style.animationDelay = (idx || 0) * 0.04 + 's';

        const mediaType = item.media_type || type || 'movie';
        const title = item.title || item.name || 'Sem título';
        const date = item.release_date || item.first_air_date || '';
        const year = date ? date.substring(0, 4) : '';
        const rating = item.vote_average ? item.vote_average.toFixed(1) : 'N/A';
        const img = item.poster_path ? POSTER_SM + item.poster_path : '';

        card.setAttribute('data-tmdbid', item.id);
        card.setAttribute('data-type', mediaType);

        if (img) {
            card.innerHTML = '<img src="' + img + '" alt="' + title + '" loading="lazy" decoding="async">' +
                '<div class="avail-badge badge-loading" data-tmdbid="' + item.id + '" data-type="' + mediaType + '">...</div>' +
                '<div class="card-overlay"><h4>' + title + '</h4>' +
                '<div class="card-meta">' + year + (year ? ' · ' : '') + '⭐ ' + rating + '</div></div>';
        } else {
            card.innerHTML = '<div style="width:100%;height:100%;background:#222;display:flex;align-items:center;justify-content:center;font-size:0.8rem;padding:10px;text-align:center">' + title + '</div>';
        }

        card.addEventListener('click', () => openModal(item.id, mediaType));
        return card;
    }

    function createSkeleton() {
        const d = document.createElement('div');
        d.className = 'skeleton-card';
        return d;
    }

    // =============================================
    // CATALOG SECTIONS - LAZY LOADING
    // =============================================
    const sectionPages = new Map(); // track pagination per section

    async function loadSection(section) {
        if (section.dataset.loaded === 'true') return;

        const endpoint = section.dataset.endpoint;
        const type = section.dataset.type || 'movie';
        const track = section.querySelector('.carousel-track');
        if (!endpoint || !track) return;

        // Show skeletons
        track.innerHTML = '';
        for (let i = 0; i < 8; i++) track.appendChild(createSkeleton());

        const data = await api(endpoint);
        track.innerHTML = '';

        if (data && data.results && data.results.length > 0) {
            data.results.forEach((item, i) => {
                track.appendChild(createCard(item, type, i));
            });
            section.dataset.loaded = 'true';
            sectionPages.set(section, { page: 1, max: Math.min(5, data.total_pages || 1), endpoint, type, loading: false });
            checkAvailBadges(track);
            setupInfiniteScroll(section, track);
        } else {
            track.innerHTML = '<div style="color:#666;padding:20px">Nenhum título disponível</div>';
            section.dataset.loaded = 'true';
        }
    }

    // Infinite horizontal scroll per carousel
    function setupInfiniteScroll(section, track) {
        track.addEventListener('scroll', async () => {
            const state = sectionPages.get(section);
            if (!state || state.loading || state.page >= state.max) return;

            if (track.scrollWidth - track.scrollLeft - track.clientWidth < 300) {
                state.loading = true;
                state.page++;
                const sep = state.endpoint.includes('?') ? '&' : '?';
                const data = await api(state.endpoint + sep + 'page=' + state.page);
                if (data && data.results) {
                    data.results.forEach(item => track.appendChild(createCard(item, state.type)));
                    checkAvailBadges(track);
                }
                state.loading = false;
            }
        });
    }

    // Section observer - loads when visible
    const sectionObs = new IntersectionObserver((entries) => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                loadSection(e.target);
                sectionObs.unobserve(e.target);
            }
        });
    }, { rootMargin: '300px' });

    document.querySelectorAll('.catalog-section[data-endpoint]').forEach(s => sectionObs.observe(s));

    // =============================================
    // CAROUSEL NAVIGATION ARROWS
    // =============================================
    document.addEventListener('click', (e) => {
        const nav = e.target.closest('.carousel-nav');
        if (!nav) return;
        const track = nav.parentElement.querySelector('.carousel-track');
        if (!track) return;
        const dir = nav.classList.contains('next') ? 1 : -1;
        track.scrollBy({ left: track.clientWidth * 0.75 * dir, behavior: 'smooth' });
    });

    // =============================================
    // AVAILABILITY BADGES (BATCH)
    // =============================================
    function checkAvailBadges(container) {
        const badges = container.querySelectorAll('.avail-badge.badge-loading');
        if (badges.length === 0) return;

        const items = [];
        badges.forEach(b => {
            items.push({ type: b.dataset.type, tmdbId: b.dataset.tmdbid, el: b });
        });

        // Process in batches of 10
        const batches = [];
        for (let i = 0; i < items.length; i += 10) {
            batches.push(items.slice(i, i + 10));
        }

        batches.forEach((batch, batchIdx) => {
            setTimeout(() => {
                fetch('/api/check-availability-batch', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ items: batch.map(b => ({ type: b.type, tmdbId: b.tmdbId })) })
                })
                .then(r => r.json())
                .then(results => {
                    // Backend returns array directly, not {results: [...]}
                    const arr = Array.isArray(results) ? results : (results.results || results);
                    if (!Array.isArray(arr)) return;

                    arr.forEach(result => {
                        const match = batch.find(b => b.tmdbId == result.tmdbId && b.type == result.type);
                        if (match && match.el) {
                            if (result.dubbed) {
                                match.el.textContent = '🎙️ Dublado';
                                match.el.className = 'avail-badge badge-dub';
                            } else if (result.available) {
                                match.el.textContent = '🇺🇸 Leg';
                                match.el.className = 'avail-badge badge-leg';
                            } else {
                                match.el.textContent = '⚠️ Indisp.';
                                match.el.className = 'avail-badge badge-indisp';
                            }
                        }
                    });
                })
                .catch(() => {
                    batch.forEach(b => {
                        if (b.el) { b.el.textContent = '...'; b.el.className = 'avail-badge badge-loading'; }
                    });
                });
            }, batchIdx * 500); // stagger batches
        });
    }

    // =============================================
    // SEARCH
    // =============================================
    const searchInput = document.getElementById('search-input');
    const searchSection = document.getElementById('search-results-section');
    const searchGrid = document.getElementById('search-grid');
    const catalogContainer = document.getElementById('catalog-container');
    let searchTimer = null;
    let searchPage = 1;
    let searchQuery = '';
    let searchLoading = false;

    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimer);
        const q = e.target.value.trim();

        if (q.length < 3) {
            if (q.length === 0) closeSearch();
            return;
        }

        searchTimer = setTimeout(() => {
            searchQuery = q;
            searchPage = 1;
            searchGrid.innerHTML = '';
            doSearch();
        }, 500);
    });

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            clearTimeout(searchTimer);
            const q = searchInput.value.trim();
            if (q.length >= 2) {
                searchQuery = q;
                searchPage = 1;
                searchGrid.innerHTML = '';
                doSearch();
            }
        }
    });

    async function doSearch() {
        if (searchLoading) return;
        searchLoading = true;

        catalogContainer.style.display = 'none';
        heroEl.style.display = 'none';
        searchSection.style.display = 'block';

        const data = await api(API_BASE + '/search?q=' + encodeURIComponent(searchQuery) + '&page=' + searchPage);
        searchLoading = false;

        if (data && data.results) {
            data.results.forEach((item, i) => {
                if (item.media_type === 'person') return;
                if (!item.poster_path) return;
                searchGrid.appendChild(createCard(item, item.media_type, i));
            });
            checkAvailBadges(searchGrid);
        }
    }

    function closeSearch() {
        searchSection.style.display = 'none';
        catalogContainer.style.display = 'block';
        heroEl.style.display = 'block';
    }

    // Infinite scroll search
    window.addEventListener('scroll', () => {
        if (searchSection.style.display !== 'block') return;
        if (searchLoading) return;
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 500) {
            searchPage++;
            doSearch();
        }
    });

    // =============================================
    // MODAL
    // =============================================
    const modal = document.getElementById('media-modal');
    const modalClose = document.getElementById('modal-close');
    let currentModalData = null;
    let currentModalType = null;

    window.openModal = async function(id, type) {
        currentModalType = type;
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';

        // Reset
        document.getElementById('modal-title').textContent = 'Carregando...';
        document.getElementById('modal-description').textContent = '';
        document.getElementById('modal-genres').innerHTML = '';
        document.getElementById('modal-cast').innerHTML = '';
        document.getElementById('modal-poster').src = '';
        document.getElementById('modal-year').textContent = '';
        document.getElementById('modal-duration').textContent = '';
        document.getElementById('modal-rating').textContent = '';
        document.getElementById('modal-trailer-btn').style.display = 'none';
        document.getElementById('tv-controls').style.display = 'none';

        const endpoint = type === 'tv' ? '/tv/' + id : '/movie/' + id;
        const data = await api(API_BASE + endpoint);
        if (!data || data.error) {
            document.getElementById('modal-title').textContent = 'Erro ao carregar';
            return;
        }

        currentModalData = data;
        const title = data.title || data.name || '';
        const year = (data.release_date || data.first_air_date || '').substring(0, 4);

        document.getElementById('modal-poster').src = data.poster_path ? POSTER_LG + data.poster_path : '';
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-year').textContent = year;
        document.getElementById('modal-rating').textContent = '⭐ ' + (data.vote_average ? data.vote_average.toFixed(1) : 'N/A');
        document.getElementById('modal-description').textContent = data.overview || 'Sem descrição disponível.';

        // Duration
        if (type === 'movie' && data.runtime) {
            const h = Math.floor(data.runtime / 60);
            const m = data.runtime % 60;
            document.getElementById('modal-duration').textContent = h + 'h ' + m + 'min';
        } else if (type === 'tv' && data.number_of_seasons) {
            document.getElementById('modal-duration').textContent = data.number_of_seasons + ' Temporada' + (data.number_of_seasons > 1 ? 's' : '');
        }

        // Genres
        if (data.genres) {
            document.getElementById('modal-genres').innerHTML = data.genres.map(g => '<span class="genre-chip">' + g.name + '</span>').join('');
        }

        // Cast
        if (data.credits && data.credits.cast) {
            document.getElementById('modal-cast').innerHTML = data.credits.cast.slice(0, 8).map(c => {
                const img = c.profile_path ? POSTER_SM + c.profile_path : '';
                return '<div class="cast-member">' +
                    (img ? '<img class="cast-img" src="' + img + '" alt="' + c.name + '">' : '<div class="cast-img" style="background:#333"></div>') +
                    '<div class="cast-name">' + c.name + '</div></div>';
            }).join('');
        }

        // Trailer
        if (data.videos && data.videos.results) {
            const trailer = data.videos.results.find(v => v.type === 'Trailer' && v.site === 'YouTube');
            if (trailer) {
                const tBtn = document.getElementById('modal-trailer-btn');
                tBtn.style.display = 'inline-flex';
                tBtn.onclick = () => window.open('https://youtube.com/watch?v=' + trailer.key, '_blank');
            }
        }

        // TV: seasons/episodes
        if (type === 'tv' && data.seasons) {
            document.getElementById('tv-controls').style.display = 'block';
            const seasonSel = document.getElementById('season-selector');
            const valid = data.seasons.filter(s => s.season_number > 0);
            seasonSel.innerHTML = valid.map(s => '<option value="' + s.season_number + '">Temporada ' + s.season_number + '</option>').join('');
            if (valid.length > 0) loadEpisodes(id, valid[0].season_number);
            seasonSel.onchange = () => loadEpisodes(id, parseInt(seasonSel.value));
        }

        // Mode selector logic
        const modeSel = document.getElementById('mode-selector');
        const langSel = document.getElementById('lang-selector');
        const qualSel = document.getElementById('quality-selector');
        
        const updateModeUI = () => {
            if (modeSel.value === 'embed') {
                langSel.style.display = 'none';
                qualSel.style.display = 'none';
            } else {
                langSel.style.display = 'inline-block';
                qualSel.style.display = 'inline-block';
            }
        };
        modeSel.onchange = updateModeUI;
        updateModeUI(); // initial state
    };

    async function loadEpisodes(tvId, seasonNum) {
        const list = document.getElementById('episode-list');
        list.innerHTML = '<div style="color:#999;padding:15px">Carregando episódios...</div>';

        const data = await api(API_BASE + '/tv/' + tvId + '/season/' + seasonNum);
        if (!data || !data.episodes) {
            list.innerHTML = '<div style="color:#666;padding:15px">Nenhum episódio disponível</div>';
            return;
        }

        list.innerHTML = '';
        data.episodes.forEach((ep, idx) => {
            const card = document.createElement('div');
            card.className = 'episode-card' + (idx === 0 ? ' selected' : '');
            card.setAttribute('data-s', seasonNum);
            card.setAttribute('data-e', ep.episode_number);

            const thumb = ep.still_path ? POSTER_SM + ep.still_path : '';
            card.innerHTML = (thumb ? '<img class="episode-thumb" src="' + thumb + '">' : '<div class="episode-thumb" style="background:#222;display:flex;align-items:center;justify-content:center;color:#555">Sem img</div>') +
                '<div class="episode-info"><div style="font-weight:600;font-size:0.9rem">E' + ep.episode_number + ' - ' + ep.name + '</div>' +
                '<div style="font-size:0.8rem;color:#999;margin-top:4px">' + (ep.overview || '').substring(0, 120) + '</div></div>';

            card.addEventListener('click', () => {
                list.querySelectorAll('.episode-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
            });

            list.appendChild(card);
        });
    }

    modalClose.addEventListener('click', () => {
        modal.classList.remove('open');
        document.body.style.overflow = '';
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('open');
            document.body.style.overflow = '';
        }
    });

    // =============================================
    // PLAY BUTTON
    // =============================================
    document.getElementById('modal-play-btn').addEventListener('click', () => {
        if (!currentModalData) return;

        const mode = document.getElementById('mode-selector').value;
        const lang = document.getElementById('lang-selector').value;
        const quality = document.getElementById('quality-selector').value;
        const title = currentModalData.title || currentModalData.name || '';

        // Save history
        saveHistory(currentModalData.id, currentModalType, title, currentModalData.poster_path);

        if (mode === 'embed') {
            // EMBED MODE - instant playback via iframe
            if (currentModalType === 'tv') {
                const sel = document.querySelector('.episode-card.selected');
                if (!sel) { alert('Selecione um episódio primeiro!'); return; }
                const s = sel.dataset.s;
                const e = sel.dataset.e;
                startEmbedPlayer(title + ' - S' + s.padStart(2, '0') + 'E' + e.padStart(2, '0'),
                    `/api/embed/tv/${currentModalData.id}/${s}/${e}`);
            } else {
                startEmbedPlayer(title, `/api/embed/movie/${currentModalData.id}`);
            }
        } else {
            // TORRENT MODE - P2P streaming
            if (currentModalType === 'tv') {
                const sel = document.querySelector('.episode-card.selected');
                if (!sel) { alert('Selecione um episódio primeiro!'); return; }
                const s = sel.dataset.s;
                const e = sel.dataset.e;
                startPlayer(title + ' - S' + s.padStart(2, '0') + 'E' + e.padStart(2, '0'),
                    '/play-series?seriesName=' + encodeURIComponent(title) + '&season=' + s + '&episode=' + e + '&quality=' + quality + '&lang=' + lang);
            } else {
                startPlayer(title,
                    '/play/' + currentModalData.id + '?quality=' + quality + '&lang=' + lang);
            }
        }
    });

    // =============================================
    // VIDEO PLAYER (PLYR + EMBED)
    // =============================================
    let plyrInstance = null;
    const playerSection = document.getElementById('player-section');
    const videoEl = document.getElementById('video-player');
    const embedEl = document.getElementById('embed-player');
    const embedSourceBar = document.getElementById('embed-source-bar');

    function startEmbedPlayer(title, embedApiUrl) {
        modal.classList.remove('open');
        playerSection.style.display = 'flex';
        document.body.style.overflow = 'hidden';

        document.getElementById('player-title').textContent = title;
        document.getElementById('buffering-overlay').style.display = 'flex';
        document.getElementById('torrent-status-text').textContent = 'Carregando player...';
        document.getElementById('torrent-stats').textContent = '';

        // Hide video, show iframe
        videoEl.style.display = 'none';
        embedEl.style.display = 'block';
        embedSourceBar.style.display = 'flex';
        embedSourceBar.innerHTML = '';

        fetch(embedApiUrl)
            .then(r => r.json())
            .then(data => {
                if (!data.embeds || data.embeds.length === 0) {
                    document.getElementById('torrent-status-text').textContent = '❌ Nenhuma fonte embed disponível para este título.';
                    return;
                }

                // Load first embed
                embedEl.src = data.embeds[0].url;
                document.getElementById('buffering-overlay').style.display = 'none';

                // Create source switch buttons
                data.embeds.forEach((embed, i) => {
                    const btn = document.createElement('button');
                    btn.textContent = embed.name;
                    btn.className = 'embed-source-btn' + (i === 0 ? ' active' : '');
                    btn.style.cssText = 'padding:6px 12px; border:1px solid rgba(255,255,255,0.3); border-radius:6px; background:' + (i === 0 ? 'rgba(229,9,20,0.9)' : 'rgba(0,0,0,0.7)') + '; color:#fff; cursor:pointer; font-size:12px; backdrop-filter:blur(10px);';
                    btn.addEventListener('click', () => {
                        embedEl.src = embed.url;
                        embedSourceBar.querySelectorAll('.embed-source-btn').forEach(b => {
                            b.style.background = 'rgba(0,0,0,0.7)';
                            b.classList.remove('active');
                        });
                        btn.style.background = 'rgba(229,9,20,0.9)';
                        btn.classList.add('active');
                    });
                    embedSourceBar.appendChild(btn);
                });
            })
            .catch(err => {
                console.error('[EMBED ERROR]', err);
                document.getElementById('torrent-status-text').textContent = '❌ Erro ao carregar fonte embed: ' + (err.message || 'Erro desconhecido');
                document.getElementById('torrent-stats').textContent = 'Tente o modo Torrent P2P.';
            });

        // Handle iframe load errors
        embedEl.onerror = () => {
            document.getElementById('buffering-overlay').style.display = 'flex';
            document.getElementById('torrent-status-text').textContent = '❌ Fonte embed indisponível.';
            document.getElementById('torrent-stats').textContent = 'Tente trocar a fonte ou usar Torrent P2P.';
        };
    }

    function startPlayer(title, streamUrl) {
        modal.classList.remove('open');
        playerSection.style.display = 'flex';
        document.body.style.overflow = 'hidden';

        // Ensure embed is hidden and video is shown
        embedEl.style.display = 'none';
        embedEl.src = '';
        embedSourceBar.style.display = 'none';
        videoEl.style.display = 'block';

        document.getElementById('player-title').textContent = title;
        document.getElementById('buffering-overlay').style.display = 'flex';
        document.getElementById('torrent-status-text').textContent = 'Conectando à rede P2P...';
        document.getElementById('torrent-stats').textContent = '';

        // Init Plyr once
        if (!plyrInstance && typeof Plyr !== 'undefined') {
            plyrInstance = new Plyr(videoEl, {
                controls: ['play-large', 'rewind', 'play', 'fast-forward', 'progress', 'current-time', 'duration', 'mute', 'volume', 'settings', 'pip', 'airplay', 'fullscreen'],
                settings: ['speed'],
                speed: { selected: 1, options: [0.5, 0.75, 1, 1.25, 1.5, 2] },
                keyboard: { focused: true, global: true },
                tooltips: { controls: true, seek: true },
                invertTime: false,
            });
        }

        // Use fetch to check if stream endpoint responds before setting src
        // This lets us catch HTTP errors (404, 504, 500) that <video> would silently ignore
        const controller = new AbortController();
        const fetchTimeout = setTimeout(() => controller.abort(), 200000); // 200s frontend timeout (backend tem 180s)

        document.getElementById('torrent-status-text').textContent = 'Buscando fontes e buffering...';

        fetch(streamUrl, { signal: controller.signal })
            .then(response => {
                clearTimeout(fetchTimeout);
                if (!response.ok) {
                    return response.text().then(txt => { throw new Error(txt || `Erro HTTP ${response.status}`); });
                }
                // Stream is working — set the video src directly (for range request support)
                videoEl.src = streamUrl;
                videoEl.load();

                // Monitor buffering
                let bufCheckCount = 0;
                const bufCheck = setInterval(() => {
                    bufCheckCount++;
                    if (videoEl.readyState >= 3) {
                        document.getElementById('buffering-overlay').style.display = 'none';
                        clearInterval(bufCheck);
                    } else if (bufCheckCount > 120) {
                        // 2 minutes of buffering with no progress
                        document.getElementById('torrent-status-text').textContent = 'O vídeo está demorando muito. Poucos seeders disponíveis. Tente outra qualidade.';
                        clearInterval(bufCheck);
                    } else {
                        document.getElementById('torrent-status-text').textContent = 'Buffering... aguarde o download inicial';
                    }
                }, 1000);

                videoEl.play().catch(() => {});
            })
            .catch(err => {
                clearTimeout(fetchTimeout);
                let msg;
                if (err.name === 'AbortError') {
                    msg = 'Timeout: o servidor demorou muito para responder. Sem seeders ou rede muito lenta.';
                } else {
                    msg = err.message || 'Erro desconhecido ao conectar ao stream.';
                }
                console.error('[PLAYER ERROR]', msg);
                document.getElementById('torrent-status-text').textContent = '❌ ' + msg;
                document.getElementById('torrent-stats').textContent = 'Volte e tente outra qualidade ou idioma.';
            });

        videoEl.onerror = () => {
            const mediaErr = videoEl.error;
            let errMsg = 'Erro ao reproduzir o vídeo.';
            if (mediaErr) {
                switch (mediaErr.code) {
                    case MediaError.MEDIA_ERR_ABORTED: errMsg = 'Reprodução abortada.'; break;
                    case MediaError.MEDIA_ERR_NETWORK: errMsg = 'Erro de rede durante o streaming.'; break;
                    case MediaError.MEDIA_ERR_DECODE: errMsg = 'Formato de vídeo incompatível com o navegador. Tente outra qualidade (evite x265/HEVC).'; break;
                    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED: errMsg = 'Formato não suportado pelo navegador. Tente outra qualidade.'; break;
                }
            }
            document.getElementById('buffering-overlay').style.display = 'flex';
            document.getElementById('torrent-status-text').textContent = '❌ ' + errMsg;
            document.getElementById('torrent-stats').textContent = 'Volte e tente novamente.';
        };
    }

    document.getElementById('back-btn').addEventListener('click', () => {
        playerSection.style.display = 'none';
        document.body.style.overflow = '';
        videoEl.pause();
        videoEl.removeAttribute('src');
        videoEl.load();
        // Clean up embed
        embedEl.src = '';
        embedEl.style.display = 'none';
        embedSourceBar.style.display = 'none';
        embedSourceBar.innerHTML = '';
        videoEl.style.display = 'block';
    });

    // =============================================
    // CUSTOM MAGNET PLAY
    // =============================================
    document.getElementById('play-magnet-btn').addEventListener('click', () => {
        const mag = document.getElementById('magnet-input').value.trim();
        if (!mag) return;
        startPlayer('Torrent Customizado', '/stream?magnet=' + encodeURIComponent(mag));
    });

    // =============================================
    // WATCH HISTORY
    // =============================================
    function saveHistory(id, type, title, poster_path) {
        let h = [];
        try { h = JSON.parse(localStorage.getItem('cnpjoto_history') || '[]'); } catch {}
        h = h.filter(x => x.id !== id);
        h.unshift({ id, type, title, poster_path, ts: Date.now() });
        if (h.length > 20) h.pop();
        localStorage.setItem('cnpjoto_history', JSON.stringify(h));
        renderHistory();
    }

    function renderHistory() {
        let h = [];
        try { h = JSON.parse(localStorage.getItem('cnpjoto_history') || '[]'); } catch {}
        const sec = document.getElementById('continue-watching-section');
        if (h.length === 0) { sec.style.display = 'none'; return; }

        sec.style.display = 'block';
        const track = document.getElementById('continue-watching-track');
        track.innerHTML = '';
        h.forEach((item, i) => {
            track.appendChild(createCard({
                id: item.id, title: item.title, name: item.title,
                poster_path: item.poster_path, vote_average: 0
            }, item.type, i));
        });
    }

    // =============================================
    // DOWNLOADS
    // =============================================
    const dlPanel = document.getElementById('download-panel');
    const dlList = document.getElementById('download-list');
    const dlToggle = document.getElementById('download-toggle-btn');
    const dlClose = document.getElementById('close-download-panel');

    dlToggle.addEventListener('click', () => dlPanel.classList.toggle('open'));
    dlClose.addEventListener('click', () => dlPanel.classList.remove('open'));

    document.getElementById('modal-download-btn').addEventListener('click', () => {
        if (!currentModalData) return;
        const q = document.getElementById('quality-selector').value;
        startDownload(currentModalData.id, q, currentModalType);
    });

    async function startDownload(tmdbId, quality, type) {
        try {
            const res = await fetch('/api/download/start', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tmdbId, quality, type })
            });
            const data = await res.json();
            if (data.hash) {
                dlPanel.classList.add('open');
                monitorDownload(data.hash, data.filename || 'Download');
            } else {
                alert('Erro: ' + (data.error || 'Nenhum torrent encontrado'));
            }
        } catch (e) {
            alert('Erro ao iniciar download');
        }
    }

    function monitorDownload(hash, filename) {
        const item = document.createElement('div');
        item.className = 'download-item';
        item.id = 'dl-' + hash;
        item.innerHTML = '<div class="download-title">' + filename + '</div>' +
            '<div class="progress-bar-container"><div class="progress-bar" id="pb-' + hash + '"></div></div>' +
            '<div class="download-meta"><span id="stat-' + hash + '">Conectando...</span>' +
            '<button class="icon-btn" style="color:#999;font-size:12px" data-hash="' + hash + '">✕</button></div>';

        item.querySelector('button').addEventListener('click', () => cancelDownload(hash));
        dlList.prepend(item);

        const sse = new EventSource('/api/download/status/' + hash);
        sse.onmessage = (event) => {
            try {
                const d = JSON.parse(event.data);
                const pb = document.getElementById('pb-' + hash);
                const stat = document.getElementById('stat-' + hash);
                if (pb && stat) {
                    const pct = (d.progress * 100);
                    pb.style.width = pct.toFixed(1) + '%';
                    const speed = d.downloadSpeed ? (d.downloadSpeed / 1024 / 1024).toFixed(1) + ' MB/s' : '0 MB/s';
                    stat.textContent = pct.toFixed(1) + '% · ' + speed + ' · ' + (d.peers || 0) + ' peers';

                    if (d.done) {
                        pb.style.width = '100%';
                        stat.innerHTML = '<a href="/api/download/file/' + hash + '" style="color:#4ade80;text-decoration:none">⬇ Baixar arquivo</a>';
                        sse.close();
                    }
                }
            } catch {}
        };
        sse.onerror = () => sse.close();
    }

    async function cancelDownload(hash) {
        const el = document.getElementById('dl-' + hash);
        if (el) el.remove();
        try { await fetch('/api/download/' + hash, { method: 'DELETE' }); } catch {}
    }

    // =============================================
    // BOTTOM NAV (MOBILE)
    // =============================================
    const navHome = document.getElementById('nav-home');
    const navSearchBtn = document.getElementById('nav-search-btn');
    const navDownloadsBtn = document.getElementById('nav-downloads-btn');

    function resetBottomNav() {
        if(navHome) navHome.classList.remove('active');
        if(navSearchBtn) navSearchBtn.classList.remove('active');
        if(navDownloadsBtn) navDownloadsBtn.classList.remove('active');
    }

    if(navHome) {
        navHome.addEventListener('click', (e) => {
            e.preventDefault();
            resetBottomNav();
            navHome.classList.add('active');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    if(navSearchBtn) {
        navSearchBtn.addEventListener('click', (e) => {
            e.preventDefault();
            resetBottomNav();
            navSearchBtn.classList.add('active');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setTimeout(() => document.getElementById('search-input').focus(), 300);
        });
    }

    if(navDownloadsBtn) {
        navDownloadsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            resetBottomNav();
            navDownloadsBtn.classList.add('active');
            downloadPanel.classList.add('open');
        });
    }

    // Reset home icon when closing download panel
    document.getElementById('close-download-panel').addEventListener('click', () => {
        if(window.innerWidth <= 768) {
            resetBottomNav();
            if(navHome) navHome.classList.add('active');
        }
    });

    // =============================================
    // INITIALIZATION
    // =============================================
    loadHero();
    renderHistory();

    // Load first 3 sections immediately (above the fold)
    const allSections = document.querySelectorAll('.catalog-section[data-endpoint]');
    const immediateLoad = Math.min(3, allSections.length);
    for (let i = 0; i < immediateLoad; i++) {
        loadSection(allSections[i]);
        sectionObs.unobserve(allSections[i]);
    }

});
