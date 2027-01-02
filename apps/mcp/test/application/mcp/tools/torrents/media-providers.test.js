const assert = require('node:assert');
const { default: nock } = require('nock');
const { Logger } = require('@control/lib');

const { Stremio } = require('../../../../../src/mcp/tools/torrents/media-providers/stremio');
const { Torrentio } = require('../../../../../src/mcp/tools/torrents/torrent-providers/torrentio');

describe('Media Providers: Stremio / Torrentio', () => {
	const logger = Logger.get_logger({ level: 'silent' });
	let scope;

	afterEach(() => {
		scope.done();
	});

	describe('Stremio', () => {
		it('gets all data from stremio', () => {
			scope = nock('https://v3-cinemeta.strem.io');
			// Movies & series
			scope.get('/catalog/movie/top/search=plep%20movie.json')
				.reply(200, {
					metas: [{
						id: '1234',
						imdb_id: 't1234',
						type: 'movie',
						name: 'plep - the movie',
						releaseInfo: '2021',
						poster: 'http://poster1.jpg'
					}, {
						id: '4321',
						imdb_id: 't4321',
						type: 'movie',
						name: 'plep - the movie 2',
						releaseInfo: '2023',
						poster: 'http://poster2.jpg'
					}]
				})
				.get('/catalog/series/top/search=plep%20movie.json')
				.reply(200, {
					metas: [{
						id: '12345',
						imdb_id: 't12345',
						type: 'series',
						name: 'plep - the series',
						releaseInfo: '2026',
						poster: 'http://poster3.jpg'
					}]
				});

			const stremio = new Stremio({ logger });

			return stremio.search({
				query: 'plep movie'
			}).then(data => {
				assert.deepStrictEqual(data, [{
					provider_id: '1234',
					title: 'plep - the movie',
					type: 'movie',
					images: {
						poster: 'http://poster1.jpg'
					},
					ids: {
						imdb: 't1234'
					},
					metadata: {
						release_date: '2021'
					}
				}, {
					provider_id: '4321',
					title: 'plep - the movie 2',
					type: 'movie',
					images: {
						poster: 'http://poster2.jpg'
					},
					ids: {
						imdb: 't4321'
					},
					metadata: {
						release_date: '2023'
					}
				}, {
					provider_id: '12345',
					title: 'plep - the series',
					type: 'series',
					images: {
						poster: 'http://poster3.jpg'
					},
					ids: {
						imdb: 't12345'
					},
					metadata: {
						release_date: '2026'
					}
				}]);
			});
		});

		it('allows series/movies even if one fails', () => {
			scope = nock('https://v3-cinemeta.strem.io');
			// Movies & series
			scope.get('/catalog/movie/top/search=plep%20movie.json')
				.reply(200, {
					metas: [{
						id: '1234',
						imdb_id: 't1234',
						type: 'movie',
						name: 'plep - the movie',
						releaseInfo: '2021',
						poster: 'http://poster1.jpg'
					}, {
						id: '4321',
						imdb_id: 't4321',
						type: 'movie',
						name: 'plep - the movie 2',
						releaseInfo: '2023',
						poster: 'http://poster2.jpg'
					}]
				})
				.get('/catalog/series/top/search=plep%20movie.json')
				.reply(500);

			const stremio = new Stremio({ logger: Logger.get_logger() });

			return stremio.search({
				query: 'plep movie'
			}).then(data => {
				assert.deepStrictEqual(data, [{
					provider_id: '1234',
					title: 'plep - the movie',
					type: 'movie',
					images: {
						poster: 'http://poster1.jpg'
					},
					ids: {
						imdb: 't1234'
					},
					metadata: {
						release_date: '2021'
					}
				}, {
					provider_id: '4321',
					title: 'plep - the movie 2',
					type: 'movie',
					images: {
						poster: 'http://poster2.jpg'
					},
					ids: {
						imdb: 't4321'
					},
					metadata: {
						release_date: '2023'
					}
				}]);
			});
		});

		it('only fetches necessary media when hint is passed', () => {
						scope = nock('https://v3-cinemeta.strem.io');
			// Movies & series
			scope.get('/catalog/series/top/search=plep%20movie.json')
				.reply(200, {
					metas: [{
						id: '12345',
						imdb_id: 't12345',
						type: 'series',
						name: 'plep - the series',
						releaseInfo: '2026',
						poster: 'http://poster3.jpg'
					}]
				});

			const stremio = new Stremio({ logger: Logger.get_logger() });

			return stremio.search({
				query: 'plep movie',
				hint: 'series'
			}).then(data => {
				assert.deepStrictEqual(data, [{
					provider_id: '12345',
					title: 'plep - the series',
					type: 'series',
					images: {
						poster: 'http://poster3.jpg'
					},
					ids: {
						imdb: 't12345'
					},
					metadata: {
						release_date: '2026'
					}
				}]);
			});
		});
	});

	describe('Torrentio', () => {
		const imdb_id = 't76543';
		it('gets data from torrentio', () => {
			scope = nock('https://torrentio.strem.fun')

			scope.get(`/providers=yts,eztv,rarbg,1337x,thepiratebay,kickasstorrents,torrentgalaxy,magnetdl,horriblesubs,nyaasi,tokyotosho,anidex,nekobt,torrent9,ilcorsaronero,mejortorrent,wolfmax4k,cinecalidad,besttorrents%7Cqualityfilter=cam,unknown,480p,720p,scr/stream/movies/${imdb_id}.json`)
				.reply(200, {
					streams: [{
						name: 'Torrentio\n4k HDR',
						title: 'Crazy String example 1080p WEB-DL DDP5 1 Atmos H 264-SOMEPROVIDER\n👤 1 💾 7.96 GB ⚙️ ThePirateBay\n🇩🇰 / 🇫🇮 / 🇸🇪 / 🇳🇴',
						infoHash: '8529fdd10e837dc224391730e5a36813f08931dc',
						fileIdx: 0,
						behaviorHints: {
							bingeGroup: 'torrentio|4k|WEB|h265|HDR',
							filename: 'Crazy train'
						}
					}]
				})
				.get(`/providers=yts,eztv,rarbg,1337x,thepiratebay,kickasstorrents,torrentgalaxy,magnetdl,horriblesubs,nyaasi,tokyotosho,anidex,nekobt,torrent9,ilcorsaronero,mejortorrent,wolfmax4k,cinecalidad,besttorrents%7Cqualityfilter=cam,unknown,480p,720p,scr/stream/series/${imdb_id}.json`)
				.reply(200, {
					streams: [{
						name: 'Torrentio\n4k HDR',
						title: 'This is an insane string every time - but series - no quality etc',
						infoHash: '0ab29670-d793-4dce-937c-62ce4117f85a',
						fileIdx: 0,
						behaviorHints: {
							bingeGroup: 'torrentio|1080p|WEB-RIP|h265|DA',
							// filename is missing
						}
					}]
				});

			const torrentio = new Torrentio({ logger: new Logger({ level: 'silent' }) });

			return torrentio.search({ imdb_id }).then(data => {
				assert.deepStrictEqual(data, [{
					hash: '0ab29670-d793-4dce-937c-62ce4117f85a',
					name: 'This is an insane string every time - but series - no quality etc',
					metadata: {
						quality: '1080p',
						source: 'WEB-RIP',
						codec: 'h265',
						options: 'DA',
						peers: 'unknown',
						provider: 'unknown',
						size: 'unknown'
					}
				}, {
					hash: '8529fdd10e837dc224391730e5a36813f08931dc',
					name: 'Crazy train',
					metadata: {
						quality: '4k',
						source: 'WEB',
						codec: 'h265',
						options: 'HDR',
						peers: '1',
						provider: 'ThePirateBay',
						size: '7.96 GB'
					}
				}]);
			});
		});
	});
})
