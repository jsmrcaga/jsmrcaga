const { create_server } = require('../../src/server');

const no_basic_auth_server = create_server({
	config: {},
	logger: {},
	mcp: {},
	oauth: {},
	token_generator: {}
});
