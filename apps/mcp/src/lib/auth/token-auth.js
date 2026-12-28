const { TokenGenerator } = require('@control/jwt');
const { HTTPAuthHandler } = require('./auth-handler');

/**
 * @category Application/Auth
 * @class TokenAuth - Handles token generation & validation. Based on @control/jwt
 */
class TokenAuth extends HTTPAuthHandler {
	#generator = null;

	/**
	 * @param {Object} init
	 * @param {TokenGenerator} init.token_generator - The token generator to use in this HTTP hanlder
	 */
	constructor({ token_generator }) {
		super();
		this.#generator = token_generator;
	}

	/**
	 * Creates a token generator
	 * @param {Object} init
	 * @param {string} init.secret_key
	 */
	static get_generator({ secret_key }) {
		return new TokenGenerator({
			secret_key,
			// issuer will be generated at runtime
			iss: '',
			max_age: null, // no expiration
			alg: 'HS256'
		});
	}

	/**
	 * Generates a JWT token for a given audience
	 * @param {Object} param
	 * @property {string} param.aud - The audience for the token. Here, the OAuth app
	 * @return {string} jwt_token
	 */
	generate({ aud }) {
		return this.#generator.generate({
			payload: {
				aud
			}
		});
	}	

	/**
	 * Validates a token against signature and issuer
	 * @param {string} token - The JWT token
	 * @throws {TokenError}
	 */
	handle(token) {
		this.#generator.verify(token);
	}
}

module.exports = { TokenAuth }
