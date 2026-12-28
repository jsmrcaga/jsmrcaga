const { Tool, MCPMessageContent, MCPError } = require('../../lib/mcp');

const { Stremio } = require('./torrents/media-providers/stremio');
const { Torrentio } = require('./torrents/torrent-providers/torrentio');

class TransmissionTool extends Tool {
	constructor({ logger, transmission_client, config }) {
		super();
		this.logger = logger;
		this.transmission_client = transmission_client;
		this.config = config;
	}
}

class AddTorrent extends TransmissionTool {
	static NAME = 'jo/add-torrent';
	static DESCRIPTION = 'Adds a torrent to the download queue';

	static SCHEMA = {
		type: 'object',
		required: ['magnet'],
		properties: {
			type: { type: 'string', enum: ['movie', 'series'] },
			magnet: { type: 'string', pattern: "magnet:\?.*xt=urn:btih:[a-zA-Z0-9]{32,}" }
		}
	};

	run(params) {
		const { type, magnet } = params;

		const download_dir = type === 'movie' ? this.config.get('torrents.movies_dir') : this.config.get('torrents.series_dir');
		
		return this.transmission_client.add_torrent({
			download_dir,
			magnet_link: magnet
		}).then(result => {
			const { torrent_added, torrent_duplicate } = result;

			let is_duplicate = !!torrent_duplicate;
			const { id, name } = torrent_added || torrent_duplicate;

			return this.reply({
				content: [
					MCPMessageContent.text(
						'OK, check structured content. The information comes from transmission torrent directly',
						{
							annotations: {
								audience: ['assistant']
							}
						}
					),
				],
				structured_content: {
					torrent_id: id,
					is_duplicate,
					name
				}
			});
		});
	}
}

class ListTorrents extends TransmissionTool {
	static NAME = 'jo/list-torrents';
	static DESCRIPTION = 'Gets one torrent or all torrents from the server';

	static SCHEMA = {
		type: 'object',
		required: [],
		properties: {
			torrent_id: { type: ['string', 'number'] }
		}
	};

	reply_with_torrents(torrents=[]) {
		return this.reply({
			content: [
				MCPMessageContent.text(
					'Ok, check structured content. If required only one, more information is available',
					{
						annotations: {
							audience: ['assistant']
						}
					}	
				)
			],
			structured_content: {
				torrents
			}
		});
	}

	run(params) {
		const { torrent_id } = params;

		if(torrent_id) {
			return this.transmission_client.get_torrent(torrent_id).then(torrent => {
				return this.reply_with_torrents([torrent]);
			});
		}
		
		return this.transmission_client.get_all().then(torrents => {
			return this.reply_with_torrents(torrents);
		});
	}
}

class RemoveTorrent extends TransmissionTool {
	static NAME = 'jo/remove-torrent';
	static DESCRIPTION = 'Deletes a torrent from the server';

	static SCHEMA = {
		type: 'object',
		required: ['torrent_id'],
		properties: {
			torrent_id: { type: ['string', 'number'] }
		}
	};

	run(params) {
		const { torrent_id } = params;

		return this.transmission_client.delete_torrent(torrent_id).then(result => {
			return this.reply({
				content: [
					MCPMessageContent.text(
						'Torrent removed if it existed',
						{
							annotations: {
								audience: ['assistant']
							}
						}
					)
				]
			});
		});
	}
}

// Might need to split into FindMedia and FindTorrents
// if responses are too long
class FindTorrents extends Tool {
	static NAME = 'jo/find-torrents';
	static DESCRIPTION = 'Finds torrents for the given search';

	static SCHEMA = {
		type: 'object',
		required: ['name', 'media_providers', 'torrent_providers'],
		properties: {
			name: { type: 'string' },
			hint: { type: 'string', enum: ['movie', 'series'] },
			media_providers: { type: 'array', minItems: 1, items: { type: 'string', enum: ['stremio'] }},
			torrent_providers: { type: 'array', minItems: 1, items: { type: 'string', enum: ['torrentio'] }},
		}
	};

	constructor() {
		super();
		this.media_providers = {
			stremio: new Stremio({ logger: this.logger })
		};

		this.torrent_providers = {
			torrentio: new Torrentio({ logger: this.logger })
		};
	}

	run(params) {
		const { media_providers, torrent_providers, hint, name } = params;

		if(!media_providers.length || !torrent_providers.length) {
			throw new MCPError('At least one media & torrent provider are required');
		}

		// @todo; implement more providers
		return this.media_providers.stremio.search({
			query: name,
			hint
		}).then(media_results => {
			const first_five = media_results.slice(0, 5);

			return Promise.all(first_five.map(media => {
				return this.torrent_providers.torrentio.search({
					imdb_id: media.ids.imdb,
				}, {
					type: hint
				}).then(torrents => {
					return {
						...media,
						torrents
					}
				});
			}));
		}).then(media => {
			return this.reply({
				content: [
					MCPMessageContent.text(
						'OK. Returned first 5 results with torrent list in structured content. If only 1 result with only 1 torrent, proceed to downloading',
						{
							annotations: {
								audience: ['assistant']
							}
						}
					)
				],
				structured_content: {
					media
				}
			})
		});
	}
}

module.exports = {
	AddTorrent,
	ListTorrents,
	RemoveTorrent,
	FindTorrents
};
