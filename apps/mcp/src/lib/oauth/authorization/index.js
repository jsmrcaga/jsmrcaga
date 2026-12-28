const errors = require('./errors');
const { OAuthClientIdMetadataDocumentStrategy } = require('./cimd');
const { OAuthDirectClientRegistrationStrategy } = require('./dcr');


module.exports = {
	OAuthClientIdMetadataDocumentStrategy,
	OAuthDirectClientRegistrationStrategy,
	...errors
};
