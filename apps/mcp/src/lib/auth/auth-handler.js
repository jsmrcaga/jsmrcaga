/**
 * @abstract
 * @class HTTPAuthHandler - Abstract auth handler
 */
class HTTPAuthHandler {
	/**
	 * @static
	 * @param {string} header - The raw Authorization header _value_
	 * @returns {{ type: 'basic'|'token', value: string }}
	 */
	static from_header(header) {
		if(!header) {
			return {
				type: null,
				value: null
			};
		}

		const [type, value] = header.split(' ');
		return { type: type.toLowerCase(), value };
	}

	/**
	 * Handles the authentication flow
	 */
	handle(value) {
		throw new Error('Hanlde must be overridden');
	}
}

module.exports = {
	HTTPAuthHandler
};
