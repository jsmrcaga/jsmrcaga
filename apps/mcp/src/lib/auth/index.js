const { HTTPAuthHandler } = require('./auth-handler');
const { BasicHTTPAuth } = require('./http-basic-auth');
const { TokenAuth } = require('./token-auth');

module.exports = {
	HTTPAuthHandler,
	BasicHTTPAuth,
	TokenAuth
};
