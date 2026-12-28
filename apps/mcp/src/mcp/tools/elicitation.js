const { Tool, MCPMessageContent } = require('../../lib/mcp');

/**
 * Allows the MCP Client to test elicitation
 * @category Tools/Elicitation
 * @class
 */
class Elicitation extends Tool {
	static NAME = 'elicitation-test';
	static DESCRIPTION = 'A simple tool to try out elicitation in the client';

	static SCHEMA = {
		type: 'object',
		required: ['type'],
		properties: {
			type: {
				type: 'string',
				enum: ['form', 'url', 'many']
			}
		}
	};

	run(params, client) {
		// if(!client.supports_ellicitation) {
		// 	return this.reply({
		// 		content: [
		// 			MCPMessageContent.text('Client does not support elicitation')
		// 		],
		// 		structured_content: {
		// 			elicitation_supported: false
		// 		},
		// 		is_error: true
		// 	});
		// }

		if(params.type === 'form') {
			return this.ask_input({
				test_input: MCPMessageContent.elicitation_form({
					message: 'This is a test input elicitation request',
					required: ['test_field_number', 'test_field_string'],
					properties: {
						test_field_number: {
							type: 'number',
							minimum: 1,
							maximum: 10,
							title: 'Random number title',
							description: 'A number between 1 and 10'
						},
						test_field_string: {
							type: 'string',
							title: 'Email',
							description: 'The email to use for checkout',							
						},
						test_field_bool: {
							type: 'boolean',
							title: 'yes or no - default is false',
							description: 'A random boolean',
							default: false
						},
						test_field_simple_enum: {
							type: 'string',
							title: 'Choose one - default is 2',
							description: 'A very simple enum',
							enum: ['option 1', 'option 2'],
							default: 'option 2'
						},
						test_field_titled_enum: {
							type: 'string',
							title: 'Titled enums - default is 1',
							description: 'Enums with titles',
							oneOf: [{
								const: 'opt-1',
								title: 'Titled option 1'
							}, {
								const: 'opt-2',
								title: 'Titled Option 2'
							}],
							default: 'opt-2'
						},
						test_field_multi_enum: {
							type: 'array',
							title: 'Select many',
							description: 'You can select many here, min 2 max 4',
							minItems: 2,
							maxItems: 4,
							items: {
								type: 'string',
								enum: ['opt-1', 'opt-2', 'opt-3', 'opt-4', 'opt-5']
							},
							default: ['opt-1', 'opt-3']
						},
						test_field_titled_multi_enum: {
							type: 'array',
							title: 'Select many (with titles)',
							description: 'This is a titled multi-enum, min 2 max 4',
							minItems: 2,
							maxItems: 4,
							items: {
								anyOf: [{
									const: 'opt-1',
									title: 'Option 1'
								},{
									const: 'opt-1',
									title: 'Option 1'
								},{
									const: 'opt-2',
									title: 'Option 2'
								},{
									const: 'opt-3',
									title: 'Option 3'
								},{
									const: 'opt-4',
									title: 'Option 4'
								}]
							},
							default: ['opt-1', 'opt-3']
						}
					}
				})
			}, 'state-test-form');
		}

		if(params.type === 'url') {
			return this.ask_input({
				fill_form: MCPMessageContent.elicitation_url({
					message: 'Click here and go fill',
					url: 'https://l.jocolina.com/yt'
				})
			}, 'state-test-url');
		}

		if(params.type === 'many') {
			return this.ask_input({
				fill_form_inline: MCPMessageContent.elicitation_form({
					message: 'Fill this form',
					required: ['q1', 'q2'],
					properties: {
						q1: {
							type: 'string',
							title: 'What is the answer to 42'
						},
						q2: {
							type: 'string',
							enum: ['option-1', 'option-2'],
							title: 'Choose one randomly'
						}
					}
				}),
				fill_form_alongside: MCPMessageContent.elicitation_url({
					message: 'Click here and go fill this after answering the first form',
					url: 'https://l.jocolina.com/yt'
				}),

			}, 'state-test-many');
		}

		return this.reply({
			content: [
				MCPMessageContent.text('Client supports elicitation but format is neither form, many, nor url')
			],
			structured_content: {
				elicitation_format_unsupported: true
			},
			is_error: true
		});
	}

}

module.exports = { Elicitation };
