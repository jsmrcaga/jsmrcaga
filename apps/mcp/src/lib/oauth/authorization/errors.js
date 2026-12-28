
/**
 * @category Application/OAuth/Errors
 * @typedef {'invalid_request'|'invalid_client'|'invalid_grant'|'unauthorized_client'|'unsupported_grant_type'|'invalid_scope'} OAuthTokenErrorCode
 */

/**
 * @category Application/OAuth/Errors
 * @typedef {'access_denied'|'unsupported_response_type'|'invalid_scope'|'server_error'|'temporarily_unavailable'} OAuthAuthorizationErrorCode
 */

/**
 * @category Application/OAuth/Errors
 * @template {OAuthTokenErrorCode | OAuthAuthorizationErrorCode} CodeFamily
 */
class OAuthError extends Error {
	/**
	 * @param {string} message - The error message
	 * @param {Object} options
	 * @param {CodeFamily} options.code
	 * @param {string} options.uri
	 * @param {unknown} [options.cause]
	 */
	constructor(message, { code, uri, ...options }) {
		super(message, options);
		this.code = code;
		this.uri = uri;
	}

	toJSON() {
		// Weird hack to get rid of undefined values
		return JSON.parse(JSON.stringify({
			error: this.code,
			error_description: this.message,
			error_uri: this.uri
		}));
	}
}

/**
 * @category Application/OAuth/Errors
 * @extends {OAuthError<OAuthAuthorizationErrorCode>}
 */
class OAuthAuthorizationError extends OAuthError {}

/**
 * @category Application/OAuth/Errors
 * @extends {OAuthError<OAuthTokenErrorCode>}
 */
class OAuthTokenError extends OAuthError {};

module.exports = {
	OAuthError,
	OAuthAuthorizationError,
	OAuthTokenError
};
