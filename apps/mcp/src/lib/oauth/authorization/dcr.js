// Direct Client Registration (DCR)
const { OAuthAuthorizationError } = require('./errors');
const { OAuthAuhtorizationStrategy } = require('./abstract-auth-strategy');

class OAuthDirectClientRegistrationStrategy extends OAuthAuhtorizationStrategy {
	static usable({ client_id }) {
		return !client_id.startsWith('https://');
	}

	get_client({ client_id, redirect_uri }) {
		const client = this.clients.get(client_id);
		if(!client) {
			throw new OAuthAuthorizationError('Invalid request', {
				code: 'invalid_request'
			});
		}

		return Promise.resolve(client);
	}
}

module.exports = {
	OAuthDirectClientRegistrationStrategy
};
