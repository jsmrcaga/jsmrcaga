/**
 * @category Application/Auth
 */
class AuthError extends Error {
	constructor(message, { code, status, ...options }) {
		super(message, options);
		this.code = code;
		this.status = status;
	}
}

module.exports = {
	AuthError
};
