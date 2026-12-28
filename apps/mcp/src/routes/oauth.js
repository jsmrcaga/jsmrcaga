const { OAuthError } = require('../lib/oauth/authorization')
const { HTTPAuthHandler, BasicHTTPAuth } = require('../lib/auth');
const { OAuthAuthentication } = require('../lib/oauth/authentication');

module.exports = (server, options, done) => {
	const { config, logger, oauth } = server;

	server.decorate('client_id', '');
	server.decorate('client_secret', '');
	server.decorate('issuer', '');

	server.addHook('onRequest', (req, reqply, done) => {
		req.issuer = `${req.protocol}://${req.host}`;
		done();
	});

	// OAuth token requests are form-encoded so we parse it as string
	// and then parse the body query params-formatted body
	server.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string' }, (req, body, done) => {
		done(null, Object.fromEntries(new URLSearchParams(body)));
	});

	server.get('/.well-known/oauth-protected-resource', (req) => oauth.oauth_protected_resource('/mcp', { issuer: req.issuer }));
	// RFC 9728 path-suffixed location for the /mcp resource (Gemini tries this first)
	server.get('/.well-known/oauth-protected-resource/mcp', (req) => oauth.oauth_protected_resource('/mcp', { issuer: req.issuer }));
	server.get('/.well-known/oauth-authorization-server', (req) => oauth.oauth_authorization_server({ issuer: req.issuer }));

	server.get('/authorize',{
		/**
		 * We perform HTTP Basic authorization for the user
		 * So when the user lands here, they need to enter their username/password
		 * This is not OAuth so we handle it here
		 */
		onRequest: (req, res, done) => {
			if(config.get('auth.quick_auth', false)) {
				logger.log.info('No user auth on /authorize')
				return done();
			}

			const authorization_header = new Headers(req.headers).get('authorization');
			const server_name = config.get('server_name', 'jsmrcaga-mcp');

			if(!authorization_header) {
				return res.status(401).headers({
					'WWW-Authenticate': `Basic realm="${server_name}", charset="UTF-8"`
				}).send('Authentication Required');
			}

			const {
				type: auth_type,
				value: auth_token
			} = HTTPAuthHandler.from_header(authorization_header);

			if(auth_type !== 'basic') {
				return res.status(401).headers({
					'WWW-Authenticate': `Basic realm="${server_name}", charset="UTF-8"`
				}).send(`Invalid auth method "${auth_type}"`);
			}

			const basic_auth = new BasicHTTPAuth({
				username: process.env.MCP_AUTH_USERNAME,
				password: process.env.MCP_AUTH_PASSWORD
			});

			basic_auth.handle(auth_token);
			return done();
		}
	},  (req, res) => {
		const {
			client_id,
			redirect_uri,
			response_type,
			scope,
			state,
			code_challenge,
			code_challenge_method
		} = req.query;

		// Compute authorization params
		// Generate code
		// Redirect to redirect_uri with code or errors
		return oauth.authorize({
			client_id,
			redirect_uri,
			response_type,
			scope,
			state,
			code_challenge,
			code_challenge_method
		}).then(({ code, redirect_uri: computed_redirect_uri }) => {
			const url = new URL(computed_redirect_uri);

			if(state) {
				url.searchParams.set('state', state);
			}
			// User already logged in in onRequest hook
			// we can safely redirect as a success, the user cannot cancel
			url.searchParams.set('code', code);
			return res.status(302).headers({
				location: url.toString()
			}).send();

		}).catch(error => {
			if(!(error instanceof OAuthError)) {
				// Catch in OAuthError handler
				throw error;
			}

			logger.log.error(error);
			const error_params = error.toJSON();

			// Warn the "user" that someting is wrong
			// OAUth clients will see this when implementing
			// Per spec, we don't redirect to an unvalidated redirect_uri
			return res.status(400).send(error_params);
		});
	});

	// TODO: Raycast does not send secret, so the authenticate later on breaks
	// we accept "none" as a token_auth_method, so we need to respect it
	server.post('/token', {
		// preHandler because onRequest happens before parsing/validating
		preHandler: (req, res, done) => {
			const oauth_client_authentication = new OAuthAuthentication({
				clients: oauth.get_clients(),
				codes: oauth.get_codes()
			});

			return oauth_client_authentication.authenticate({
				header: new Headers(req.headers).get('authorization'),
				body: req.body,
				code: req.body.code,
				code_verifier: req.body.code_verifier
			}).then(({ client_id, client_secret }) => {
				req.client_id = client_id;
				req.client_secret = client_secret;
				return done();
			});
		}
	}, (req, reply) => {
		// Headers as per spec
		// @see: https://www.rfc-editor.org/info/rfc6749/#section-5.1
		reply.header('Cache-Control', 'no-store');
		reply.header('Pragma', 'no-cache');

		// At this point client is either authenticated (because client_id/secret)
		// or is using CIMD (client_id is a URL), we will be able to see in the code
		const { code, redirect_uri, code_verifier } = req.body;
		const client_id = req.client_id;
		const client_secret = req.client_secret;

		return oauth.token({ client_id, code, client_secret: req.client_secret, code_verifier }).then(({ token, scope }) => {
			return {
				access_token: token,
				token_type: 'Bearer',
				scope
			};
		});
	});

	done();
};
