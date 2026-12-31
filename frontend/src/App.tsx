import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useParams } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MobileBottomNav from './components/MobileBottomNav';
import Toasts from './components/Toasts';
import BackToTop from './components/BackToTop';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Animes from './pages/Animes';
import Details from './pages/Details';
import Player from './pages/Player';
import Search from './pages/Search';
import Watchlist from './pages/Watchlist';
import Canais from './pages/Canais';
import { GENRES } from './lib/tmdb';
import { useTvSpatialNav } from './lib/useTvSpatialNav';

function GenreCatalog() {
  const { genreId } = useParams();
  const genre = GENRES.find((g) => String(g.id) === genreId);
  return (
    <Catalog
      title={genre?.name ?? 'Gênero'}
      endpoint={`genre/${genreId}`}
    />
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function AppShell() {
  useTvSpatialNav();
  return (
    <div className="min-h-screen bg-dark-bg text-white">
      <ScrollToTop />
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/filmes" element={<Catalog title="Filmes" endpoint="now-playing" filterMode="movie" />} />
          <Route path="/series" element={<Catalog title="Séries" endpoint="popular-tv" filterMode="tv" />} />
          <Route path="/animes" element={<Animes />} />
          <Route path="/em-alta" element={<Catalog title="Em Alta" endpoint="trending/week" filterMode="trending" />} />
          <Route path="/top-rated" element={<Catalog title="Mais Bem Avaliados" endpoint="top-rated" />} />
          <Route path="/genero/:genreId" element={<GenreCatalog />} />
          <Route path="/buscar" element={<Search />} />
          <Route path="/salvos" element={<Watchlist />} />
          <Route path="/canais" element={<Canais />} />
          <Route path="/detalhes/:type/:id" element={<Details />} />
          <Route path="/player/:type/:id" element={<Player />} />
        </Routes>
      </main>
      <Footer />
      <MobileBottomNav />
      <BackToTop />
      <Toasts />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
