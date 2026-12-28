module.exports = (server, options, done) => {
	const { mcp } = server;

	server.get('/clients', () => {
		return mcp.clients;
	});

	done()
};
