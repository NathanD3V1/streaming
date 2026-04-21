async function run() {
    const hash = "326803CA5C48AC50361C17E3E3654C99A068BBA8";
    const cacheUrls = [
            `https://torrents.csv.zone/torrent/${hash}`,
            `https://btcache.me/torrent/${hash}`,
            `https://itorrents.org/torrent/${hash}.torrent`
    ];
    for (let u of cacheUrls) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 2000);
            console.log("Trying", u);
            const req = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: controller.signal });
            clearTimeout(timeoutId);
            console.log(u, req.status);
        } catch(e) {
            console.log(u, "Failed", e.message);
        }
    }
}
run();
