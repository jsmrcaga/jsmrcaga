const AJV = require('ajv');
const Crypto = require('node:crypto');
const { TokenGenerator } = require('@control/jwt');
const {
	OAuthClientIdMetadataDocumentStrategy,
	OAuthDirectClientRegistrationStrategy,
	OAuthAuthorizationError
} = require('./authorization');

const ajv = new AJV();
const AUTHORIZE_REQUEST_SCHEMA_VALIDATOR = ajv.compile({
	type: 'object',
	required: ['response_type', 'client_id'],
	properties: {
		// could be "token" too, and more things of OIDC
		response_type: { type: 'string', enum: ["code", "token"] },
		client_id: { type: 'string' },
		code_challenge: { type: 'string' },
		code_challenge_method: { type: 'string' },
		state: { type: 'string' },
	}
});

/**
 * @category Application/OAuth
 * @class OAuth - Handles the OAuth requests & service
 */
class OAuth {
	static ALLOWED_RESPONSE_TYPES = ['code'];
	static MAX_CODE_EXPIRATION = 1 * 60 * 1000; // 1 min

	/**
	 * @type {Map<string, CodeMetadata>}
	 */
	#codes = new Map();

	/**
	 * @type {Map<string, Client>}
	 */
	#clients = new Map();

	/**
	 * @type {TokenGenerator|null}
	 */
	#token_generator = null;

	/**
	 * Choose the strategy to use
	 * @static
	 * @param {Object} options
	 * @param {string} options.client_id
	 */
	static AUTHORIZE_STRATEGY_SELECTOR = ({ client_id }) => {
		const strategies = [
			OAuthClientIdMetadataDocumentStrategy,
			OAuthDirectClientRegistrationStrategy
		];

		for(const Strategy of strategies) {
			if(Strategy.usable({ client_id })) {
				return Strategy;
			}
		}
	};

	/**
	 * @param {Object} init
	 * @param {Client[]} init.clients
	 * @param {TokenGenerator} init.token_generator - Instance of token generator to use
	 * @param {string} init.issuer - The issuer for the token & metadata
	 */
	constructor({ clients, token_generator, issuer }) {
		clients.forEach(({ client_id, name, client_secret, logo_uri, redirect_uris }) => {
			this.#clients.set(client_id, { client_id, name, client_secret, logo_uri, redirect_uris });
		});

		this.#token_generator = token_generator;
		this.issuer = issuer;
	}

	/**
	 * Handles OAuth token exchange
	 * @returns {string} JWT token
	 */
	generate_token({ client_id, scope }) {
		return this.#token_generator.generate({
			payload: {
				client_id,
				scope
			}
		});
	}

	/**
	 * Returns the list of clients by value
	 * @returns {Map<string, Client>}
	 */
	get_clients() {
		return new Map(this.#clients);
	}

	/**
	 * Returns the list of codes by value
	 * @returns {Map<string, Code>}
	 */
	get_codes() {
		return new Map(this.#codes);
	}

	/**
	 * Validates the token is authorized
	 * @throws {Error}
	 */
	validate_token(token) {
		return this.#token_generator.verify(token, {
			allowed_issuers: [this.issuer]
		});
	}

	/**
	 * Performs authentication checks on a client before
	 * exchanging a token
	 * @param {Object} params
	 * @param {string} params.client_id - The client_id
	 * @param {string|null} [params.client_secret] - The client_secret from the header. Might be null/undefined if using CIMD
	 * @param {string} params.code - The code we generated and redirected to
	 * @param {string} params.code_verifier - The code verification root value used to generate the challenge
	 * @returns {Promise<{scope: string}>}
	 */
	authenticate_client({ client_id, client_secret, code, code_verifier, redirect_uri }) {
		
	}

	/**
	 * Performs client_id authentication, code verification and token generation
	 * @returns {Promise<{{ token: string, scope: string }}>}
	 */
	token({ scope, client_id }) {
		const token = this.generate_token({
			client_id,
			scope
		});

		return Promise.resolve({
			token,
			scope
		});
	}

	/**
	 * Generates a new code
	 * @return {string} code - The code to use after authorize request
	 */
	generate_code({ client_id, scope, state, redirect_uri, code_challenge, code_challenge_method }) {
		const code = Crypto.randomBytes(32).toString('base64url');
		this.#codes.set(code, {
			expires_at: Date.now() + this.constructor.MAX_CODE_EXPIRATION,
			redirect_uri,
			client_id,
			code_challenge,
			code_challenge_method,
			scope,
			state
		});

		return code;
	}

	/**
	 * Validates the necessary parameters for an OAuth request
	 */
	static validate_authorize_request(params) {
		const valid = AUTHORIZE_REQUEST_SCHEMA_VALIDATOR(params);
		if(!valid) {
			const message = AUTHORIZE_REQUEST_SCHEMA_VALIDATOR.errors.map(e => e.message).join(';');
			const error = new OAuthAuthorizationError(`Invalid OAuth /authorize request: ${message}`, {
				code: 'invalid_request'
			});
			error.errors = AUTHORIZE_REQUEST_SCHEMA_VALIDATOR.errors;
			throw error;
		}

		const { response_type } = params;
		if(response_type !== 'code') {
			throw new OAuthAuthorizationError(`Invalid OAuth /authorize request: only response_type 'code' accepted`, {
				code: 'unsupported_response_type'
			});
		}
	}

	/**
	 * Handles OAuth Authorization request
	 * @returns {Promise<{{ code: string }}>}
	 */
	authorize({ client_id, redirect_uri, response_type, scope, state, code_challenge, code_challenge_method }) {
		try {
			this.constructor.validate_authorize_request({
				client_id,
				redirect_uri,
				response_type,
				scope,
				state,
				code_challenge,
				code_challenge_method
			});
		} catch(error) {
			return Promise.reject(error);
		}

		if(!this.constructor.ALLOWED_RESPONSE_TYPES.includes(response_type)) {
			const error = new OAuthAuthorizationError(`Unsupported response type "${response_type}"`, {
				code: 'unsupported_response_type'
			});
			return Promise.reject(error);
		}

		const Strategy = this.constructor.AUTHORIZE_STRATEGY_SELECTOR({ client_id });
		if(!Strategy) {
			const error = new OAuthAuthorizationError('Server error, no usable auth strategy', {
				code: 'server_error'
			});
			return Promise.reject(error);
		}

		const strategy = new Strategy({ clients: this.#clients });

		return strategy.authorize({
			client_id,
			redirect_uri,
			code_challenge_method
		}).then(({ redirect_uri }) => {
			const code = this.generate_code({
				client_id,
				scope,
				state,
				redirect_uri,
				code_challenge,
				code_challenge_method
			});

			return {
				code,
				redirect_uri,
			};
		});
	}

	/**
	 * Returns the oauth metadata for a protected resource
	 * @param {string | null} [resource] - The resource for which to return the metadata
	 * @param {{ issuer: string }} [params] - Extra params
	 * @returns {OAuthProtectedResourceMetadata}
	 */
	oauth_protected_resource(resource, { issuer=this.issuer }={}) {
		return {
			resource: `${issuer}/mcp`,
			resource_name: this.name,
			authorization_servers: [issuer]
		}
	}

	/**
	 * Returns the auth server data
	 * @param {{ issuer: string }} [params] - Extra params
	 * @returns {OAuthAuthorizationServerMetadata}
	 */
	oauth_authorization_server({ issuer=this.issuer }={}) {
		return {
			issuer,
			authorization_endpoint: `${issuer}/authorize`,
			// Dynamic registration
			// We don't have a DB yet, so no
			// registration_endpoint: `${issuer}/register`,
			token_endpoint: `${issuer}/token`,
			response_types_supported: this.constructor.ALLOWED_RESPONSE_TYPES,
			grant_types_supported: ['authorization_code'],
			code_challenge_methods_supported: ['S256'],
			// none here allows CIMD
			token_endpoint_auth_methods_supported: [
				// OAuth client send their credentials as Basic b64(client_id:client_secret)
				'client_secret_basic',
				// This allows OAUth apps to send client_id and client_secret as query-encoded 
				// POST body in the /token endpoint instead of crafting an HTTP header
				'client_secret_post',
				// No client secret communicated, but code_challenge mandatory
				'none'
			],
			client_id_metadata_document_supported: true
		}
	}
}

module.exports = {
	OAuth
};
