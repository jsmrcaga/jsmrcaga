const Crypto = require('node:crypto');
const { BasicHTTPAuth, AuthError } = require('../../auth');

/**
 * @param {string} [message] - Message to log
 * @throws {AuthError}
 */
const reject_invalid_code = (message) => {
	// log message
	const error = new AuthError('Invalid code', {
		code: 'invalid_code',
		status: 403
	});

	return Promise.reject(error);
}

/**
 * @typedef {function({
 * 		client_id: string,
 * 		client_secret: string,
 * 		code_verifier: string
 * 	}): Promise<{ client_id: string, client_secret: string | null }>} OAuthAuthenticationHandler
 */

/**
 * Handles authentication methods when requesting a token
 * @category OAuth/Authentication
 * @class OAuthAuthentication
 */
class OAuthAuthentication {
	static TOKEN_ENDPOINT_AUTH_METHODS_SUPPORTED = [
		// OAuth client send their credentials as Basic b64(client_id:client_secret)
		'client_secret_basic',
		// This allows OAUth apps to send client_id and client_secret as query-encoded 
		// POST body in the /token endpoint instead of crafting an HTTP header
		'client_secret_post',
		// No client secret communicated, but code_challenge mandatory
		'none'
	];

	#codes = new Map();

	/**
	 * @param {Object} init
	 * @param {Map<string, Client>} clients
	 * @param {Map<string, Code>} codes
	 */
	constructor({ clients, codes }) {
		this.clients = clients;
		this.#codes = codes;
	}

	/**
	 * Validates a code against the existing codes
	 * @param {Object} params
	 * @param {string} params.code - The code the client sent
	 * @param {string} params.redirect_uri - The redirect URI sent by the client
	 * @throws {AuthError}
	 * @returns {Code}
	 */
	validate_code({ code, client_id, redirect_uri, code_verifier }) {
		// Validate code
		const code_values = this.#codes.get(code);

		if(!code_values) {
			// @todo: log
			return reject_invalid_code('Invalid Code');
		}

		// Check expiry
		const {
			expires_at,
			redirect_uri: code_redirect_uri,
			client_id: code_client_id,
			code_challenge,
			code_challenge_method,
			scope,
			state
		} = code_values;

		if(expires_at <= Date.now()) {
			// @todo: log
			return reject_invalid_code('Code expired');
		}

		if(code_client_id !== client_id) {
			return reject_invalid_code('Invalid client');
		}

		// If using PKCE we are verifying the code_challenge
		// with the given verifier, implying the client making
		// the token request is the same
		if(!redirect_uri && !code_verifier) {
			const error = new AuthError('redirect_uri is mandatory if not using PKCE', {
				code: 'redirect_uri_mandatory_not_pkce',
				status: 400
			});

			return Promise.reject(error);
		}

		if(code_redirect_uri !== redirect_uri && !code_verifier) {
			return reject_invalid_code('Redirect UI does not match');
		}

		// We assume the method is Sha256
		if(code_challenge_method !== 'S256') {
			return reject_invalid_code(`Unsupported code_challenge_method "${code_challenge_method}"`);
		}

		if(code_verifier) {
			const sha256 = Crypto.createHash('sha256');
			const code_challenge_verification = sha256.update(code_verifier).digest('base64url');

			if(code_challenge_verification !== code_challenge) {
				return reject_invalid_code('Challenge does not match');
			}
		}

		return Promise.resolve(code_values);
	}

	/**
	 * Checks the client_id/client_secret check
	 */
	validate_client({ body, header, code_verifier }) {
		const { client_id: body_client_id, client_secret: body_client_secret } = body;

		if(header) {
			// Header is supposed to be the value already
			const header_client_data = BasicHTTPAuth.parse(header);
			if(!header_client_data) {
				throw new Error();
			}

			const {
				username: header_client_id,
				password: header_client_secret
			} = header_client_data;

			return this.auth_client_secret_basic({
				client_id: header_client_id,
				client_secret: header_client_secret,
			});
		}

		if(!body_client_id) {
			throw new AuthError('Client id is mandatory', {
				code: 'client_id_required',
				status: 403
			});
		}

		if(body_client_id && body_client_secret) {
			return this.auth_client_secret_post({
				client_id: body_client_id,
				client_secret: body_client_secret,
			});
		}

		// This will check the code-verifier internally
		return this.auth_none({
			client_id: body_client_id,
			code_verifier
		});
	}

	/**
	 * Checks authentication method. We support all
	 * @param {Object} params
	 * @param {string} params.header - The HTTP Authorization header as "<Type> <value>"
	 * @param {Object} body - The HTTP body, parsed
	 * @param {string} code - The exchange code
	 * @param {string} [code_verifier] - The code_verifier, only used in PKCE
	 * @throws {AuthError}
	 * @returns {void}
	 */
	authenticate({ header, body, code, code_verifier }) {
		const { client_id: body_client_id, client_secret: body_client_secret } = body;

		return this.validate_client({
			header,
			body,
			code_verifier
		}).then(({ client_id, client_secret }) => {
			return this.validate_code({
				client_id,
				code,
				code_verifier,
			});
		}).then((code) => {
			return code;
		});
	}

	/**
	 * Handles `none` authentication
	 * The client sends only the client id in the POST body`
	 * @type {OAuthAuthenticationHandler}
	 * @throws {AuthError}
	 */
	auth_none({ client_id, code_verifier }) {
		// Checks code & code_verifier & code_challenge
		if(!code_verifier) {
			throw new AuthError('Bad credentials', {
				code: 'code_verifier_required',
				status: 401
			});
		}

		return Promise.resolve({
			client_id,
			client_secret: null,
		});
	}

	/**
	 * Handles "Basic" auth tokens, for `client_secret_basic` auth method
	 * @type {OAuthAuthenticationHandler}
	 */
	auth_client_secret_basic({ client_id, client_secret }) {
		// Checks the client_id / client_secret pair from header
		return this.#auth_client_secret({ client_id, client_secret });
	}

	/**
	 * Handles `client_secret_post` auth method, 
	 * client_id and client_secret are sent in the request body
	 * @type {OAuthAuthenticationHandler}
	 */
	auth_client_secret_post({ client_id, client_secret }) {
		// Checks the client_id / client_secret pair from body
		return this.#auth_client_secret({ client_id, client_secret });
	}

	/**
	 * Checks client_id/client_secret pair
	 * @type {OAuthAuthenticationHandler}
	 * @throws {AuthError}
	 */
	#auth_client_secret({ client_id, client_secret }) {
		const client = this.clients.get(client_id);
		if(!client) {
			const error = new AuthError('Bad credentials', {
				code: 'bad_credentials',
				status: 403
			});

			return Promise.reject(error);
		}

		const { client_secret: stored_client_secret } = client;

		if(client_secret !== stored_client_secret) {
			const error = new AuthError('Bad credentials', {
				code: 'bad_credentials',
				status: 401
			});

			return Promise.reject(error);
		}

		return Promise.resolve({
			client_id,
			client_secret
		});
	}
}

module.exports = {
	OAuthAuthentication
};
