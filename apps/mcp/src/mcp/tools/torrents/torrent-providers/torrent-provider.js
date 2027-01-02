/**
 * @typedef {Object} TorrentInfo
 * @property {string} hash
 * @property {string} name
 * @property {{
 * 	quality: string,
 * 	source: string,
 * 	codec: string,
 * 	options: string,
 * 	size: string,
 *  provider: string
 * }} metadata
 */

/**
 * Alllows the system o search for torrents
 */
class TorrentProvider {
	constructor({ logger }) {
		this.logger = logger;
	}

	/**
	 * Searches for torrents given a special set of params and hints
	 * @param {Object} params - Params for the search
	 * @param {Object} hints - Hints for the search
	 * @property {'movie'|'series'} hints.type - Type of media
	 */
	search(params={}, hints={}) {
		throw new Error('TorrentProvider#search must be overriden');
	}
}

module.exports = {
	TorrentProvider
};
