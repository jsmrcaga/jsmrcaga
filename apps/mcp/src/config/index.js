const { Config } = require('@control/lib');

const SCHEMA = {
	$id: 'http://schema.jocolina.com/schemas/mcp-config.json',
	type: 'object',
	additionalProperties: false,
	properties: {
		api: {
			type: 'object',
			required: ['api_key'],
			properties: {
				api_key: { type: 'string' }
			}
		},
		auth: {
			type: 'object',
			required: ['jwt_secret_key'],
			properties: {
				jwt_secret_key: { type: 'string' },
				quick_auth: { type: 'boolean', description: 'Skips HTTP Basic auth for OAuth requests' }
			}
		},
		oauth: {
			type: 'object',
			additionalProperties: false,
			properties: {
				resource_name: { type: 'string', minLength: 1 },
				clients: {
					type: 'array',
					items: {
						type: 'object',
						additionalProperties: false,
						required: ['client_id', 'client_secret', 'redirect_uris'],
						properties: {
							name: { type: 'string' },
							client_id: { type: 'string', minLength: 32 },
							client_secret: { type: 'string', minLength: 32 },
							redirect_uris: {
								type: 'array',
								items: { type: 'string', minLength: 10 }
							}
						}
					}
				}
			}
		},
		torrents: {
			type: 'object',
			required: ['movies_dir', 'series_dir'],
			properties: {
				enabled: { type: 'boolean' },
				transmission_url: { type: 'string' },
				movies_dir: { type: 'string' },
				series_dir: { type: 'string' },
			}
		},
		mcp: {
			type: 'object',
			properties: {
				server: {
					type: 'object',
					properties: {
						name: { type: 'string' },
						version: { type: 'string' }
					}
				},
				tools: {
					type: 'object',
					properties: {
						tasks: {
							type: 'object',
							required: ['database'],
							properties: {
								database: { type: 'string' }
							}
						}
					}
				}
			}
		}
	}
};

const config = new Config({ schema: SCHEMA, env_prefix: 'MCP' });

module.exports = { config, Config };
