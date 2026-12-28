const { MCP } = require('../lib/mcp');

const { Ping } = require('./tools/ping');
const { Elicitation } = require('./tools/elicitation');
const { AddTasks, UpdateTasks, ListTasks, init_tasks, Task } = require('./tools/tasks');
const { AddTorrent, RemoveTorrent, ListTorrents, FindTorrents } = require('./tools/torrents');

/**
 * Generates an MCP server instance
 * @param {Config} config
 */
const create_mcp = (config, logger, transmission_client) => {
	const mcp = new MCP({
		name: config.get('mcp.server.name', 'jsmrcaga/mcp'),
		version: config.get('mcp.server.version', 'v0.0.1')
	});

	mcp.tool(new Ping());
	mcp.tool(new Elicitation());

	// Tasks
	const db = init_tasks(config.get('mcp.tools.tasks.database', ':memory:'));
	Task.init(db);

	mcp.tool(new AddTasks(logger));
	mcp.tool(new UpdateTasks(logger));
	mcp.tool(new ListTasks(logger));

	// Torrents
	const base_params = {
		config,
		logger,
		transmission_client,
	};

	mcp.tool(new AddTorrent(base_params));
	mcp.tool(new RemoveTorrent(base_params));
	mcp.tool(new ListTorrents(base_params));
	mcp.tool(new FindTorrents(base_params));

	return mcp;
}

module.exports = {
	create_mcp
};
