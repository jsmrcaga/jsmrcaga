/**
 * @typedef {Object} MediaResult
 * @property {string} provider_id
 * @property {string} title
 * @property {'series'|'movie'} type
 * @property {{ poster: string }} images
 * @property {{ imdb: string }} ids
 * @property {{ release_date: string }} metadata
 */

class MediaProvider {
	/**
	 * @param {Object} init
	 * @param {Logger} init.logger
	 */
	constructor({ logger }) {
		this.logger = logger;
	}

	/**
	 * @param {Object} search_params
	 * @param {string} search_params.query
	 * @param {'movie'|'series'} search_params.hint
	 * @returns {Promise<MediaResult[]>}
	 */
	search({ query, hint }) {
		throw new Error('MediaProvider#search should be overriden');
	}
}

module.exports = {
	MediaProvider
};
