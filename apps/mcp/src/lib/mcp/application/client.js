/**
 * An MCP Client, gets the client info, capabilities
 * and allows MCP tools/resources to get access to this
 * on a per-request basis
 * 
 * On the new protocol version, these are taken from
 * _meta.io.modelcontextprotocol/clientInfo and
 * io.modelcontextprotocol/clientCapabilities
 * 
 * @category MCP/Application
 * @class Client
 */
class Client {
	/**
	 * @param {string} name - The client's name
	 * @param {string} version - The client's version
	 * @param {MCPClientCapabilities} capabilities - The client's capabilities
	 */
	constructor({ name, version, capabilities }) {
		this.name = name;
		this.version = version;
		this.capabilities = capabilities;
	}

	get supports_ellicitation() {
		return Boolean(this.capabilities.elicitation);
	}

	get supports_ellicitation_form() {

	}

	get supports_ellicitation_url() {

	}
}

module.exports = {
	Client
};
