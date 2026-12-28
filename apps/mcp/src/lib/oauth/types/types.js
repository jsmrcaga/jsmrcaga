/**
 * @category Application/OAuth/Types
 * @typedef {Object} CodeMetadata
 * @property {number} expires_at - Date of expiration, in millis
 * @property {string} redirect_uri - Redirection URI used for this code
 * @property {string} client_id - client_id used for this code
 * @property {string} code_challenge - code challenge communicated for this code
 * @property {string} code_challenge_method - Method used to get the challenge from the code_verifier
 * @property {string} scope - The scopes, comma separated
 */

/**
 * @category Application/OAuth/Types
 * @typedef {Object} Client
 * @property {string} name - This client's name
 * @property {string} client_id - The client_id
 * @property {string} logo_uri - This client's logo
 * @property {string[]} redirect_uris - All redirect uris from this client
 */

/**
 * @category Application/OAuth/Types
 * @typedef {Object} OAuthProtectedResourceMetadata
 * @property {string} resource - The resource identifier, with issuer prefix
 * @property {string} resource_name - The name of the resource
 * @property {string[]} authorization_servers - The URIs for auth servers
 */

/**
 * @category Application/OAuth/Types
 * @typedef {'authorization_code' | 'client_credentials' | 'refresh_token'} OAuthGrantType
 */

/**
 * @category Application/OAuth/Types
 * @typedef {Object} OAuthAuthorizationServerMetadata
 * @property {string} issuer - The issuer locator
 * @property {string} authorization_endpoint - The auth endpoint, suualle {issuer}/authorize
 * @property {string} token_endpoint - The token exchange endpoint, usually {issuer}/token
 * @property {string[]} response_types_supported - eg: ['code']
 * @property {OAuthGrantType[]} grant_types_supported - The grant types supported
 * @property {'S256'} code_challenge_methods_supported - The code challenge methods supported
 * @property {string} token_endpoint_auth_methods_supported - How the client may communicate their secret
 * @property {boolean} client_id_metadata_document_supported - if our server supports CIMD
 */

/**
 * @category Application/OAuth/Types
 * @typedef {Object} CIMDResponse
 * @property {string} client_id - Expected to be the same as the request endpoint
 * @property {string} client_name
 * @property {string[]} redirect_uris - List of allowed redirect URIs
 * @property {'none'} token_endpoint_auth_method
 * @example
 * {
 *  "client_id": "https://gemini.google.com/mcp/oauth-client.json",
 *  "client_name": "Gemini",
 *  "redirect_uris": ["https://gemini.google.com/oauth/callback"],
 *  "token_endpoint_auth_method": "none"
 * }
 */

module.exports = {};
