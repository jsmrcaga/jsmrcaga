// Client ID Metadata Document (CIMD)

const { OAuthAuhtorizationStrategy } = require('./abstract-auth-strategy');
const { OAuthAuthorizationError } = require('./errors');

class OAuthClientIdMetadataDocumentStrategy extends OAuthAuhtorizationStrategy {
	static usable({ client_id }) {
		return client_id.startsWith('https://');
	}

	/**
	 * Fetches the CIMD document
	 * @param {string} client_id - The client id, in HTTPS form
	 * @returns {Promise<CIMDResponse>} 
	 */
	fetch_cimd(client_id) {
		return fetch(client_id, {
			method: 'GET'
		}).then(res => {
			const content_type = new Headers(res.headers).get('content-type');

			if(!res.ok) {
				return res.text().then(text => {
					const error = new Error(`Bad CIMD request`);
					error.request = {
						client_id,
						method: 'GET'
					};

					error.response = text;
					error.headers = res.headers;
					throw error;
				});
			}

			return res.json();
		});
	}

	get_client({ client_id, code_challenge_method }) {
		return this.fetch_cimd(client_id).then(cimd => {
			const { client_id: cimd_client_id, client_name, redirect_uris, token_endpoint_auth_method } = cimd;

			if(token_endpoint_auth_method !== 'none') {
				throw new OAuthAuthorizationError('Only none supported as token endpoint auth method', {
					code: 'invalid_request'
				});
			}

			if(client_id !== cimd_client_id) {
				throw new OAuthAuthorizationError('CIMD client ID does not match', {
					code: 'access_denied'
				});
			}

			if(code_challenge_method !== 'S256') {
				throw new OAuthAuthorizationError('Only code challenge method supported is S256', {
					code: 'unsupported_response_type'
				});
			}

			return {
				name: client_name,
				client_id,
				logo_uri: '',
				redirect_uris
			};
		});
	}
}

module.exports = {
	OAuthClientIdMetadataDocumentStrategy
};
