const path = require('node:path');
const { Logger } = require('@control/lib');
const { Transmission } = require('@control/transmission-api');

const { config } = require('./config');

const { OAuth } = require('./lib/oauth/oauth');
const { TokenAuth } = require('./lib/auth');

// Must load before requiring the server, which reads the config at startup
if(process.env.CONFIG) {
	config.load({
		filename: path.resolve(process.env.CONFIG)
	});
}

const { create_mcp } = require('./mcp');
const { create_server } = require('./server');

const logger = Logger.get_logger({
	level: config.get('logger.level') || 'info'
});

const transmission_client = new Transmission({
	rpc_url: config.get('torrents.transmission_url')
});

const mcp = create_mcp(config, logger, transmission_client);

const token_generator = TokenAuth.get_generator({
	secret_key: config.get('auth.jwt_secret_key')
});

const oauth = new OAuth({
	clients: config.get('oauth.clients'),
	token_generator
});

const server = create_server({
	config,
	logger,
	mcp,
	oauth,
	token_generator
});

server.listen({
	host: '0.0.0.0',
	port: process.env.PORT || 3000
}).catch(e => {
	console.error(e);
	throw e;
});
