const { HTTPAuthHandler, TokenAuth } = require('../lib/auth');

module.exports = (server, options, done) => {
	const { logger, config, mcp } = server;

	server.addHook('onRequest', (req, reply, done) => {
		const authorization_header = new Headers(req.headers).get('authorization');
		const issuer = `${req.protocol}://${req.host}`

		if(!authorization_header) {
			return reply.status(401)
				.header('WWW-Authenticate', `Bearer resource_metadata="${issuer}/.well-known/oauth-protected-resource"`)
				.send({ error: 'invalid_token' });
		}

		const { type: auth_type, value: auth_token } = HTTPAuthHandler.from_header(authorization_header);

		if(auth_type !== 'bearer') {
			return reply.status(401).send(`Invalid auth method "${auth_type}"`);
		}

		const token_generator = TokenAuth.get_generator({
			secret_key: config.get('auth.jwt_secret_key')
		});

		const token_auth = new TokenAuth({ token_generator });

		try {
			token_auth.handle(auth_token);
		} catch(e) {
			return reply.status(403).send(`Invalid auth credentials`);
		}

		done();
	});

	server.get('/', () => {
		return {
			ok: true,
			type: 'mcp'
		}
	});

	server.post('/', (req, reply) => {
		// Notifications (no id, e.g. notifications/initialized) expect no response
		if(req.body?.id === undefined) {
			return reply.status(202).send();
		}

		// Call MCP server
		return mcp.handle(req.body).then(res => res).catch(e => {
			logger.log.error(e);

			if(e instanceof Error) {
				return reply.status(500).send({
					error: e.message,
					details: e
				});
			}

			return reply.status(400).send(e);
		});
	});

	done();
}
