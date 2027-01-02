const Crypto = require('node:crypto');
const { http_fetch } = require('@control/lib');
const { TorrentProvider } = require('./torrent-provider');

/**
 * @typedef {Object} TorrentioStream
 * @property {string} name
 * @property {string} title
 * @property {string} infoHash
 * @property {number} fileIdx
 * @property {Object} behaviourHints
 * @property {string} behaviourHints.bingeGroup
 * @property {string} behaviourHints.filename
 */

/**
 * Searches for torrents in torrentio
 */
class Torrentio extends TorrentProvider {
	/**
	 * @param {string} imdb_id
	 * @param {'movie'|'series'} type
	 */
	get_url(imdb_id, type) {
		if(!imdb_id || !type) {
			throw new Error(`imdb_id and type are required, got: ${imdb_id} ${type}`);
		}

		let torrentio_type = type === 'movie' ? 'movies' : 'series';
		return `https://torrentio.strem.fun/providers=yts,eztv,rarbg,1337x,thepiratebay,kickasstorrents,torrentgalaxy,magnetdl,horriblesubs,nyaasi,tokyotosho,anidex,nekobt,torrent9,ilcorsaronero,mejortorrent,wolfmax4k,cinecalidad,besttorrents%7Cqualityfilter=cam,unknown,480p,720p,scr/stream/${torrentio_type}/${imdb_id}.json`
	}

	/**
	 * @param {TorrentioStream[]}
	 * @returns {TorrentInfo[]}
	 */
	format(streams) {
		return streams.map(stream => {
			// Yes, it's spelled behavior instead of behaviour
			const { title, infoHash, behaviorHints } = stream;
			const { bingeGroup, filename } = behaviorHints || {};

			// Title: "Example Theatrical Cut BluRay 1080p DD 5 1 x264-BHDStudio\n👤 1 💾 7.58 GB ⚙️ ThePirateBay\n🇫🇷"
			const [, info=null] = title.split('👤') ?? [];
			const [peer_size=null, provider_with_lang=null] = info?.trim().split('⚙️') ?? [];
			const [provider='unknown'] = provider_with_lang?.trim().split('\n') || [];
			const [peers='unknown', size='unknown'] = peer_size?.trim().split('💾') ?? []

			// example: torrentio|4k|WEB|h265|HDR
			const [, quality='unknown', source='unknown', codec='unknown', options='unknown' ] = bingeGroup?.split('|') ?? [];

			return {
				hash: infoHash,
				name: filename ?? title,
				metadata: {
					quality,
					source,
					codec,
					options,
					peers: peers.trim(),
					size: size.trim(),
					provider: provider.trim()
				}
			};
		});
	}

	/**
	 * Performs a search if type === expected_type.
	 * If type is not passed, the search is performed anyway.
	 * Otherwise returns an empty array
	 * Utility function to make Search easier since we can just pass the
	 * hint type, and this one returns empty if the types don't match
	 *
	 * @param {string} imdb_id
	 * @param {'movie'|'series'} type
	 * @param {'movie'|'series'} expected_type
	 * @returns Promise<Torrent[]>
	 */
	perform_search(imdb_id, type, expected_type) {
		if(type && type !== expected_type) {
			return Promise.resolve([]);
		}

		const url = this.get_url(imdb_id, type ?? expected_type);

		const search_id = Crypto.randomBytes(6).toString('hex');
		const search_query = { imdb_id, type };
		const log_data = {
			provider: 'torrentio',
			search_id,
			search_query,
			url
		};

		this.logger.log.info({
			message: 'Torrents: Performing search',
			...log_data
		});

		return http_fetch(url)
			.then(([res, data]) => {
				this.logger.log.info({
					message: 'Torrents: Search finished',
					item_count: data?.streams?.length ?? 'N?A',
					...log_data
				});

				return data.streams;
			});
	}

	/**
	 * @param {{ imdb_id: string }} params
	 */
	search({ imdb_id }, { type }={}) {
		const series_promise = this.perform_search(imdb_id, type, 'series');
		const movies_promise = this.perform_search(imdb_id, type, 'movie');

		return Promise.allSettled([series_promise, movies_promise]).then(([series, movies]) => {
			let all_results = [];

			if(series.status === 'fulfilled') {
				all_results.push(...series.value);
			} else {
				this.logger.log.error({
					message: 'Could not get streams for series',
					reason: series.reason,
					query: {
						imdb_id,
						type
					}
				});
			}

			if(movies.status === 'fulfilled') {
				all_results.push(...movies.value);
			} else {
				this.logger.log.error({
					message: 'Could not get streams for movies',
					reason: series.reason,
					query: {
						imdb_id,
						type
					}
				});
			}

			return this.format(all_results);
		});
	}
}

module.exports = {
	Torrentio
};
