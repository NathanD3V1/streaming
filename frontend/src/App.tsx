import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Details from './pages/Details';
import Player from './pages/Player';
import Search from './pages/Search';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-dark-bg text-white">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/filmes" element={<Catalog title="Filmes" endpoint="now-playing" />} />
            <Route path="/series" element={<Catalog title="Séries" endpoint="popular-tv" accent="blue" />} />
            <Route path="/em-alta" element={<Catalog title="Em Alta" endpoint="trending/week" accent="blue" />} />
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
