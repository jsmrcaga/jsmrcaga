const { http_fetch } = require('@control/lib');
const { MediaProvider } = require('./media-provider');

/**
 * @typedef StremioData
 * @property {string} id
 * @property {string} imdb_id
 * @property {'movie'|'series'} type
 * @property {string} name
 * @property {string} releaseInfo
 * @property {string} poster
 */

class Stremio extends MediaProvider {
	/**
	 * @param {StremioData} stremio_results
	 * @returns MediaResult[]
	 */
	format(stremio_results=[]) {
		return stremio_results.map(({ id, imdb_id, type, name, releaseInfo, poster }) => {
			return {
				provider_id: id,
				title: name,
				type,
				images: {
					poster,
				},
				ids: {
					imdb: imdb_id
				},
				metadata: {
					release_date: releaseInfo
				}
			}
		});
	}

	/**
	 * Performs a search against stremio's API
	 */
	search_all({ query, type }) {
		return http_fetch(`https://v3-cinemeta.strem.io/catalog/${type}/top/search=${encodeURIComponent(query)}.json`, {
			method: 'GET',
		}).then(([res, results]) => {
			const { metas } = results;
			return metas;
		});
	}

	search({ query, hint }) {
		const movies = hint === 'series' ? Promise.resolve([]) : this.search_all({
			query,
			type: 'movie'
		});

		const series = hint === 'movie' ? Promise.resolve([]) : this.search_all({
			query,
			type: 'series'
		});

		// Do not fail if one fails
		return Promise.allSettled([movies, series]).then(([movies_result, series_result]) => {
			if(movies_result.status === 'rejected' && series_result.status === 'rejected') {
				const error = new Error('Could not perform media search');
				error.errors = {
					movies: movies_result.reason,
					series: series_result.reason
				};

				throw error;
			}

			const all_result = [];

			if(movies_result.status === 'fulfilled') {
				all_result.push(...movies_result.value);
			} else {
				this.logger.log.error({
					msg: 'Could not retrieve movies',
					reason: movies_result.reason,
					query: {
						query, hint
					}
				});
			}

			if(series_result.status === 'fulfilled') {
				all_result.push(...series_result.value);
			} else {
				this.logger.log.error({
					msg: 'Could not retrieve series',
					reason: series_result.reason,
					query: {
						query, hint
					}
				});
			}

			return this.format(all_result);
		});
	}
}

module.exports = {
	Stremio
};
