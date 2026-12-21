const fastify = require('fastify');

const create_server = () => {
	const server = fastify();

	server.get('/health', () => {
		return  {
			ok: true
		}
	});

	server.get('/readiness', () => {
		// @todo: Check RPC from transmission
		return {
			ok: true
		};
	});

	server.register(require('./routes/api'), {
		prefix: '/api'
	});

	return server;
};
