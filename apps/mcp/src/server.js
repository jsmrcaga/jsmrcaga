const fastify = require('fastify');
const Sentry = require('@sentry/node');

const { add_ajv_formats } = require('@control/lib');

const create_server = ({
	config,
	logger,
	mcp,
	oauth,
	token_generator
}) => {
	const server = fastify({
		loggerInstance: logger.pino,
		// Behind ngrok/Traefik: read X-Forwarded-Proto/Host so OAuth metadata uses the public URL
		trustProxy: true,
		ajv: {
			plugins: [
				(ajv) => {
					return add_ajv_formats(ajv);
				}
			]
		}
	});

	// Allows easy access in subsequent routes
	server.decorate('config', config);
	server.decorate('logger', logger);
	server.decorate('mcp', mcp);
	server.decorate('oauth', oauth);
	server.decorate('token_generator', token_generator);

	server.get('/health', (req, reply) => {
		return {
			ok: true
		}
	});

	server.post('/ping', (req, reply) => {
		return 'pong';
	});

	// No prefix: /.well-known/*, /authorize and /token live at the root
	server.register(require('./routes/oauth'));

	server.register(require('./routes/mcp'), {
		prefix: '/mcp'
	})

	server.register(require('./routes/api'), {
		prefix: '/api'
	})

	server.setErrorHandler((error, req, reply) => {
		if(error.code === 'FST_ERR_VALIDATION') {
			return reply.status(400).send({
				errors: error.validation
			});
		}

		logger.log.error(error);
		Sentry.captureException(error);

		reply.status(500).send();
	});

	return server;
};

module.exports = {
	create_server
};
