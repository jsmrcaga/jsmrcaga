const { create_server } = require('../../src/server');

describe('HTTP - OAuth', () => {
	describe('DCR', () => {
		
	});

	describe('/authorize', () => {
		it('should return an error if no redirect_uri is provided', () => {

		});

		// @see: https://www.rfc-editor.org/info/rfc6749/#section-3.1.1
		it('should return 400 if no response_type', () => {

		});

		describe('redirect_uri', () => {
			it('should allow clients with pre-registered redirect_uri', () => {

			});

			it('should pick the first redirect_uri of pre-registered clients', () => {

			});

			it('should respond with an error if no redirect uri is found', () => {

			});
		});

		describe('CIMD', () => {

		});

		describe('ClientId / ClientSecret', () => {
		});
	});

	describe('/token', () => {

	});

	describe('Use cases', () => {
		describe('Gemini', () => {

		});

		describe('Raycast', () => {

		});
	});
});
