async function run() {
    console.log("Fetching Brazuca Torrents...");
    try {
        const res = await fetch('https://94c8cb9f702d-brazuca-torrents.baby-beamup.club/stream/movie/tt0111161.json');
        const data = await res.json();
        console.log("Total streams:", data.streams.length);
        if (data.streams.length > 0) {
            console.log(JSON.stringify(data.streams.slice(0, 3), null, 2));
        }
    } catch(e) {
        console.error("Erro:", e.message);
    }
}
run();
