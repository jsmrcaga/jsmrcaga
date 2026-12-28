const Crypto = require('node:crypto');
const { Config, Logger } = require('@control/lib');
const { Transmission } = require('@control/transmission-api');

const { create_mcp } = require('../../../../src/mcp');
const { Ping } = require('../../../../src/mcp/tools/ping');
const { Elicitation } = require('../../../../src/mcp/tools/elicitation');
const { AddTasks, UpdateTasks, ListTasks, init_tasks, Task } = require('../../../../src/mcp/tools/tasks');

/**
 * Creates a test MCP server
 */
const create_test_mcp_server = ({
	name='test-mcp-server',
	version='v.test',
	transmission_client,
	config
}={}, {
	load_tools=true,
	tasks_db_location=':memory:'
}={}) => {
	config = config ?? new Config();
	const logger = Logger.get_logger({ level: 'info' });

	let transmission = transmission_client ?? new Transmission({
		rpc_url: config?.get('torrents.transmission_url') ?? 'http://transmission:1234/transmission'
	});

	const mcp_server = create_mcp(config, logger, transmission)

	return mcp_server;
};

const format_client_json_rpc_message = ({ id, method, params, client_info, client_capabilities }) => {
	return {
		id: id || Crypto.randomUUID(),
		jsonrpc: '2.0',
		method,
		params: {
			_meta: {
				'io.modelcontextprotocol/clientInfo': {
					name: 'fake-mcp-client',
					version: 'v-client-test',
					...client_info
				},
				'io.modelcontextprotocol/clientCapabilities': {
					...client_capabilities
				},
			},
			...params
		}
	};
};

module.exports = {
	create_test_mcp_server,
	format_client_json_rpc_message
};
