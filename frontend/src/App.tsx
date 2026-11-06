import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Animes from './pages/Animes';
import Details from './pages/Details';
import Player from './pages/Player';
import Search from './pages/Search';
import { GENRES } from './lib/tmdb';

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

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-dark-bg text-white">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/filmes" element={<Catalog title="Filmes" endpoint="now-playing" filterMode="movie" />} />
            <Route path="/series" element={<Catalog title="Séries" endpoint="popular-tv" accent="blue" filterMode="tv" />} />
            <Route path="/animes" element={<Animes />} />
            <Route path="/em-alta" element={<Catalog title="Em Alta" endpoint="trending/week" accent="blue" filterMode="trending" />} />
            <Route path="/top-rated" element={<Catalog title="Mais Bem Avaliados" endpoint="top-rated" />} />
            <Route path="/genero/:genreId" element={<GenreCatalog />} />
            <Route path="/buscar" element={<Search />} />
            <Route path="/detalhes/:type/:id" element={<Details />} />
            <Route path="/player/:type/:id" element={<Player />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
