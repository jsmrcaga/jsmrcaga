const { OAuthAuthorizationError } = require('./errors');

/**
 * @category OAuth/Application/Authorization
 * @abstract
 * @class OAuthAuhtorizationStrategy - Abstract class for auth strategies
 */
class OAuthAuhtorizationStrategy {
	/**
	 * @param {Object} init
	 * @param {Map<string,Client[]>} clients - Map of clients
	 */
	constructor({ clients }) {
		this.clients = clients;
	}
	/**
	 * Checks if the strategy is usable
	 * @static
	 * @param {Object} options
	 * @param {string} options.client_id
	 */
	static usable({ client_id }) {
		return false;
	}

	/**
	 * Validates that a given redirect URI is present in redirect_uris
	 * @static
	 * @param {string} redirect_uri - The URI to test
	 * @param {string[]} redirect_uris - The list of URIs to test against
	 */
	static validate_redirect_uri(redirect_uri, redirect_uris) {
		if(!redirect_uri) {
			// if there is no redirect_uri passed
			// and no redirect_uri stored, we return false
			return Boolean(redirect_uris.length);
		}	

		const localhost_regex = /^http(s)?:\/\/(127\.0\.0\.1|localhost|::1)/;
		const is_localhost = localhost_regex.test(redirect_uri);

		if(is_localhost) {
			// check that at least one "localhost" url is in redirect_uris
			// and it matches the one in redirect_uri in both domain & path (not port)
			const redirect_url = new URL(redirect_uri);
			for(const uri of redirect_uris) {
				const url = new URL(uri);

				if(url.hostname === redirect_url.hostname && url.pathname === redirect_url.pathname) {
					return true;
				}
			}

			throw new OAuthAuthorizationError('Invalid redirect_uri', {
				code: 'invalid_request'
			});
		}

		if(!redirect_uris.includes(redirect_uri)) {
			throw new OAuthAuthorizationError('Invalid redirect_uri', {
				code: 'invalid_request'
			});
		}
	}

	/**
	 * Gets the client from the client_id
	 * @returns {Promise<Client>}
	 */
	get_client({ client_id, code_challenge_method }) {
		throw new Error('get_client() needs to be overridden');
	}

	/**
	 * Performs OAuth authorization for the selected strategy
	 * @returns <Promise<{ redirect_uri: string, client_id: string }>>
	 */
	authorize({ client_id, redirect_uri, code_challenge_method }) {
		return this.get_client({ client_id, code_challenge_method }).then(client => {
			const { redirect_uris } = client;
			if(redirect_uri) {
				this.constructor.validate_redirect_uri(redirect_uri, client.redirect_uris);
			}

			return {
				redirect_uri: redirect_uri ?? redirect_uris[0],
				client_id,
			}
		});
	}
}

module.exports = {
	OAuthAuhtorizationStrategy
};
