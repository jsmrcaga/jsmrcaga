const { Server, Client, Tool, MCPError } = require('./application');

/**
 * @category MCP
 * @class MCP - An MCP handler & registry of tools, resources etc
 */
class MCP {
	static SUPPORTED_VERSIONS = [];

	/**
	 * Creates a new MCP handler/registry
	 * @param {Object} init - The init values
	 * @param {string} init.name - the server name
	 * @param {string} init.version - the server version
	 * @param {Object} init.extensions - the extensions accepted in this server
	 */
	constructor({ name, version, extensions }) {
		this.name = name;
		this.version = version;

		/**
		 * @member
		 * @type {Map<string, MCPClient>}
		 */
		this.clients = new Map();

		this.tools = {};
		this.resources = {};
		this.prompts = {};
		this.extensions = {};

		this.server = new Server();

		this.MCP_METHOD_MAP = {
			// Legacy lifecycle (spec 2025-11-25), still used by Gemini
			'initialize': (params, client) => {
				const { capabilities } = this.server.discover({
					tools: this.tools,
					resources: this.resources,
					prompts: this.prompts,
					extensions: this.extensions
				});

				// Older clients will send capabilities here
				// Newer clients must send them on each request
				// @see: https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation#capabilities
				// const { clientInfo: client_info, capabilities: client_capabilities } = params;

				return {
					protocolVersion: params.protocolVersion || '2025-11-25',
					capabilities,
					serverInfo: { name: this.name, version: this.version }
				};
			},
			'server/discover': (params, client) => {
				return this.server.discover({
					supported_versions: [],
					tools: this.tools,
					resources: this.resources,
					prompts: this.prompts,
					extensions: this.extensions
				}, client);
			},
			'resources/list': (params, client) => {
				return this.server.resource_list(this.resources, params, client);
			},
			'resources/read': (params, client) => {
				return this.server.resource_read(this.resources, params, client);
			},
			'resources/templates/list': (params, client) => {
				return this.server.resource__template_list(this.resources, params, client);
			},
			'tools/list': (params, client) => {
				return this.server.tool_list(this.tools, params, client);
			},
			'tools/call': (params, client) => {
				return this.server.tool_call(this.tools, params, client);
			},
			'subscriptions/listen': (params, client) => {
				throw new Error('Cannot subscribe just yet');
			}
		};
	}

	/**
	 * Handles an mcp request
	 * @param {MCPMessage} message
	 * @return {Promise<any>}
	 */
	handle(message={}) {
		const { id, method, params={} } = message;
		/**
		 * @type {MCPMessageParamsMeta}
		 */
		const { _meta } = params;


		if(id === undefined || id === null || !method || !params) {
			const error = new Error('Invalid MCP message, missing id, method, params');
			error.received_message = message;
			return Promise.reject(error);
		}

		const handler = this.MCP_METHOD_MAP[method];

		if(!handler) {
			return Promise.reject(new Error(`Unknown mcp method "${method}"`));
		}

		const client = new Client({
			name: _meta?.['io.modelcontextprotocol/clientInfo']?.name,
			version: _meta?.['io.modelcontextprotocol/clientInfo']?.version,
			capabilities: _meta?.['io.modelcontextprotocol/clientCapabilities'] ?? {}
		});

		let result;
		try {
			result = handler(params, client);
		} catch(error) {
			return Promise.reject(this.handle_error(id, error));
		}

		if(result instanceof Promise) {
			return result.then(data => {
				return this.format_response(id, data);
			}).catch(error => {
				return this.handle_error(id, error);
			});
		}

		return Promise.resolve(this.format_response(id, result));
	}

	handle_error(id, error) {
		if(!(error instanceof MCPError)) {
			throw error;
		}

		return this.format_error(id, error);
	}

	/**
	 * Formats the response in JSON-RPC 2.0
	 * @param {string|number} id - The request ID
	 * @param {Object} result - The request result
	 * @return {MCPResponse} Response
	 */
	format_response(id, result) {
		const server_info = this.server.server_info({ name: this.name, version: this.version });

		return {
			id,
			jsonrpc: '2.0',
			result: {
				_meta: {
					...server_info
				},
				...result
			}
		};
	}

	/**
	 * Formats the response in JSON-RPC 2.0
	 * @param {string|number} id - The request ID
	 * @param {Error} error - The error that needs formatting
	 * @return {MCPResponse} Response
	 */
	format_error(id, error) {
		return {
			id,
			jsonrpc: '2.0',
			error
		};
	}

	/**
	 * Sends an MCP notification
	 */
	notify() {
		throw new Error('mcp.notify is not implemented');
	}

	/**
	 * Registers or creates a new tool
	 */
	tool(tool) {
		if(!(tool instanceof Tool)) {
			throw new Error('tool must be an instanceof Tool');
		}

		this.tools[tool.constructor.NAME] = tool;
	}

	/**
	 * Registers or creates a new resource
	 */
	resource(resource_info) {
		throw new Error('Registering a resource is not implemented');
	}
}

module.exports = {
	MCP
};
