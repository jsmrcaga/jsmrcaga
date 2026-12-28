/**
 * Represents a message content
 * 
 * @category MCP/Application
 * @class MCPMessage
 */
class MCPMessageContent {

	/**
	 * Returns a "text" formatted message for MCP Clients
	 * 
	 * @param {string} text - The text to answer
	 * @param {Object} options
	 * @param {MCPToolCallResultAnnotations} options.annotations
	 */
	static text(text, { annotations } = {}) {
		return {
			type: 'text',
			text,
			annotations
		};
	}

	/**
	 * Returns an image formatted message for MCP clients.
	 * The image is treated as image/png by default
	 * 
	 * @param {Buffer} image_buffer
	 * @param {Object} options
	 * @param {string} [options.mime_type="image/png"]
	 * @param {MCPToolCallResultAnnotations} options.annotations
	 */
	static image(image_buffer, { mime_type='image/png', annotations } = {}) {
		return {
			type: 'image',
			data: image_buffer.toString('base64'),
			mimeType: mime_type,
			annotations
		};
	}

	/**
	 * Returns an audio formatted message for MCP clients.
	 * The audio is treated as audio/mpeg by default
	 * 
	 * @param {Buffer} audio_buffer
	 * @param {Object} options
	 * @param {MCPToolCallResultAnnotations} options.annotations
	 */
	static audio(audio_buffer, { mime_type='audio/mpeg', annotations } = {}) {
		return {
			type: 'audio',
			data: audio_buffer.toString('base64'),
			mimeType: mime_type,
			annotations
		};
	}

	/**
	 * @param {Object} options
	 * @param {MCPToolCallResultAnnotations} options.annotations
	 */
	static resource_link() {
		return {
			type: 'resource_link'
		}
	}

	/**
	 * Returns an embedded resource for the MCP Client
	 * 
	 * @param {Resource} resource - The MCP resource
	 * @param {Object} options
	 * @param {MCPToolCallResultAnnotations} options.annotations
	 */
	static resource(resource, { annotations } = {}) {
		return {
			type: 'resource',
			resource,
			annotations
		};
	}

	/**
	 * Returns an elicitation InputRequest
	 * 
	 * @param {Object} schema - A minimal, top-level  JSONSchema
	 * @param {string} schema.message
	 * @param {string[]} schema.required - Required values
	 * @param {Object} schema.properties - JSON Schema properties for an object
	 */
	static elicitation_form({ message, required, properties }) {
		return {
			method: 'elicitation/create',
			params: {
				mode: 'form',
				message,
				requestedSchema: {
					// '$schema': '',
					type: 'object',
					properties,
					required
				}
			}
		};
	}

	/**
	 * Returns an elicitation InputRequest from URL
	 * 
	 * @param {Object} schema - A minimal, top-level  JSONSchema
	 * @param {string} schema.message
	 * @param {string} schema.url - The url
	 */
	static elicitation_url({ message, url }) {
		return {
			method: 'elicitation/create',
			params: {
				mode: 'url',
				message,
				url
			}
		};
	}
}

module.exports = {
	MCPMessageContent
}
