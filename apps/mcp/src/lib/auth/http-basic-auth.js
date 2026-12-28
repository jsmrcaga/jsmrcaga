const { AuthError } = require('./errors');
const { HTTPAuthHandler } = require('./auth-handler');

/**
 * @category Application/Auth
 * @class BasicHTTPAuth - Performs Basic HTTP authentication
 */
class BasicHTTPAuth extends HTTPAuthHandler {
	/**
	 * @param {Object} init
	 * @param {string} init.username - Only valid username
	 * @param {string} init.password - Only valid password
	 */
	constructor({ username, password }) {
		super();
		this.username = username;
		this.password = password;
	}

	/**
	 * Parses an HTTP header to get basic auth username and password
	 * @static
	 * @param {string} value - The header value
	 * @returns {{ username: string, password: string }}
	 */
	static parse_header(value) {
		const from_b64 = Buffer.from(value, 'base64').toString('utf8');
		const [username, password] = from_b64.split(':');
		return { username, password };
	}

	/**
	 * Parses an HTTP header
	 * @static
	 * @param {string} value - The entire Authorization header value
	 * @returns {{ username: string, password: string } | null}
	 */
	static parse(header) {
		const [type, value] = this.from_header(header);
		if(type !== 'basic') {
			return null;
		}

		return this.parse_header(value);
	}

	/**
	 * Parses a b64 auth header
	 */
	handle(value) {
		const { username, password } = this.constructor.parse_header(value);
		if(username !== this.username || password !== this.password) {
			throw new AuthError('Invalid auth', {
				code: 'ERR_INVALID_AUTH',
				status: 403
			});
		}

		return true;
	}
}

module.exports = {
	BasicHTTPAuth
};
