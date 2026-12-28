const { Query } = require('./query');
/**
 * @category MCP/Application
 * @class Resource - an MCP resource
 */
class Resource extends Query {
	/**
	 * @static
	 * @member {string}
	 */
	static NAME = null;

	/**
	 * Generates the resource id. Cannot be async
	 * @return {string}
	 */
	id() {

	}
}

module.exports = {
	Resource
};
