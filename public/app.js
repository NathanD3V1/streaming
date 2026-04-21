const TMDB_API_KEY = 'd955f2b0eb2723bcf8eca1fb90364a64';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMG_URL = 'https://image.tmdb.org/t/p/w500';
const IMG_URL_ORIGINAL = 'https://image.tmdb.org/t/p/original';

document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const catalogSection = document.getElementById('catalog-section');
    const playerSection = document.getElementById('player-section');
    const videoPlayer = document.getElementById('video-player');
    const placeholder = document.getElementById('placeholder');
    const placeholderMsg = document.getElementById('placeholder-msg');
    const backBtn = document.getElementById('back-btn');
    
    // Search
    const searchInput = document.getElementById('search-input');
    const searchResultsContainer = document.getElementById('search-results-container');
    const searchGrid = document.getElementById('search-grid');
    
    // Player Header
    const npTitle = document.getElementById('np-title');
    const npDesc = document.getElementById('np-desc');

    const heroPlayBtn = document.getElementById('play-hero-btn');
    const playBtn = document.getElementById('play-btn');
    const magnetInput = document.getElementById('magnet-input');

    let currentHeroMovie = null;

    // Media Modal UI
    const mediaModal = document.getElementById('media-modal');
    const closeModal = document.getElementById('close-modal');
    const modalPoster = document.getElementById('modal-poster');
    const modalTitle = document.getElementById('modal-title');
    const modalDesc = document.getElementById('modal-desc');
    const seasonSelectContainer = document.getElementById('season-selector-container');
    const seasonSelect = document.getElementById('season-select');
    const qualitySelect = document.getElementById('quality-select');
    const episodesContainer = document.getElementById('episodes-container');
    const modalPlayMovieBtn = document.getElementById('modal-play-movie-btn');
    
    let currentMedia = null;

    // ----- INICIALIZAÇÃO -----
    setupCarouselButtons();
    loadCatalog();

    // ----- LAZY LOAD AVALIADOR DE DUBLAGEM -----
    const observerOptions = {
        root: null,
        rootMargin: '50px',
        threshold: 0.1
    };

    const dubObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const badge = entry.target;
                checkDubAvailability(badge);
                observer.unobserve(badge); // Checa apenas 1 vez
            }
        });
    }, observerOptions);

    async function checkDubAvailability(badge) {
        const id = badge.getAttribute('data-tmdb-id');
        const type = badge.getAttribute('data-type');
        
        try {
            const res = await fetch(`/api/check-availability/${type}/${id}`);
            const data = await res.json();
            
            if (data.dubbed) {
                badge.className = 'dub-badge success';
                badge.innerHTML = '🎙️ Dublado';
            } else if (data.available) {
                badge.className = 'dub-badge warning';
                badge.innerHTML = '🇺🇸 Leg';
            } else {
                badge.className = 'dub-badge error';
                badge.innerHTML = '⚠️ Indisp.';
            }
        } catch (e) {
            badge.className = 'dub-badge';
            badge.innerHTML = 'Erro';
        }
    }

    function setupCarouselButtons() {
        document.querySelectorAll('.catalog-flex').forEach(container => {
            const wrapper = document.createElement('div');
            wrapper.className = 'carousel-container';
            
            container.parentNode.insertBefore(wrapper, container);
            wrapper.appendChild(container);

            const leftBtn = document.createElement('button');
            leftBtn.className = 'carousel-btn left-btn';
            leftBtn.innerHTML = '❮';
            
            const rightBtn = document.createElement('button');
            rightBtn.className = 'carousel-btn right-btn';
            rightBtn.innerHTML = '❯';

            wrapper.appendChild(leftBtn);
            wrapper.appendChild(rightBtn);

            leftBtn.addEventListener('click', () => {
                const scrollAmount = container.clientWidth * 0.8;
                container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
            });

            rightBtn.addEventListener('click', () => {
                const scrollAmount = container.clientWidth * 0.8;
                container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
            });
        });
    }

    async function loadCatalog() {
        getHeroAndTopRated();
        // Genres
        getMoviesByGenre(28, 'action-grid');      // Action
        getMoviesByGenre(35, 'comedy-grid');      // Comedy
        getMoviesByGenre(27, 'horror-grid');      // Horror
        getMoviesByGenre(16, 'animation-grid');   // Animation
        getMoviesByGenre(10749, 'romance-grid');  // Romance
    }

    // ----- BUSCA DE FILMES E SÉRIES -----
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            if (query.length > 2) {
                // search/multi vai buscar filmes E séries ao mesmo tempo!
                searchMulti(query);
            } else {
                searchResultsContainer.style.display = 'none';
            }
        }, 500);
    });

    // ----- TMDB FETCH -----
    async function getHeroAndTopRated() {
        try {
            // Hero
            const resH = await fetch(`${BASE_URL}/trending/all/day?api_key=${TMDB_API_KEY}&language=pt-BR`);
            const dataH = await resH.json();
            if (dataH.results && dataH.results.length > 0) {
                renderHero(dataH.results[0]);
            }
            
            // Top Rated
            const res = await fetch(`${BASE_URL}/movie/top_rated?api_key=${TMDB_API_KEY}&language=pt-BR&page=1`);
            const data = await res.json();
            if (data.results) {
                renderCarousel(data.results.slice(0, 15), document.getElementById('toprated-grid'));
            }
        } catch (e) { console.error("Erro top rated:", e); }
    }

    async function getMoviesByGenre(genreId, containerId) {
        try {
            const res = await fetch(`${BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&language=pt-BR&with_genres=${genreId}&sort_by=popularity.desc`);
            const data = await res.json();
            if (data.results) {
                renderCarousel(data.results.slice(0, 15), document.getElementById(containerId));
            }
        } catch (e) {
            console.error(`Erro ao buscar gênero ${genreId}:`, e);
        }
    }

    async function searchMulti(query) {
        try {
            const res = await fetch(`${BASE_URL}/search/multi?api_key=${TMDB_API_KEY}&language=pt-BR&query=${encodeURIComponent(query)}&page=1`);
            const data = await res.json();
            if (data.results && data.results.length > 0) {
                // Filtramos pessoas, queremos só filmes ou tv
                const filtered = data.results.filter(item => item.media_type === 'movie' || item.media_type === 'tv');
                if(filtered.length > 0) {
                    searchResultsContainer.style.display = 'block';
                    renderCarousel(filtered.slice(0, 12), searchGrid);
                }
            } else {
                searchResultsContainer.style.display = 'none';
            }
        } catch (e) { console.error("Erro busca multi:", e); }
    }

    // ----- RENDER -----
    function renderHero(media) {
        currentHeroMovie = media;
        // Dependendo de filme vs série, o titulo é title ou name
        const title = media.title || media.name; 
        document.getElementById('hero-title').innerText = title;
        document.getElementById('hero-desc').innerText = media.overview || "Sem descrição disponível.";
        if (media.backdrop_path) {
            document.getElementById('hero-banner').style.backgroundImage = `url('${IMG_URL_ORIGINAL}${media.backdrop_path}')`;
        }
    }

    function renderCarousel(items, container) {
        container.innerHTML = '';
        items.forEach(item => {
            if (!item.poster_path) return;
            const card = document.createElement('div');
            card.className = 'movie-card';
            
            const title = item.title || item.name;
            const typeLabel = item.media_type === 'tv' ? '<span style="font-size:10px;background:var(--accent-color);padding:2px 4px;border-radius:4px;margin-left:5px">Série</span>' : '';
            const itemType = item.media_type || 'movie';

            card.innerHTML = `
                <img src="${IMG_URL}${item.poster_path}" alt="${title}" loading="lazy">
                <div class="dub-badge" data-tmdb-id="${item.id}" data-type="${itemType}">
                    <div class="mini-spinner"></div>
                </div>
                <div class="movie-card-info">
                    <span class="movie-card-title">${title} ${typeLabel}</span>
                    <span class="movie-card-rating">⭐ ${item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}</span>
                </div>
            `;
            
            dubObserver.observe(card.querySelector('.dub-badge'));

            card.addEventListener('click', () => {
                openMediaModal(item, itemType);
            });
            container.appendChild(card);
        });
    }

    heroPlayBtn.addEventListener('click', () => {
        if (currentHeroMovie) {
            const type = currentHeroMovie.media_type || 'movie';
            openMediaModal(currentHeroMovie, type);
        }
    });

    // Click global para o botão de Play do Modal de Filmes
    modalPlayMovieBtn.addEventListener('click', () => {
        if (currentMedia) {
            playMovie(currentMedia, qualitySelect.value);
        }
    });

    // =============================================
    // MODAL UNIVERSAL PARA FILMES E SÉRIES
    // =============================================
    async function openMediaModal(media, type) {
        currentMedia = media;
        mediaModal.style.display = 'flex';
        document.body.style.overflow = 'hidden';

        modalTitle.innerText = media.title || media.name;
        modalDesc.innerText = media.overview || "Sem descrição disponível.";
        modalPoster.src = `${IMG_URL}${media.poster_path}`;
        
        // Reset state
        episodesContainer.innerHTML = '';
        
        if (type === 'tv') {
            // SÉRIE Flow
            seasonSelectContainer.style.display = 'block';
            episodesContainer.style.display = 'flex';
            modalPlayMovieBtn.style.display = 'none';
            episodesContainer.innerHTML = '<div class="loader" style="margin:auto"></div>';

            try {
                const res = await fetch(`${BASE_URL}/tv/${media.id}?api_key=${TMDB_API_KEY}&language=pt-BR`);
                const details = await res.json();

                seasonSelect.innerHTML = '';
                const validSeasons = details.seasons.filter(s => s.season_number > 0);
                
                if(validSeasons.length === 0) {
                    episodesContainer.innerHTML = '<p>Nenhuma temporada registrada.</p>';
                    return;
                }

                validSeasons.forEach(season => {
                    const opt = document.createElement('option');
                    opt.value = season.season_number;
                    opt.innerText = `Temporada ${season.season_number}`;
                    seasonSelect.appendChild(opt);
                });

                loadSeasonEpisodes(media.id, validSeasons[0].season_number);

                seasonSelect.onchange = (e) => loadSeasonEpisodes(media.id, e.target.value);
            } catch (e) {
                episodesContainer.innerHTML = '<p>Erro ao carregar série.</p>';
            }

        } else {
            // FILME Flow
            seasonSelectContainer.style.display = 'none';
            episodesContainer.style.display = 'none';
            modalPlayMovieBtn.style.display = 'flex';
        }
    }

    closeModal.addEventListener('click', () => {
        mediaModal.style.display = 'none';
        document.body.style.overflow = 'auto';
    });

    // =============================================
    // PLAY: FILMES
    // =============================================
    function playMovie(movie, quality) {
        mediaModal.style.display = 'none';
        document.body.style.overflow = 'auto';
        
        catalogSection.style.display = 'none';
        playerSection.style.display = 'block';
        window.scrollTo(0, 0);

        npTitle.innerText = movie.title || movie.name;
        npDesc.innerText = movie.overview || "Carregando...";
        document.title = `${movie.title || movie.name} - CNPJOTO`;

        placeholder.style.display = 'flex';
        videoPlayer.style.display = 'none';
        placeholderMsg.innerText = `Buscando o filme na rede torrent mundial (Qualidade: ${quality})...`;

        const streamURL = `/play/${movie.id}?quality=${quality}`;
        videoPlayer.src = streamURL;

        videoPlayer.oncanplay = () => {
            placeholder.style.display = 'none';
            videoPlayer.style.display = 'block';
        };

        videoPlayer.onerror = () => {
            placeholderMsg.innerText = "Erro ao reproduzir. Filme possivelmente muito recente (nos cinemas) ou sem seeders suficientes para essa qualidade.";
        };

        videoPlayer.play().catch(() => {});
        
        loadSimilar(movie.id, 'movie');
    }



    async function loadSeasonEpisodes(seriesId, seasonNumber) {
        episodesContainer.innerHTML = '<div class="loader" style="margin:auto"></div>';
        try {
            const res = await fetch(`${BASE_URL}/tv/${seriesId}/season/${seasonNumber}?api_key=${TMDB_API_KEY}&language=pt-BR`);
            const data = await res.json();

            episodesContainer.innerHTML = '';

            if (data.episodes && data.episodes.length > 0) {
                data.episodes.forEach(ep => {
                    const card = document.createElement('div');
                    card.className = 'episode-card';
                    const imgStr = ep.still_path ? `<img class="episode-img" src="${IMG_URL}${ep.still_path}" alt="Thumb">` : `<div class="episode-img" style="display:flex;align-items:center;justify-content:center;color:#666">Sem Img</div>`;
                    
                    card.innerHTML = `
                        <div class="episode-number">${ep.episode_number}</div>
                        ${imgStr}
                        <div class="episode-details">
                            <div class="episode-title">${ep.name}</div>
                            <div class="episode-desc">${ep.overview || "Nenhuma sinopse disponível para este episódio."}</div>
                        </div>
                    `;

                    // CLICK NO EPISÓDIO -> TOCA A SÉRIE
                    card.addEventListener('click', () => {
                        playSeries(currentMedia.name, ep.season_number, ep.episode_number, ep, qualitySelect.value);
                    });

                    episodesContainer.appendChild(card);
                });
            } else {
                episodesContainer.innerHTML = '<p>Nenhum episódio publicado ainda.</p>';
            }

        } catch (e) {
            episodesContainer.innerHTML = '<p>Erro ao carregar episódios da temporada.</p>';
        }
    }

    // =============================================
    // PLAY: SÉRIES
    // =============================================
    function playSeries(seriesName, seasonNum, episodeNum, epData, quality) {
        // Fechar Modal
        mediaModal.style.display = 'none';
        document.body.style.overflow = 'auto';

        catalogSection.style.display = 'none';
        playerSection.style.display = 'block';
        window.scrollTo(0, 0);

        // Formatação bonita pro Player (Ex: "Breaking Bad - S01E01")
        const sStr = seasonNum.toString().padStart(2, '0');
        const eStr = episodeNum.toString().padStart(2, '0');
        
        npTitle.innerText = `${seriesName} - T${sStr}E${eStr}`;
        npDesc.innerText = epData.overview || "Carregando episódio...";
        document.title = `${seriesName} S${sStr}E${eStr} - CNPJOTO`;

        placeholder.style.display = 'flex';
        videoPlayer.style.display = 'none';
        placeholderMsg.innerText = `Buscando S${sStr}E${eStr} em ${quality}... (Até 60s)`;

        // Chama o nosso endpoint mágico backend de Series
        const streamURL = `/play-series?seriesName=${encodeURIComponent(seriesName)}&season=${seasonNum}&episode=${episodeNum}&quality=${quality}`;
        videoPlayer.src = streamURL;

        videoPlayer.oncanplay = () => {
            placeholder.style.display = 'none';
            videoPlayer.style.display = 'block';
        };

        videoPlayer.onerror = () => {
            placeholderMsg.innerText = "Nenhum arquivo de alta qualidade com Seeders encontrado ainda para este exato episódio.";
        };

        videoPlayer.play().catch(() => {});

        loadSimilar(currentMedia.id, 'tv');
    }



    // =============================================
    // CARREGAR TÍTULOS SIMILARES
    // =============================================
    async function loadSimilar(mediaId, type) {
        const container = document.getElementById('similar-movies-container');
        if (!container) return;
        
        container.innerHTML = '<div class="loader" style="margin:20px 4%"></div>';

        try {
            const endpoint = (type === 'tv') ? `/tv/${mediaId}/similar` : `/movie/${mediaId}/similar`;
            const res = await fetch(`${BASE_URL}${endpoint}?api_key=${TMDB_API_KEY}&language=pt-BR&page=1`);
            const data = await res.json();
            
            container.innerHTML = '';
            
            if (data.results && data.results.length > 0) {
                renderCards(data.results.slice(0, 10), container, type);
            } else {
                container.innerHTML = '<p style="padding-left: 4%;">Nenhuma recomendação disponível no momento.</p>';
            }
        } catch(e) {
            container.innerHTML = '<p style="padding-left: 4%;">Falha ao carregar recomendações.</p>';
        }
    }

    // Para reutilizar o visual de cards dentro do similar
    function renderCards(items, container, fixedType) {
        items.forEach(item => {
            if (!item.poster_path) return;
            const card = document.createElement('div');
            card.className = 'movie-card';
            
            const title = item.title || item.name;
            const itemType = item.media_type || fixedType;
            const typeLabel = itemType === 'tv' ? '<span style="font-size:10px;background:var(--accent-color);padding:2px 4px;border-radius:4px;margin-left:5px">Série</span>' : '';

            card.innerHTML = `
                <img src="${IMG_URL}${item.poster_path}" alt="${title}" loading="lazy">
                <div class="dub-badge" data-tmdb-id="${item.id}" data-type="${itemType}">
                    <div class="mini-spinner"></div>
                </div>
                <div class="movie-info">
                    <div class="movie-title">${title} ${typeLabel}</div>
                    <span style="font-size: 0.8rem; color: #fbbf24;">⭐ ${item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}</span>
                </div>
            `;
            
            dubObserver.observe(card.querySelector('.dub-badge'));

            card.addEventListener('click', () => {
                // Interrompe player atual para não bugar áudio
                videoPlayer.pause();
                videoPlayer.removeAttribute('src');
                videoPlayer.load();
                
                openMediaModal(item, itemType);
            });
            container.appendChild(card);
        });
    }

    // Voltar
    backBtn.addEventListener('click', () => {
        playerSection.style.display = 'none';
        catalogSection.style.display = 'block';
        videoPlayer.pause();
        videoPlayer.removeAttribute('src');
        videoPlayer.load();
    });

    // Fullscreen via Duplo Clique
    videoPlayer.addEventListener('dblclick', () => {
        if (!document.fullscreenElement) {
            videoPlayer.requestFullscreen().catch(err => {
                console.error(`Erro ao ativar tela cheia: ${err.message}`);
            });
        } else {
            document.exitFullscreen();
        }
    });

    // Custom Torrent Manually
    playBtn.addEventListener('click', () => {
        const url = magnetInput.value.trim();
        if (!url) return;

        catalogSection.style.display = 'none';
        playerSection.style.display = 'block';
        window.scrollTo(0, 0);

        npTitle.innerText = "Torrent Customizado";
        npDesc.innerText = "Reproduzindo torrent inserido manualmente.";
        placeholder.style.display = 'flex';
        videoPlayer.style.display = 'none';
        placeholderMsg.innerText = "Conectando ao torrent...";

        videoPlayer.src = `/stream?magnet=${encodeURIComponent(url)}`;
        videoPlayer.oncanplay = () => {
            placeholder.style.display = 'none';
            videoPlayer.style.display = 'block';
        };
        videoPlayer.play().catch(() => {});
    });
});
