module.exports = (server, options, done) => {
	const { transmission } = server;

	server.get('/torrents', () => {
		return transmission.get_all();
	});

	server.get('/torrents/:id', (req) => {
		return transmission.get_torrent(req.params.id);
	});

	server.post('/torrents', {
		body: {
			type: 'object',
			required: ['download_dir', 'magnet_link'],
			properties: {
				download_dir: { type: 'string' },
				magnet_link: { type: 'string', pattern: /magnet:\?.*xt=urn:btih:[a-zA-Z0-9]{32,}/ }
			}
		}
	}, (req) => {

	});

	done();
};
