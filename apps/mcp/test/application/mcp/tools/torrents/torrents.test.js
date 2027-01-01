const assert = require('node:assert');
const { default: nock } = require('nock');
const { Transmission } = require('@control/transmission-api');

const { create_test_mcp_server, format_client_json_rpc_message } = require('../../fixtures/mcp.server');

describe('Torrents', () => {
	const MAGNETS = {
		sintel: 'magnet:?xt=urn:btih:08ada5a7a6183aae1e09d831df6748d566095a10',
		big_buck_bunny: 'magnet:?xt=urn:btih:dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c'
	};

	let transmission_client = new Transmission({
		// from docker-compose
		rpc_url: 'http://transmission:9091/transmission/rpc',
	});

	let mcp = create_test_mcp_server({
		transmission_client
	});

	describe('Adding torrents', () => {
		it('should add torrents to transmission', () => {
			const add_torrent_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/add-torrent',
					arguments: {
						type: 'movie',
						magnet: MAGNETS.sintel
					}
				}
			});

			return mcp.handle(add_torrent_message).then(response => {
				if(!response.result) {
					throw response;
				}

				assert.strictEqual(response.result.content[0].type, 'text');
				assert.deepStrictEqual(response.result.content[0].annotations, {
					audience: ['assistant']
				});
				assert.deepStrictEqual(
					JSON.parse(response.result.content[0].text),
					response.result.structuredContent
				);

				assert.ok(Object.hasOwnProperty.call(response.result.structuredContent, 'is_duplicate'));
				assert.ok(Object.hasOwnProperty.call(response.result.structuredContent, 'torrent_id'));
			});
		});

		it('should fail if magnet is not well formatted', () => {
			const add_torrent_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/add-torrent',
					arguments: {
						type: 'movie',
						magnet: 'broken-magnet'
					}
				}
			});

			return assert.rejects(() => {
				return mcp.handle(add_torrent_message);
			});
		});
	});

	describe('List Torrents', () => {
		before(() => {
			return Promise.all([
				transmission_client.add_torrent({
					download_dir: '/tmp/test',
					magnet_link: MAGNETS.sintel
				}),
				transmission_client.add_torrent({
					download_dir: '/tmp/test',
					magnet_link: MAGNETS.big_buck_bunny
				}),
			]);
		});

		it('should list all torrents', () => {
			const list_torrent_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/list-torrents',
					arguments: {}
				}
			});

			return mcp.handle(list_torrent_message).then(response => {
				if(!response.result) {
					throw response;
				}

				assert.strictEqual(response.result.content[0].type, 'text');
				assert.deepStrictEqual(response.result.content[0].annotations, {
					audience: ['assistant']
				});
				assert.deepStrictEqual(
					JSON.parse(response.result.content[0].text),
					response.result.structuredContent
				);

				assert.ok(response.result.structuredContent.torrents.length === 2);

				for(const torrent of response.result.structuredContent.torrents) {
					assert.ok(Object.hasOwnProperty.call(torrent, 'id'));
					assert.ok(Object.hasOwnProperty.call(torrent, 'is_finished'));
					assert.ok(Object.hasOwnProperty.call(torrent, 'peers_sending_to_us'));
					assert.ok(Object.hasOwnProperty.call(torrent, 'percent_complete'));
					assert.ok(Object.hasOwnProperty.call(torrent, 'api_status'));
				}
			});
		});

		it('should list one torrent', () => {
			const list_torrent_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/list-torrents',
					arguments: {
						// pretty sure 1 will always exist in the container
						// Note that the id being number is important
						torrent_id: 1
					}
				}
			});

			return mcp.handle(list_torrent_message).then(response => {
				if(!response.result) {
					throw response;
				}

				assert.strictEqual(response.result.content[0].type, 'text');
				assert.deepStrictEqual(response.result.content[0].annotations, {
					audience: ['assistant']
				});
				assert.deepStrictEqual(
					JSON.parse(response.result.content[0].text),
					response.result.structuredContent
				);
				assert.ok(response.result.structuredContent.torrents.length === 1);
			});
		});
	});

	describe('Remove Torrents', () => {
		before(() => {
			return Promise.all([
				transmission_client.add_torrent({
					download_dir: '/tmp/test',
					magnet_link: MAGNETS.sintel
				}),
				transmission_client.add_torrent({
					download_dir: '/tmp/test',
					magnet_link: MAGNETS.big_buck_bunny
				}),
			]);
		});

		it('should remove a torrent from the server', () => {
			const remove_torrent_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/remove-torrent',
					arguments: {
						torrent_id: 1
					}
				}
			});

			return mcp.handle(remove_torrent_message).then(response => {
				if(!response.result) {
					throw response;
				}

				assert.strictEqual(response.result.content[0].text, 'Torrent removed if it existed');
			});
		});
	});

	describe('Finding torrents', () => {
		let stremio_scope;
		let torrentio_scope;

		afterEach(() => {
			stremio_scope.done();
			torrentio_scope.done();
		});

		it('should request data from stremio & torrentio and return first 5 results', () => {
			const generated_stremio = new Array(7).fill(0).map((item, index) => {
				return {
					id: index,
					imdb_id: `t${index}`,
					type: 'movie',
					name: `Harry Potter - ${index}`,
					releaseInfo: `202${index}`,
					poster: `http://poster-${index}.jpg`
				};
			});

			stremio_scope = nock('https://v3-cinemeta.strem.io')
				.get('/catalog/movie/top/search=harry%20potter.json')
				.reply(200, {
					metas: generated_stremio
				});

			torrentio_scope = nock('https://torrentio.strem.fun');

			new Array(5).fill(0).forEach((item, index) => {
				torrentio_scope
					.get(`/providers=yts,eztv,rarbg,1337x,thepiratebay,kickasstorrents,torrentgalaxy,magnetdl,horriblesubs,nyaasi,tokyotosho,anidex,nekobt,torrent9,ilcorsaronero,mejortorrent,wolfmax4k,cinecalidad,besttorrents%7Cqualityfilter=cam,unknown,480p,720p,scr/stream/movies/t${index}.json`)
					.reply(200, {
						streams: [{
							name: 'Torrentio\n4k HDR',
							title: `This is an insane string every time {${index}}`,
							infoHash: `${index}-${index}-${index}`,
							fileIdx: 0,
							behaviorHints: {
								bingeGroup: 'torrentio|4k|WEB|h265|HDR',
								filename: `Harry Potter ${index}`
							}
						}]
					});
			});

			const find_media_message = format_client_json_rpc_message({
				method: 'tools/call',
				params: {
					name: 'jo/find-torrents',
					arguments: {
						name: 'harry potter',
						hint: 'movie',
						media_providers: ['stremio'],
						torrent_providers: ['torrentio']
					}
				}
			});

			return mcp.handle(find_media_message).then(response => {
				if(!response.result) {
					throw response;
				}

				assert.strictEqual(response.result.content[0].type, 'text');
				assert.deepStrictEqual(response.result.content[0].annotations, {
					audience: ['assistant']
				});
				assert.deepStrictEqual(
					JSON.parse(response.result.content[0].text),
					response.result.structuredContent
				);
				assert.ok(response.result.structuredContent.media);
				assert.ok(response.result.structuredContent.media.length === 5);

				for(const media of response.result.structuredContent.media) {
					assert.ok(media.torrents.length);
				}
			});
		});
	});
});
