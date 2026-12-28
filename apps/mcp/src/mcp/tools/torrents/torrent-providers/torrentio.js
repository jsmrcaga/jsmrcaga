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

			// example: torrentio|4k|WEB|h265|HDR
			const [, quality='unknown', source='unkown', codec='unkown', options='unknown' ] = bingeGroup?.split('|') ?? [];

			return {
				hash: infoHash,
				name: filename ?? title,
				metadata: {
					quality,
					source,
					codec,
					options
				}
			};
		});
	}

	/**
	 * Performs a search if type === expected_type.
	 * If type is not passed, the search is performed anyway.
	 * Otherwise returns an empty array
	 * Utility function to make Search easier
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
		return http_fetch(url)
			.then(([res, data]) => {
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
