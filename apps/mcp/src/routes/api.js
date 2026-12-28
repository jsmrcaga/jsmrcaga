const { HTTPAuthHandler } = require('../lib/auth');

module.exports = (server, options, done) => {
	const { config } = server;

	server.addHook('onRequest', (req, reply, done) => {
		// API auth
		const api_key = config.get('api.api_key');
		const [type, value] = HTTPAuthHandler.from_header(req.headers['authorization']);

		if(!['bearer', 'apikey'].includes(type)) {
			// fake 404
			return reply.status(404);
		}

		if(value !== api_key) {
			return reply.status(404);
		}

		return done();
	});

	// v1 MCP API
	server.register(require('./api/mcp'), {
		prefix: '/v1/mcp'
	});

	done();
};

